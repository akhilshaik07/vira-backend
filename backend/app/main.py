import io
import json
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

import httpx
import pdfplumber
from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from supabase import Client, create_client

from .config import get_settings
from .schemas import (
    ReportResponse,
    StartInterviewRequest,
    StartInterviewResponse,
    UploadResumeResponse,
)

settings = get_settings()
app = FastAPI(title='VIRA Interview API', version='0.1.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(',') if origin.strip()],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

groq_client = Groq(api_key=settings.groq_api_key) if settings.groq_api_key else None
supabase: Client | None = (
    create_client(settings.supabase_url, settings.supabase_service_role_key)
    if settings.supabase_url and settings.supabase_service_role_key
    else None
)

SESSION_STORE: dict[str, dict[str, Any]] = {}


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def initial_question_for_type(interview_type: str) -> tuple[str, int]:
    normalized = interview_type.strip().lower()
    if normalized == 'technical':
        return (
            'Thanks for joining. Please introduce yourself and then explain one architecture decision you made recently and why.',
            14,
        )
    if normalized in {'verbal', 'communication', 'verbal / communication'}:
        return (
            'Let us warm up with communication clarity. Tell me about yourself in under one minute with a clear structure.',
            8,
        )
    if normalized == 'mixed':
        return (
            'We will do a mixed round. Start with your background, then share one measurable project impact.',
            12,
        )
    return (
        'Welcome to your HR round. Tell me about yourself and why this role is a good fit for your goals.',
        10,
    )


def ensure_session(session_id: str) -> dict[str, Any]:
    session = SESSION_STORE.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail='Session not found')
    return session


def persist_interview_start(session: dict[str, Any]) -> None:
    if not supabase:
        return

    payload = {
        'session_id': session['sessionId'],
        'interview_type': session['interviewType'],
        'candidate_name': session['candidateName'],
        'status': 'active',
        'first_question': session['firstQuestion'],
        'wrap_at': session['wrapAt'],
        'turn_count': 0,
        'started_at': utc_now(),
    }
    response = supabase.table('interviews').insert(payload).execute()
    if getattr(response, 'data', None):
        session['interviewRowId'] = response.data[0]['id']


def persist_turn(session: dict[str, Any], turn: dict[str, Any]) -> None:
    if not supabase:
        return

    supabase.table('interview_turns').insert(
        {
            'interview_id': session.get('interviewRowId'),
            'session_id': session['sessionId'],
            'turn_index': turn['turnIndex'],
            'user_text': turn['userText'],
            'assistant_text': turn['assistantText'],
            'clarity_score': turn['scores'].get('clarity'),
            'confidence_score': turn['scores'].get('confidence'),
            'relevance_score': turn['scores'].get('relevance'),
        }
    ).execute()


def persist_interview_done(session: dict[str, Any]) -> None:
    if not supabase:
        return

    supabase.table('interviews').update(
        {
            'status': 'completed',
            'turn_count': len(session['turns']),
            'completed_at': utc_now(),
        }
    ).eq('session_id', session['sessionId']).execute()


async def stream_elevenlabs_audio(text: str, websocket: WebSocket) -> None:
    if not settings.elevenlabs_api_key or not settings.elevenlabs_voice_id:
        return

    url = f'https://api.elevenlabs.io/v1/text-to-speech/{settings.elevenlabs_voice_id}/stream'
    headers = {
        'xi-api-key': settings.elevenlabs_api_key,
        'Content-Type': 'application/json',
    }
    payload = {
        'text': text,
        'model_id': settings.elevenlabs_model_id,
        'voice_settings': {'stability': 0.42, 'similarity_boost': 0.65},
    }

    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream('POST', url, headers=headers, json=payload) as response:
            response.raise_for_status()
            async for chunk in response.aiter_bytes():
                if chunk:
                    await websocket.send_bytes(chunk)


async def score_turn_fast(user_text: str, assistant_text: str) -> dict[str, int]:
    if not groq_client:
        return {'clarity': 75, 'confidence': 74, 'relevance': 76}

    prompt = (
        'Score the interview answer in JSON only with integer values 0-100. '
        'Format strictly: {"clarity": int, "confidence": int, "relevance": int}. '
        f'User: {user_text}\nAssistant follow-up: {assistant_text}'
    )
    result = groq_client.chat.completions.create(
        model='llama-3.1-8b-instant',
        messages=[{'role': 'user', 'content': prompt}],
        temperature=0.1,
        max_tokens=60,
    )
    content = result.choices[0].message.content or '{}'
    try:
        parsed = json.loads(content)
        return {
            'clarity': int(parsed.get('clarity', 70)),
            'confidence': int(parsed.get('confidence', 70)),
            'relevance': int(parsed.get('relevance', 70)),
        }
    except Exception:
        return {'clarity': 70, 'confidence': 70, 'relevance': 70}


async def stream_groq_turn(history: list[dict[str, str]], websocket: WebSocket) -> str:
    if not groq_client:
        fallback = 'Can you share one concrete example with measurable impact from your recent work?'
        await websocket.send_json({'type': 'AI_TEXT_CHUNK', 'text': fallback})
        await websocket.send_json({'type': 'AI_TURN_DONE'})
        await stream_elevenlabs_audio(fallback, websocket)
        return fallback

    stream = groq_client.chat.completions.create(
        model='llama-3.3-70b-versatile',
        messages=history,
        temperature=0.5,
        stream=True,
    )

    full_text = ''
    sentence_buffer = ''
    for chunk in stream:
        delta = chunk.choices[0].delta.content or ''
        if not delta:
            continue

        full_text += delta
        sentence_buffer += delta
        await websocket.send_json({'type': 'AI_TEXT_CHUNK', 'text': delta})

        if sentence_buffer.endswith(('.', '!', '?')) and len(sentence_buffer.strip()) > 4:
            await stream_elevenlabs_audio(sentence_buffer.strip(), websocket)
            sentence_buffer = ''

    if sentence_buffer.strip():
        await stream_elevenlabs_audio(sentence_buffer.strip(), websocket)

    await websocket.send_json({'type': 'AI_TURN_DONE'})
    return full_text.strip()


@app.get('/health')
async def health() -> dict[str, str]:
    return {'status': 'ok'}


@app.post('/api/interview/start', response_model=StartInterviewResponse)
async def start_interview(payload: StartInterviewRequest) -> StartInterviewResponse:
    first_question, wrap_at = initial_question_for_type(payload.interviewType)
    session_id = str(uuid4())

    session = {
        'sessionId': session_id,
        'candidateName': payload.candidateName or 'Candidate',
        'interviewType': payload.interviewType,
        'firstQuestion': first_question,
        'wrapAt': wrap_at,
        'status': 'active',
        'history': [
            {
                'role': 'system',
                'content': (
                    'You are an interview agent. Keep questions concise, one at a time. '
                    'After wrap_at turns, finish with a short closing and stop.'
                ),
            },
            {'role': 'assistant', 'content': first_question},
        ],
        'turns': [],
    }
    SESSION_STORE[session_id] = session
    persist_interview_start(session)

    return StartInterviewResponse(sessionId=session_id, firstQuestion=first_question, wrapAt=wrap_at)


@app.post('/api/interview/upload-resume', response_model=UploadResumeResponse)
async def upload_resume(
    sessionId: str = Form(...),
    file: UploadFile = File(...),
) -> UploadResumeResponse:
    session = ensure_session(sessionId)

    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail='Only PDF files are accepted')

    raw = await file.read()
    extracted_text = ''
    with pdfplumber.open(io.BytesIO(raw)) as pdf:
        extracted_text = '\n'.join((page.extract_text() or '') for page in pdf.pages).strip()

    file_id = str(uuid4())
    public_url = ''
    storage_path = f"{sessionId}/{file_id}-{file.filename}"

    if supabase:
        supabase.storage.from_(settings.supabase_resume_bucket).upload(
            storage_path,
            raw,
            {'content-type': 'application/pdf'},
        )
        public_url = supabase.storage.from_(settings.supabase_resume_bucket).get_public_url(storage_path)
        supabase.table('resume_files').insert(
            {
                'interview_id': session.get('interviewRowId'),
                'session_id': sessionId,
                'file_name': file.filename,
                'file_size': len(raw),
                'storage_path': storage_path,
                'public_url': public_url,
                'extracted_text': extracted_text,
            }
        ).execute()

    session['resume'] = {
        'fileId': file_id,
        'fileName': file.filename,
        'extractedText': extracted_text,
        'publicUrl': public_url,
    }

    return UploadResumeResponse(fileId=file_id, extractedText=extracted_text)


@app.websocket('/ws/session/{session_id}')
async def interview_socket(websocket: WebSocket, session_id: str) -> None:
    await websocket.accept()

    session = SESSION_STORE.get(session_id)
    if not session:
        await websocket.send_json({'type': 'ERROR', 'message': 'Session not found'})
        await websocket.close(code=4404)
        return

    try:
        await websocket.send_json(
            {
                'type': 'SESSION_READY',
                'sessionId': session_id,
                'firstQuestion': session['firstQuestion'],
                'wrapAt': session['wrapAt'],
            }
        )

        await websocket.send_json({'type': 'AI_TEXT_CHUNK', 'text': session['firstQuestion']})
        await stream_elevenlabs_audio(session['firstQuestion'], websocket)
        await websocket.send_json({'type': 'AI_TURN_DONE'})

        while True:
            message = await websocket.receive_json()
            msg_type = message.get('type')

            if msg_type == 'PING':
                await websocket.send_json({'type': 'PONG'})
                continue

            if msg_type != 'USER_TURN':
                await websocket.send_json({'type': 'ERROR', 'message': 'Unsupported message type'})
                continue

            user_text = (message.get('text') or '').strip()
            if not user_text:
                await websocket.send_json({'type': 'ERROR', 'message': 'USER_TURN text is required'})
                continue

            session['history'].append({'role': 'user', 'content': user_text})

            assistant_text = await stream_groq_turn(session['history'], websocket)
            session['history'].append({'role': 'assistant', 'content': assistant_text})

            scores = await score_turn_fast(user_text, assistant_text)
            turn_index = len(session['turns']) + 1
            turn = {
                'turnIndex': turn_index,
                'userText': user_text,
                'assistantText': assistant_text,
                'scores': scores,
                'createdAt': utc_now(),
            }
            session['turns'].append(turn)
            persist_turn(session, turn)

            await websocket.send_json({'type': 'TURN_SCORE', 'turnIndex': turn_index, 'scores': scores})

            if turn_index >= session['wrapAt']:
                wrap_prompt = 'Thanks. We have completed the session. Your report is ready now.'
                await websocket.send_json({'type': 'AI_TEXT_CHUNK', 'text': wrap_prompt})
                await stream_elevenlabs_audio(wrap_prompt, websocket)
                await websocket.send_json({'type': 'SESSION_DONE'})
                session['status'] = 'completed'
                persist_interview_done(session)
                break

    except WebSocketDisconnect:
        return
    except Exception as exc:
        await websocket.send_json({'type': 'ERROR', 'message': str(exc)})
        await websocket.close(code=1011)


@app.get('/api/interview/report/{session_id}', response_model=ReportResponse)
async def interview_report(session_id: str) -> ReportResponse:
    session = ensure_session(session_id)

    turns = session['turns']
    if not turns:
        scores = {'clarity': 0, 'confidence': 0, 'relevance': 0, 'overall': 0}
    else:
        clarity = round(sum(t['scores']['clarity'] for t in turns) / len(turns))
        confidence = round(sum(t['scores']['confidence'] for t in turns) / len(turns))
        relevance = round(sum(t['scores']['relevance'] for t in turns) / len(turns))
        overall = round((clarity + confidence + relevance) / 3)
        scores = {
            'clarity': clarity,
            'confidence': confidence,
            'relevance': relevance,
            'overall': overall,
        }

    transcript: list[dict[str, Any]] = [
        {
            'turnIndex': t['turnIndex'],
            'user': t['userText'],
            'assistant': t['assistantText'],
            'scores': t['scores'],
            'createdAt': t['createdAt'],
        }
        for t in turns
    ]

    return ReportResponse(sessionId=session_id, scores=scores, transcript=transcript)

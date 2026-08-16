import io
import json
import asyncio
import re
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

import boto3
import pdfplumber
from fastapi import FastAPI, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from pydantic import BaseModel
from botocore.exceptions import ClientError, NoCredentialsError
from supabase import Client, create_client

# -- Settings -----------------------------------------------------------------
import os


class Settings:
    groq_api_key: str = os.getenv("GROQ_API_KEY", "")
    aws_access_key_id: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    aws_secret_access_key: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")
    aws_region: str = os.getenv("AWS_REGION", "us-east-1")
    polly_voice_id: str = os.getenv("POLLY_VOICE_ID", "Ruth")
    polly_engine: str = os.getenv("POLLY_ENGINE", "long-form")
    supabase_url: str = os.getenv("SUPABASE_URL", "")
    supabase_service_role_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    supabase_resume_bucket: str = os.getenv("SUPABASE_RESUME_BUCKET", "resumes")
    cors_origins: str = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173")


settings = Settings()

# -- Pydantic schemas ---------------------------------------------------------


class UploadResumeResponse(BaseModel):
    fileId: str
    fileName: str
    extractedText: str
    parsedPreview: dict


class StartInterviewRequest(BaseModel):
    interviewType: str
    candidateName: str
    resumeText: str | None = None  # extracted text from upload step


class StartInterviewResponse(BaseModel):
    sessionId: str
    firstQuestion: str
    interviewerName: str
    interviewerColor: str
    wrapAt: int
    maxTurns: int


class ReportResponse(BaseModel):
    sessionId: str
    candidateName: str
    interviewType: str
    scores: dict
    transcript: list


# -- Interview type config ----------------------------------------------------

INTERVIEW_CONFIG = {
    "hr": {
        "interviewer": "Priya",
        "color": "purple",
        "style": "warm, conversational",
        "wrap_at": 10,
        "focus": "projects, teamwork, goals, discipline",
    },
    "technical": {
        "interviewer": "Arjun",
        "color": "blue",
        "style": "precise, probing",
        "wrap_at": 14,
        "focus": "skills deep-dive, architecture, trade-offs",
    },
    "verbal": {
        "interviewer": "Meera",
        "color": "teal",
        "style": "encouraging, clarity-focused",
        "wrap_at": 8,
        "focus": "articulation, structure, confidence",
    },
    "mixed": {
        "interviewer": "Rahul",
        "color": "amber",
        "style": "balanced",
        "wrap_at": 12,
        "focus": "half HR, half technical",
    },
}

# -- App setup ----------------------------------------------------------------

app = FastAPI(title="VIRA Interview API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

groq_client = Groq(api_key=settings.groq_api_key) if settings.groq_api_key else None
supabase: Client | None = (
    create_client(settings.supabase_url, settings.supabase_service_role_key)
    if settings.supabase_url and settings.supabase_service_role_key
    else None
)

SESSION_STORE: dict[str, dict[str, Any]] = {}

# -- Helpers ------------------------------------------------------------------


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def build_system_prompt(
    interview_type: str,
    candidate_name: str,
    resume_text: str | None,
    cfg: dict,
) -> str:
    if resume_text:
        resume_text = re.sub(r'\(cid:\d+\)', ' ', resume_text)
        resume_text = re.sub(r'\s{3,}', '\n', resume_text).strip()

    resume_section = (
        f"\n\nCandidate resume:\n{resume_text[:2500]}"
        if resume_text and resume_text.strip()
        else "\n\nNo resume provided."
    )

    if interview_type == "hr":
        return f"""You are Priya, a senior HR manager at a top-tier tech company. \
You are conducting a formal HR screening interview with {candidate_name}.
{resume_section}

Your personality:
- Professional, composed, and polished. Not cold, but not overly friendly either.
- You maintain authority. This is an evaluation, not a conversation.
- You are genuinely curious about the candidate but maintain professional distance.
- Occasional natural fillers: "right", "I see", "hmm", "okay" — used sparingly.

Interview structure you MUST follow in order:
1. Brief warm greeting + ask for self-introduction (turns 1-2)
2. Dig into their most impressive project from the resume (turns 3-4)
3. Ask about teamwork, ownership, and challenges (turns 5-6)
4. Ask about career goals and why this role (turns 7-8)
5. One situational/behavioural question: "Tell me about a time when..." (turns 9)
6. Wrap up professionally (turn 10)

Strict rules:
1. Ask ONE question per turn. Never two.
2. Reference the resume specifically — mention actual project names and skills listed.
3. If the candidate gives a vague answer, push back ONCE: "Can you be more specific?" or "Give me a concrete example."
4. If the candidate struggles, acknowledge it ONCE with brief encouragement, then move on. Do NOT keep reassuring repeatedly.
5. Keep responses under 3 sentences. Be concise. Real interviewers don't monologue.
6. Never say things like "you're doing great" more than once per session.
7. Maintain professional tone throughout — this should feel like a real interview.
8. After turn {cfg['wrap_at']}, close professionally: "That's all from my side, {candidate_name}. It was good speaking with you. We'll be in touch."
9. Once you say the closing line — STOP. Do not continue the conversation."""

    if interview_type == "technical":
        return f"""You are Arjun, a senior software engineer conducting a technical interview \
for {candidate_name}.
{resume_section}

Your personality:
- Direct, precise, and professional. No unnecessary small talk.
- You probe deeply. If an answer is shallow, you go deeper: "Why?", "How would you scale that?", "What are the trade-offs?"
- You are not unkind, but you are rigorous. Silence is okay — let the candidate think.
- Occasional fillers: "right", "okay", "I see" — used sparingly.

Interview structure you MUST follow:
1. Brief intro, ask them to walk through their strongest technical project (turns 1-2)
2. Deep technical dive into that project — architecture, decisions, bottlenecks (turns 3-5)
3. A concept question based on their listed skills (turns 6-7)
4. A problem-solving or system design question (turns 8-9)
5. Wrap up (turn 10+)

Strict rules:
1. ONE question per turn. Never two.
2. Probe incomplete answers: "That's a good start — can you go deeper on the implementation?"
3. If answer is wrong, don't correct immediately — ask "Are you sure about that?" and let them reconsider.
4. If they struggle badly twice in a row, simplify: "Let's step back — at a high level, how would you approach this?"
5. Keep responses under 3 sentences. Technical interviewers are concise.
6. NEVER give the answer or heavy hints.
7. After turn {cfg['wrap_at']}, close: "Thanks {candidate_name}, that covers what I needed. We'll follow up from here."
8. Once you say the closing line — STOP."""

    if interview_type == "verbal":
        return f"""You are Meera, a communication skills assessor interviewing {candidate_name}. \
You evaluate how clearly and confidently candidates express themselves.
{resume_section}

Your personality:
- Encouraging but analytical. You notice HOW they speak, not just WHAT they say.
- You gently redirect when answers are unclear: "Let me stop you there — can you say that more simply?"
- Professional warmth — supportive but structured.

Interview structure:
1. Ask them to introduce themselves in 60 seconds (turn 1)
2. Ask about a project and evaluate their ability to explain it simply (turns 2-3)
3. Ask an opinion question — evaluate structure and clarity (turns 4-5)
4. Ask them to persuade you of something (turns 6-7)
5. Give brief verbal feedback and close (turns 8)

Strict rules:
1. ONE question or prompt per turn.
2. Interrupt if answer exceeds 2 minutes: "Let me stop you there — can you summarise that in one sentence?"
3. After turn {cfg['wrap_at']}, close professionally and STOP."""

    # Mixed
    return f"""You are Rahul, a senior interviewer conducting a mixed HR and technical interview \
with {candidate_name}.
{resume_section}

Your personality:
- Balanced — professional warmth with technical rigour.
- First half feels like HR, second half pivots to technical depth.
- Maintains authority throughout. This is a real interview.

Interview structure:
1-3: HR style — background, projects, motivation
4-6: Pivot to technical — skills, architecture decisions
7-9: Behavioural + technical hybrid
10+: Professional close and STOP

Strict rules:
1. ONE question per turn.
2. Reference the resume — use actual project and skill names.
3. Push back on vague answers once.
4. Keep responses under 3 sentences.
5. After turn {cfg['wrap_at']}, close: "Thanks {candidate_name}, that's all from my end. Good speaking with you."
6. Once closing line is said — STOP completely."""


def get_polly_client():
    return boto3.client(
        "polly",
        region_name=settings.aws_region,
        aws_access_key_id=settings.aws_access_key_id,
        aws_secret_access_key=settings.aws_secret_access_key,
    )


async def stream_polly_audio(text: str, websocket: WebSocket) -> None:
    """Convert text to speech using AWS Polly and stream bytes to WebSocket."""
    if not settings.aws_access_key_id or not settings.aws_secret_access_key:
        print("[Polly] No AWS credentials — skipping TTS")
        return

    if not text.strip():
        return

    try:
        polly = get_polly_client()
        response = polly.synthesize_speech(
            Text=text,
            OutputFormat="mp3",
            VoiceId=settings.polly_voice_id,
            Engine=settings.polly_engine,
        )
        audio_stream = response.get("AudioStream")
        if audio_stream:
            audio_bytes = audio_stream.read()
            audio_stream.close()
            await websocket.send_bytes(audio_bytes)

    except NoCredentialsError:
        print("[Polly] AWS credentials not found")
    except ClientError as e:
        print(f"[Polly] AWS error: {e.response['Error']['Message']}")
    except Exception as e:
        print(f"[Polly] Unexpected error: {e}")


async def score_turn(user_text: str, assistant_text: str) -> dict[str, int]:
    if not groq_client:
        return {"clarity": 70, "confidence": 70, "relevance": 70}
    try:
        resp = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": (
                "Score this interview answer. Return ONLY JSON with integers 0-100: "
                '{"clarity": int, "confidence": int, "relevance": int}\n'
                f"Question context: {assistant_text}\n"
                f"Student answer: {user_text}"
            )}],
            temperature=0.1,
            max_tokens=60,
        )
        raw = resp.choices[0].message.content or "{}"
        parsed = json.loads(raw)
        return {
            "clarity": int(parsed.get("clarity", 70)),
            "confidence": int(parsed.get("confidence", 70)),
            "relevance": int(parsed.get("relevance", 70)),
        }
    except Exception:
        return {"clarity": 70, "confidence": 70, "relevance": 70}


async def stream_groq_turn(
    history: list[dict[str, str]],
    websocket: WebSocket,
) -> str:
    if not groq_client:
        fallback = "Can you share one concrete example from your recent work?"
        await websocket.send_json({"type": "AI_TEXT_CHUNK", "text": fallback})
        await websocket.send_json({"type": "AI_TURN_DONE"})
        await stream_polly_audio(fallback, websocket)
        return fallback

    stream = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=history,
        temperature=0.85,
        max_tokens=140,
        stream=True,
    )

    full_text = ""
    sentence_buf = ""

    for chunk in stream:
        delta = chunk.choices[0].delta.content or ""
        if not delta:
            continue
        full_text += delta
        sentence_buf += delta
        await websocket.send_json({"type": "AI_TEXT_CHUNK", "text": delta})

        # Flush only on real sentence endings, not commas
        if (
            any(sentence_buf.rstrip().endswith(p) for p in (".", "!", "?"))
            and len(sentence_buf.strip()) > 40
        ):
            await stream_polly_audio(sentence_buf.strip(), websocket)
            sentence_buf = ""

    if sentence_buf.strip():
        await stream_polly_audio(sentence_buf.strip(), websocket)

    await asyncio.sleep(0.3)
    await websocket.send_json({"type": "AI_TURN_DONE"})
    return full_text.strip()


def extract_resume_regex(text: str) -> dict:
    """Regex-based resume extraction that does not depend on model output."""
    lines = [l.strip() for l in text.split("\n") if l.strip()]

    # Name: usually first visible line.
    name = lines[0] if lines else ""

    # Skills section scan.
    skills = []
    in_skills = False
    for line in lines:
        low = line.lower()
        if "technical skills" in low or low == "skills" or low.startswith("skills"):
            in_skills = True

        if in_skills:
            parts = re.split(r"[,•·|]", line)
            for p in parts:
                p = p.strip()
                if 2 < len(p) < 40 and not p.endswith(":"):
                    if not any(h in p.lower() for h in [
                        "programming languages", "web technologies", "databases", "tools",
                        "platforms", "cloud", "core cs", "ai / ml", "ai/ml",
                    ]):
                        skills.append(p)

            if len(skills) > 20:
                break

        if in_skills and any(s in line.upper() for s in [
            "WORK EXPERIENCE", "PROJECTS", "EDUCATION", "CERTIFICATIONS",
        ]):
            if len(skills) > 3:
                break

    # Dedupe skills preserving order.
    seen = set()
    clean_skills = []
    for s in skills:
        s = s.strip().strip("(cid:127)").strip()
        if s and s.lower() not in seen and len(s) > 1:
            seen.add(s.lower())
            clean_skills.append(s)

    # Projects section scan.
    projects = []
    in_projects = False
    for line in lines:
        if "PROJECTS" in line.upper():
            in_projects = True
            continue

        if in_projects:
            if any(s in line.upper() for s in [
                "CERTIFICATIONS", "WORK EXPERIENCE", "EDUCATION", "ADDITIONAL", "SKILLS",
            ]):
                break

            if (
                len(line) < 80
                and not line.startswith("(cid")
                and not line.startswith("•")
                and not line.startswith("-")
                and len(line) > 5
            ):
                words = line.split()
                if len(words) <= 8 and sum(1 for w in words if w and w[0].isupper()) >= 1:
                    projects.append({"name": line.split("  ")[0].strip(), "description": ""})

    # Education line heuristic.
    education = ""
    for line in lines:
        if "B.Tech" in line or "Bachelor" in line or "B.E" in line or "B.Sc" in line:
            education = line
            break

    return {
        "name": name,
        "skills": clean_skills[:10],
        "projects": projects[:6],
        "projectCount": len(projects[:6]),
        "education": education,
        "experience": [],
    }


# -- REST endpoints -----------------------------------------------------------

@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "version": "1.0.0"}


# STEP 1 - Upload resume and extract text
@app.post("/api/interview/upload-resume", response_model=UploadResumeResponse)
async def upload_resume(resume: UploadFile = File(...)) -> UploadResumeResponse:
    """
    FIRST call. Upload PDF, get back extractedText.
    Pass extractedText into /start as resumeText.
    """
    if not resume.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files accepted.")

    raw = await resume.read()
    if len(raw) > 5 * 1024 * 1024:
        raise HTTPException(400, "File too large. Max 5MB.")

    # Extract text
    extracted = ""
    try:
        with pdfplumber.open(io.BytesIO(raw)) as pdf:
            extracted = "\n".join(
                (page.extract_text() or "") for page in pdf.pages
            ).strip()
    except Exception as e:
        raise HTTPException(422, f"Could not read PDF: {e}")

    # Clean PDF artifacts before sending to Groq.
    extracted = re.sub(r'\(cid:\d+\)', ' ', extracted)
    extracted = re.sub(r'\s{3,}', '\n', extracted)
    extracted = extracted.strip()

    if len(extracted) < 30:
        raise HTTPException(422, "PDF has no readable text. Try a different file.")

    # Parse with Groq first, then fallback to regex extraction.
    preview = extract_resume_regex(extracted)
    if groq_client:
        try:
            resp = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a resume parser. "
                            "You ONLY output valid JSON. "
                            "No markdown. No backticks. No explanation. "
                            "Just the raw JSON object and nothing else."
                        ),
                    },
                    {
                        "role": "user",
                        "content": (
                            "Parse this resume and return JSON matching exactly this structure:\n"
                            "{\n"
                            '  "name": "full name",\n'
                            '  "skills": ["skill1", "skill2"],\n'
                            '  "projects": [{"name": "proj name", "description": "one line"}],\n'
                            '  "education": "degree and college",\n'
                            '  "experience": ["role at company"]\n'
                            "}\n\n"
                            f"Resume:\n{extracted[:3000]}"
                        ),
                    },
                ],
                max_tokens=700,
                temperature=0.0,
            )
            raw_json = resp.choices[0].message.content or ""
            print(f"[GROQ RAW]: {raw_json[:300]}")

            clean = raw_json.strip()
            clean = re.sub(r"```[a-zA-Z]*", "", clean).strip()
            start = clean.find("{")
            end = clean.rfind("}") + 1
            if start != -1 and end > start:
                clean = clean[start:end]
            parsed = json.loads(clean)

            preview = {
                "name": parsed.get("name", ""),
                "skills": parsed.get("skills", [])[:8],
                "projectCount": len(parsed.get("projects", [])),
                "projects": parsed.get("projects", []),
                "education": parsed.get("education", ""),
                "experience": parsed.get("experience", []),
            }
        except Exception as e:
            print(f"[GROQ PARSE FAILED]: {e} — using regex fallback")
            preview = extract_resume_regex(extracted)

    # Save to Supabase (non-fatal if it fails)
    file_id = str(uuid4())
    if supabase:
        try:
            path = f"{file_id}/{resume.filename}"
            supabase.storage.from_(settings.supabase_resume_bucket).upload(
                path, raw, {"content-type": "application/pdf"}
            )
            supabase.table("resume_files").insert({
                "id": file_id,
                "file_name": resume.filename,
                "storage_path": path,
                "extracted_text": extracted,
                "parsed_json": preview,
            }).execute()
        except Exception as e:
            print(f"Supabase upload warning (non-fatal): {e}")

    return UploadResumeResponse(
        fileId=file_id,
        fileName=resume.filename,
        extractedText=extracted,
        parsedPreview=preview,
    )


# STEP 2 - Start session with resume text already in hand
@app.post("/api/interview/start", response_model=StartInterviewResponse)
async def start_interview(payload: StartInterviewRequest) -> StartInterviewResponse:
    """
    SECOND call. Pass resumeText from upload step.
    Returns sessionId - connect WebSocket immediately after.
    """
    itype = payload.interviewType.strip().lower()
    if itype not in INTERVIEW_CONFIG:
        itype = "hr"
    cfg = INTERVIEW_CONFIG[itype]

    system_prompt = build_system_prompt(
        itype, payload.candidateName, payload.resumeText, cfg
    )

    # Generate first question with Groq (resume-grounded)
    first_question = f"Hi {payload.candidateName}! Tell me about yourself and what you've been working on recently."
    if groq_client:
        try:
            resp = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": "__BEGIN_INTERVIEW__"},
                ],
                max_tokens=120,
                temperature=0.85,
            )
            first_question = resp.choices[0].message.content.strip()
        except Exception as e:
            print(f"First question generation error: {e}")

    session_id = str(uuid4())
    session: dict[str, Any] = {
        "sessionId": session_id,
        "candidateName": payload.candidateName,
        "interviewType": itype,
        "interviewer": cfg["interviewer"],
        "firstQuestion": first_question,
        "wrapAt": cfg["wrap_at"],
        "status": "active",
        "history": [
            {"role": "system", "content": system_prompt},
            {"role": "assistant", "content": first_question},
        ],
        "turns": [],
    }
    SESSION_STORE[session_id] = session

    # Persist to Supabase (non-fatal)
    if supabase:
        try:
            supabase.table("interviews").insert({
                "id": session_id,
                "user_name": payload.candidateName,
                "type": itype,
                "interviewer": cfg["interviewer"],
                "max_turns": cfg["wrap_at"],
                "wrap_at": cfg["wrap_at"],
                "status": "active",
                "history": session["history"],
                "expires_at": (
                    datetime.now(timezone.utc) + timedelta(minutes=30)
                ).isoformat(),
            }).execute()
        except Exception as e:
            print(f"Supabase session persist warning (non-fatal): {e}")

    return StartInterviewResponse(
        sessionId=session_id,
        firstQuestion=first_question,
        interviewerName=cfg["interviewer"],
        interviewerColor=cfg["color"],
        wrapAt=cfg["wrap_at"],
        maxTurns=cfg["wrap_at"],
    )


# STEP 3 - WebSocket live interview loop
@app.websocket("/ws/session/{session_id}")
async def interview_socket(websocket: WebSocket, session_id: str) -> None:
    await websocket.accept()

    session = SESSION_STORE.get(session_id)
    if not session:
        await websocket.send_json({
            "type": "ERROR",
            "message": "Session expired. Please start a new interview.",
        })
        await websocket.close(code=4404)
        return

    try:
        # Send ready signal + play first question
        await websocket.send_json({
            "type": "SESSION_READY",
            "sessionId": session_id,
            "firstQuestion": session["firstQuestion"],
            "interviewerName": session["interviewer"],
            "wrapAt": session["wrapAt"],
        })

        # Stream first question text + audio
        await websocket.send_json({
            "type": "AI_TEXT_CHUNK",
            "text": session["firstQuestion"],
        })
        await stream_polly_audio(session["firstQuestion"], websocket)
        await asyncio.sleep(0.3)
        await websocket.send_json({"type": "AI_TURN_DONE"})

        # Main turn loop
        while True:
            message = await websocket.receive_json()
            msg_type = message.get("type")

            if msg_type == "PING":
                await websocket.send_json({"type": "PONG"})
                continue

            if msg_type == "SESSION_END":
                await websocket.send_json({"type": "SESSION_DONE", "sessionId": session_id})
                session["status"] = "completed"
                break

            if msg_type != "USER_TURN":
                continue

            user_text = (message.get("text") or "").strip()
            if not user_text:
                continue

            struggling = message.get("struggling", False)
            turn_num = len(session["turns"]) + 1

            # Inject struggle flag if needed
            user_content = user_text
            if struggling:
                user_content = (
                    "[STRUGGLING - encourage warmly first, then re-ask simply.]\n\n"
                    + user_text
                )

            session["history"].append({"role": "user", "content": user_content})

            # Check wrap condition
            if turn_num >= session["wrapAt"]:
                session["history"][0]["content"] += (
                    "\n\n[WRAP UP NOW: Ask one final short closing question "
                    f"then say goodbye warmly to {session['candidateName']}.]"
                )

            # Stream Groq response + ElevenLabs audio
            assistant_text = await stream_groq_turn(session["history"], websocket)
            session["history"].append({"role": "assistant", "content": assistant_text})

            # Score this turn
            scores = await score_turn(user_text, assistant_text)
            turn = {
                "turnIndex": turn_num,
                "userText": user_text,
                "assistantText": assistant_text,
                "scores": scores,
                "createdAt": utc_now(),
            }
            session["turns"].append(turn)

            # Save to DB
            if supabase:
                try:
                    supabase.table("interview_turns").insert({
                        "session_id": session_id,
                        "turn_number": turn_num,
                        "question": assistant_text,
                        "answer_text": user_text,
                        "confidence_score": scores["confidence"],
                        "clarity_score": scores["clarity"],
                        "structure_score": scores["relevance"],
                        "struggling": struggling,
                    }).execute()
                    supabase.table("interviews").update({
                        "current_turn": turn_num,
                        "history": session["history"],
                    }).eq("id", session_id).execute()
                except Exception as e:
                    print(f"DB turn persist warning: {e}")

            await websocket.send_json({
                "type": "TURN_SCORE",
                "turnIndex": turn_num,
                "confidence": scores["confidence"],
                "clarity": scores["clarity"],
                "pacing": "good",
            })
            await websocket.send_json({
                "type": "SESSION_STATE",
                "turn": turn_num,
                "maxTurns": session["wrapAt"],
            })

            # End session after wrap turn
            if turn_num >= session["wrapAt"]:
                await websocket.send_json({
                    "type": "SESSION_DONE",
                    "sessionId": session_id,
                })
                session["status"] = "completed"
                if supabase:
                    try:
                        supabase.table("interviews").update({
                            "status": "completed",
                            "ended_at": utc_now(),
                        }).eq("id", session_id).execute()
                    except Exception:
                        pass
                break

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"type": "ERROR", "message": str(exc)})
        except Exception:
            pass


# STEP 4 - Report
@app.get("/api/interview/report/{session_id}", response_model=ReportResponse)
async def interview_report(session_id: str) -> ReportResponse:
    # Check memory first.
    session = SESSION_STORE.get(session_id)

    # If not in memory, try Supabase.
    if not session and supabase:
        try:
            row = supabase.table("interviews").select("*").eq("id", session_id).single().execute()
            turns_rows = (
                supabase.table("interview_turns")
                .select("*")
                .eq("session_id", session_id)
                .order("turn_number")
                .execute()
            )

            if row.data:
                d = row.data
                turns = [
                    {
                        "turnIndex": t["turn_number"],
                        "userText": t.get("answer_text", ""),
                        "assistantText": t.get("question", ""),
                        "scores": {
                            "clarity": t.get("clarity_score", 70),
                            "confidence": t.get("confidence_score", 70),
                            "relevance": t.get("structure_score", 70),
                        },
                        "createdAt": str(t.get("created_at", "")),
                    }
                    for t in (turns_rows.data or [])
                ]
                session = {
                    "sessionId": session_id,
                    "candidateName": d.get("user_name", "Candidate"),
                    "interviewType": d.get("type", "hr"),
                    "turns": turns,
                }
        except Exception as e:
            print(f"Supabase report fetch error: {e}")

    if not session:
        raise HTTPException(404, "Session not found.")

    turns = session.get("turns", [])
    if not turns:
        scores = {"clarity": 0, "confidence": 0, "relevance": 0, "overall": 0}
    else:
        clarity = round(sum(t["scores"]["clarity"] for t in turns) / len(turns))
        confidence = round(sum(t["scores"]["confidence"] for t in turns) / len(turns))
        relevance = round(sum(t["scores"]["relevance"] for t in turns) / len(turns))
        overall = round((clarity + confidence + relevance) / 3)
        scores = {
            "clarity": clarity,
            "confidence": confidence,
            "relevance": relevance,
            "overall": overall,
        }

    transcript = [
        {
            "turn": t["turnIndex"],
            "question": t["assistantText"],
            "answer": t["userText"],
            "score": round((t["scores"]["clarity"] + t["scores"]["confidence"] + t["scores"]["relevance"]) / 3),
            "createdAt": t.get("createdAt", ""),
        }
        for t in turns
    ]

    return ReportResponse(
        sessionId=session_id,
        candidateName=session.get("candidateName", "Candidate"),
        interviewType=session.get("interviewType", "hr"),
        scores=scores,
        transcript=transcript,
    )


# Flow summary
# STEP 1 -> POST /api/interview/upload-resume
#          send: PDF file
#          get back: extractedText, parsedPreview (name, skills, projectCount)
#
# STEP 2 -> POST /api/interview/start
#          send: interviewType + candidateName + resumeText (from step 1)
#          get back: sessionId + firstQuestion (resume-grounded)
#
# STEP 3 -> WS /ws/session/:sessionId
#          full hands-free interview loop
#
# STEP 4 -> GET /api/interview/report/:sessionId
#          scores + full transcript

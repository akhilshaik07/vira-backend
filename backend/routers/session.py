from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException

from constants.interview_types import INTERVIEW_TYPES
from constants.prompts import build_system_prompt
from models.schemas import StartSessionRequest, StartSessionResponse
from services.groq_client import generate_final_report, generate_first_question
from services.supabase_client import get_resume, get_session, get_turns, insert_session, update_session

router = APIRouter()


@router.post("/start", response_model=StartSessionResponse)
def start_session(req: StartSessionRequest):
    """Create a new interview session.

    Flow:
        1. Validate interview type.
        2. Fetch parsed resume from DB.
        3. Build personalised system prompt.
        4. Generate first question with Groq.
        5. Persist session row to DB with full history.

    Returns:
        StartSessionResponse with sessionId, firstQuestion, interviewer metadata.
    """
    # 1. Validate type
    if req.type not in INTERVIEW_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid type: {req.type}")
    cfg = INTERVIEW_TYPES[req.type]

    # 2. Fetch resume
    resume_row = get_resume(req.resumeFileId)
    if not resume_row:
        raise HTTPException(status_code=404, detail="Resume not found.")
    parsed = resume_row.get("parsed_json", {}) or {}

    # 3. Build system prompt
    system_prompt = build_system_prompt(req.type, req.userName, parsed)

    # 4. Generate first question
    first_q = generate_first_question(system_prompt)

    # 5. Persist session
    now = datetime.utcnow()
    expires = now + timedelta(minutes=30)
    session_id = insert_session(
        {
            "user_name":      req.userName,
            "type":           req.type,
            "interviewer":    cfg["interviewer"],
            "resume_file_id": req.resumeFileId,
            "max_turns":      cfg["max_turns"],
            "wrap_at":        cfg["wrap_at"],
            "current_turn":   0,
            "status":         "active",
            "started_at":     now.isoformat(),
            "expires_at":     expires.isoformat(),
            "history": [
                {"role": "system", "content": system_prompt},
                {"role": "assistant", "content": first_q},
            ],
        }
    )

    return StartSessionResponse(
        sessionId=session_id,
        firstQuestion=first_q,
        interviewerName=cfg["interviewer"],
        interviewerColor=cfg["color"],
        type=req.type,
        maxTurns=cfg["max_turns"],
        wrapAt=cfg["wrap_at"],
        expiresAt=expires,
    )


@router.get("/report/{session_id}")
def get_report(session_id: str):
    """Return the full post-session report.

    Computes and caches a final Groq analysis on first call.
    Calculates session duration from started_at / ended_at timestamps.

    Returns:
        JSON with scores (confidence, clarity, structure, overall),
        highlights, improvements, and per-turn transcript.
    """
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    turns = get_turns(session_id)

    # Build a clean transcript list from turn rows
    transcript = [
        {
            "turn":     t["turn_number"],
            "question": t.get("question", ""),
            "answer":   t.get("answer_text", ""),
            "score":    int(
                (
                    t.get("confidence_score", 50)
                    + t.get("clarity_score", 50)
                    + t.get("structure_score", 50)
                )
                / 3
            ),
        }
        for t in turns
    ]

    # Use cached scores if present, otherwise generate + cache
    scores = session.get("scores")
    if not scores and transcript:
        scores = generate_final_report(transcript, session["type"])
        update_session(session_id, {"scores": scores})
    scores = scores or {
        "confidence":   60,
        "clarity":      60,
        "structure":    60,
        "overall":      60,
        "highlights":   [],
        "improvements": [],
    }

    # Compute duration in seconds
    duration = None
    started = session.get("started_at", "")
    ended = session.get("ended_at", "")
    if started and ended:
        s = datetime.fromisoformat(started.replace("Z", ""))
        e = datetime.fromisoformat(ended.replace("Z", ""))
        duration = int((e - s).total_seconds())

    return {
        "sessionId":    session_id,
        "userName":     session["user_name"],
        "type":         session["type"],
        "interviewer":  session["interviewer"],
        "totalTurns":   session.get("current_turn", len(turns)),
        "duration":     duration,
        "scores": {
            "confidence": scores.get("confidence", 60),
            "clarity":    scores.get("clarity", 60),
            "structure":  scores.get("structure", 60),
            "overall":    scores.get("overall", 60),
        },
        "highlights":   scores.get("highlights", []),
        "improvements": scores.get("improvements", []),
        "transcript":   transcript,
    }

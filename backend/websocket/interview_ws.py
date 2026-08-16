import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from services.polly_client import stream_polly_audio
from services.groq_client import score_turn, stream_turn_response
from services.supabase_client import get_session, insert_turn, update_session

logger = logging.getLogger(__name__)
router = APIRouter()


@router.websocket("/ws/session/{session_id}")
async def interview_ws(websocket: WebSocket, session_id: str):
    """WebSocket endpoint that drives the real-time interview loop.

    Message protocol (client → server):
        {"type": "HEARTBEAT"}
        {"type": "USER_TURN", "text": "...", "struggling": bool}
        {"type": "SESSION_END"}

    Message protocol (server → client):
        {"type": "CONNECTED", "sessionId", "turn", "maxTurns"}
        {"type": "HEARTBEAT_ACK"}
        {"type": "AI_TEXT_CHUNK", "text": "token"}
        {"type": "AI_TEXT_DONE", "fullText": "..."}
        {"type": "TURN_SCORE", "confidence", "clarity", "pacing"}
        {"type": "SESSION_STATE", "turn": n, "maxTurns": n}
        {"type": "SESSION_DONE", "sessionId": "..."}
        Binary frames: complete MP3 audio blob (single message)
    """
    await websocket.accept()

    # ── Load + validate session ──────────────────────────────────────────────
    session = get_session(session_id)
    if not session:
        await websocket.close(code=4004, reason="Session not found")
        return

    expires_raw = session.get("expires_at")
    if expires_raw:
        expires_iso = str(expires_raw).replace("Z", "+00:00")
        expires_dt = datetime.fromisoformat(expires_iso)
        if expires_dt.tzinfo is None:
            expires_dt = expires_dt.replace(tzinfo=timezone.utc)
        else:
            expires_dt = expires_dt.astimezone(timezone.utc)

        if expires_dt < datetime.now(timezone.utc):
            await websocket.close(code=4004, reason="Session expired")
            return

    # ── Confirm connection ───────────────────────────────────────────────────
    await websocket.send_json(
        {
            "type": "CONNECTED",
            "sessionId": session_id,
            "turn": session.get("current_turn", 0),
            "maxTurns": session.get("max_turns"),
        }
    )

    # Send the opening interviewer prompt through the same text + Polly path
    # used for later turns so the client hears the configured AWS voice.
    history = session.get("history", [])
    first_question = ""
    for item in reversed(history):
        if item.get("role") == "assistant":
            first_question = item.get("content", "").strip()
            break

    if first_question:
        await websocket.send_json({"type": "AI_TEXT_CHUNK", "text": first_question})
        await websocket.send_json({"type": "AI_TEXT_DONE", "fullText": first_question})
        sent_audio = await stream_polly_audio(first_question, websocket)
        if not sent_audio:
            await websocket.send_json(
                {
                    "type": "ERROR",
                    "message": "TTS unavailable for opening prompt",
                }
            )

    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)

            # ── Heartbeat — refreshes session expiry by 30 min ───────────────
            if msg["type"] == "HEARTBEAT":
                new_expiry = (datetime.utcnow() + timedelta(minutes=30)).isoformat()
                update_session(session_id, {"expires_at": new_expiry})
                await websocket.send_json({"type": "HEARTBEAT_ACK"})
                continue

            # ── Client-initiated end ─────────────────────────────────────────
            if msg["type"] == "SESSION_END":
                update_session(
                    session_id,
                    {"status": "completed", "ended_at": datetime.utcnow().isoformat()},
                )
                await websocket.send_json(
                    {"type": "SESSION_DONE", "sessionId": session_id}
                )
                break

            # ── Student answer turn ──────────────────────────────────────────
            if msg["type"] == "USER_TURN":
                answer_text = msg.get("text", "").strip()
                struggling = bool(msg.get("struggling", False))

                # Re-fetch session to get latest history + turn counter
                session = get_session(session_id)
                history = session.get("history", [])
                turn_num = session.get("current_turn", 0) + 1
                wrap_at = session.get("wrap_at", 10)

                # Find the last question asked (last assistant message in history)
                last_question = ""
                for m in reversed(history):
                    if m["role"] == "assistant":
                        last_question = m["content"]
                        break

                # Build user content (inject struggle flag if needed)
                user_content = answer_text
                if struggling:
                    user_content = (
                        "[STUDENT IS STRUGGLING — encourage warmly first, "
                        "then re-ask simply.]\n\n" + answer_text
                    )

                # Inject wrap-up instruction into system message when near limit
                system_override = ""
                if turn_num >= wrap_at:
                    system_override = (
                        "\n\n[WRAP UP NOW: Ask one final short question "
                        "then end warmly with the student's name.]"
                    )

                # Build messages for Groq
                messages = list(history)
                if system_override and messages:
                    messages[0] = {
                        "role": "system",
                        "content": messages[0]["content"] + system_override,
                    }
                messages.append({"role": "user", "content": user_content})

                # ── Stream Groq tokens to client for real-time text ──────────
                full_response = ""
                stream = stream_turn_response(messages)

                for chunk in stream:
                    token = chunk.choices[0].delta.content or ""
                    if not token:
                        continue
                    full_response += token
                    await websocket.send_json({"type": "AI_TEXT_CHUNK", "text": token})

                await websocket.send_json(
                    {"type": "AI_TEXT_DONE", "fullText": full_response}
                )

                # ── Generate full TTS audio blob and send once ───────────────
                try:
                    sent_audio = await stream_polly_audio(full_response, websocket)
                    if not sent_audio:
                        await websocket.send_json(
                            {
                                "type": "ERROR",
                                "message": "TTS unavailable for this response",
                            }
                        )
                except Exception as tts_err:
                    logger.warning("TTS synthesis failed: %s", tts_err)
                    # Tell client to abandon waiting for audio blob and use fallback
                    await websocket.send_json({
                        "type": "ERROR", 
                        "message": f"TTS Failed: {str(tts_err)}"
                    })

                # ── Persist updated history + turn counter ───────────────────
                new_history = list(history)
                new_history.append({"role": "user", "content": answer_text})
                new_history.append({"role": "assistant", "content": full_response})

                update_session(
                    session_id,
                    {"history": new_history, "current_turn": turn_num},
                )

                # ── Score turn: fire-and-forget (doesn't block audio/text) ───
                _q = last_question
                _a = answer_text
                _t = turn_num
                _s = struggling

                async def do_score(
                    question=_q,
                    answer=_a,
                    t_num=_t,
                    is_struggling=_s,
                ) -> None:
                    """Background task: score answer, persist turn row, notify client."""
                    scores = score_turn(question, answer)
                    insert_turn(
                        session_id,
                        {
                            "turn_number":       t_num,
                            "user_text":         answer,
                            "assistant_text":    question,
                            "confidence_score":  scores.get("confidence", 50),
                            "clarity_score":     scores.get("clarity", 50),
                            "relevance_score":   scores.get("relevance", scores.get("structure", 50)),
                        },
                    )
                    try:
                        await websocket.send_json(
                            {
                                "type":       "TURN_SCORE",
                                "confidence": scores.get("confidence", 50),
                                "clarity":    scores.get("clarity", 50),
                                "pacing":     "good",
                            }
                        )
                    except Exception:
                        pass  # client may have disconnected

                asyncio.create_task(do_score())

                await websocket.send_json(
                    {
                        "type":     "SESSION_STATE",
                        "turn":     turn_num,
                        "maxTurns": session.get("max_turns"),
                    }
                )

                # ── Wrap condition ───────────────────────────────────────────
                if turn_num >= wrap_at:
                    update_session(
                        session_id,
                        {
                            "status":   "completed",
                            "ended_at": datetime.utcnow().isoformat(),
                        },
                    )
                    await websocket.send_json(
                        {"type": "SESSION_DONE", "sessionId": session_id}
                    )
                    break

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"type": "ERROR", "message": str(exc)})
        except Exception:
            pass

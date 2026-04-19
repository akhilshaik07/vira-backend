import asyncio
import json
from datetime import datetime, timedelta

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from services.elevenlabs_client import stream_tts
from services.groq_client import score_turn, stream_turn_response
from services.supabase_client import get_session, insert_turn, update_session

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
        Binary frames: raw MP3 audio bytes
    """
    await websocket.accept()

    # ── Load + validate session ──────────────────────────────────────────────
    session = get_session(session_id)
    if not session:
        await websocket.close(code=4004, reason="Session not found")
        return

    expires_raw = session.get("expires_at")
    if expires_raw:
        expires_dt = datetime.fromisoformat(expires_raw.replace("Z", ""))
        if expires_dt < datetime.utcnow():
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

                # ── Stream Groq tokens + ElevenLabs audio ────────────────────
                full_response = ""
                sentence_buf = ""
                stream = stream_turn_response(messages)

                async def flush_tts(text: str) -> None:
                    """Fire TTS for a sentence chunk and forward binary frames."""
                    async for audio_chunk in stream_tts(text):
                        await websocket.send_bytes(audio_chunk)

                for chunk in stream:
                    token = chunk.choices[0].delta.content or ""
                    if not token:
                        continue
                    full_response += token
                    sentence_buf += token

                    await websocket.send_json({"type": "AI_TEXT_CHUNK", "text": token})

                    # Sentence boundary → flush to TTS immediately
                    if any(c in token for c in ".!?,") and len(sentence_buf.strip()) > 20:
                        await flush_tts(sentence_buf.strip())
                        sentence_buf = ""

                # Flush any remaining text
                if sentence_buf.strip():
                    await flush_tts(sentence_buf.strip())

                await websocket.send_json(
                    {"type": "AI_TEXT_DONE", "fullText": full_response}
                )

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
                            "question":          question,
                            "answer_text":       answer,
                            "confidence_score":  scores.get("confidence", 50),
                            "clarity_score":     scores.get("clarity", 50),
                            "structure_score":   scores.get("structure", 50),
                            "struggling":        is_struggling,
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

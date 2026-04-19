# VIRA Backend (FastAPI + WebSocket)

## Endpoints
- `POST /api/interview/start` -> returns `sessionId`, `firstQuestion`, `wrapAt`
- `POST /api/interview/upload-resume` -> returns `fileId`, `extractedText`
- `WS /ws/session/{sessionId}` -> live turn loop (AI text chunks + binary audio)
- `GET /api/interview/report/{sessionId}` -> returns scores + transcript

## Setup
1. Create tables using `backend/supabase/schema.sql` in Supabase SQL Editor.
2. Create `backend/.env` from `backend/.env.example`.
3. Install dependencies and run.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## WebSocket message contract
Client to server:
- `{ "type": "PING" }`
- `{ "type": "USER_TURN", "text": "..." }`

Server to client (text frames):
- `{ "type": "SESSION_READY", ... }`
- `{ "type": "AI_TEXT_CHUNK", "text": "..." }`
- `{ "type": "AI_TURN_DONE" }`
- `{ "type": "TURN_SCORE", "turnIndex": 1, "scores": { ... } }`
- `{ "type": "SESSION_DONE" }`
- `{ "type": "ERROR", "message": "..." }`

Server to client (binary frames):
- ElevenLabs audio stream chunks

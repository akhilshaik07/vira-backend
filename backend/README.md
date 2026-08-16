# VIRA Backend (FastAPI + WebSocket)

## Endpoints
- `POST /api/interview/upload-resume` -> returns `fileId`, `extractedText`
- `POST /api/interview/start` -> requires `interviewType`, `candidateName`, `resumeText`; returns `sessionId`, `firstQuestion`, `wrapAt`
- `WS /ws/session/{sessionId}` -> live turn loop (AI text chunks + binary audio)
- `GET /api/interview/report/{sessionId}` -> returns scores + transcript

## Required Call Flow (Personalized)
1. Upload resume first:
	- `POST /api/interview/upload-resume` with PDF form field `resume` (or `file`)
	- Use `extractedText` from response
2. Start interview with resume context:
	- `POST /api/interview/start` with JSON:
	  - `interviewType`
	  - `candidateName`
	  - `resumeText` (required; send from upload response)
3. Connect WebSocket:
	- `WS /ws/session/{sessionId}`
4. Fetch report after completion:
	- `GET /api/interview/report/{sessionId}`

## Setup
1. Create tables using `backend/supabase/schema.sql` in Supabase SQL Editor.
2. Create `backend/.env` from `backend/.env.example`.
3. Install dependencies and run.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## WebSocket message contract
Client to server:
- `{ "type": "PING" }`
- `{ "type": "USER_TURN", "text": "..." }`

Server to client (text frames):
- `{ "type": "CONNECTED", ... }`
- `{ "type": "AI_TEXT_CHUNK", "text": "..." }`
- `{ "type": "AI_TEXT_DONE", "fullText": "..." }`
- `{ "type": "TURN_SCORE", "confidence": 72, "clarity": 80, "pacing": "good" }`
- `{ "type": "SESSION_STATE", "turn": 2, "maxTurns": 10 }`
- `{ "type": "SESSION_DONE" }`
- `{ "type": "ERROR", "message": "..." }`

Server to client (binary frames):
- Complete AWS Polly MP3 audio blob for the current AI turn

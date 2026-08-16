from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routers import resume, session
from websocket.interview_ws import router as ws_router

app = FastAPI(title="VIRA Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── REST routes ──────────────────────────────────────────────────────────────
app.include_router(resume.router, prefix="/api/interview")
app.include_router(session.router, prefix="/api/interview")

# ── WebSocket route ──────────────────────────────────────────────────────────
app.include_router(ws_router)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "polly_configured": bool(settings.aws_access_key_id),
        "polly_voice": settings.polly_voice_id,
    }

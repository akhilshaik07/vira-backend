from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class StartSessionRequest(BaseModel):
    type: str
    interviewer: str
    userName: str
    resumeFileId: str


class StartSessionResponse(BaseModel):
    sessionId: str
    firstQuestion: str
    interviewerName: str
    interviewerColor: str
    type: str
    maxTurns: int
    wrapAt: int
    expiresAt: datetime


class TurnScore(BaseModel):
    confidence: int
    clarity: int
    structure: int


class TranscriptTurn(BaseModel):
    turn: int
    question: str
    answer: Optional[str]
    score: Optional[int]


class ReportResponse(BaseModel):
    sessionId: str
    userName: str
    type: str
    interviewer: str
    totalTurns: int
    duration: Optional[int]
    scores: dict
    highlights: List[str]
    improvements: List[str]
    transcript: List[TranscriptTurn]


class WSUserTurn(BaseModel):
    type: str
    text: Optional[str] = ""
    struggling: Optional[bool] = False
    reason: Optional[str] = None

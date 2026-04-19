from pydantic import BaseModel


class StartInterviewRequest(BaseModel):
    interviewType: str
    candidateName: str | None = None


class StartInterviewResponse(BaseModel):
    sessionId: str
    firstQuestion: str
    wrapAt: int


class UploadResumeResponse(BaseModel):
    fileId: str
    extractedText: str


class ReportResponse(BaseModel):
    sessionId: str
    scores: dict
    transcript: list[dict]

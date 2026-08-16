from pydantic import BaseModel, Field

try:
    from pydantic import AliasChoices
except ImportError:  # pragma: no cover
    AliasChoices = None


class StartInterviewRequest(BaseModel):
    if AliasChoices:
        interviewType: str = Field(validation_alias=AliasChoices('interviewType', 'type'))
        candidateName: str | None = Field(default=None, validation_alias=AliasChoices('candidateName', 'userName'))
        resumeText: str = Field(validation_alias=AliasChoices('resumeText', 'resume_text'))
    else:
        interviewType: str
        candidateName: str | None = None
        resumeText: str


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

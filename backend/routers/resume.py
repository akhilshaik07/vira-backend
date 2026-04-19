import os

from fastapi import APIRouter, File, HTTPException, UploadFile

from services.groq_client import extract_resume_json
from services.pdf_parser import extract_text_from_pdf
from services.supabase_client import insert_resume, upload_resume_file

router = APIRouter()

MAX_SIZE = 5 * 1024 * 1024  # 5 MB


@router.post("/upload-resume")
async def upload_resume(resume: UploadFile = File(...)):
    """Accept a PDF resume, parse it, extract structured data via Groq, and persist to Supabase.

    Returns:
        fileId, fileName, parsedPreview (name, first 5 skills, project count).
    """
    # 1. Validate content type
    if resume.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    # 2. Read file bytes
    file_bytes = await resume.read()

    # 3. Validate size
    if len(file_bytes) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Max 5 MB.")

    # 4. Extract raw text
    try:
        raw_text = extract_text_from_pdf(file_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    # 5. Upload to Supabase Storage
    storage_path = upload_resume_file(file_bytes, resume.filename)

    # 6. Extract structured JSON via Groq (graceful fallback)
    try:
        parsed = extract_resume_json(raw_text)
    except Exception:
        parsed = {
            "name": "",
            "skills": [],
            "projects": [],
            "education": "",
            "experience": [],
            "summary": "",
        }

    # 7. Persist resume row to DB
    file_id = insert_resume(
        file_name=resume.filename,
        storage_path=storage_path,
        extracted_text=raw_text,
        parsed_json=parsed,
    )

    return {
        "fileId": file_id,
        "fileName": resume.filename,
        "parsedPreview": {
            "name": parsed.get("name", ""),
            "skills": parsed.get("skills", [])[:5],
            "projectCount": len(parsed.get("projects", [])),
        },
    }

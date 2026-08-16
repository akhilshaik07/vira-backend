import uuid

from postgrest.exceptions import APIError
from supabase import Client, create_client

from config import settings


sb: Client = create_client(
    settings.supabase_url,
    settings.supabase_service_role_key,
)


def upload_resume_file(file_bytes: bytes, original_name: str) -> str:
    """Upload to Storage, return storage path."""
    path = f"{uuid.uuid4()}.pdf"
    sb.storage.from_("resumes").upload(
        path,
        file_bytes,
        file_options={"content-type": "application/pdf"},
    )
    return path


def insert_resume(
    file_name: str,
    storage_path: str,
    extracted_text: str,
    parsed_json: dict,
) -> str:
    """Insert resume_files row, return id."""
    res = sb.table("resume_files").insert(
        {
            "file_name": file_name,
            "storage_path": storage_path,
            "extracted_text": extracted_text,
            "parsed_json": parsed_json,
        }
    ).execute()
    return res.data[0]["id"]


def get_resume(file_id: str) -> dict:
    try:
        # Avoid querying Postgres with an invalid UUID literal.
        uuid.UUID(file_id)
    except (ValueError, TypeError):
        return None

    try:
        res = sb.table("resume_files").select("*").eq("id", file_id).single().execute()
        return res.data
    except APIError:
        return None


def insert_session(data: dict) -> str:
    """Insert interviews row, return id."""
    res = sb.table("interviews").insert(data).execute()
    return res.data[0]["id"]


def get_session(session_id: str) -> dict:
    res = sb.table("interviews").select("*").eq("id", session_id).single().execute()
    return res.data


def update_session(session_id: str, updates: dict):
    sb.table("interviews").update(updates).eq("id", session_id).execute()


def insert_turn(session_id: str, turn_data: dict):
    sb.table("interview_turns").insert({"session_id": session_id, **turn_data}).execute()


def get_turns(session_id: str) -> list:
    res = (
        sb.table("interview_turns")
        .select("*")
        .eq("session_id", session_id)
        .order("turn_number")
        .execute()
    )
    return res.data

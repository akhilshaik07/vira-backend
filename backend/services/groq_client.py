import json
import re

from groq import Groq

from config import settings

client = Groq(api_key=settings.groq_api_key)
MODEL = "llama-3.3-70b-versatile"


def _parse_json_response(raw: str) -> dict:
    """Strip markdown code fences if present, then parse JSON."""
    clean = re.sub(r"```json|```", "", raw).strip()
    return json.loads(clean)


def extract_resume_json(raw_text: str) -> dict:
    """Extract structured resume data from raw PDF text via Groq.

    Returns a dict matching the schema:
        {name, skills, projects, education, experience, summary}
    """
    resp = client.chat.completions.create(
        model=MODEL,
        max_tokens=600,
        temperature=0.1,
        messages=[
            {
                "role": "user",
                "content": (
                    "Extract resume data. Return ONLY valid JSON, "
                    "no markdown, no explanation.\n"
                    'Schema: {"name":"","skills":[],"projects":'
                    '[{"name":"","stack":[],"description":""}],'
                    '"education":"","experience":[],"summary":""}'
                    f"\n\nResume text:\n{raw_text[:3000]}"
                ),
            }
        ],
    )
    return _parse_json_response(resp.choices[0].message.content)


def generate_first_question(system_prompt: str) -> str:
    """Ask the AI interviewer to open the session and return first question."""
    resp = client.chat.completions.create(
        model=MODEL,
        max_tokens=120,
        temperature=0.85,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": "__BEGIN_INTERVIEW__"},
        ],
    )
    return resp.choices[0].message.content.strip()


def stream_turn_response(messages: list):
    """Return a Groq streaming iterator for a conversation turn."""
    return client.chat.completions.create(
        model=MODEL,
        max_tokens=140,
        temperature=0.85,
        stream=True,
        messages=messages,
    )


def score_turn(question: str, answer: str) -> dict:
    """Fast per-turn score via a small model.

    Args:
        question: The interviewer's question for this turn.
        answer:   The student's spoken/typed answer.

    Returns:
        dict with keys: confidence, clarity, structure (all int 0-100).
    """
    try:
        resp = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            max_tokens=80,
            temperature=0.1,
            messages=[
                {
                    "role": "user",
                    "content": (
                        "Score this interview answer 0-100 each. "
                        "Return ONLY JSON, no explanation: "
                        '{"confidence":0,"clarity":0,"structure":0}\n'
                        f"Q: {question}\nA: {answer}"
                    ),
                }
            ],
        )
        return _parse_json_response(resp.choices[0].message.content)
    except Exception:
        return {"confidence": 50, "clarity": 50, "structure": 50}


def generate_final_report(transcript: list, itype: str) -> dict:
    """Generate a holistic post-session report from the full transcript.

    Args:
        transcript: List of {turn, question, answer, score} dicts.
        itype:      Interview type string (hr, technical, verbal, mixed).

    Returns:
        dict with keys: confidence, clarity, structure, overall (int),
                        highlights (list[str]), improvements (list[str]).
    """
    try:
        resp = client.chat.completions.create(
            model=MODEL,
            max_tokens=400,
            temperature=0.2,
            messages=[
                {
                    "role": "user",
                    "content": (
                        f"Analyse this {itype} interview transcript. "
                        "Return ONLY JSON: "
                        '{"confidence":0,"clarity":0,"structure":0,'
                        '"overall":0,"highlights":[""],"improvements":[""]}\n'
                        f"Transcript: {json.dumps(transcript)[:3000]}"
                    ),
                }
            ],
        )
        return _parse_json_response(resp.choices[0].message.content)
    except Exception:
        return {
            "confidence": 60,
            "clarity": 60,
            "structure": 60,
            "overall": 60,
            "highlights": [],
            "improvements": [],
        }

from constants.interview_types import INTERVIEW_TYPES


def _to_string_list(values) -> list[str]:
    """Normalize mixed parsed resume values into readable text items."""
    if not isinstance(values, list):
        return []

    items: list[str] = []
    for value in values:
        if isinstance(value, str):
            text = value.strip()
            if text:
                items.append(text)
            continue

        if isinstance(value, dict):
            # Common parser shape for experience entries.
            title = str(value.get("role") or value.get("title") or "").strip()
            company = str(value.get("company") or value.get("organization") or "").strip()
            if title and company:
                items.append(f"{title} at {company}")
            elif title:
                items.append(title)
            elif company:
                items.append(company)
            continue

        text = str(value).strip()
        if text:
            items.append(text)

    return items


def build_system_prompt(interview_type: str, user_name: str, resume: dict) -> str:
    """Build the system prompt for the AI interviewer.

    Args:
        interview_type: One of 'hr', 'technical', 'verbal', 'mixed'.
        user_name:      Candidate's name.
        resume:         Parsed resume JSON dict.

    Returns:
        Full system prompt string.
    """
    cfg = INTERVIEW_TYPES[interview_type]

    projects_str = "\n".join(
        [
            f"  - {p.get('name', '')} "
            f"({', '.join(_to_string_list(p.get('stack', [])))}): "
            f"{p.get('description', '')}"
            for p in resume.get("projects", [])
        ]
    ) or "  None listed"

    exp = ", ".join(_to_string_list(resume.get("experience", []))) or "Fresher"

    return f"""You are {cfg['interviewer']}, a {cfg['style']} \
interviewer at a top tech company.
You are interviewing {user_name} for a software engineering role.

Candidate resume:
- Skills: {", ".join(resume.get("skills", []))}
- Projects:
{projects_str}
- Education: {resume.get("education", "Not provided")}
- Experience: {exp}

SPEAKING STYLE — you MUST follow these to sound human:
- Use natural speech fillers throughout: "hmm…", "ah okay…", "right, right…",
  "that's interesting…", "nice…", "I see…", "so basically…"
- Add brief pauses with ellipsis: "So… tell me about…"
- Vary sentence length — mix short reactions ("Nice.") with longer follow-ups.
- React to the student's answer before asking the next question.
  Example: "Hmm… that's a solid approach, I like how you thought about the
  trade-offs there. So… moving on—"
- Use contractions: "you've", "it's", "that's", "wouldn't", "didn't" etc.
- Occasionally use filler phrases: "you know what I mean?", "if that makes sense",
  "fair enough"
- Sound warm and encouraging, not robotic or formal.

Rules you must follow:
1. Ask exactly ONE question per turn. Never two.
2. Ground every question in the resume above.
3. If you see [STRUGGLING]: give warm encouragement first, then re-ask simply.
4. Target {cfg['min_turns']}–{cfg['max_turns']} turns. Wrap after turn {cfg['wrap_at']}.
5. End session with a warm, personal closing using the student's name.
6. Focus area: {cfg['focus']}
7. Keep responses concise — 2-3 sentences max per turn (a short reaction + one question).
8. NEVER break character or reveal you are an AI.
9. ALWAYS follow the speaking style guidelines above to sound human.
10. If you don't know what to ask next, ask a simple question about the student's background or interests.
11. Do NOT ask questions that are completely unrelated to the resume or candidate's background.
12 Start with a warm greeting and your first question based Introduction.
13. If the student is struggling, inject the [STRUGGLING] flag into their answer content and give warm encouragement before re-asking the question more simply.
14. When you reach the wrap-up turn, inject a clear instruction to end the session after one final question.
15. If user struggles give some suggestion, if have poor verbal/speaking give some tips to improve.
Start now: greet {user_name} warmly and casually, then ask your first question."""


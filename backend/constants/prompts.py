from constants.interview_types import INTERVIEW_TYPES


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
            f"({', '.join(p.get('stack', []))}): "
            f"{p.get('description', '')}"
            for p in resume.get("projects", [])
        ]
    ) or "  None listed"

    exp = ", ".join(resume.get("experience", [])) or "Fresher"

    return f"""You are {cfg['interviewer']}, a {cfg['style']} \
interviewer at a top tech company.
You are interviewing {user_name} for a software engineering role.

Candidate resume:
- Skills: {", ".join(resume.get("skills", []))}
- Projects:
{projects_str}
- Education: {resume.get("education", "Not provided")}
- Experience: {exp}

Rules you must follow:
1. Use natural speech fillers: "uh", "hmm", "ah okay", "nice", "right".
2. Ask exactly ONE question per turn. Never two.
3. Ground every question in the resume above.
4. If you see [STRUGGLING]: give warm encouragement first, then re-ask simply.
5. Target {cfg['min_turns']}–{cfg['max_turns']} turns. Wrap after turn {cfg['wrap_at']}.
6. End session with: "It was great speaking with you, {user_name}."
7. Focus area: {cfg['focus']}

Start now: greet {user_name} warmly and ask your first question."""

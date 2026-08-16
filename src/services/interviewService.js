const API_BASE = import.meta.env.VITE_INTERVIEW_API_BASE || 'http://localhost:8000'
const DEV_STUB  = import.meta.env.VITE_USE_STUB !== 'false' // default: stub ON until backend is ready

const DEMO_FIRST_QS = {
  hr:        "Great to meet you! Tell me about a recent project you're proud of.",
  technical: "Walk me through your approach to designing a scalable REST API.",
  verbal:    "Introduce yourself in 90 seconds — past, present, and future.",
  mixed:     "Let's start broad — tell me about your background and current role.",
}
const WRAP_AT = { hr: 10, technical: 14, verbal: 8, mixed: 12 }

export async function startInterview(payload) {
  if (DEV_STUB) {
    await new Promise(r => setTimeout(r, 550))
    return {
      sessionId:     `sess_${Date.now()}`,
      firstQuestion: DEMO_FIRST_QS[payload.type] ?? DEMO_FIRST_QS.hr,
      wrapAt:        WRAP_AT[payload.type] ?? 10,
    }
  }
  const requestBody = {
    type: payload.type ?? payload.interviewType,
    interviewer: payload.interviewer,
    userName: payload.userName ?? payload.candidateName,
    resumeFileId: payload.resumeFileId,
  }
  const res = await fetch(`${API_BASE}/api/interview/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  })
  if (!res.ok) throw new Error(`Failed to start interview: ${res.status}`)
  return res.json()
}

export async function uploadResume({ file }) {
  if (DEV_STUB) {
    await new Promise(r => setTimeout(r, 350))
    console.log(`[stub] uploadResume file=${file?.name}`)
    return {
      fileId: `file_${Date.now()}`,
      fileName: file?.name ?? 'resume.pdf',
      extractedText: 'Stub resume summary: 3 years of full-stack development, React, FastAPI, and cloud deployment experience.',
    }
  }
  const form = new FormData()
  form.append('resume', file)
  const res = await fetch(`${API_BASE}/api/interview/upload-resume`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(`Failed to upload resume: ${res.status}`)
  return res.json()
}

export async function getInterviewReport(sessionId) {
  if (DEV_STUB) {
    await new Promise(r => setTimeout(r, 600))
    return {
      sessionId, totalTurns: 8, duration: 420,
      scores: { confidence: 78, clarity: 85, structure: 71, overall: 78 },
      highlights: ['Strong storytelling', 'Good use of STAR format'],
      improvements: ['Reduce filler words', 'Speak slightly slower'],
      transcript: [],
    }
  }
  const res = await fetch(`${API_BASE}/api/interview/report/${sessionId}`)
  if (!res.ok) throw new Error(`Failed to fetch report: ${res.status}`)
  return res.json()
}

export function createInterviewSocket(sessionId) {
  if (DEV_STUB) {
    // Mock socket — no real connection; swap for real WebSocket when backend is live
    console.log(`[stub] createInterviewSocket session=${sessionId}`)
    return {
      readyState: 3, // CLOSED
      onopen: null, onclose: null, onerror: null, onmessage: null,
      send: (d) => console.log('[stub] ws.send', d),
      close: () => {},
    }
  }
  const wsBase = API_BASE.replace(/^http/i, 'ws')
  return new WebSocket(`${wsBase}/ws/session/${sessionId}`)
}

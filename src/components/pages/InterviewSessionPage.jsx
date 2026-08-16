import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic, MicOff, Pause, Play, PhoneOff, FileText, X,
  ChevronDown, ChevronUp, BarChart3,
} from 'lucide-react'

import { Terminal, TypingAnimation, AnimatedSpan } from '@/components/ui/terminal'

// ─── Per-type visual config ────────────────────────────────────────────────
const TYPE_CFG = {
  hr: {
    color:   '#8B5CF6', light: '#C4B5FD',
    orb1:    'rgba(139,92,246,0.16)',     orb2: 'rgba(6,182,212,0.07)',
    label:   'HR Interviewer · VIRA',
  },
  technical: {
    color:   '#3B82F6', light: '#93C5FD',
    orb1:    'rgba(59,130,246,0.16)',     orb2: 'rgba(139,92,246,0.07)',
    label:   'Technical Interviewer · VIRA',
  },
  verbal: {
    color:   '#14B8A6', light: '#5EEAD4',
    orb1:    'rgba(20,184,166,0.16)',     orb2: 'rgba(6,182,212,0.07)',
    label:   'Communication Coach · VIRA',
  },
  mixed: {
    color:   '#F59E0B', light: '#FCD34D',
    orb1:    'rgba(245,158,11,0.16)',     orb2: 'rgba(239,68,68,0.06)',
    label:   'Mixed Interviewer · VIRA',
  },
}

// ─── Demo question bank (used until backend is live) ──────────────────────
const DEMO_QS = {
  hr: [
    "Great to meet you! Tell me about a recent project you're proud of and why.",
    "How do you typically handle disagreements with a team member?",
    "Describe a time when you had to adapt quickly to a major change at work.",
    "What motivates you most about the kind of work you do day-to-day?",
    "Walk me through your proudest professional achievement so far.",
  ],
  technical: [
    "Walk me through your approach to designing a scalable REST API from scratch.",
    "How would you diagnose performance bottlenecks in a production system?",
    "Explain the trade-offs between SQL and NoSQL in a high-traffic scenario.",
    "How do you ensure code quality and maintainability on a fast-moving team?",
    "Describe your debugging process when a bug is hard to reproduce.",
  ],
  verbal: [
    "Introduce yourself in 90 seconds — structure it as past, present, and future.",
    "How do you ensure your ideas land clearly in a meeting or presentation?",
    "Describe a time you explained something complex to a non-technical audience.",
    "How would you structure a strong story about a past challenge?",
    "What's your strategy for staying clear under pressure or nervousness?",
  ],
  mixed: [
    "Let's start broad — tell me about your background and what brought you here.",
    "Walk me through the hardest technical problem you've debugged recently.",
    "Describe the most collaborative project you've been part of.",
    "How do you balance speed and code quality when a deadline is tight?",
    "What's one technical decision you're proud of — and the trade-offs you weighed?",
  ],
}

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`

// ══════════════════════════════════════════════════════════════════════════
// 1. Ambient Background — pure CSS, zero JS, zero canvas
// ══════════════════════════════════════════════════════════════════════════
const AmbientBg = ({ orb1, orb2 }) => (
  <div
    aria-hidden
    style={{
      position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden',
      background: '#09090f', pointerEvents: 'none',
    }}
  >
    {/* Orb A — top-left, type-colored */}
    <div style={{
      position: 'absolute', width: 720, height: 720, borderRadius: '50%',
      background: `radial-gradient(circle at center, ${orb1} 0%, transparent 68%)`,
      filter: 'blur(80px)',
      top: -180, left: -160,
      animation: 'sorbA 18s ease-in-out infinite',
    }}/>
    {/* Orb B — bottom-right, contrasting */}
    <div style={{
      position: 'absolute', width: 580, height: 580, borderRadius: '50%',
      background: `radial-gradient(circle at center, ${orb2} 0%, transparent 68%)`,
      filter: 'blur(80px)',
      bottom: -100, right: -120,
      animation: 'sorbB 23s ease-in-out infinite',
    }}/>
    {/* Subtle grid */}
    <div style={{
      position: 'absolute', inset: 0, opacity: 0.022,
      backgroundImage: 'linear-gradient(rgba(255,255,255,.8) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.8) 1px,transparent 1px)',
      backgroundSize: '58px 58px',
    }}/>
    <style>{`
      @keyframes sorbA {
        0%,100% { transform:translate(0,0) scale(1); }
        33%      { transform:translate(32px,-24px) scale(1.05); }
        66%      { transform:translate(-16px,18px) scale(0.97); }
      }
      @keyframes sorbB {
        0%,100% { transform:translate(0,0) scale(1); }
        40%      { transform:translate(-26px,22px) scale(1.07); }
        72%      { transform:translate(20px,-14px) scale(0.95); }
      }
      @keyframes pRing1 {
        0%,100% { transform:scale(1);    opacity:.55; }
        50%      { transform:scale(1.18); opacity:.12; }
      }
      @keyframes pRing2 {
        0%,100% { transform:scale(1);    opacity:.30; }
        50%      { transform:scale(1.34); opacity:.05; }
      }
      @keyframes dotBlk {
        0%,100% { opacity:1; }
        50%      { opacity:.15; }
      }
      @keyframes cursorBlk {
        0%,100% { opacity:1; }
        50%      { opacity:0; }
      }
    `}</style>
  </div>
)

// ══════════════════════════════════════════════════════════════════════════
// 2. Pulse Rings (around avatar)
// ══════════════════════════════════════════════════════════════════════════
const PulseRings = ({ color, active }) => (
  <>
    <div style={{
      position:'absolute', inset:-10, borderRadius:'50%',
      border:`2px solid ${color}`,
      animation: active ? 'pRing1 2s ease-in-out infinite' : 'none',
      opacity: active ? .55 : 0,
      transition: 'opacity .5s',
    }}/>
    <div style={{
      position:'absolute', inset:-24, borderRadius:'50%',
      border:`1.5px solid ${color}`,
      animation: active ? 'pRing2 2s ease-in-out infinite .45s' : 'none',
      opacity: active ? .28 : 0,
      transition: 'opacity .5s',
    }}/>
  </>
)

// ══════════════════════════════════════════════════════════════════════════
// 3. Waveform — 36 bars driven by Web Audio AnalyserNode (real amplitude)
// ══════════════════════════════════════════════════════════════════════════
const Waveform = ({ heights, state }) => {
  const AI_CLR  = '#7F77DD'
  const MIC_CLR = '#5DCAA5'
  const color = state === 'listening' ? MIC_CLR : AI_CLR

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:3, height:80 }}>
      {heights.map((h, i) => (
        <div
          key={i}
          style={{
            width: 3.5,
            height: Math.max(4, h),
            borderRadius: 6,
            background: color,
            boxShadow: `0 0 5px ${color}55`,
            transition: 'height .048s linear, background .4s ease',
            opacity: .88,
          }}
        />
      ))}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 4. Status Pill
// ══════════════════════════════════════════════════════════════════════════
const STATUS = {
  speaking:  { label:'Speaking',   dot:'#22C55E', blink:true  },
  listening: { label:'Listening',  dot:'#22C55E', blink:false },
  thinking:  { label:'Thinking…',  dot:'#F59E0B', blink:true  },
  ending:    { label:'Wrapping up…',dot:'#F59E0B', blink:true },
}
const StatusPill = ({ s }) => {
  const c = STATUS[s] || STATUS.speaking
  return (
    <div style={{
      display:'inline-flex', alignItems:'center', gap:7,
      padding:'5px 14px', borderRadius:99,
      background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.1)',
      backdropFilter:'blur(8px)',
    }}>
      <span style={{
        width:7, height:7, borderRadius:'50%',
        background:c.dot, boxShadow:`0 0 8px ${c.dot}`,
        animation: c.blink ? 'dotBlk 1.2s ease-in-out infinite' : 'none',
      }}/>
      <span style={{ fontSize:12, fontWeight:600, color:'rgba(255,255,255,.8)', letterSpacing:'.04em' }}>
        {c.label}
      </span>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 4. Live Transcript — frosted-glass, token streaming, last 2 turns
// ══════════════════════════════════════════════════════════════════════════
const TxEntry = ({ entry, aiName, userName, faded }) => {
  const isAI     = entry.speaker === 'ai'
  const label    = isAI ? aiName : userName
  const labelClr = isAI ? 'rgba(127,119,221,.8)' : 'rgba(93,202,165,.8)'
  return (
    <div style={{ marginBottom: 10 }}>
      <span style={{
        display:'block', fontSize:11, fontWeight:700,
        color: faded ? 'rgba(255,255,255,.22)' : labelClr,
        letterSpacing:'.06em', textTransform:'uppercase', marginBottom:3,
      }}>{label}</span>
      <span style={{ fontSize:14, color: faded ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.82)', lineHeight:1.65 }}>
        {entry.text}
      </span>
    </div>
  )
}

const TranscriptPanel = ({ transcript, streamText, streaming, aiName, userName }) => {
  const [open, setOpen] = useState(false)
  const bottomRef       = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }) }, [streamText, transcript])

  const recent = transcript.slice(-2)
  const older  = transcript.slice(0, -2)

  return (
    <div style={{
      background:'rgba(255,255,255,.04)', backdropFilter:'blur(20px)',
      border:'1px solid rgba(255,255,255,.08)', borderRadius:22,
      padding:'18px 22px', width:'100%', maxWidth:680,
      minHeight:110, maxHeight:260, overflowY:'auto', scrollbarWidth:'none',
      boxShadow:'0 8px 40px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.05)',
    }}>
      {/* Older-turn toggle */}
      {older.length > 0 && (
        <button
          onClick={() => setOpen(v => !v)}
          style={{
            display:'flex', alignItems:'center', gap:5, marginBottom:12,
            fontSize:11, color:'rgba(255,255,255,.3)', background:'none',
            border:'none', cursor:'pointer', padding:0, fontFamily:'inherit',
          }}
        >
          {open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>}
          {open ? 'Hide' : 'View'} {older.length} earlier turn{older.length !== 1 ? 's' : ''}
        </button>
      )}

      {/* Collapsed older entries */}
      <AnimatePresence>
        {open && older.map((e, i) => (
          <motion.div key={`o${i}`} initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}>
            <TxEntry entry={e} aiName={aiName} userName={userName} faded />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Recent 2 exchanges */}
      {recent.map((e, i) => (
        <TxEntry key={`r${i}`} entry={e} aiName={aiName} userName={userName} />
      ))}

      {/* Streaming AI text */}
      {streamText && (
        <div>
          <span style={{ display:'block', fontSize:11, fontWeight:700, color:'rgba(127,119,221,.8)', letterSpacing:'.06em', textTransform:'uppercase', marginBottom:3 }}>
            {aiName}
          </span>
          <span style={{ fontSize:14, color:'rgba(255,255,255,.85)', lineHeight:1.65 }}>
            {streamText}
            {streaming && (
              <span style={{ display:'inline-block', width:2, height:15, background:'#7F77DD', marginLeft:2, verticalAlign:'middle', animation:'cursorBlk .8s ease-in-out infinite' }}/>
            )}
          </span>
        </div>
      )}
      <div ref={bottomRef}/>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Notes Overlay (slides up from bottom)
// ══════════════════════════════════════════════════════════════════════════
const NotesOverlay = ({ open, onClose, notes, setNotes }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        style={{
          position:'fixed', bottom:0, left:0, right:0, zIndex:500,
          background:'rgba(9,9,15,.97)', backdropFilter:'blur(24px)',
          borderTop:'1px solid rgba(255,255,255,.1)',
          borderRadius:'26px 26px 0 0',
          padding:'22px 24px 44px',
          boxShadow:'0 -24px 60px rgba(0,0,0,.55)',
        }}
        initial={{ y:'100%' }} animate={{ y:0 }} exit={{ y:'100%' }}
        transition={{ type:'spring', damping:30, stiffness:300 }}
      >
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <FileText size={15} style={{ color:'rgba(255,255,255,.45)' }}/>
            <span style={{ fontSize:14, fontWeight:700, color:'rgba(255,255,255,.85)', letterSpacing:'.04em' }}>
              Session Notes
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ width:32, height:32, borderRadius:10, border:'1px solid rgba(255,255,255,.12)', background:'rgba(255,255,255,.06)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'rgba(255,255,255,.55)' }}
          >
            <X size={14}/>
          </button>
        </div>
        <textarea
          placeholder="Jot down thoughts, keywords, anything to revisit…"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          autoFocus
          style={{
            width:'100%', minHeight:160, resize:'vertical',
            background:'rgba(255,255,255,.04)', border:'1px solid rgba(255,255,255,.1)',
            borderRadius:14, padding:'14px 16px',
            color:'rgba(255,255,255,.85)', fontSize:14, lineHeight:1.65,
            fontFamily:'inherit', outline:'none', caretColor:'#7F77DD',
          }}
        />
        <p style={{ fontSize:11, color:'rgba(255,255,255,.22)', marginTop:8 }}>
          Notes save to this session automatically.
        </p>
      </motion.div>
    )}
  </AnimatePresence>
)

// ══════════════════════════════════════════════════════════════════════════
// End-call confirmation dialog
// ══════════════════════════════════════════════════════════════════════════
const EndDialog = ({ open, onConfirm, onCancel }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        style={{ position:'fixed', inset:0, zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}
        initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      >
        <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,.72)', backdropFilter:'blur(8px)' }} onClick={onCancel}/>
        <motion.div
          style={{
            position:'relative', zIndex:1,
            background:'rgba(13,13,22,.98)', border:'1px solid rgba(255,255,255,.12)',
            borderRadius:24, padding:'32px 28px', textAlign:'center', maxWidth:340, width:'100%',
            boxShadow:'0 30px 80px rgba(0,0,0,.7)',
          }}
          initial={{ scale:.9, y:20 }} animate={{ scale:1, y:0 }} exit={{ scale:.9, y:20 }}
        >
          <div style={{ width:56, height:56, borderRadius:'50%', background:'rgba(239,68,68,.12)', border:'2px solid rgba(239,68,68,.35)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
            <PhoneOff size={22} style={{ color:'#EF4444' }}/>
          </div>
          <h3 style={{ fontSize:18, fontWeight:800, color:'#fff', margin:'0 0 8px' }}>End Interview?</h3>
          <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', margin:'0 0 24px', lineHeight:1.65 }}>
            Your session will end and a detailed performance report will be generated.
          </p>
          <div style={{ display:'flex', gap:10 }}>
            <button onClick={onCancel} style={{ flex:1, padding:12, borderRadius:14, border:'1px solid rgba(255,255,255,.12)', background:'rgba(255,255,255,.06)', color:'rgba(255,255,255,.8)', fontWeight:600, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
              Keep Going
            </button>
            <button onClick={onConfirm} style={{ flex:1, padding:12, borderRadius:14, border:'none', background:'#EF4444', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit', boxShadow:'0 4px 20px rgba(239,68,68,.4)' }}>
              End Session
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
)

// ══════════════════════════════════════════════════════════════════════════
// Circular control button
// ══════════════════════════════════════════════════════════════════════════
const CtrlBtn = ({ icon: Ic, label, active, activeClr = 'rgba(255,255,255,.12)', activeBrd = 'rgba(255,255,255,.3)', size = 52, onClick }) => (
  <motion.button
    onClick={onClick}
    title={label}
    whileHover={{ scale:1.1 }}
    whileTap={{ scale:.93 }}
    style={{
      width:size, height:size, borderRadius:'50%', cursor:'pointer',
      background: active ? activeClr : 'rgba(255,255,255,.06)',
      border:`1px solid ${active ? activeBrd : 'rgba(255,255,255,.1)'}`,
      color: active ? '#fff' : 'rgba(255,255,255,.6)',
      display:'flex', alignItems:'center', justifyContent:'center',
      transition:'background .2s, border-color .2s, color .2s',
      backdropFilter:'blur(12px)',
    }}
  >
    <Ic size={size === 52 ? 19 : 22}/>
  </motion.button>
)

// ══════════════════════════════════════════════════════════════════════════
// Main Page
// ══════════════════════════════════════════════════════════════════════════

export function TerminalConversation({ transcript, streamText, streaming, liveText, aiName, userName }) {
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }) }, [streamText, transcript, liveText])

  return (
    <Terminal className="h-[400px]">
      {transcript.map((e, i) => {
         const isAI = e.speaker === 'ai'
         return (
           <div key={i} className="mb-4">
             <span className={`block font-bold text-xs uppercase mb-1 tracking-wider ${isAI ? 'text-[#7F77DD]' : 'text-[#5DCAA5]'}`}>
               {isAI ? aiName : userName}
             </span>
             <AnimatedSpan delay={0} className="text-white/85 text-sm">
               {e.text}
             </AnimatedSpan>
           </div>
         )
      })}
      
      {streamText && (
        <div className="mb-4">
          <span className="block font-bold text-[11px] uppercase mb-1 tracking-wider text-[#7F77DD]">
            {aiName}
          </span>
          <div className="text-white/85 text-sm font-mono whitespace-pre-wrap">
            {streamText}
            {streaming && (
              <span className="inline-block w-2 h-4 bg-[#7F77DD] ml-1 align-middle" style={{ animation: 'cursorBlk .8s ease-in-out infinite' }} />
            )}
          </div>
        </div>
      )}

      {liveText && (
        <div className="mb-4">
          <span className="block font-bold text-[11px] uppercase mb-1 tracking-wider text-[#5DCAA5]">
            {userName}
          </span>
          <div className="text-white/85 text-sm font-mono whitespace-pre-wrap">
            {liveText}
            <span className="inline-block w-2 h-4 bg-[#5DCAA5] ml-1 align-middle" style={{ animation: 'cursorBlk .8s ease-in-out infinite' }} />
          </div>
        </div>
      )}
      <div ref={bottomRef} className="h-4" />
    </Terminal>
  )
}

export default function InterviewSessionPage() {
  const location = useLocation()
  const navigate  = useNavigate()

  // ── Session data from navigation state (with dev fallbacks) ─────────
  const {
    sessionId    = 'sess_demo',
    interviewer  = 'Priya',
    type         = 'hr',
    userName     = 'You',
    maxTurns     = 10,
    firstQuestion,
  } = location.state || {}

  const cfg       = TYPE_CFG[type] || TYPE_CFG.hr
  const questions = DEMO_QS[type]  || DEMO_QS.hr
  const q0        = firstQuestion  || questions[0]

  // ── Call state machine: speaking | listening | thinking | ending ─────
  const [callState, setCallState]   = useState('speaking')
  const callStateRef                = useRef('speaking')
  useEffect(() => { callStateRef.current = callState }, [callState])

  // ── Session state ───────────────────────────────────────────────────
  const [turn, setTurn]             = useState(1)
  const [elapsed, setElapsed]       = useState(0)
  const [paused, setPaused]         = useState(false)
  const [muted, setMuted]           = useState(false)
  const [confidence, setConfidence] = useState(72)
  const [ended, setEnded]           = useState(false)
  const [showEndDlg, setShowEndDlg] = useState(false)
  const [showNotes, setShowNotes]   = useState(false)
  const [notes, setNotes]           = useState('')
  const [socketState, setSocketState] = useState('connecting')
  const [liveText, setLiveText] = useState('')

  // ── Transcript state ────────────────────────────────────────────────
  const [transcript, setTranscript]     = useState([])
  const [streamText, setStreamText]     = useState('')
  const [streaming, setStreaming]       = useState(false)

  const pausedRef = useRef(paused)
  const mutedRef = useRef(muted)
  const endedRef = useRef(ended)
  useEffect(() => { pausedRef.current = paused }, [paused])
  useEffect(() => { mutedRef.current = muted }, [muted])
  useEffect(() => { endedRef.current = ended }, [ended])

  // ── Waveform ────────────────────────────────────────────────────────
  const [bars, setBars]             = useState(Array(36).fill(8))
  const analyserRef                 = useRef(null)
  const micStreamRef                = useRef(null)
  const audioCtxRef                 = useRef(null)
  const ttsAudioRef                 = useRef(null)
  const ttsAudioCtxRef              = useRef(null)
  const wsRef                       = useRef(null)
  const audioChunksRef              = useRef([])
  const recognitionRef              = useRef(null)
  const transcriptBufferRef         = useRef('')
  const initialPromptPlayedRef      = useRef(false)
  const turnRef                     = useRef(turn)
  const rafRef                      = useRef(null)
  const streamTimerRef              = useRef(null)
  const audioQueueRef               = useRef([])
  const isPlayingRef                = useRef(false)
  const assembleTimerRef            = useRef(null)

  useEffect(() => {
    turnRef.current = turn
  }, [turn])

  // ── Timer ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (paused || ended) return
    const id = setInterval(() => setElapsed(p => p + 1), 1000)
    return () => clearInterval(id)
  }, [paused, ended])

  // ── Waveform rAF loop ────────────────────────────────────────────────
  useEffect(() => {
    const loop = () => {
      const s = callStateRef.current
      if (analyserRef.current) {
        // Real amplitude from Web Audio API
        const data = new Uint8Array(analyserRef.current.frequencyBinCount)
        analyserRef.current.getByteFrequencyData(data)
        const step = Math.max(1, Math.floor(data.length / 36))
        setBars(Array.from({ length: 36 }, (_, i) => {
          const v = data[Math.min(i * step, data.length - 1)] / 255
          return Math.max(4, v * 76)
        }))
      } else {
        // Synthetic fallback — looks natural without real audio
        const t = Date.now() / 1000
        setBars(Array.from({ length: 36 }, (_, i) => {
          if (s === 'thinking' || s === 'ending')
            return 4 + Math.sin(t * .7 + i * .5) * 3
          if (s === 'speaking')
            return 10 + Math.abs(Math.sin(t * 3.8 + i * .37)) * 34 +
                        Math.abs(Math.sin(t * 8.2 + i * .9)) * 12
          // listening — mic not yet connected
          return 6 + Math.abs(Math.sin(t * 2.2 + i * .55)) * 18
        }))
      }
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.onend = null } catch {}
      try { recognitionRef.current.stop() } catch {}
      recognitionRef.current = null
    }
  }, [])

  const stopTtsPlayback = useCallback(() => {
    const audioEl = ttsAudioRef.current
    if (audioEl) {
      try { audioEl.pause() } catch {}
      audioEl.onended = null
      audioEl.onerror = null
    }
    analyserRef.current = null
  }, [])

  const startListening = useCallback(function startListening() {
    if (endedRef.current || pausedRef.current || mutedRef.current) return

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      console.error('SpeechRecognition not supported in this browser')
      setLiveText('Speech recognition is not supported in this browser.')
      return
    }

    // Cancel any existing instance
    if (recognitionRef.current) {
      try { recognitionRef.current.abort() } catch {}
      recognitionRef.current = null
    }

    const recognizer = new SpeechRecognition()
    recognizer.continuous = true          // keep listening through pauses
    recognizer.interimResults = true      // show words as they're spoken
    recognizer.lang = 'en-IN'
    recognizer.maxAlternatives = 1

    let finalTranscript = ''
    let silenceTimer = null

    recognizer.onstart = () => {
      console.log('Mic opened — listening')
      setCallState('listening')
    }

    recognizer.onresult = (event) => {
      let interim = ''
      finalTranscript = ''

      for (let i = 0; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || ''
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        } else {
          interim += transcript
        }
      }

      // Show live transcript on screen
      setLiveText(finalTranscript || interim)

      // Reset silence timer on every word received
      if (silenceTimer) clearTimeout(silenceTimer)
      silenceTimer = setTimeout(() => {
        // 2.5 seconds of silence after speaking = done
        if (finalTranscript.trim().length > 2) {
          try { recognizer.stop() } catch {}
        }
      }, 2500)
    }

    recognizer.onspeechstart = () => {
      console.log('Speech detected')
    }

    recognizer.onspeechend = () => {
      console.log('Speech ended')
      if (silenceTimer) clearTimeout(silenceTimer)
      silenceTimer = setTimeout(() => {
        try { recognizer.stop() } catch {}
      }, 1000)
    }

    recognizer.onend = () => {
      console.log('Recognizer ended — final:', finalTranscript)
      
      const cleanedFinal = finalTranscript.trim()
      
      if (endedRef.current || pausedRef.current) return

      if (cleanedFinal.length > 2) {
        setTranscript(prev => [...prev, { speaker:'user', text:cleanedFinal, turn: turnRef.current }])
        setCallState('thinking')
        const struggling = /\b(um+|uh+|like|basically|you know)\b/gi.test(cleanedFinal)
        wsRef.current?.readyState === WebSocket.OPEN && wsRef.current.send(JSON.stringify({ type:'USER_TURN', text:cleanedFinal, struggling }))
        setLiveText('')
      } else {
        console.log('No speech captured — restarting mic')
        if (!mutedRef.current) {
          setTimeout(() => {
            if (!endedRef.current && !pausedRef.current && callStateRef.current !== 'speaking') startListening()
          }, 500)
        }
      }
    }

    recognizer.onerror = (event) => {
      console.error('SpeechRecognition error:', event.error)
      setLiveText('')

      if (event.error === 'aborted') {
        // We caused this abort intentionally — do nothing
        return
      }

      if (event.error === 'no-speech') {
        if (!mutedRef.current) setTimeout(() => startListening(), 500)
      } else if (event.error === 'audio-capture') {
        console.error('Mic not available — check browser permissions')
        setCallState('thinking')
      } else if (event.error === 'network') {
        if (!mutedRef.current) setTimeout(() => startListening(), 1000)
      } else {
        setCallState('thinking')
      }
    }

    recognitionRef.current = recognizer

    try {
      recognizer.start()
    } catch (err) {
      console.error('Failed to start recognizer:', err)
    }
  }, [])


  const enqueueAudio = (blob) => {
    audioQueueRef.current.push(blob)
    if (!isPlayingRef.current) {
      playNextInQueue()
    }
  }

  const playNextInQueue = () => {
    if (audioQueueRef.current.length === 0) {
      isPlayingRef.current = false
      setCallState('thinking')

      setTimeout(() => startListening(), 500)
      return
    }
    isPlayingRef.current = true
    const blob = audioQueueRef.current.shift()
    const url = URL.createObjectURL(blob)

    if (recognitionRef.current) {
      try { recognitionRef.current.abort() } catch {}
      recognitionRef.current = null
    }

    const audioEl = new Audio(url)
    ttsAudioRef.current = audioEl
    audioEl.onended = () => {
      URL.revokeObjectURL(url)
      playNextInQueue()
    }
    audioEl.onerror = () => {
      URL.revokeObjectURL(url)
      playNextInQueue()
    }

    setCallState('speaking')
    const playPromise = audioEl.play()
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay blocked — try once more after tiny delay
        setTimeout(() => {
          audioEl.play().catch(() => {
            // Still blocked — skip audio, just open mic
            setCallState('listening')
            startListening()
          })
        }, 100)
      })
    }
  }

  const speakAssistantText = useCallback(async (text) => {
    if (ended) return
    setCallState('speaking')

    const audioEl = ttsAudioRef.current
    const audioChunks = audioChunksRef.current

    if (!audioEl || audioChunks.length === 0) {
      if (!pausedRef.current && !endedRef.current && !mutedRef.current) startListening()
      return
    }

    // audioChunks[0] is already a typed Blob (set by the binary frame handler)
    const blob = audioChunks[0] instanceof Blob
      ? audioChunks[0]
      : new Blob(audioChunks, { type: 'audio/mpeg' })
    audioChunksRef.current = []
    const url = URL.createObjectURL(blob)

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort() } catch {}
        recognitionRef.current = null
      }

      audioEl.onended = () => {
        URL.revokeObjectURL(url)
        if (!pausedRef.current && !endedRef.current && !mutedRef.current) startListening()
      }
      audioEl.onerror = () => {
        URL.revokeObjectURL(url)
        if (!pausedRef.current && !endedRef.current && !mutedRef.current) startListening()
      }

      // Stop any previous playback cleanly before starting the new source
      try { audioEl.pause() } catch {}
      audioEl.src = url
      await audioEl.play()
    } catch {
      URL.revokeObjectURL(url)
      if (!pausedRef.current && !endedRef.current && !mutedRef.current) startListening()
    }
  }, [ended, muted, paused, startListening])


  const sendAssistantChunks = useCallback((fullText) => {
    clearInterval(streamTimerRef.current)
    setStreamText('')
    setStreaming(true)

    let index = 0
    const tokens = fullText.split(/(\s+)/)

    streamTimerRef.current = setInterval(() => {
      if (index >= tokens.length) {
        clearInterval(streamTimerRef.current)
        setStreaming(false)
        setStreamText('')
        return
      }

      const nextToken = tokens[index]
      index += 1
      setStreamText(prev => `${prev}${nextToken}`)
    }, 24)
  }, [])

  // ── WebSocket interview flow ──────────────────────────────────────────
  useEffect(() => {
    if (!sessionId) return undefined

    const wsBase = (import.meta.env.VITE_INTERVIEW_API_BASE || 'http://localhost:8000').replace(/^http/i, 'ws')
    const socket = new WebSocket(`${wsBase}/ws/session/${sessionId}`)
    socket.binaryType = 'arraybuffer'
    wsRef.current = socket

    socket.onopen = () => setSocketState('open')
    socket.onclose = () => setSocketState('closed')
    socket.onerror = () => setSocketState('error')

    // Track whether we're expecting a full Polly MP3 blob from the backend.
    let awaitingTtsBlob = false
    let pendingFullText = ''
    let ttsFallbackTimer = null
    let openingFallbackTimer = null

    const clearTtsFallback = () => {
      if (ttsFallbackTimer) {
        clearTimeout(ttsFallbackTimer)
        ttsFallbackTimer = null
      }
    }

    const scheduleTtsFallback = () => {
      clearTtsFallback()
      ttsFallbackTimer = setTimeout(() => {
        if (!awaitingTtsBlob || !pendingFullText) return
        awaitingTtsBlob = false
        audioChunksRef.current = []
        speakAssistantText(pendingFullText)
        pendingFullText = ''
      }, 1800)
    }

    socket.onmessage = (evt) => {
      // ── Binary frame = complete Polly MP3 blob ───────────────────────────
      if (evt.data instanceof ArrayBuffer) {
        console.log('POLLY AUDIO RECEIVED:', evt.data.byteLength, 'bytes')
        audioChunksRef.current.push(evt.data)

        if (assembleTimerRef.current) {
          clearTimeout(assembleTimerRef.current)
        }
        assembleTimerRef.current = setTimeout(() => {
          if (audioChunksRef.current.length > 0) {
            console.log('Assembling audio:', audioChunksRef.current.length, 'chunks')
            const blob = new Blob(audioChunksRef.current, { type: 'audio/mpeg' })
            audioChunksRef.current = []
            enqueueAudio(blob)
          }
        }, 400)
        return
      }

      let msg
      try {
        msg = JSON.parse(evt.data)
      } catch {
        return
      }

      if (msg.type === 'CONNECTED') {
        setSocketState('open')
      }

      if (msg.type === 'AI_TEXT_CHUNK') {
        setStreamText(prev => `${prev}${msg.text || ''}`)
        setStreaming(true)
      }

      if (msg.type === 'AI_TEXT_DONE' || msg.type === 'AI_TURN_DONE') {
        const fullText = msg.fullText || streamText || ''
        initialPromptPlayedRef.current = true
        if (openingFallbackTimer) {
          clearTimeout(openingFallbackTimer)
          openingFallbackTimer = null
        }
        setTranscript(prev => {
          const next = [...prev]
          if (next.length === 0 || next[next.length - 1]?.speaker !== 'ai' || next[next.length - 1]?.text !== fullText) {
            next.push({ speaker:'ai', text: fullText, turn: turnRef.current })
          }
          return next
        })
        setStreamText('')
        setStreaming(false)
        setCallState('thinking')

        // Safety fallback — if audio never plays, open mic after 5s
        setTimeout(() => {
          if (!isPlayingRef.current) {
            startListening()
          }
        }, 5000)
      }

      if (msg.type === 'TURN_SCORE') {
        if (typeof msg.confidence === 'number') setConfidence(msg.confidence)
      }

      if (msg.type === 'SESSION_STATE') {
        if (typeof msg.turn === 'number') setTurn(msg.turn + 1)
      }

      if (msg.type === 'SESSION_DONE') {
        // Stop mic immediately
        if (recognitionRef.current) {
          try { recognitionRef.current.abort() } catch {}
          recognitionRef.current = null
        }
        // Stop any playing audio
        window.speechSynthesis?.cancel()
        setCallState('ended')
        setEnded(true)
        // Navigate to report after 2 seconds
        setTimeout(() => {
          navigate(`/interview/report/${sessionId}`)
        }, 2000)
      }

      if (msg.type === 'ERROR') {
        if (typeof msg.message === 'string' && msg.message.toLowerCase().includes('session expired')) {
          const expiredMsg = 'Session expired. Please start a new interview.'
          setTranscript(prev => [...prev, { speaker: 'ai', text: expiredMsg, turn: turnRef.current }])
          setStreamText('')
          setStreaming(false)
          setCallState('ending')
          stopRecognition()
          stopTtsPlayback()
          setTimeout(() => navigate('/interview', { state: { sessionExpired: expiredMsg } }), 1200)
          return
        }
        // If TTS generation failed, try speaking via browser fallback
        if (awaitingTtsBlob && pendingFullText) {
          awaitingTtsBlob = false
          clearTtsFallback()
          audioChunksRef.current = []
          speakAssistantText(pendingFullText)
          pendingFullText = ''
        }
        setCallState('thinking')
      }
    }

    return () => {
      try { socket.close() } catch {}
      if (openingFallbackTimer) clearTimeout(openingFallbackTimer)
      clearTtsFallback()
      stopRecognition()
      stopTtsPlayback()
      clearInterval(streamTimerRef.current)
    }
  }, [q0, sessionId])

  useEffect(() => {
    if (paused) {
      stopRecognition()
      stopTtsPlayback()
      setCallState('thinking')
    }
  }, [paused, stopRecognition, stopTtsPlayback])

  useEffect(() => {
    if (!muted || ended) return
    stopRecognition()
  }, [ended, muted, stopRecognition])

  // ── End session ───────────────────────────────────────────────────────
  const triggerEnd = () => {
    setEnded(true)
    setShowEndDlg(false)
    setCallState('ending')
    clearInterval(streamTimerRef.current)
    cancelAnimationFrame(rafRef.current)
    setTimeout(() => navigate('/interview', { state:{ ended:true, turns:turn, duration:elapsed } }), 2400)
  }

  // Cleanup on unmount
  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    clearInterval(streamTimerRef.current)
  }, [])

  // ── Derived UI values ─────────────────────────────────────────────────
  const confColor  = confidence >= 75 ? '#22C55E' : confidence >= 50 ? '#F59E0B' : '#EF4444'
  const timerColor = elapsed < maxTurns * 50 ? '#22C55E' : elapsed < maxTurns * 65 ? '#F59E0B' : '#EF4444'

  // ════════════════════════════════════════════════════════════════════
  return (
    <div style={{ position:'relative', minHeight:'100vh', overflow:'hidden', background:'#09090f', color:'#fff', fontFamily:"'Roboto', sans-serif" }}>

      {/* ① Background */}
      <AmbientBg orb1={cfg.orb1} orb2={cfg.orb2}/>

      {/* Main scrollable content */}
      <div style={{ position:'relative', zIndex:10, minHeight:'100vh', paddingTop:64, paddingBottom:180, paddingLeft:16, paddingRight:16 }}>
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Card 1: Interviewer */}
          <motion.div
            className="col-span-1 border border-white/5 bg-black/40 backdrop-blur-xl shadow-2xl rounded-2xl p-6 flex flex-col items-center"
            initial={{ opacity:0, y:-28 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:.7, ease:[.22,1,.36,1] }}
          >
            {/* Avatar with pulse rings */}
            <div style={{ position:'relative', width:96, height:96, marginBottom:18 }}>
              <PulseRings color={cfg.color} active={callState === 'speaking'}/>
              <div style={{
                position:'relative', zIndex:1,
                width:96, height:96, borderRadius:'50%',
                background:`linear-gradient(135deg, ${cfg.color}, ${cfg.light})`,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:38, fontWeight:800, userSelect:'none',
                boxShadow:`0 0 40px ${cfg.color}55, 0 0 80px ${cfg.color}1a`,
              }}>
                {interviewer.charAt(0)}
              </div>
            </div>

            {/* Name + role */}
            <div style={{ textAlign:'center', marginBottom:18 }}>
              <h2 style={{ fontSize:20, fontWeight:800, margin:0, letterSpacing:'-.01em' }}>{interviewer}</h2>
              <p style={{ fontSize:12, color:'rgba(255,255,255,.4)', margin:'3px 0 10px', letterSpacing:'.08em', textTransform:'uppercase' }}>
                {cfg.label}
              </p>
              <StatusPill s={ended ? 'ending' : callState}/>
            </div>

            {/* Waveform */}
            <div style={{ width: '100%', marginBottom:8 }}>
              <Waveform heights={bars} state={callState}/>
            </div>
          </motion.div>

          {/* Card 2: Terminal */}
          <motion.div
            className="col-span-1 lg:col-span-2 h-[400px]"
            initial={{ opacity:0, y:18 }} animate={{ opacity:1, y:0 }}
            transition={{ delay:.2, duration:.6 }}
          >
            <TerminalConversation 
              transcript={transcript}
              streamText={streamText}
              streaming={streaming}
              liveText={liveText}
              aiName={interviewer}
              userName={userName}
            />
          </motion.div>

          {/* Card 3: User */}
          <motion.div
            className="col-span-1 border border-white/5 bg-black/40 backdrop-blur-xl shadow-2xl rounded-2xl p-6 flex flex-col items-center"
            initial={{ opacity:0, y:18 }} animate={{ opacity:1, y:0 }}
            transition={{ delay:.35, duration:.6 }}
          >
            <div style={{ width:96, height:96, borderRadius:'50%', background:'rgba(255,255,255,0.05)', display:'flex', alignItems:'center', justifyContent:'center', border:'1px solid rgba(255,255,255,0.1)', marginBottom:18 }}>
              <Mic size={38} color={callState === 'listening' ? '#5DCAA5' : '#666'} />
            </div>
            <div style={{ textAlign:'center', marginBottom: 18 }}>
              <h2 style={{ fontSize:20, fontWeight:800, margin:0, letterSpacing:'-.01em' }}>{userName}</h2>
              <p style={{ fontSize:12, color:'rgba(255,255,255,.4)', margin:'3px 0 10px', letterSpacing:'.08em', textTransform:'uppercase' }}>
                Candidate
              </p>
            </div>
            
            {/* Hands-free speech indicator */}
            {callState === 'listening' && !ended && (
              <div
                style={{
                  padding:'10px 14px',
                  borderRadius:14,
                  background:'rgba(93,202,165,.08)',
                  border:'1px solid rgba(93,202,165,.18)',
                  color:'rgba(255,255,255,.75)',
                  fontSize:12,
                  textAlign: 'center'
                }}
              >
                Hands-free listening is active. Speak naturally.
              </div>
            )}
          </motion.div>

        </div>
      </div>

      {/* ⑤ Bottom HUD — fixed */}
      <div style={{
        position:'fixed', bottom:0, left:0, right:0, zIndex:200,
        background:'rgba(9,9,15,.88)', backdropFilter:'blur(28px)',
        borderTop:'1px solid rgba(255,255,255,.07)',
        padding:'14px 24px 28px',
      }}>
        {/* Stats row */}
        <div style={{ display:'flex', justifyContent:'center', gap:10, marginBottom:16, flexWrap:'wrap' }}>
          {/* Timer */}
          <div style={{ padding:'6px 18px', borderRadius:99, background:'rgba(255,255,255,.05)', border:'1px solid rgba(255,255,255,.08)', display:'flex', alignItems:'center', gap:7 }}>
            <span style={{ width:6, height:6, borderRadius:'50%', background:timerColor, boxShadow:`0 0 8px ${timerColor}` }}/>
            <span style={{ fontSize:13, fontWeight:700, color:'rgba(255,255,255,.85)', fontVariantNumeric:'tabular-nums', letterSpacing:'.04em' }}>
              {fmt(elapsed)}
            </span>
          </div>
          {/* Turn counter */}
          <div style={{ padding:'6px 18px', borderRadius:99, background:'rgba(255,255,255,.05)', border:'1px solid rgba(255,255,255,.08)' }}>
            <span style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,.55)' }}>
              Turn{' '}
              <span style={{ color:'#fff', fontWeight:800 }}>{turn}</span>
              {' '}/ {maxTurns}
            </span>
          </div>
          {/* Confidence */}
          <div style={{ padding:'6px 18px', borderRadius:99, background:'rgba(255,255,255,.05)', border:'1px solid rgba(255,255,255,.08)', display:'flex', alignItems:'center', gap:7 }}>
            <BarChart3 size={13} style={{ color:'rgba(255,255,255,.4)' }}/>
            <span style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,.55)' }}>Confidence</span>
            <span style={{ fontSize:13, fontWeight:800, color:confColor }}>{confidence}%</span>
          </div>
        </div>

        {/* Control buttons */}
        <div style={{ display:'flex', justifyContent:'center', alignItems:'center', gap:14 }}>
          {/* Mute */}
          <CtrlBtn
            icon={muted ? MicOff : Mic}
            label={muted ? 'Unmute' : 'Mute'}
            active={muted}
            activeClr="rgba(239,68,68,.18)"
            activeBrd="rgba(239,68,68,.45)"
            onClick={() => setMuted(v => !v)}
          />
          {/* Pause */}
          <CtrlBtn
            icon={paused ? Play : Pause}
            label={paused ? 'Resume' : 'Pause'}
            onClick={() => setPaused(v => !v)}
          />
          {/* End call — red, larger */}
          <motion.button
            onClick={() => setShowEndDlg(true)}
            whileHover={{ scale:1.08 }} whileTap={{ scale:.93 }}
            style={{
              width:60, height:60, borderRadius:'50%', border:'none',
              background:'#EF4444', color:'#fff', cursor:'pointer',
              display:'flex', alignItems:'center', justifyContent:'center',
              boxShadow:'0 0 0 4px rgba(239,68,68,.15), 0 8px 28px rgba(239,68,68,.45)',
            }}
          >
            <PhoneOff size={22}/>
          </motion.button>
          {/* Notes */}
          <CtrlBtn
            icon={FileText}
            label="Notes"
            active={showNotes}
            activeClr={`${cfg.color}22`}
            activeBrd={`${cfg.color}55`}
            onClick={() => setShowNotes(v => !v)}
          />
        </div>

        {/* Mobile mic hint */}
        <p
          className="sm:hidden"
          style={{ textAlign:'center', fontSize:11, color:'rgba(255,255,255,.2)', marginTop:12 }}
        >
          Speak naturally. The answer sends automatically.
        </p>
      </div>

      <audio ref={ttsAudioRef} preload="auto" className="hidden" />

      {/* Notes overlay */}
      <NotesOverlay open={showNotes} onClose={() => setShowNotes(false)} notes={notes} setNotes={setNotes}/>

      {/* End confirm dialog */}
      <EndDialog open={showEndDlg} onConfirm={triggerEnd} onCancel={() => setShowEndDlg(false)}/>

      {/* Ended overlay */}
      <AnimatePresence>
        {ended && (
          <motion.div
            style={{
              position:'fixed', inset:0, zIndex:900,
              display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:18,
              background:'rgba(9,9,15,.93)', backdropFilter:'blur(18px)',
            }}
            initial={{ opacity:0 }} animate={{ opacity:1 }}
          >
            <motion.div
              style={{
                width:76, height:76, borderRadius:'50%',
                background:`${cfg.color}22`, border:`2px solid ${cfg.color}`,
                display:'flex', alignItems:'center', justifyContent:'center',
              }}
              animate={{ scale:[1,1.09,1] }} transition={{ duration:1.5, repeat:Infinity }}
            >
              <BarChart3 size={30} style={{ color:cfg.color }}/>
            </motion.div>
            <h3 style={{ fontSize:22, fontWeight:800, margin:0 }}>Generating Your Report…</h3>
            <p style={{ color:'rgba(255,255,255,.4)', fontSize:14, margin:0 }}>
              Great session! Analysing your performance.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

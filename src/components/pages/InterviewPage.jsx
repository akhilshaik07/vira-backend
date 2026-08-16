import { createElement, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Mic, Brain, MessageSquare, Layers, ArrowRight, Upload, User,
  Clock, BarChart3, Target, X, CheckCircle, ChevronRight, Sparkles, Play, Pause, Volume2, PhoneOff
} from 'lucide-react'
import NavBar from '../NavBar'
import { createInterviewSocket, getInterviewReport, startInterview, uploadResume } from '../../services/interviewService'

const _motionRef = motion
const _animatePresenceRef = AnimatePresence
void _motionRef
void _animatePresenceRef

// ─── Interview Type Data ───────────────────────────────────────────────────
const interviewTypes = [
  {
    id: 'hr',
    type: 'HR',
    interviewer: 'Priya',
    style: 'Warm, conversational',
    minTime: '5 min',
    maxTime: '10 min',
    wrapAt: 10,
    focus: ['Projects', 'Teamwork', 'Goals', 'Discipline'],
    icon: User,
    gradient: 'from-rose-500/20 via-pink-500/15 to-orange-500/10',
    accentGradient: 'from-rose-400 to-pink-500',
    borderGlow: 'rgba(244,63,94,0.45)',
    orbColors: ['rgba(244,63,94,0.35)', 'rgba(251,113,133,0.25)'],
    avatarGradient: 'linear-gradient(135deg, #f43f5e, #fb7185)',
    tagColor: 'rgba(244, 63, 94, 0.15)',
    tagBorder: 'rgba(244, 63, 94, 0.3)',
    tagText: '#fb7185',
    bio: 'Creates a relaxed, friendly atmosphere to draw out your authentic self.',
    badge: 'Most Popular',
    badgeColor: 'rgba(244,63,94,0.9)',
  },
  {
    id: 'technical',
    type: 'Technical',
    interviewer: 'Arjun',
    style: 'Precise, probing',
    minTime: '7 min',
    maxTime: '15 min',
    wrapAt: 14,
    focus: ['Skills deep-dive', 'Problem solving', 'Architecture'],
    icon: Brain,
    gradient: 'from-violet-500/20 via-purple-500/15 to-indigo-500/10',
    accentGradient: 'from-violet-400 to-purple-500',
    borderGlow: 'rgba(139,92,246,0.45)',
    orbColors: ['rgba(139,92,246,0.35)', 'rgba(167,139,250,0.25)'],
    avatarGradient: 'linear-gradient(135deg, #7c3aed, #a78bfa)',
    tagColor: 'rgba(139, 92, 246, 0.15)',
    tagBorder: 'rgba(139, 92, 246, 0.3)',
    tagText: '#a78bfa',
    bio: 'Tests the depth of your technical knowledge with incisive follow-up questions.',
    badge: 'Challenging',
    badgeColor: 'rgba(139,92,246,0.9)',
  },
  {
    id: 'verbal',
    type: 'Verbal / Communication',
    interviewer: 'Meera',
    style: 'Encouraging, clarity-focused',
    minTime: '4 min',
    maxTime: '8 min',
    wrapAt: 8,
    focus: ['Articulation', 'Structure', 'Confidence'],
    icon: MessageSquare,
    gradient: 'from-emerald-500/20 via-teal-500/15 to-cyan-500/10',
    accentGradient: 'from-emerald-400 to-teal-500',
    borderGlow: 'rgba(16,185,129,0.45)',
    orbColors: ['rgba(16,185,129,0.35)', 'rgba(52,211,153,0.25)'],
    avatarGradient: 'linear-gradient(135deg, #059669, #34d399)',
    tagColor: 'rgba(16, 185, 129, 0.15)',
    tagBorder: 'rgba(16, 185, 129, 0.3)',
    tagText: '#34d399',
    bio: 'Coaches you to express ideas clearly, confidently and with structure.',
    badge: 'Beginner Friendly',
    badgeColor: 'rgba(16,185,129,0.9)',
  },
  {
    id: 'mixed',
    type: 'Mixed',
    interviewer: 'Rahul',
    style: 'Balanced',
    minTime: '7 min',
    maxTime: '12 min',
    wrapAt: 12,
    focus: ['Half HR', 'Half Technical'],
    icon: Layers,
    gradient: 'from-cyan-500/20 via-blue-500/15 to-violet-500/10',
    accentGradient: 'from-cyan-400 to-blue-500',
    borderGlow: 'rgba(6,182,212,0.45)',
    orbColors: ['rgba(6,182,212,0.35)', 'rgba(96,165,250,0.25)'],
    avatarGradient: 'linear-gradient(135deg, #0891b2, #60a5fa)',
    tagColor: 'rgba(6, 182, 212, 0.15)',
    tagBorder: 'rgba(6, 182, 212, 0.3)',
    tagText: '#60a5fa',
    bio: 'Blends soft skills and technical depth for a complete interview simulation.',
    badge: 'Best Balance',
    badgeColor: 'rgba(6,182,212,0.9)',
  },
]

// ─── Pre-generated star data ───────────────────────────────────────────────
const STARS = Array.from({ length: 120 }, (_, i) => ({
  x: (i * 19.3 + 7) % 100,
  y: (i * 27.1 + 11) % 100,
  size: (i % 3) + 1,
  opacity: ((i % 5) / 10) + 0.2,
  delay: (i % 8) * 0.3,
}))

const TEST_AUDIO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3'

const MOCK_TRANSCRIPT = [
  { speaker: 'assistant', text: 'Welcome. Let us begin with a quick introduction. Tell me about yourself and what role you are targeting.' },
]

// ─── Background ────────────────────────────────────────────────────────────
const Background = () => (
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
    <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #0a0015 0%, #12003a 40%, #0a001a 100%)' }}>
      {/* Ambient orbs */}
      <div className="absolute rounded-full opacity-20 blur-[120px]" style={{ width: 700, height: 700, background: 'radial-gradient(circle, rgba(139,92,246,0.5), transparent 70%)', top: -200, left: -150 }} />
      <div className="absolute rounded-full opacity-15 blur-[100px]" style={{ width: 600, height: 600, background: 'radial-gradient(circle, rgba(6,182,212,0.4), transparent 70%)', bottom: -200, right: -100 }} />
      <div className="absolute rounded-full opacity-10 blur-[90px]" style={{ width: 400, height: 400, background: 'radial-gradient(circle, rgba(236,72,153,0.4), transparent 70%)', top: '35%', right: '15%' }} />
      {/* Stars */}
      {STARS.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-[twinkle_2.5s_ease-in-out_infinite]"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, opacity: s.opacity, background: '#fff', animationDelay: `${s.delay}s` }}
        />
      ))}
    </div>
  </div>
)

// ─── Animated grid overlay ─────────────────────────────────────────────────
const GridOverlay = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 opacity-[0.03]"
    style={{
      backgroundImage: `linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)`,
      backgroundSize: '60px 60px',
    }}
  />
)

// ─── Interviewer Avatar ────────────────────────────────────────────────────
const InterviewerAvatar = ({ name, gradient, size = 52 }) => {
  const initials = name.charAt(0)
  return (
    <div
      className="flex items-center justify-center rounded-full font-bold text-white shadow-lg select-none"
      style={{
        width: size,
        height: size,
        background: gradient,
        fontSize: size * 0.4,
        boxShadow: `0 0 24px ${gradient.includes('f43f') ? 'rgba(244,63,94,0.4)' : gradient.includes('7c3a') ? 'rgba(124,58,237,0.4)' : gradient.includes('0596') ? 'rgba(5,150,105,0.4)' : 'rgba(8,145,178,0.4)'}`,
      }}
    >
      {initials}
    </div>
  )
}

// ─── Interview Type Card ───────────────────────────────────────────────────
const InterviewTypeCard = ({ data, isSelected, onClick }) => {
  const IconComp = data.icon
  const [hovered, setHovered] = useState(false)
  const active = isSelected || hovered

  return (
    <motion.button
      id={`interview-type-${data.id}`}
      className="relative w-full text-left overflow-hidden rounded-3xl border cursor-pointer transition-all duration-500 group backdrop-blur-xl"
      style={{
        background: active
          ? `linear-gradient(140deg, rgba(255,255,255,0.1), rgba(255,255,255,0.03) 40%, rgba(255,255,255,0.01) 100%)`
          : 'linear-gradient(140deg, rgba(255,255,255,0.05), rgba(255,255,255,0.015))',
        borderColor: active ? data.borderGlow : 'rgba(255,255,255,0.08)',
        boxShadow: active
          ? `0 0 55px ${data.borderGlow.replace('0.45', '0.23')}, 0 24px 80px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.18)`
          : '0 12px 36px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.08)',
      }}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Background gradient blob */}
      <div className={`absolute inset-0 bg-gradient-to-br ${data.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

      {/* Gloss layer */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(115deg, rgba(255,255,255,0.15), rgba(255,255,255,0) 35%, rgba(255,255,255,0.03) 100%)' }} />
      
      {/* Orb decorations */}
      <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-2xl transition-opacity duration-500 opacity-0 group-hover:opacity-100"
        style={{ background: data.orbColors[0] }} />
      <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full blur-xl transition-opacity duration-500 opacity-0 group-hover:opacity-100"
        style={{ background: data.orbColors[1] }} />

      <div className="relative z-10 p-5 sm:p-6">
        <div className="grid grid-cols-6 gap-3">
          {/* Bento tile: type */}
          <div className="col-span-4 rounded-2xl border border-white/[0.1] bg-white/[0.04] px-4 py-3.5">
            <div className="text-[10px] font-semibold text-white/45 uppercase tracking-[0.2em] mb-2">Interview Type</div>
            <div
              className="text-lg sm:text-xl font-black uppercase leading-tight"
              style={{
                background: `linear-gradient(135deg, ${data.tagText}, #ffffff)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {data.type}
            </div>
          </div>

          {/* Bento tile: badge + icon */}
          <div className="col-span-2 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-3 flex flex-col items-end justify-between gap-2">
            <span
              className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full text-white"
              style={{ background: data.badgeColor }}
            >
              {data.badge}
            </span>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: data.tagColor, border: `1px solid ${data.tagBorder}` }}
            >
              <IconComp size={18} style={{ color: data.tagText }} />
            </div>
          </div>

          {/* Bento tile: description */}
          <div className="col-span-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <p className="text-sm text-white/55 italic mb-3 leading-relaxed">"{data.style}"</p>
            <p className="text-[13px] text-white/70 leading-relaxed">{data.bio}</p>
          </div>

          {/* Bento tile: focus tags */}
          <div className="col-span-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3">
            <div className="text-[10px] text-white/40 uppercase tracking-[0.18em] mb-2">Focus</div>
            <div className="flex flex-wrap gap-2">
              {data.focus.map(f => (
                <span
                  key={f}
                  className="text-xs px-3 py-1 rounded-full font-medium"
                  style={{ background: data.tagColor, border: `1px solid ${data.tagBorder}`, color: data.tagText }}
                >
                  {f}
                </span>
              ))}
            </div>
          </div>

          {/* Bento tile: select CTA */}
          <motion.div
            className="col-span-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-3 py-3 flex flex-col items-start justify-between min-h-[104px]"
            animate={{ opacity: active ? 1 : 0.45 }}
            transition={{ duration: 0.3 }}
          >
            <span className="text-xs font-semibold leading-relaxed" style={{ color: data.tagText }}>
              {isSelected ? '✓ Selected' : 'Select this type'}
            </span>
            <motion.div
              className="w-8 h-8 rounded-full flex items-center justify-center self-end"
              style={{ background: data.tagColor, border: `1px solid ${data.tagBorder}` }}
              animate={{ x: active ? 4 : 0 }}
              transition={{ duration: 0.3 }}
            >
              <ChevronRight size={15} style={{ color: data.tagText }} />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Selected indicator */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            className="absolute top-3 left-3 w-2 h-2 rounded-full"
            style={{ background: data.tagText, boxShadow: `0 0 12px ${data.tagText}` }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  )
}

// ─── PDF Drop Zone ─────────────────────────────────────────────────────────
const PdfUpload = ({ file, onFile, accent }) => {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f && f.type === 'application/pdf') onFile(f)
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-white/70 mb-2 tracking-wide">
        Resume <span className="text-white/30 font-normal">(PDF)</span>
      </label>
      <div
        className="relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden"
        style={{
          borderColor: dragging ? accent : file ? accent + '99' : 'rgba(255,255,255,0.12)',
          background: dragging ? `${accent}10` : file ? `${accent}08` : 'rgba(255,255,255,0.02)',
        }}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept=".pdf" className="sr-only" onChange={e => { const f = e.target.files[0]; if (f) onFile(f) }} />
        <div className="flex flex-col items-center gap-3 py-8 px-4">
          <AnimatePresence mode="wait">
            {file ? (
              <motion.div key="file" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex flex-col items-center gap-2">
                <CheckCircle size={32} style={{ color: accent }} />
                <span className="text-sm font-semibold text-white/90 text-center break-all px-2">{file.name}</span>
                <span className="text-xs text-white/40">{(file.size / 1024).toFixed(0)} KB</span>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex flex-col items-center gap-2">
                <Upload size={28} style={{ color: accent + 'cc' }} />
                <div className="text-center">
                  <span className="text-sm font-semibold text-white/70">Drop your resume here</span>
                  <p className="text-xs text-white/35 mt-1">or click to browse · PDF only</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

// ─── Registration Form ─────────────────────────────────────────────────────
const RegistrationForm = ({ selectedType, onClose, onStarted }) => {
  const [name, setName] = useState('')
  const [resume, setResume] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const data = interviewTypes.find(t => t.id === selectedType)
  if (!data) return null

  const canSubmit = name.trim().length >= 2 && resume

  const handleStart = async () => {
    if (!canSubmit) return

    // Unlock audio context on user gesture
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      ctx.resume().then(() => ctx.close()).catch(() => {})
      const silent = new Audio()
      silent.play().catch(() => {})
    } catch (e) {}

    setLoading(true)
    setError('')
    setSubmitted(true)
    try {
      const uploadRes = await uploadResume({ file: resume })
      const startRes = await startInterview({
        type: data.id,
        interviewer: data.interviewer,
        userName: name.trim(),
        resumeFileId: uploadRes.fileId,
      })
      onStarted({
        sessionId: startRes.sessionId,
        typeId: data.id,
        candidateName: name.trim(),
        resumeName: resume.name,
        firstQuestion: startRes.firstQuestion,
        wrapAt: startRes.wrapAt,
      })
    } catch (err) {
      setSubmitted(false)
      setError(err?.message || 'Unable to start interview session')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      className="relative rounded-3xl overflow-hidden border"
      style={{
        background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))',
        borderColor: data.borderGlow,
        boxShadow: `0 0 60px ${data.borderGlow.replace('0.45','0.2')}, 0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)`,
      }}
      initial={{ opacity: 0, y: 50, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.96 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Ambient orb inside form */}
      <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full blur-3xl pointer-events-none" style={{ background: data.orbColors[0] }} />
      <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full blur-3xl pointer-events-none" style={{ background: data.orbColors[1] }} />
      <GridOverlay />

      <div className="relative z-10 p-8 sm:p-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-center gap-4">
            <InterviewerAvatar name={data.interviewer} gradient={data.avatarGradient} size={56} />
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: data.tagText }}>Your Interview Setup</p>
              <h3 className="text-xl font-extrabold text-white">{data.type} with {data.interviewer}</h3>
              <p className="text-sm text-white/50 mt-0.5">{data.style}</p>
            </div>
          </div>
          <button
            className="w-9 h-9 rounded-xl border border-white/10 bg-white/5 flex items-center justify-center text-white/50 hover:text-white hover:border-white/25 transition-all duration-200"
            onClick={onClose}
            aria-label="Close form"
          >
            <X size={16} />
          </button>
        </div>

        {/* Session summary chips */}
        <div className="flex flex-wrap gap-2 mb-8 p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02]">
          {[
            { icon: Clock, label: `${data.minTime} – ${data.maxTime}` },
            { icon: BarChart3, label: `${data.wrapAt} turns max` },
            { icon: Target, label: data.focus[0] },
          ].map(({ icon, label }) => (
            <span key={label} className="flex items-center gap-1.5 text-xs text-white/60 font-medium px-3 py-1.5 rounded-full border border-white/[0.08] bg-white/[0.03]">
              {createElement(icon, { size: 12, style: { color: data.tagText } })}
              {label}
            </span>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="success"
              className="flex flex-col items-center gap-4 py-10"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ background: `${data.tagColor}`, border: `2px solid ${data.tagText}`, boxShadow: `0 0 30px ${data.borderGlow}` }}
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <Play size={28} style={{ color: data.tagText }} />
              </motion.div>
              <h4 className="text-xl font-extrabold text-white">Starting your session…</h4>
              <p className="text-sm text-white/55 text-center max-w-xs">
                Good luck, <span className="font-semibold text-white">{name}</span>! {data.interviewer} is warming up.
              </p>
            </motion.div>
          ) : (
            <motion.div key="form" className="flex flex-col gap-6" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {/* Name Input */}
              <div>
                <label htmlFor="confirm-name" className="block text-sm font-semibold text-white/70 mb-2 tracking-wide">
                  Your Name
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none">
                    <User size={16} />
                  </span>
                  <input
                    id="confirm-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white placeholder-white/25 outline-none transition-all duration-200 font-medium"
                    style={{
                      '--tw-ring-color': data.tagText,
                    }}
                    onFocus={e => { e.target.style.borderColor = data.tagText + '66'; e.target.style.boxShadow = `0 0 0 3px ${data.tagText}18` }}
                    onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'none' }}
                  />
                </div>
              </div>

              {/* PDF Upload */}
              <PdfUpload file={resume} onFile={setResume} accent={data.tagText} />

              {/* Start Button */}
              <motion.button
                id="start-interview-btn"
                className="relative w-full py-4 rounded-2xl font-bold text-base overflow-hidden transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: canSubmit
                    ? `linear-gradient(135deg, ${data.avatarGradient.replace('linear-gradient(135deg, ', '').replace(')', '')})`
                    : 'rgba(255,255,255,0.05)',
                  color: '#fff',
                  boxShadow: canSubmit ? `0 10px 40px ${data.borderGlow}` : 'none',
                  border: canSubmit ? 'none' : '1px solid rgba(255,255,255,0.1)',
                }}
                disabled={!canSubmit || loading}
                onClick={handleStart}
                whileHover={canSubmit ? { scale: 1.02, y: -1 } : {}}
                whileTap={canSubmit ? { scale: 0.98 } : {}}
              >
                {/* Shimmer effect */}
                {canSubmit && (
                  <span className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
                    <span
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full"
                      style={{ animation: 'shimmer 2s ease-in-out infinite' }}
                    />
                  </span>
                )}
                <span className="relative flex items-center justify-center gap-2">
                  <Mic size={18} />
                  {loading ? 'Starting session...' : `Start Interview with ${data.interviewer}`}
                  <ArrowRight size={16} />
                </span>
              </motion.button>

              {!canSubmit && (
                <p className="text-center text-xs text-white/30">
                  {!name.trim() ? 'Enter your name to continue' : !resume ? 'Upload your resume to continue' : ''}
                </p>
              )}
              {error && <p className="text-center text-xs text-rose-300/90">{error}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

const WaveformBars = ({ values }) => {
  return (
    <div className="flex items-end justify-center gap-1 h-16" aria-label="Waveform visualizer">
      {values.map((v, i) => (
        <motion.span
          key={i}
          className="w-1.5 rounded-full bg-gradient-to-t from-cyan-400 via-fuchsia-400 to-pink-300"
          animate={{ height: `${Math.max(8, v)}px`, opacity: 0.6 + (v / 120) }}
          transition={{ duration: 0.15 }}
          style={{ boxShadow: '0 0 10px rgba(96,165,250,0.4)' }}
        />
      ))}
    </div>
  )
}

const LiveCallScreen = ({ session, onExit, onSessionDone }) => {
  const [isListening, setIsListening] = useState(false)
  const [isPlayingTest, setIsPlayingTest] = useState(false)
  const [liveText, setLiveText] = useState('')
  const [waveValues, setWaveValues] = useState(Array.from({ length: 28 }, () => 12))
  const [turns, setTurns] = useState([{ speaker: 'assistant', text: session.firstQuestion || MOCK_TRANSCRIPT[0].text }])
  const [assistantDraft, setAssistantDraft] = useState('')
  const [socketState, setSocketState] = useState('connecting')
  const audioRef = useRef(null)
  const recognitionRef = useRef(null)
  const analyserRef = useRef(null)
  const audioContextRef = useRef(null)
  const rafRef = useRef(0)
  const wsRef = useRef(null)
  const audioChunksRef = useRef([])
  const isPlayingRef = useRef(false)
  const audioQueueRef = useRef([])

  const stopAudioLoop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    setWaveValues(Array.from({ length: 28 }, () => 12))
  }

  useEffect(() => {
    const socket = createInterviewSocket(session.sessionId)
    wsRef.current = socket
    socket.binaryType = 'arraybuffer'

    socket.onopen = () => setSocketState('open')
    socket.onclose = () => setSocketState('closed')
    socket.onerror = () => setSocketState('error')

    socket.onmessage = (evt) => {
      if (evt.data instanceof ArrayBuffer) {
        audioChunksRef.current.push(evt.data)
        return
      }

      if (typeof evt.data !== 'string') return

      try {
        const msg = JSON.parse(evt.data)
        if (msg.type === 'AI_TEXT_CHUNK') {
          setAssistantDraft(prev => prev + (msg.text || ''))
        }
        if (msg.type === 'AI_TURN_DONE') {
          setAssistantDraft(prev => {
            if (prev.trim()) {
              setTurns(t => [...t, { speaker: 'assistant', text: prev.trim() }])
            }
            return ''
          })
          
          if (audioChunksRef.current.length > 0) {
            const blob = new Blob(audioChunksRef.current, { type: 'audio/mpeg' })
            audioChunksRef.current = []
            enqueueAudio(blob)
          } else {
            setTimeout(() => beginSpeechRecognition(), 300)
          }
        }
        if (msg.type === 'SESSION_DONE') {
          onSessionDone(session.sessionId)
        }
      } catch {
        // Ignore malformed websocket messages.
      }
    }

    return () => {
      if (wsRef.current && wsRef.current.readyState <= 1) {
        wsRef.current.close()
      }
      stopAudioLoop()
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
      if (audioContextRef.current) {
        audioContextRef.current.close()
        audioContextRef.current = null
      }
    }
  }, [onSessionDone, session.sessionId])

  const enqueueAudio = (blob) => {
    audioQueueRef.current.push(blob)
    if (!isPlayingRef.current) {
      playNextInQueue()
    }
  }

  const playNextInQueue = () => {
    if (audioQueueRef.current.length === 0) {
      isPlayingRef.current = false
      stopAudioLoop()
      setTimeout(() => beginSpeechRecognition(), 800)
      return
    }
    isPlayingRef.current = true
    const blob = audioQueueRef.current.shift()
    const url = URL.createObjectURL(blob)

    const audioEl = audioRef.current
    if (audioEl) {
      audioEl.src = url
      audioEl.onended = () => {
        URL.revokeObjectURL(url)
        playNextInQueue()
      }
      audioEl.onerror = () => {
        URL.revokeObjectURL(url)
        playNextInQueue()
      }
      startAudioVisualizer().then(() => {
        audioEl.play().catch(err => {
          console.error('Audio play failed:', err)
          playNextInQueue()
        })
      })
    }
  }

  const beginSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setLiveText('Web Speech API is not supported in this browser.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = true

    recognition.onresult = (event) => {
      let interim = ''
      let finalText = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || ''
        if (event.results[i].isFinal) {
          finalText += transcript
        } else {
          interim += transcript
        }
      }

      if (interim) setLiveText(interim)
      if (finalText) {
        const finalTextValue = finalText.trim()
        setLiveText('')
        setTurns(prev => [...prev, { speaker: 'user', text: finalTextValue }])
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'USER_TURN', text: finalTextValue }))
        }
      }
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.start()
    recognitionRef.current = recognition
    setIsListening(true)
  }

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsListening(false)
  }

  const startAudioVisualizer = async () => {
    const audioEl = audioRef.current
    if (!audioEl) return

    if (!audioContextRef.current) {
      audioContextRef.current = new window.AudioContext()
      const source = audioContextRef.current.createMediaElementSource(audioEl)
      const analyser = audioContextRef.current.createAnalyser()
      analyser.fftSize = 128
      analyser.smoothingTimeConstant = 0.78
      source.connect(analyser)
      analyser.connect(audioContextRef.current.destination)
      analyserRef.current = analyser
    }

    await audioContextRef.current.resume()

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    const animate = () => {
      analyserRef.current.getByteFrequencyData(dataArray)
      const chunkSize = Math.floor(dataArray.length / 28)
      const next = Array.from({ length: 28 }, (_, i) => {
        let sum = 0
        const start = i * chunkSize
        const end = Math.min(start + chunkSize, dataArray.length)
        for (let j = start; j < end; j += 1) sum += dataArray[j]
        const avg = end > start ? sum / (end - start) : 0
        return Math.round((avg / 255) * 70) + 10
      })
      setWaveValues(next)
      rafRef.current = requestAnimationFrame(animate)
    }

    stopAudioLoop()
    animate()
  }

  const playTestAudio = async () => {
    const audioEl = audioRef.current
    if (!audioEl) return
    try {
      await startAudioVisualizer()
      await audioEl.play()
      setIsPlayingTest(true)
    } catch {
      setIsPlayingTest(false)
    }
  }

  const pauseTestAudio = () => {
    const audioEl = audioRef.current
    if (!audioEl) return
    audioEl.pause()
    setIsPlayingTest(false)
    stopAudioLoop()
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050010] text-white">
      <Background />
      <NavBar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-24 pb-10">
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 sm:p-8 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="lg:w-2/3 space-y-5">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5">
                <p className="text-xs uppercase tracking-[0.22em] text-cyan-300/80 mb-2">Live Mock Call</p>
                <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                  {session.candidateName}, your {session.typeId.toUpperCase()} interview is live
                </h2>
                <p className="mt-2 text-sm text-white/60">First prompt: {session.firstQuestion}</p>
                <p className="mt-2 text-xs text-white/45">Socket: {socketState}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-white/90">Waveform (Web Audio API)</h3>
                  <span className="text-xs text-white/45">Source: Test audio file</span>
                </div>

                <WaveformBars values={waveValues} />

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    onClick={isPlayingTest ? pauseTestAudio : playTestAudio}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-sm font-semibold shadow-[0_8px_24px_rgba(56,189,248,0.35)]"
                  >
                    {isPlayingTest ? <span className="inline-flex items-center gap-2"><Pause size={14} />Pause Test Audio</span> : <span className="inline-flex items-center gap-2"><Play size={14} />Play Test Audio</span>}
                  </button>

                  <button
                    onClick={isListening ? stopSpeechRecognition : beginSpeechRecognition}
                    className="px-4 py-2 rounded-xl border border-white/15 bg-white/[0.04] text-sm font-semibold"
                  >
                    {isListening ? <span className="inline-flex items-center gap-2"><Pause size={14} />Stop Mic</span> : <span className="inline-flex items-center gap-2"><Mic size={14} />Start Mic</span>}
                  </button>
                </div>

                {liveText && (
                  <div className="mt-4 rounded-xl border border-cyan-400/25 bg-cyan-400/10 p-3 text-sm text-cyan-100">
                    Live transcript: {liveText}
                  </div>
                )}

                <audio
                  ref={audioRef}
                  src={TEST_AUDIO_URL}
                  onEnded={() => {
                    setIsPlayingTest(false)
                    stopAudioLoop()
                  }}
                  className="hidden"
                />
              </div>
            </div>

            <div className="lg:w-1/3 rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-white/90">Turn Transcript</h3>
                <Volume2 size={16} className="text-white/45" />
              </div>

              <div className="space-y-2 max-h-[440px] overflow-auto pr-1">
                {turns.map((turn, idx) => (
                  <div
                    key={`${turn.speaker}-${idx}`}
                    className={`rounded-xl p-3 text-sm border ${turn.speaker === 'assistant' ? 'bg-violet-500/10 border-violet-400/25 text-violet-100' : 'bg-emerald-500/10 border-emerald-400/25 text-emerald-100'}`}
                  >
                    <p className="text-[10px] uppercase tracking-[0.18em] opacity-70 mb-1">{turn.speaker}</p>
                    <p className="leading-relaxed">{turn.text}</p>
                  </div>
                ))}
                {assistantDraft && (
                  <div className="rounded-xl p-3 text-sm border bg-violet-500/10 border-violet-400/25 text-violet-100">
                    <p className="text-[10px] uppercase tracking-[0.18em] opacity-70 mb-1">assistant</p>
                    <p className="leading-relaxed">{assistantDraft}</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  stopSpeechRecognition()
                  pauseTestAudio()
                  onExit()
                }}
                className="w-full mt-4 py-3 rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-100 font-semibold inline-flex items-center justify-center gap-2"
              >
                <PhoneOff size={15} /> End Mock Session
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

const ReportScreen = ({ sessionId, onBack }) => {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    const run = async () => {
      try {
        const data = await getInterviewReport(sessionId)
        if (mounted) setReport(data)
      } catch (err) {
        if (mounted) setError(err?.message || 'Unable to load report')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    run()
    return () => {
      mounted = false
    }
  }, [sessionId])

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#04000d] text-white">
      <Background />
      <NavBar />
      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-8 pt-24 pb-12">
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8 backdrop-blur-xl">
          <h2 className="text-2xl sm:text-3xl font-black mb-2">Interview Report</h2>
          <p className="text-sm text-white/60 mb-6">Session ID: {sessionId}</p>

          {loading && <p className="text-white/70">Loading report...</p>}
          {error && <p className="text-rose-300">{error}</p>}

          {report && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {['overall', 'clarity', 'confidence', 'relevance'].map(k => (
                  <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-white/45 mb-1">{k}</p>
                    <p className="text-2xl font-black">{report.scores?.[k] ?? 0}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 max-h-[380px] overflow-auto pr-1">
                {(report.transcript || []).map((turn) => (
                  <div key={turn.turnIndex} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-white/50 mb-2">Turn {turn.turnIndex}</p>
                    <p className="text-sm text-emerald-100 mb-2"><span className="text-emerald-300/70">You:</span> {turn.user}</p>
                    <p className="text-sm text-violet-100"><span className="text-violet-300/70">AI:</span> {turn.assistant}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          <button
            onClick={onBack}
            className="mt-6 px-5 py-3 rounded-xl border border-white/20 bg-white/[0.04] text-sm font-semibold"
          >
            Back to Interview Setup
          </button>
        </section>
      </main>
    </div>
  )
}

// ─── Floating stat pill ────────────────────────────────────────────────────
const StatPill = ({ icon, value, label, delay }) => (
  <motion.div
    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
  >
    <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-gradient-to-br from-purple-500/30 to-pink-500/20">
      {createElement(icon, { size: 14, className: 'text-purple-300' })}
    </div>
    <div>
      <div className="text-xs font-extrabold text-white">{value}</div>
      <div className="text-[10px] text-white/40 uppercase tracking-wider">{label}</div>
    </div>
  </motion.div>
)

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function InterviewPage() {
  const navigate = useNavigate()
  const [selectedType, setSelectedType] = useState(null)
  const formRef = useRef(null)
  const typesRef = useRef(null)

  const handleSelectType = (id) => {
    setSelectedType(prev => (prev === id ? null : id))
    // Scroll to form after a tick
    if (selectedType !== id) {
      setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    }
  }

  const scrollToTypes = () => {
    typesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Navigate to dedicated session page — onStarted now just triggers navigation

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0a0015] text-white">
      <Background />
      <NavBar />

      <main className="relative z-10">
        {/* ── HERO SECTION ─────────────────────────────────────── */}
        <section id="interview-hero" className="relative min-h-screen flex flex-col items-center justify-center px-5 pt-24 pb-16 overflow-hidden">
          <GridOverlay />

          {/* Decorative ring */}
          <div
            aria-hidden
            className="absolute rounded-full border border-white/[0.04] pointer-events-none"
            style={{ width: 700, height: 700, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
          />
          <div
            aria-hidden
            className="absolute rounded-full border border-white/[0.03] pointer-events-none"
            style={{ width: 950, height: 950, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
          />

          {/* Badge */}
          <motion.div
            className="flex items-center gap-2 px-5 py-2 rounded-full border border-purple-500/30 bg-purple-500/10 text-sm font-semibold text-purple-300 mb-8"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
          >
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            >
              <Sparkles size={14} />
            </motion.span>
            AI-Powered Interview Practice
          </motion.div>

          {/* Heading */}
          <motion.h1
            className="text-center font-extrabold leading-[1.05] mb-6"
            style={{ fontSize: 'clamp(2.8rem, 7vw, 5.5rem)', letterSpacing: '-0.02em' }}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            Choose Your{' '}
            <span
              className="bg-gradient-to-r from-violet-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent"
              style={{ backgroundSize: '200% 100%', animation: 'gradientFlow 4s ease infinite' }}
            >
              Interview Mode
            </span>
          </motion.h1>

          {/* Sub */}
          <motion.p
            className="text-center text-white/55 max-w-2xl mx-auto leading-relaxed mb-10"
            style={{ fontSize: 'clamp(1rem, 2vw, 1.2rem)' }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            Select the interview format that fits your goals. Each mode features a unique AI interviewer personality calibrated to create a different kind of challenge.
          </motion.p>

          {/* Stat pills */}
          <motion.div
            className="flex flex-wrap justify-center gap-3 mb-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            <StatPill icon={Mic} value="4 Modes" label="Interview types" delay={0.5} />
            <StatPill icon={Brain} value="10k+" label="Sessions done" delay={0.58} />
            <StatPill icon={BarChart3} value="4.9/5" label="Avg. rating" delay={0.66} />
            <StatPill icon={Target} value="85%" label="Confidence boost" delay={0.74} />
          </motion.div>

          {/* CTA scroll down */}
          <motion.button
            onClick={scrollToTypes}
            className="group flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-base text-white transition-all duration-300"
            style={{
              background: 'linear-gradient(135deg, rgba(139,92,246,0.8), rgba(236,72,153,0.7))',
              boxShadow: '0 0 40px rgba(139,92,246,0.35), 0 10px 40px rgba(0,0,0,0.4)',
            }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.6 }}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.97 }}
          >
            <Mic size={18} />
            Select Interview Type
            <motion.span
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <ArrowRight size={16} />
            </motion.span>
          </motion.button>

          {/* Scroll indicator */}
          <motion.div
            className="absolute bottom-8 flex flex-col items-center gap-2 opacity-40"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="w-[1px] h-12 bg-gradient-to-b from-transparent to-white/50" />
            <span className="text-[10px] uppercase tracking-widest text-white/60">Scroll</span>
          </motion.div>
        </section>

        {/* ── INTERVIEW TYPES SECTION ───────────────────────────── */}
        <section
          id="interview-types"
          ref={typesRef}
          className="relative px-5 sm:px-8 lg:px-16 pb-24 pt-4"
        >
          {/* Section label */}
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400 mb-3 block">Step 1</span>
            <h2 className="font-extrabold text-white mb-3" style={{ fontSize: 'clamp(1.8rem, 4vw, 3rem)', letterSpacing: '-0.01em' }}>
              Pick Your Interviewer
            </h2>
            <p className="text-white/50 max-w-xl mx-auto text-sm leading-relaxed">
              Each interviewer has a distinct personality. Choose based on your preparation goal.
            </p>
          </motion.div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 max-w-7xl mx-auto mb-16">
            {interviewTypes.map(data => (
              <InterviewTypeCard
                key={data.id}
                data={data}
                isSelected={selectedType === data.id}
                onClick={() => handleSelectType(data.id)}
              />
            ))}
          </div>

          {/* ── REGISTRATION FORM ─────────────────────────────────── */}
          <div ref={formRef} className="max-w-2xl mx-auto">
            <AnimatePresence mode="wait">
              {selectedType ? (
                <RegistrationForm
                  key={selectedType}
                  selectedType={selectedType}
                  onClose={() => setSelectedType(null)}
                  onStarted={(session) =>
                    navigate(`/interview/session/${session.sessionId}`, {
                      state: {
                        sessionId:    session.sessionId,
                        interviewer:  interviewTypes.find(t => t.id === selectedType)?.interviewer ?? 'Priya',
                        type:         selectedType,
                        userName:     session.candidateName,
                        maxTurns:     session.wrapAt,
                        firstQuestion: session.firstQuestion,
                      },
                    })
                  }
                />
              ) : (
                <motion.div
                  key="placeholder"
                  className="text-center py-16 px-8 rounded-3xl border border-dashed border-white/10"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="w-14 h-14 rounded-2xl border border-white/10 bg-white/[0.03] flex items-center justify-center mx-auto mb-4">
                    <Mic size={22} className="text-white/25" />
                  </div>
                  <p className="text-white/30 text-sm font-medium">
                    Select an interview type above to configure your session
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* Shimmer keyframe */}
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes gradientFlow {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Lenis from 'lenis'
import { Play, Pause, SkipForward, StopCircle, Mic, Briefcase, Brain, BarChart4, Heart } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import NavBar from '../NavBar'
import FluidAura from '../FluidAura'
import ParticleMorph from '../ParticleMorph'


gsap.registerPlugin(ScrollTrigger)

// ...existing code...
const steps = [
  { icon: Briefcase, title: 'Choose Type', desc: 'Select HR interview for soft skills or Technical for coding concepts.' },
  { icon: Mic, title: 'Start Speaking', desc: 'Just talk naturally. VIRA listens and understands you.' },
  { icon: Brain, title: 'AI Responds', desc: 'Get intelligent follow-up questions just like a real interview.' },
  { icon: BarChart4, title: 'Get Feedback', desc: 'Receive detailed scores, insights, and tips to improve.' },
]

const highlights = [
  'Human-like follow-ups that adapt in real time',
  'Executive-level clarity scoring on every session',
  'Motion-matched captions for zero-lag comprehension',
  'Confidence boosts proven across 10k+ interviews',
  'Practice rooms that feel like real panels',
  'Parallax-rich UI that keeps you in the zone',
]

const spinePoints = ['Calibrate your tone', 'Answer with confidence', 'Own the silence', 'Lead with clarity', 'Close with conviction']

const testimonials = [
  {
    quote: "I'd been rejected from 12 interviews before finding VIRA. My problem wasn't knowledge—I knew my stuff. It was delivery. I'd speak too fast, forget to breathe, and lose my train of thought.\n\nVIRA helped me slow down and structure my answers. The real-time feedback showed me patterns I never noticed. After 3 weeks of daily practice, I landed a senior role at a company I'd dreamed about.\n\nFor any introvert out there struggling—this is the tool you need.",
    name: 'Alex Chen',
    role: 'Software Associate Engineer',
    initials: 'AC',
    size: 'long',
  },
  {
    quote: 'VIRA made me actually enjoy interview practice. Never thought I\'d say that.',
    name: 'Priya K.',
    role: 'Data Analyst',
    initials: 'PK',
    size: 'short',
  },
  {
    quote: "I've always frozen up in interviews. VIRA helped me practice without the anxiety of a real person watching. After a month, I walked into my interview feeling prepared for the first time ever.",
    name: 'Sarah M.',
    role: 'Frontend Developer',
    initials: 'SM',
    size: 'medium',
  },
  {
    quote: "Finally, something that doesn't make me feel judged.",
    name: 'Marcus T.',
    role: 'Student',
    initials: 'MT',
    size: 'short',
  },
  {
    quote: "The feedback is incredibly specific. Not just 'good job' but actual insights on my tone, pacing, and content. It's like having a personal interview coach available 24/7.",
    name: 'Fleetwood J.',
    role: 'Student',
    initials: 'JW',
    size: 'medium',
  },
  {
    quote: "Coming from a non-tech background, I felt like an imposter. Every interview felt like I was being exposed. VIRA didn't just help me practice answers—it helped me find confidence in my unique perspective.\n\nThe AI adapts to your style. It doesn't try to make you someone you're not. It helps you be a better version of yourself. That's rare.",
    name: 'Rachel S.',
    role: 'Career Switcher, now Product Designer',
    initials: 'RS',
    size: 'long',
  },
  {
    quote: "It's like the AI actually gets introverts.",
    name: 'Emily R.',
    role: 'Software Developer',
    initials: 'ER',
    size: 'short',
  },
  {
    quote: "As someone with social anxiety, traditional mock interviews were torture. VIRA gave me a safe space to fail, learn, and improve at my own pace.",
    name: 'Nina P.',
    role: 'Business Analyst',
    initials: 'NP',
    size: 'medium',
  },
  {
    quote: "Practiced for 2 weeks. Got the job. Simple as that.",
    name: 'David L.',
    role: 'Product Manager',
    initials: 'DL',
    size: 'short',
  },
]

const deepDive = [
  {
    title: 'Scrub the Silence',
    body: 'Practice with timed pauses and see how your pacing shifts across every answer. Watch filler words melt away.',
    badge: 'Pacing Coach',
  },
  {
    title: 'Story Arcs',
    body: 'Load your STAR stories and get targeted follow-ups that stress-test your structure and outcomes.',
    badge: 'Narrative Builder',
  },
  {
    title: 'Signal Heatmap',
    body: 'Clarity, brevity, empathy—three vectors mapped across your session so you can spot weak spots instantly.',
    badge: 'Live Metrics',
  },
]

const conversationFeatures = [
  { blobClass: 'blob-icon-1', title: 'Human-like Responses', desc: '“Hmm”, “Interesting!”, “Tell me more…”' },
  { blobClass: 'blob-icon-2', title: 'Natural Conversation', desc: 'Flows like talking to a real interviewer.' },
  { blobClass: 'blob-icon-3', title: 'No Judgment Zone', desc: 'Make mistakes freely, learn safely.' },
  { blobClass: 'blob-icon-4', title: 'Real-time Feedback', desc: 'Instant cues to improve every answer.' },
  { blobClass: 'blob-icon-5', title: 'Voice-First Practice', desc: 'Speak naturally—no typing needed.' },
]

const conversationMessages = [
  { from: 'VIRA', text: 'Good morning! Ready for your practice session? Let\'s start simple - tell me about yourself.', soundWave: true },
  { from: 'You', text: "Hi! I'm a software developer with 3 years of experience in React and Node.js..." },
  { from: 'VIRA', text: 'Hmm, interesting! I love that background. What excites you most about your work?' },
  { from: 'You', text: 'I really enjoy solving complex problems and building things that help people...' },
  { from: 'VIRA', text: 'Great answer! I can feel your passion. Now, tell me about a challenging project you worked on.' },
  { from: 'You', text: 'Last year, I led a team to rebuild our entire...' },
  { from: 'VIRA', text: 'VIRA is typing...', typing: true },
]

const howItWorksSteps = [
  {
    id: 1,
    title: 'Choose Your Interview',
    desc: 'Select from Technical, Behavioral, HR, or create custom scenarios.',
    tags: ['Technical', 'Behavioral', 'HR Round', 'Custom'],
  },
  {
    id: 2,
    title: 'Start Practicing',
    desc: 'VIRA asks questions naturally; you respond by voice or text.',
    options: [
      { label: 'Voice', icon: 'ðŸŽ¤' },
      { label: 'Text', icon: 'ðŸ’¬' },
    ],
  },
  {
    id: 3,
    title: 'Get Instant Feedback',
    desc: 'See real-time scores and personalized tips to improve.',
    scores: [
      { label: 'Confidence', value: 85 },
      { label: 'Clarity', value: 92 },
    ],
  },
]

// Pre-generate stars array outside component to avoid impure render
// Fewer stars to lighten render cost
const STARS_DATA = Array.from({ length: 140 }, (_, i) => ({
  x: (i * 17.3 + 5) % 100,
  y: (i * 23.7 + 3) % 100,
  size: (i % 3) + 1,
  opacity: ((i % 5) / 10) + 0.3,
}))

const useParallax = () => {
  const [scrollY, setScrollY] = useState(0)
  useEffect(() => {
    let frame
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setScrollY(window.scrollY || 0))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
  return scrollY
}

const Background = () => {
  const scrollY = useParallax()

  const stars = STARS_DATA

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          transform: `translateY(${scrollY * 0.1}px)`,
          background: 'linear-gradient(180deg, #0a0015 0%, #1a0a2e 50%, #0a0015 100%)',
        }}
      >
        <div className="absolute h-[600px] w-[600px] rounded-full opacity-15 blur-[110px]" style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.4), transparent 70%)', top: -200, left: -100 }} />
        <div className="absolute h-[700px] w-[700px] rounded-full opacity-15 blur-[100px]" style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.35), transparent 70%)', bottom: -250, right: -200 }} />
        <div className="absolute h-[500px] w-[500px] rounded-full opacity-15 blur-[100px]" style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.35), transparent 70%)', top: '30%', right: '25%' }} />
        {stars.map((star, idx) => (
          <span
            key={`star-${idx}`}
            className="absolute rounded-full animate-[twinkle_2.5s_ease-in-out_infinite]"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
              background: '#fff',
            }}
          />
        ))}
      </div>
    </div>
  )
}

const AnimatedLetters = ({ text, delay = 0, className, letterClassName = '', subtle = false }) => (
  <div className={className}>
    {text.split('').map((char, idx) => (
      <motion.span
        key={`${char}-${idx}`}
        initial={{ opacity: 0, y: 80, scale: subtle ? 1 : 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: delay + idx * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={`${char === ' ' ? 'inline-block w-3' : 'inline-block'} ${letterClassName}`}
      >
        {char}
      </motion.span>
    ))}
  </div>
)

// Gradient Mesh Background Component
const GradientMesh = () => {
  return (
    <div className="gradient-mesh-container">
      <div className="gradient-blob gradient-blob-1" />
      <div className="gradient-blob gradient-blob-2" />
    </div>
  )
}

// App Mockup Component
const AppMockup = () => {
  const mockupRef = useRef(null)
  const rafId = useRef(null)

  const throttle = (fn, limit = 16) => {
    let inThrottle = false
    return (...args) => {
      if (inThrottle) return
      inThrottle = true
      fn(...args)
      setTimeout(() => {
        inThrottle = false
      }, limit)
    }
  }

  useEffect(() => {
    const mockup = mockupRef.current
    if (!mockup) return

    const handleMouseMove = throttle((e) => {
      const heroSection = document.querySelector('.hero-section-split')
      if (heroSection) {
        const heroRect = heroSection.getBoundingClientRect()
        const isHeroVisible = heroRect.bottom > 0 && heroRect.top < window.innerHeight

        if (!isHeroVisible) {
          mockup.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0)'
          return
        }
      }

      const centerX = window.innerWidth / 2
      const centerY = window.innerHeight / 2
      const rotateY = ((e.clientX - centerX) / centerX) * 10
      const rotateX = ((centerY - e.clientY) / centerY) * 10

      if (rafId.current) cancelAnimationFrame(rafId.current)
      rafId.current = requestAnimationFrame(() => {
        mockup.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(0)`
      })
    }, 16)

    document.addEventListener('mousemove', handleMouseMove)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      if (rafId.current) cancelAnimationFrame(rafId.current)
    }
  }, [])

  return (
    <motion.div
      ref={mockupRef}
      className="app-mockup"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.4, duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="relative rounded-3xl border border-white/20 bg-gradient-to-br from-blue-300/5 via-blue-500/20 via-blue-400/25 to-blue-600/40 p-4 shadow-[0_50px_100px_rgba(0,0,0,0.5)] backdrop-blur-xl -translate-y-[8%]">
        <div className="mb-4 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#ff5f56]" />
          <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
          <span className="h-3 w-3 rounded-full bg-[#27c93f]" />
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#000000] p-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-purple-500">
            <Mic size={14} /> VIRA is Speaking...
          </div>
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-4 text-white/85">
            <span className="animate-[typing_7s_steps(60)_infinite] whitespace-nowrap overflow-hidden border-r-2 border-white/50">
              Tell me about a time you faced challenges situation at work.....
            </span>
          </div>
          <div className="mb-4 grid h-20 grid-cols-[repeat(28,1fr)] items-end gap-[6px]">
            {Array.from({ length: 28 }).map((_, i) => (
              <span key={`bar-${i}`} className="block w-[4px] rounded-full bg-gradient-to-b from-pink-800 to-purple-300 animate-[bars_1.5s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.05}s` }} />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm font-semibold text-white">
            <button className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 transition hover:bg-white/10">
              <Pause size={16} /> Pause
            </button>
            <button className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 transition hover:bg-white/10">
              <SkipForward size={16} /> Skip
            </button>
            <button className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 transition hover:bg-white/10">
              <StopCircle size={16} /> End
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

const Hero = () => {
  const heroRef = useRef(null)

  return (
    <section id="home" className="hero-section-split">

      {/* Gradient Mesh Background */}
      <GradientMesh />

      {/* Left Side - Content */}
      <div className="hero-left">
        {/* Badge */}
        <motion.div
          className="hero-badge-left"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="hero-badge-dot" />
          <span>VIRTUAL REAL TIME INTERVIEW </span>
        </motion.div>

        {/* Main Typography Lockup */}
        <div ref={heroRef} className="hero-lockup-left">
          {/* SPEAK with clarity */}
          <motion.div
            className="hero-line-left"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="hero-main">SPEAK</span>
            <span className="hero-sub"><span className="hero-with">with</span> <em className="hero-accent">clarity</em></span>
          </motion.div>

          {/* LEAD with confidence */}
          <motion.div
            className="hero-line-left"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="hero-main">LEAD</span>
            <span className="hero-sub"><span className="hero-with">with</span> <em className="hero-accent">confidence</em></span>
          </motion.div>
        </div>

        {/* CTA Buttons */}
        <motion.div
          className="hero-cta-group-left"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >

        </motion.div>
      </div>

      {/* Right Side - Visual/Mockup */}
      <div className="hero-right flex flex-col items-center">
        <AppMockup />
        <motion.p
          className="mt-1 max-w-md text-center text-xl text-white leading-relaxed"
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          Transform interview anxiety into interview mastery with AI that listens, responds, and helps you grow.
        </motion.p>
      </div>

    </section>
  )
}



const HighlightStrip = () => {
  return (
    <section className="relative z-10 -mt-1 px-6 pb-2">
      <div className="marquee-container rounded-2xl border border-yellow-500 bg-blue-900 backdrop-blur">
        <div className="marquee-track px-8 py-1">
          {[...highlights, ...highlights].map((item, idx) => (
            <span key={`hl-${idx}`} className="marquee-item">
              <span className="marquee-icon-dot" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

const ConversationDemo = () => {
  return (
    <section className="conversation-section" id="demo">
      <div className="left-content">
        
        <p className="eyebrow">Conversation Demo</p>
        <h2 className="headline">Practice Without Pressure</h2>
        <p className="subhead">A safe space to build confidence. No judgment. Just growth.</p>
        <div className="micro-chips">
          <span>Real-time feedback</span>
          <span>Adaptive follow-ups</span>
          <span>Confidence score</span>
        </div>
        <div className="feature-list">
          {conversationFeatures.map((item) => (
            <div key={item.title} className="feature-item">
              <span className={`blob-icon ${item.blobClass}`} aria-hidden />
              <div className="feature-text">
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <button className="cta-primary">Try Your First Interview →</button>
      </div>

      <div className="right-chat chat-container">
        <div className="live-indicator">
          <span className="live-dot" />
          <span className="live-text">Live Practice</span>
          <div className="pill-stack">
            <span className="pill">Low latency</span>
            <span className="pill success">On-air</span>
          </div>
        </div>
        <div className="chat-stream">
          {conversationMessages.map((msg, idx) => {
            const isVira = msg.from === 'VIRA'
            const showSoundWave = isVira && !msg.typing

            return (
              <div
                key={`${msg.from}-${idx}`}
                className={`chat-message ${isVira ? 'from-vira' : 'from-user'} ${msg.typing ? 'typing' : ''}`}
                style={{ animationDelay: `${idx * 0.6 + 0.3}s` }}
              >
                <div className={`chat-bubble ${isVira ? 'message-vira' : 'message-user'}`}>
                  <div className={`message-label ${isVira ? 'vira' : 'user'}`}>{msg.from}</div>
                  {msg.typing ? (
                    <div className="typing-indicator">
                      <span />
                      <span />
                      <span />
                    </div>
                  ) : (
                    <>
                      <p>{msg.text}</p>
                      {showSoundWave && (
                        <div className="sound-wave" aria-hidden>
                          <span />
                          <span />
                          <span />
                          <span />
                          <span />
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

const HowItWorks = () => {
  const [activeStep, setActiveStep] = useState(1)

  useEffect(() => {
    const id = setInterval(() => {
      setActiveStep((prev) => (prev >= howItWorksSteps.length ? 1 : prev + 1))
    }, 5200)
    return () => clearInterval(id)
  }, [])

  const renderStepVisual = (id) => {
    if (id === 1) {
      return (
        <div className="type-cards">
          {['Technical', 'Behavioral', 'HR Round', 'Custom'].map((label, i) => (
            <span key={label} className={`type-card ${i === 0 ? 'active' : ''}`}>
              {label}
            </span>
          ))}
        </div>
      )
    }

    if (id === 2) {
      return (
        <div className="practice-demo">
          <FluidAura volume={0.5} className="aura-in-card" />
        </div>
      )
    }

    return (
      <div className="feedback-scores">
        {[{ label: 'Confidence', value: 85 }, { label: 'Clarity', value: 92 }, { label: 'Structure', value: 78 }].map((score, idx) => (
          <div key={score.label} className="score-item">
            <span className="label">{score.label}</span>
            <div className="bar">
              <div className="fill" style={{ '--score': `${score.value}%`, animationDelay: `${0.2 * (idx + 1)}s` }} />
            </div>
            <span className="value">{score.value}%</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <section className="how-it-works" id="how-it-works">
      <div className="section-header">
        <span className="section-label">HOW IT WORKS</span>
        <h2> Get interview-ready in 3 simple <span className='sperate'>steps</span></h2>
        <p className="section-sub">A clear, horizontal flow with visuals that change per step so the journey feels connected.</p>
      </div>

      <div className="steps-timeline">
        {howItWorksSteps.map((step) => {
          if (step.id === 1) {
            return (
              <motion.div
                key={step.id}
                className="flip-card flip-card-1"
                onMouseEnter={() => setActiveStep(step.id)}
                onClick={() => setActiveStep(step.id)}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08 * step.id }}
                viewport={{ once: true, amount: 0.3 }}
              >
                <div className="flip-card-inner">
                  <div className={`flip-card-front step ${activeStep === step.id ? 'active' : ''}`}>
                    <span className="card-orb front-orb" />
                    <span className="card-orb front-orb-2" />
                    <div className="step-header">
                      <div className="step-number">0{step.id}</div>
                      {step.id < howItWorksSteps.length && <div className="step-connector" />}
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                    <div className="step-visual">{renderStepVisual(step.id)}</div>
                  </div>
                  <div className="flip-card-back">
                    <span className="card-orb back-orb" />
                    <span className="card-orb back-orb-2" />
                    <h3>What's Inside</h3>
                    <ul className="flip-list">
                      <li><span className="check">✔</span> 500+ curated questions</li>
                      <li><span className="check">✔</span> 5 interview categories</li>
                      <li><span className="check">✔</span> Easy → Medium → Hard levels</li>
                      <li><span className="check">✔</span> Create custom scenarios</li>
                      <li><span className="check">✔</span> Industry-specific packs<br /><span className="sub">(Tech, Finance, Healthcare)</span></li>
                    </ul>
                    <button className="flip-cta">Explore Categories →</button>
                  </div>
                </div>
              </motion.div>
            )
          }

          if (step.id === 2) {
            return (
              <motion.div
                key={step.id}
                className="flip-card flip-card-2"
                onMouseEnter={() => setActiveStep(step.id)}
                onClick={() => setActiveStep(step.id)}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08 * step.id }}
                viewport={{ once: true, amount: 0.3 }}
              >
                <div className="flip-card-inner">
                  <div className={`flip-card-front step ${activeStep === step.id ? 'active' : ''}`}>
                    <span className="card-orb front-orb" />
                    <span className="card-orb front-orb-2" />
                    <div className="step-header">
                      <div className="step-connector-left" />
                      <div className="step-number">0{step.id}</div>
                      {step.id < howItWorksSteps.length && <div className="step-connector" />}
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                    <div className="step-visual">{renderStepVisual(step.id)}</div>
                  </div>
                  <div className="flip-card-back">
                    <span className="card-orb back-orb" />
                    <span className="card-orb back-orb-2" />
                    <h3>Practice Features</h3>
                    <ul className="flip-list">
                      <li><span className="check">✔</span> Natural voice recognition</li>
                      <li><span className="check">✔</span> Real-time transcription</li>
                      <li><span className="check">✔</span> Pause / Skip / End controls</li>
                      <li><span className="check">✔</span> No time pressure</li>
                      <li><span className="check">✔</span> Works on any device</li>
                      <li><span className="check">✔</span> Sessions saved automatically</li>
                    </ul>
                    <button className="flip-cta">Try It Now →</button>
                  </div>
                </div>
              </motion.div>
            )
          }

          return (
            <motion.div
              key={step.id}
              className="flip-card flip-card-3"
              onMouseEnter={() => setActiveStep(step.id)}
              onClick={() => setActiveStep(step.id)}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 * step.id }}
              viewport={{ once: true, amount: 0.3 }}
            >
              <div className="flip-card-inner">
                <div className={`flip-card-front step ${activeStep === step.id ? 'active' : ''}`}>
                  <span className="card-orb front-orb" />
                  <span className="card-orb front-orb-2" />
                  <div className="step-header">
                    <div className="step-connector-left" />
                    <div className="step-number">0{step.id}</div>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                  <div className="step-visual">{renderStepVisual(step.id)}</div>
                </div>
                <div className="flip-card-back">
                  <span className="card-orb back-orb" />
                  <span className="card-orb back-orb-2" />
                  <h3>What You'll See</h3>
                  <ul className="flip-list">
                    <li><span className="check">✔</span> Confidence score</li>
                    <li><span className="check">✔</span> Clarity &amp; structure ratings</li>
                    <li><span className="check">✔</span> Filler word count ("um", "uh")</li>
                    <li><span className="check">✔</span> Speaking pace (too fast/slow)</li>
                    <li><span className="check">✔</span> Personalized tips to improve</li>
                    <li><span className="check">✔</span> Compare with past sessions</li>
                  </ul>
                  <button className="flip-cta">View Sample Report →</button>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="section-cta">
        <button className="cta-primary">
          <Play size={16} />
          <span>Start Free Practice</span>
        </button>
      </div>
    </section>
  )
}

const DepthGrid = () => {
  return (
    <section id="depth" className="relative z-10 px-6 py-1 lg:px-12 translate-y-[-32%]">
      <div className="mx-auto max-w-5xl text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-white/60">Go Deeper</p>
        <div className="mx-auto my-3 h-[2px] w-16 bg-gradient-to-r from-purple-500 to-pink-500" />
        <h2 className="text-[clamp(2.5rem,6vw,4rem)] font-extrabold bg-gradient-to-br from-white to-purple-200 bg-clip-text text-transparent">Own Every Moment</h2>
      </div>
      <div className="mx-auto mt-10 h-1 w-full max-w-4xl overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-full animate-[scrub_8s_linear_infinite] bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 bg-[length:200%_100%]" />
      </div>
      <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {deepDive.map((item, idx) => (
          <motion.article
            key={item.title}
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-cyan-400/10 p-8 shadow-2xl shadow-black/40 backdrop-blur transition duration-300 hover:-translate-y-2 hover:border-purple-400/50 hover:shadow-purple-500/30"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true, amount: 0.3 }}
          >
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.06em] text-white/80">
              {item.badge}
            </span>
            <h3 className="mt-4 mb-2 text-xl font-bold text-white">{item.title}</h3>
            <p className="mb-4 text-white/70 leading-7">{item.body}</p>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((bar) => (
                <span key={bar} className="h-[6px] rounded-full bg-gradient-to-r from-purple-500/80 to-pink-500/70 opacity-70 animate-[meter_1.4s_ease-in-out_infinite]" style={{ animationDelay: `${bar * 0.1}s` }} />
              ))}
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

const MotivationSplit = () => {
  return (
    <section id="motivation-split" className="motivation-section">
      <div className="motivation-canvas-bg">
        <ParticleMorph />
      </div>
      <div className="motivation-content">
        <p className="motivation-label">WHY VIRA FEELS DIFFERENT</p>
        <h3 className="motivation-heading">
          It Doesn't Feel Like <span className="motivation-highlight">Talking to a Bot.</span>
        </h3>
        <p className="motivation-body">VIRA wasn't built to test you. It was built to <strong>understand</strong> you.</p>
        <p className="motivation-body">Every response feels human because VIRA listens like one — catching your pauses, understanding your hesitation, and responding with the patience of a real mentor.</p>
        <p className="motivation-body">No robotic scripts. No cold judgments. Just a warm, intelligent presence that makes you forget you're practicing with AI.</p>
        <div className="motivation-quote">"It's like having a supportive friend who happens to be an interview expert."</div>

        <div className="motivation-features">
          {[{ icon: '', text: 'Thinks like a real interviewer' }, { icon: '', text: 'Responds like a human mentor' }, { icon: '', text: 'Feels like face-to-face practice' }].map((item) => (
            <div key={item.text} className="motivation-feature-card">
              <span className="motivation-feature-icon" aria-hidden>{item.icon}</span>
              <span className="motivation-feature-text">{item.text}</span>
            </div>
          ))}
        </div>

        <button className="motivation-cta">Experience VIRA →</button>
      </div>
    </section>
  )
}


const Testimonials = () => {
  return (
    <section id="testimonials" className="testimonials-masonry-section">
      {/* Decorative floating quotes */}
      <div className="testimonials-masonry-decor" aria-hidden>
        <span className="floating-quote fq-1">&ldquo;</span>
        <span className="floating-quote fq-2">&ldquo;</span>
        <span className="floating-quote fq-3">&ldquo;</span>
      </div>

      <div className="testimonials-masonry-header">
        <p className="testimonials-masonry-label">✦ WALL OF LOVE ✦</p>
        <h2 className="testimonials-masonry-heading">Loved by Introverts</h2>
        <p className="testimonials-masonry-subheading">Real stories from real people who found their voice</p>
      </div>

      <div className="testimonials-masonry-grid">
        {testimonials.map((item, idx) => (
          <motion.article
            key={item.name}
            className={`testimonials-masonry-card tmc-${item.size}`}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.5, ease: 'easeOut' }}
            viewport={{ once: true, amount: 0.15 }}
          >
            <span className="tmc-quote-mark">&ldquo;</span>
            <p className="tmc-text">{item.quote}</p>
            <div className="tmc-stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
            <div className="tmc-author">
              <div className="tmc-avatar">{item.initials}</div>
              <div>
                <div className="tmc-name">{item.name}</div>
                <div className="tmc-role">{item.role}</div>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  )
}
const FinalCTA = () => {
  return (
    <section id="cta" className="relative z-10 px-6 py-24 text-center lg:px-12">
      <motion.h3
        className="text-[clamp(2rem,7vw,4rem)] font-extrabold text-white"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        Ready to Ace Your Next Interview?
      </motion.h3>
      <motion.p
        className="mx-auto mt-3 max-w-2xl text-[clamp(1rem,2vw,1.2rem)] text-white/70"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        viewport={{ once: true }}
      >
        Join 10,000+ people who transformed their interview anxiety into confidence. Start practicing for free today.
      </motion.p>
      <motion.div
        className="mt-8 flex flex-wrap items-center justify-center gap-4"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        viewport={{ once: true }}
      >
        <button className="inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 px-10 py-5 text-lg font-bold text-white shadow-[0_10px_40px_rgba(139,92,246,0.35)] transition hover:scale-[1.03]">
          <Play size={18} />
          <span>Start Free Practice</span>
        </button>
        <button className="inline-flex items-center gap-3 rounded-2xl border border-white/30 bg-white/5 px-8 py-5 text-lg font-semibold text-white backdrop-blur transition hover:scale-[1.03]">
          <Play size={16} />
          <span>View Demo</span>
        </button>
      </motion.div>
      <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm text-white/60">
        <span>✔ No credit card required</span>
        <span>✔ Free forever for basic use</span>
        <span>✔ Setup in 30 seconds</span>
      </div>
    </section>
  )
}

const Footer = () => {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-black/40 px-6 pb-12 pt-16 backdrop-blur lg:px-12">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 rotate-45 rounded-md bg-gradient-to-br from-purple-500 to-pink-500 shadow-[0_0_20px_rgba(139,92,246,0.6)]" />
            <span className="text-lg font-extrabold tracking-wide">VIRA</span>
          </div>
          <p className="mt-3 text-sm font-bold text-white">Speak with Clarity, Lead with Confidence</p>
          <p className="mt-2 max-w-xs text-sm text-white/60">AI-powered interview practice that helps you build real confidence through realistic conversations.</p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-white/80">
            {['X', 'LinkedIn', 'GitHub', 'Instagram'].map((s) => (
              <a key={s} href="#" className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 hover:border-white/30">
                {s}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h5 className="mb-3 text-lg font-semibold text-white">Product</h5>
          {['Features', 'How It Works', 'Pricing (Coming Soon)', 'Roadmap'].map((item) => (
            <a key={item} href="#" className="mb-2 block text-white/65 transition hover:text-white">
              {item}
            </a>
          ))}
        </div>

        <div>
          <h5 className="mb-3 text-lg font-semibold text-white">Resources</h5>
          {['Question Bank', 'Interview Tips', 'Blog', 'Help Center'].map((item) => (
            <a key={item} href="#" className="mb-2 block text-white/65 transition hover:text-white">
              {item}
            </a>
          ))}
        </div>

        <div>
          <h5 className="mb-3 text-lg font-semibold text-white">Company</h5>
          {['About', 'Contact', 'Privacy Policy', 'Terms of Service'].map((item) => (
            <a key={item} href="#" className="mb-2 block text-white/65 transition hover:text-white">
              {item}
            </a>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-2 border-t border-white/10 pt-6 text-sm text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <span>Â© 2024 VIRA. All rights reserved.</span>
        <span className="inline-flex items-center gap-1">Made with <Heart size={14} /> in India</span>
      </div>
    </footer>
  )
}

const LoadingOverlay = () => {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1500)
    return () => clearTimeout(timer)
  }, [])
  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          className="fixed inset-0 z-[2000] grid place-items-center gap-4 bg-[#0a0015]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -40 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3">
            <div className="h-7 w-7 rotate-45 rounded-md bg-gradient-to-br from-purple-500 to-pink-500 shadow-[0_0_20px_rgba(139,92,246,0.6)]" />
            <span className="text-xl font-extrabold tracking-wide">VIRA</span>
          </div>
          <div className="h-2 w-56 overflow-hidden rounded-full border border-white/20 bg-white/10">
            <div className="h-full w-full animate-[loading_1.6s_ease-in-out_infinite] bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400" />
          </div>
          <p className="text-sm text-white/70">Calibrating your interview coach...</p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const ScrollBar = () => {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setProgress(docHeight ? scrollTop / docHeight : 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div
      className="fixed left-0 top-0 z-[1200] h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 shadow-[0_0_10px_rgba(139,92,246,0.5)]"
      style={{ width: `${progress * 100}%` }}
    />
  )
}

function HomePage() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.8,
      touchMultiplier: 1.5,
      infinite: false,
      lerp: 0.1,
    })

    lenis.on('scroll', ScrollTrigger.update)

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000)
    })
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.destroy()
      gsap.ticker.remove(lenis.raf)
    }
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0a0015] text-white">
      <ScrollBar />
      <LoadingOverlay />
      <Background />
      <NavBar />
      <main className="relative z-10">
        <Hero />
        <HighlightStrip />
        <ConversationDemo />
        <HowItWorks />
        <MotivationSplit />
        
        <DepthGrid />
        <Testimonials />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}

export default HomePage


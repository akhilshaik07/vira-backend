import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Lenis from 'lenis'
import CountUp from 'react-countup'
import { ArrowRight, Play, Pause, SkipForward, StopCircle, Menu, X, Users, Star, Rocket, Trophy, Mic, MessageCircleMore, BarChart3, Captions, Zap, Briefcase, Brain, BarChart4, MessageSquare, Volume2, Sparkles, Heart } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './App.css'

gsap.registerPlugin(ScrollTrigger)

const stats = [
  { icon: Users, value: 10247, suffix: '+', label: 'Practice Sessions' },
  { icon: Star, value: 4.9, suffix: '/5', label: 'User Rating', decimals: 1 },
  { icon: Rocket, value: 85, suffix: '%', label: 'Confidence Boost' },
  { icon: Trophy, value: 50, suffix: '+', label: 'Success Stories' },
]

const featureCards = [
  {
    icon: Mic,
    title: 'Real-Time Voice AI',
    desc: 'Not scripted responses. Real conversation that flows naturally, just like talking to a human interviewer.',
    cta: 'Learn More →',
    offset: -30,
  },
  {
    icon: MessageCircleMore,
    title: 'Natural Conversation',
    desc: 'AI that actually listens to what you say and responds intelligently with relevant follow-up questions.',
    cta: 'Learn More →',
    offset: 20,
  },
  {
    icon: BarChart3,
    title: 'Detailed Feedback',
    desc: 'Know exactly where to improve. Get comprehensive scores, personalized insights, and actionable tips after every session.',
    cta: 'See Sample Report →',
    hero: true,
    offset: 0,
  },
  {
    icon: Captions,
    title: 'Live Captions',
    desc: 'See every word as it is spoken in real-time. Perfect for review and understanding your speaking patterns.',
    cta: 'Learn More →',
    offset: 40,
  },
  {
    icon: Zap,
    title: 'Practice Anytime',
    desc: 'No scheduling. No waiting. No judgment. Practice at 3 AM in your pajamas if you want.',
    cta: 'Learn More →',
    offset: -20,
  },
]

const steps = [
  { icon: Briefcase, title: 'Choose Type', desc: 'Select HR interview for soft skills or Technical for coding concepts.' },
  { icon: Mic, title: 'Start Speaking', desc: 'Just talk naturally. VIRA listens and understands you.' },
  { icon: Brain, title: 'AI Responds', desc: 'Get intelligent follow-up questions just like a real interview.' },
  { icon: BarChart4, title: 'Get Feedback', desc: 'Receive detailed scores, insights, and tips to improve.' },
]

const callouts = [
  { icon: Mic, title: 'Voice Recognition', desc: 'Powered by Nova-grade transcription tuned for natural dialogue.' },
  { icon: MessageSquare, title: 'Live Captions', desc: 'See every word as it is spoken with elegant motion.' },
  { icon: Brain, title: 'Smart AI', desc: 'Context-aware prompts deliver human-like follow-ups.' },
  { icon: Volume2, title: 'Natural Voice', desc: 'Polished vocal tones keep practice immersive.' },
]

const highlights = [
  'Human-like follow-ups that adapt in real time',
  'Executive-level clarity scoring on every session',
  'Motion-matched captions for zero-lag comprehension',
  'Confidence boosts proven across 10k+ interviews',
  'Practice rooms that feel like real panels',
  'Parallax-rich UI that keeps you in the zone',
]

const spinePoints = [
  'Calibrate your tone',
  'Answer with confidence',
  'Own the silence',
  'Lead with clarity',
  'Close with conviction',
]

const testimonials = [
  {
    quote: 'VIRA helped me land my dream job at Google! The practice felt so real that my actual interview was a breeze.',
    name: 'Priya S.',
    role: 'Software Engineer at Google',
  },
  {
    quote: 'I went from freezing up in interviews to confidently answering every question. This is a game-changer!',
    name: 'Rahul M.',
    role: 'Backend Developer at Amazon',
  },
  {
    quote: 'The feedback after each session is incredibly detailed. I knew exactly what to improve.',
    name: 'Ananya K.',
    role: 'Product Manager at Microsoft',
  },
  {
    quote: 'As someone with social anxiety, VIRA was perfect. No judgment, just practice. My confidence has skyrocketed.',
    name: 'Vikram T.',
    role: 'Data Analyst',
  },
  {
    quote: 'The AI actually listens and responds intelligently. It is not like those robotic chatbots at all.',
    name: 'Sneha R.',
    role: 'UX Designer at Flipkart',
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
  const stars = useMemo(() => Array.from({ length: 220 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2 + 1,
    opacity: Math.random() * 0.5 + 0.3,
  })), [])

  const shapes = useMemo(() => Array.from({ length: 12 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 60 + 40,
    rotate: Math.random() * 360,
  })), [])

  const particles = useMemo(() => Array.from({ length: 120 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    opacity: Math.random() * 0.5 + 0.3,
  })), [])

  return (
    <div className="bg-layers" aria-hidden>
      <div className="layer layer-1" style={{ transform: `translateY(${scrollY * 0.1}px)` }}>
        <div className="nebula nebula-1" />
        <div className="nebula nebula-2" />
        <div className="nebula nebula-3" />
        {stars.map((star, idx) => (
          <span
            key={`star-${idx}`}
            className="star"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>

      <div className="layer layer-2" style={{ transform: `translateY(${scrollY * 0.3}px)` }}>
        {[...Array(6)].map((_, i) => (
          <span key={`orb-${i}`} className={`orb orb-${i + 1}`} />
        ))}
      </div>

      <div className="layer layer-3" style={{ transform: `translateY(${scrollY * 0.5}px)` }}>
        {shapes.map((shape, i) => (
          <span
            key={`shape-${i}`}
            className="geo"
            style={{
              left: `${shape.x}%`,
              top: `${shape.y}%`,
              width: shape.size,
              height: shape.size,
              transform: `rotate(${shape.rotate}deg)`,
            }}
          />
        ))}
      </div>

      <div className="layer layer-4" style={{ transform: `translateY(${scrollY * 0.7}px)` }}>
        {particles.map((p, i) => (
          <span
            key={`particle-${i}`}
            className="particle"
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, opacity: p.opacity }}
          />
        ))}
      </div>

      <div className="layer layer-5" style={{ transform: `translateY(${scrollY * 0.8}px)` }}>
        <div className="mesh" />
      </div>
    </div>
  )
}

const NavBar = () => {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={`nav ${scrolled ? 'nav-scrolled' : ''}`}>
      <div className="nav-inner">
        <div className="logo-wrap">
          <div className="logo-diamond" />
          <span className="logo-text">VIRA</span>
        </div>
        <div className="nav-links">
          {['Home', 'Interview', 'Motivation', 'About', 'Resources'].map((item) => (
            <a key={item} href={`#${item.toLowerCase()}`} className="nav-link">
              {item}
            </a>
          ))}
        </div>
        <button className="nav-login">
          <span>Login</span>
          <ArrowRight size={16} />
        </button>
        <button className="nav-burger" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.25 }}
          >
            {['Home', 'Interview', 'Motivation', 'About', 'Resources'].map((item, idx) => (
              <motion.a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="mobile-link"
                onClick={() => setOpen(false)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
                {item}
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

const Hero = () => {
  return (
    <section className="hero" id="home">
      <motion.div className="floating-badge" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <motion.span animate={{ rotate: 360, scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 4, ease: 'linear' }}>
          <Sparkles size={16} />
        </motion.span>
        <span>AI-Powered Interview Practice</span>
      </motion.div>

      <div className="hero-lines">
        <AnimatedLetters text="SPEAK" delay={0.15} className="hero-line hero-big" />
        <AnimatedLetters text="WITH CLARITY," delay={0.3} className="hero-line hero-sub" subtle />
        <AnimatedLetters text="LEAD" delay={0.45} className="hero-line hero-gradient" />
        <AnimatedLetters text="WITH CONFIDENCE" delay={0.65} className="hero-line hero-sub" subtle />
      </div>

      <motion.p className="hero-subhead" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}>
        Transform your interview anxiety into interview mastery with AI that listens, responds, and helps you grow.
      </motion.p>

      <motion.div className="hero-cta" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }}>
        <button className="cta primary">
          <Play size={16} />
          <span>Start Practicing Now</span>
        </button>
        <button className="cta secondary">
          <Play size={16} />
          <span>Watch How It Works</span>
        </button>
      </motion.div>

      <div className="scroll-indicator">
        <div className="mouse">
          <div className="mouse-ball" />
        </div>
        <span>Scroll to explore</span>
      </div>
    </section>
  )
}

const AnimatedLetters = ({ text, delay = 0, className, subtle = false }) => (
  <div className={className}>
    {text.split('').map((char, idx) => (
      <motion.span
        key={`${char}-${idx}`}
        initial={{ opacity: 0, y: 80, scale: subtle ? 1 : 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: delay + idx * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={char === ' ' ? 'space' : ''}
      >
        {char}
      </motion.span>
    ))}
  </div>
)

const SocialProof = () => {
  return (
    <section className="social-proof" id="interview">
      <div className="stats-box">
        {stats.map((stat, idx) => (
          <div className="stat" key={stat.label}>
            <div className="stat-icon">
              <stat.icon size={20} />
            </div>
            <div className="stat-number">
                <CountUp
                  start={0}
                  end={stat.value}
                  duration={2}
                  decimals={stat.decimals || 0}
                  suffix={stat.suffix || ''}
                  delay={0.4 + idx * 0.1}
                />
            </div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
        <div className="stat-divider" />
      </div>
    </section>
  )
}

const HighlightStrip = () => {
  return (
    <section className="highlight-strip">
      <div className="marquee">
        <div className="marquee-track">
          {[...highlights, ...highlights].map((item, idx) => (
            <span key={`hl-${idx}`} className="marquee-item">
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

const DepthGrid = () => {
  return (
    <section className="depth" id="depth">
      <div className="section-head">
        <p className="eyebrow">Go Deeper</p>
        <div className="underline" />
        <h2>Own Every Moment</h2>
      </div>
      <div className="scrub-line">
        <div className="scrub-fill" />
      </div>
      <div className="depth-grid">
        {deepDive.map((item, idx) => (
          <motion.article
            key={item.title}
            className="depth-card"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true, amount: 0.3 }}
          >
            <span className="depth-badge">{item.badge}</span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
            <div className="depth-meter">
              <span />
              <span />
              <span />
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

const LightningRail = () => {
  return (
    <div className="lightning-rail" aria-hidden>
      <svg viewBox="0 0 80 800" preserveAspectRatio="none">
        <defs>
          <linearGradient id="lightningGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="50%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <path
          className="bolt"
          d="M30 0 L12 80 L36 150 L16 230 L34 320 L18 420 L30 520 L14 620 L38 700 L22 780"
          stroke="url(#lightningGrad)"
        />
      </svg>
      <div className="rail-badges">
        {spinePoints.map((point, idx) => (
          <span key={point} style={{ top: `${10 + idx * 18}%`, animationDelay: `${idx * 0.25}s` }}>
            {point}
          </span>
        ))}
      </div>
    </div>
  )
}

const Features = () => {
  return (
    <section className="features" id="motivation">
      <div className="section-head">
        <p className="eyebrow">Why VIRA is</p>
        <div className="underline" />
        <h2>Different</h2>
      </div>
      <div className="feature-grid">
        {featureCards.map((card, idx) => (
          <motion.article
            key={card.title}
            className={`feature-card ${card.hero ? 'feature-hero' : ''}`}
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true, amount: 0.2 }}
            style={{ '--parallax-offset': `${card.offset}px` }}
          >
            <div className="feature-icon">
              <card.icon size={22} />
            </div>
            <h3>{card.title}</h3>
            <p>{card.desc}</p>
            <span className="feature-cta">
              {card.cta}
              <ArrowRight size={16} />
            </span>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

const Timeline = () => {
  const lineRef = useRef(null)

  useEffect(() => {
    const el = lineRef.current
    if (!el) return
    const length = el.getTotalLength()
    el.style.strokeDasharray = `${length}`
    el.style.strokeDashoffset = `${length}`
    ScrollTrigger.create({
      trigger: '.timeline',
      start: 'top bottom',
      end: 'bottom top',
      scrub: 1,
      onUpdate: (self) => {
        const progress = self.progress
        el.style.strokeDashoffset = `${length * (1 - progress)}`
      },
    })
  }, [])

  return (
    <section className="timeline" id="about">
      <div className="section-head">
        <p className="eyebrow">How It</p>
        <div className="underline" />
        <h2>Works</h2>
        <p className="section-sub">Four simple steps to interview confidence</p>
      </div>

      <div className="timeline-track">
        <svg className="timeline-line" viewBox="0 0 1000 80" preserveAspectRatio="none">
          <defs>
            <linearGradient id="timelineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <path ref={lineRef} d="M20 40 C 200 10 400 70 600 40 C 750 20 900 60 980 40" stroke="url(#timelineGrad)" />
        </svg>
        <div className="timeline-nodes">
          {steps.map((step, idx) => (
            <div className="timeline-node" key={step.title}>
              <motion.div
                className="node-circle"
                initial={{ scale: 0.8, opacity: 0.3 }}
                whileInView={{ scale: 1, opacity: 1, boxShadow: '0 0 30px rgba(139,92,246,0.5)' }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                viewport={{ once: true }}
              >
                {idx + 1}
              </motion.div>
              <motion.div className="step-card" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + idx * 0.1 }} viewport={{ once: true }}>
                <div className="step-icon">
                  <step.icon size={18} />
                </div>
                <h4>{step.title}</h4>
                <p>{step.desc}</p>
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const DemoPreview = () => {
  return (
    <section className="demo" id="resources">
      <div className="section-head align-left">
        <p className="eyebrow">See VIRA in</p>
        <div className="underline" />
        <h2>Action</h2>
        <p className="section-sub">Experience the future of interview preparation</p>
      </div>

      <div className="demo-grid">
        <div className="callouts">
          {callouts.map((item, idx) => (
            <motion.div
              key={item.title}
              className="callout"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.12 }}
              viewport={{ once: true, amount: 0.3 }}
            >
              <div className="callout-icon">
                <item.icon size={18} />
              </div>
              <div>
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div className="device" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }}>
          <div className="device-orb orb-a" />
          <div className="device-orb orb-b" />
          <div className="device-frame">
            <div className="device-header">
              <span className="dot red" />
              <span className="dot yellow" />
              <span className="dot green" />
            </div>
            <div className="device-screen">
              <div className="listening">
                <Mic size={14} /> VIRA is listening...
              </div>
              <div className="caption">
                <span className="typewriter">Tell me about a time when you had to lead a team through a difficult project...</span>
                <span className="cursor">|</span>
              </div>
              <div className="waveform">
                {Array.from({ length: 28 }).map((_, i) => (
                  <span key={`bar-${i}`} style={{ animationDelay: `${i * 0.05}s` }} />
                ))}
              </div>
              <div className="controls">
                <button>
                  <Pause size={16} /> Pause
                </button>
                <button>
                  <SkipForward size={16} /> Skip
                </button>
                <button>
                  <StopCircle size={16} /> End
                </button>
              </div>
            </div>
          </div>
          <div className="device-reflection" />
        </motion.div>
      </div>
    </section>
  )
}

const Testimonials = () => {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setActive((p) => (p + 1) % testimonials.length), 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <section className="testimonials" id="testimonials">
      <div className="section-head">
        <p className="eyebrow">What Users</p>
        <div className="underline" />
        <h2>Say</h2>
        <p className="section-sub">Join thousands who transformed their interview skills</p>
      </div>

      <div className="testimonial-stack">
        {testimonials.map((item, idx) => {
          const position = (idx - active + testimonials.length) % testimonials.length
          return (
            <div
              key={item.name}
              className="testimonial-card"
              style={{
                '--z': testimonials.length - position,
                '--scale': 1 - position * 0.05,
                '--offset': `${position * 18}px`,
                opacity: position > 3 ? 0 : 1 - position * 0.25,
              }}
            >
              <div className="quote-mark">“</div>
              <p className="quote">{item.quote}</p>
              <div className="stars">{'★★★★★'}</div>
              <div className="author">
                <div className="avatar" />
                <div>
                  <div className="name">{item.name}</div>
                  <div className="role">{item.role}</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="carousel-controls">
        <button onClick={() => setActive((p) => (p - 1 + testimonials.length) % testimonials.length)}>‹</button>
        <div className="dots">
          {testimonials.map((_, i) => (
            <span key={i} className={i === active ? 'active' : ''} onClick={() => setActive(i)} />
          ))}
        </div>
        <button onClick={() => setActive((p) => (p + 1) % testimonials.length)}>›</button>
      </div>
    </section>
  )
}

const FinalCTA = () => {
  return (
    <section className="final-cta" id="cta">
      <motion.h3 initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        Ready to Ace Your Next Interview?
      </motion.h3>
      <motion.p initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} viewport={{ once: true }}>
        Join 10,000+ people who transformed their interview anxiety into confidence. Start practicing for free today.
      </motion.p>
      <motion.div className="hero-cta" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} viewport={{ once: true }}>
        <button className="cta primary large">
          <Play size={18} />
          <span>Start Free Practice</span>
        </button>
        <button className="cta secondary">
          <Play size={16} />
          <span>View Demo</span>
        </button>
      </motion.div>
      <div className="trust">
        <span>✓ No credit card required</span>
        <span>✓ Free forever for basic use</span>
        <span>✓ Setup in 30 seconds</span>
      </div>
    </section>
  )
}

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <div className="logo-wrap">
            <div className="logo-diamond" />
            <span className="logo-text">VIRA</span>
          </div>
          <p className="footer-tag">Speak with Clarity, Lead with Confidence</p>
          <p className="footer-desc">AI-powered interview practice that helps you build real confidence through realistic conversations.</p>
          <div className="socials">
            {['X', 'LinkedIn', 'GitHub', 'Instagram'].map((s) => (
              <a key={s} href="#" className="social-link">
                {s}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h5>Product</h5>
          {['Features', 'How It Works', 'Pricing (Coming Soon)', 'Roadmap'].map((item) => (
            <a key={item} href="#" className="footer-link">
              {item}
            </a>
          ))}
        </div>

        <div>
          <h5>Resources</h5>
          {['Question Bank', 'Interview Tips', 'Blog', 'Help Center'].map((item) => (
            <a key={item} href="#" className="footer-link">
              {item}
            </a>
          ))}
        </div>

        <div>
          <h5>Company</h5>
          {['About', 'Contact', 'Privacy Policy', 'Terms of Service'].map((item) => (
            <a key={item} href="#" className="footer-link">
              {item}
            </a>
          ))}
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2024 VIRA. All rights reserved.</span>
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
        <motion.div className="loading" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.6 }}>
          <div className="logo-wrap big">
            <div className="logo-diamond" />
            <span className="logo-text">VIRA</span>
          </div>
          <div className="loading-bar">
            <div className="loading-fill" />
          </div>
          <p className="loading-text">Calibrating your interview coach...</p>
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
  return <div className="scrollbar" style={{ width: `${progress * 100}%` }} />
}

function App() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })

    const raf = (time) => {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)
    return () => lenis.destroy()
  }, [])

  return (
    <div className="page">
      <ScrollBar />
      <LoadingOverlay />
      <Background />
      <LightningRail />
      <NavBar />
      <main>
        <Hero />
        <SocialProof />
        <HighlightStrip />
        <Features />
        <Timeline />
        <DemoPreview />
        <DepthGrid />
        <Testimonials />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}

export default App

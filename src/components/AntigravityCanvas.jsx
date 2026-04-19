import { useEffect, useRef, useCallback } from 'react'

/**
 * AntigravityCanvas — "Breathing Particles"
 * ──────────────────────────────────────────
 * Dense, organic cloud of living particles that breathe, drift, and
 * respond to the cursor. Each particle's color smoothly cycles through
 * a white → blue → ice → dark-blue → stone → sky → white gradient loop.
 */

/* ── live color gradient stops ── */
const COLOR_STOPS = [
  { r: 255, g: 255, b: 255 },   // white
  { r: 96, g: 165, b: 250 },    // blue
  { r: 224, g: 242, b: 254 },   // ice white
  { r: 30, g: 64, b: 175 },     // dark blue
  { r: 168, g: 162, b: 158 },   // stone
  { r: 56, g: 189, b: 248 },    // sky
  { r: 255, g: 255, b: 255 },   // white (loop)
]

/** Interpolate between color stops based on a 0→1 progress value */
function lerpGradient(progress) {
  const p = ((progress % 1) + 1) % 1  // ensure 0-1
  const segments = COLOR_STOPS.length - 1
  const segment = p * segments
  const idx = Math.floor(segment)
  const t = segment - idx

  const c1 = COLOR_STOPS[Math.min(idx, segments)]
  const c2 = COLOR_STOPS[Math.min(idx + 1, segments)]

  return {
    r: Math.round(c1.r + (c2.r - c1.r) * t),
    g: Math.round(c1.g + (c2.g - c1.g) * t),
    b: Math.round(c1.b + (c2.b - c1.b) * t),
  }
}

const CFG = {
  /* particle budget */
  count: 900,
  minCount: 400,

  /* sizing */
  baseRadius: 1.0,
  maxRadius: 2.4,

  /* breathing pulse */
  pulseSpeed: 0.0008,
  pulseAmp: 0.55,
  alphaBase: 0.18,
  alphaAmp: 0.28,

  /* color cycling */
  colorSpeed: 0.00012,    // how fast colours shift (radians/ms)
  colorSpeedVar: 0.4,     // ±40% individual speed variance

  /* drift */
  driftSpeed: 0.12,

  /* mouse interaction */
  mouseRadius: 200,
  mouseExhaleScale: 1.8,
  mouseExhaleAlpha: 0.6,

  /* glow */
  glowThreshold: 0.55,
  glowRadiusMul: 4,

  /* constellation links */
  linkDist: 100,
  linkAlpha: 0.06,
}

/* ── particle factory ── */
function spawnParticle(w, h) {
  const depth = Math.random()
  const r = CFG.baseRadius + depth * (CFG.maxRadius - CFG.baseRadius)

  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * CFG.driftSpeed * (0.3 + depth * 0.7),
    vy: (Math.random() - 0.5) * CFG.driftSpeed * (0.3 + depth * 0.7),
    baseR: r,
    r,
    color: { r: 255, g: 255, b: 255 },  // will be computed each frame
    depth,
    /* breathing phase */
    phase: Math.random() * Math.PI * 2,
    pulseMul: 0.7 + Math.random() * 0.6,
    /* color cycling — each particle starts at a random point in the gradient */
    colorPhase: Math.random(),
    colorSpeedMul: 1 - CFG.colorSpeedVar + Math.random() * CFG.colorSpeedVar * 2,
    /* alpha */
    baseAlpha: CFG.alphaBase + depth * CFG.alphaAmp,
    alpha: 0,
  }
}

/* ── component ── */
export default function AntigravityCanvas({ className = '' }) {
  const canvasRef = useRef(null)
  const particles = useRef([])
  const mouse = useRef({ x: -9999, y: -9999, active: false })
  const raf = useRef(null)
  const size = useRef({ w: 0, h: 0 })
  const startTime = useRef(performance.now())

  /* initialise particle pool */
  const init = useCallback((w, h) => {
    const n = Math.max(CFG.minCount, Math.min(CFG.count, Math.floor(w * h * 0.0004)))
    const arr = []
    for (let i = 0; i < n; i++) arr.push(spawnParticle(w, h))
    particles.current = arr
  }, [])

  useEffect(() => {
    const cvs = canvasRef.current
    if (!cvs) return
    const ctx = cvs.getContext('2d', { alpha: true })

    /* ── resize handler ── */
    const resize = () => {
      const parent = cvs.parentElement
      const rect = parent.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const w = rect.width
      const h = rect.height
      cvs.width = w * dpr
      cvs.height = h * dpr
      cvs.style.width = `${w}px`
      cvs.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const prev = size.current
      size.current = { w, h }

      if (prev.w === 0 || particles.current.length === 0) {
        init(w, h)
      } else {
        const sx = w / prev.w
        const sy = h / prev.h
        particles.current.forEach((p) => { p.x *= sx; p.y *= sy })
      }
    }

    /* ── input ── */
    const onMove = (e) => {
      const r = cvs.getBoundingClientRect()
      mouse.current.x = e.clientX - r.left
      mouse.current.y = e.clientY - r.top
      mouse.current.active = true
    }
    const onLeave = () => { mouse.current.active = false }

    /* ── render loop ── */
    const draw = () => {
      const { w, h } = size.current
      const t = performance.now() - startTime.current
      const pts = particles.current
      const m = mouse.current

      ctx.clearRect(0, 0, w, h)

      /* update every particle */
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]

        /* ── breathing pulse ── */
        const sine = Math.sin(t * CFG.pulseSpeed * p.pulseMul + p.phase)  // -1 → 1
        const breath = 0.5 + sine * 0.5                                    //  0 → 1

        /* ── live color cycling ── */
        const colorProgress = (p.colorPhase + t * CFG.colorSpeed * p.colorSpeedMul) % 1
        p.color = lerpGradient(colorProgress)

        let pulseR = p.baseR * (1 + CFG.pulseAmp * (breath - 0.5))
        let pulseA = p.baseAlpha * (0.6 + breath * 0.4)

        /* ── mouse exhale ── */
        if (m.active) {
          const dx = p.x - m.x
          const dy = p.y - m.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < CFG.mouseRadius) {
            const proximity = 1 - dist / CFG.mouseRadius          // 1 at centre → 0 at edge
            const ease = proximity * proximity                     // quadratic ease
            pulseR *= 1 + (CFG.mouseExhaleScale - 1) * ease * p.depth
            pulseA = Math.min(1, pulseA + CFG.mouseExhaleAlpha * ease * p.depth)

            /* gentle push away */
            if (dist > 0) {
              const push = ease * 0.35 * p.depth
              p.vx += (dx / dist) * push
              p.vy += (dy / dist) * push
            }
          }
        }

        p.r = pulseR
        p.alpha = pulseA

        /* ── organic drift ── */
        /* add slow sine-wave wobble per particle */
        p.vx += Math.sin(t * 0.00025 + i * 1.7) * 0.004
        p.vy += Math.cos(t * 0.00030 + i * 2.3) * 0.004

        /* dampen toward base speed so particles don't accelerate forever */
        p.vx *= 0.992
        p.vy *= 0.992

        p.x += p.vx
        p.y += p.vy

        /* wrap edges */
        if (p.x < -20) p.x += w + 40
        if (p.x > w + 20) p.x -= w + 40
        if (p.y < -20) p.y += h + 40
        if (p.y > h + 20) p.y -= h + 40

        /* ── draw glow (deeper particles) ── */
        if (p.depth > CFG.glowThreshold || (m.active && p.alpha > 0.35)) {
          const gr = p.r * CFG.glowRadiusMul
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr)
          g.addColorStop(0, `rgba(${p.color.r},${p.color.g},${p.color.b},${p.alpha * 0.12})`)
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.beginPath()
          ctx.arc(p.x, p.y, gr, 0, Math.PI * 2)
          ctx.fillStyle = g
          ctx.fill()
        }

        /* ── draw core dot ── */
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${p.alpha})`
        ctx.fill()
      }

      /* ── constellation links (only between nearby bright particles) ── */
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].depth < 0.35) continue            // skip far particles
        for (let j = i + 1; j < pts.length; j++) {
          if (pts[j].depth < 0.35) continue
          const dx = pts[i].x - pts[j].x
          const dy = pts[i].y - pts[j].y
          const d2 = dx * dx + dy * dy
          if (d2 > CFG.linkDist * CFG.linkDist) continue

          const dist = Math.sqrt(d2)
          const fade = (1 - dist / CFG.linkDist)
          const lineA = fade * CFG.linkAlpha * Math.min(pts[i].alpha, pts[j].alpha) * 2

          if (lineA < 0.003) continue

          const c1 = pts[i].color, c2 = pts[j].color
          ctx.beginPath()
          ctx.moveTo(pts[i].x, pts[i].y)
          ctx.lineTo(pts[j].x, pts[j].y)
          ctx.strokeStyle = `rgba(${(c1.r + c2.r) >> 1},${(c1.g + c2.g) >> 1},${(c1.b + c2.b) >> 1},${lineA})`
          ctx.lineWidth = 0.4
          ctx.stroke()
        }
      }

      raf.current = requestAnimationFrame(draw)
    }

    /* ── bootstrap ── */
    resize()
    window.addEventListener('resize', resize)
    cvs.parentElement.addEventListener('mousemove', onMove)
    cvs.addEventListener('mousemove', onMove)
    cvs.addEventListener('mouseleave', onLeave)
    raf.current = requestAnimationFrame(draw)

    return () => {
      window.removeEventListener('resize', resize)
      cvs.parentElement?.removeEventListener('mousemove', onMove)
      cvs.removeEventListener('mousemove', onMove)
      cvs.removeEventListener('mouseleave', onLeave)
      if (raf.current) cancelAnimationFrame(raf.current)
    }
  }, [init])

  return (
    <canvas
      ref={canvasRef}
      className={`antigravity-canvas ${className}`}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  )
}

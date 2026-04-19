import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Menu, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const links = [
  { label: 'Home', href: '/' },
  { label: 'Interview', href: '/interview' },
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/#about' },
  { label: 'Resources', href: '/#resources' },
]

const NavLink = ({ link, children, className, onClick, ...rest }) => {
  const location = useLocation()
  const navigate = useNavigate()

  const handleClick = (e) => {
    onClick?.(e)
    // Hash link on current page or home page
    if (link.href.includes('#')) {
      const hash = link.href.split('#')[1]
      if (location.pathname === '/') {
        e.preventDefault()
        const el = document.getElementById(hash)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      } else {
        e.preventDefault()
        navigate('/')
        setTimeout(() => {
          const el = document.getElementById(hash)
          if (el) el.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      }
    }
  }

  // Pure route link (no hash)
  if (!link.href.includes('#')) {
    return (
      <Link to={link.href} className={className} onClick={onClick} {...rest}>
        {children}
      </Link>
    )
  }

  return (
    <a href={link.href} className={className} onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}

function NavBar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed left-0 top-0 z-[1100] w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/10 bg-[#0a0015]/80 backdrop-blur-xl shadow-[0_10px_50px_rgba(0,0,0,0.35)]'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <Link to="/" className="flex items-center gap-2 text-white transition hover:scale-[1.03]">
          <img src="/interview.svg" alt="VIRA" className="h-8 w-8" />
          <span className="text-lg font-extrabold tracking-wide">VIRA</span>
        </Link>

        <div className="hidden items-center gap-6 text-l font-semibold text-white/80 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.href}
              link={link}
              className="group relative px-1 py-2 uppercase tracking-[0.06em] transition hover:text-white"
            >
              <span className="relative">
                {link.label.split('').map((char, i) => (
                  <span
                    key={i}
                    className="relative inline-block"
                    style={{ zIndex: i % 2 === 0 ? 1 : 3 }}
                  >
                    {char}
                  </span>
                ))}
                <span 
                  className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-gradient-to-r from-purple-500 via-green-500 to-cyan-400 origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100"
                  style={{ zIndex: 2 }}
                />
              </span>
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <button className="hidden items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.25)] transition hover:scale-[1.03] hover:border-white/40 lg:inline-flex">
            <span>Login</span>
            <ArrowRight size={16} />
          </button>
          <button
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-white transition hover:border-white/40 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.25 }}
            className="absolute right-5 top-[70px] w-[min(320px,90vw)] rounded-2xl border border-white/15 bg-[#0a0015]/95 p-5 shadow-2xl backdrop-blur-lg lg:hidden"
          >
            <div className="flex flex-col gap-3 text-sm font-semibold text-white/90">
              {links.map((link, idx) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <NavLink
                    link={link}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl border border-white/10 bg-white/5 px-4 py-3 uppercase tracking-[0.08em] text-white hover:border-white/30"
                  >
                    {link.label}
                  </NavLink>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

export default NavBar

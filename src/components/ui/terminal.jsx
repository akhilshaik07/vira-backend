import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

export const Terminal = ({ children, className }) => {
  return (
    <div
      className={cn(
        "relative rounded-xl border border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl overflow-hidden w-full h-full flex flex-col font-mono text-xs sm:text-sm",
        className
      )}
    >
      {/* macOS Terminal Header */}
      <div className="flex items-center space-x-2 px-4 py-3 border-b border-white/5 bg-white/5">
        <div className="w-3 h-3 rounded-full bg-red-500/80" />
        <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
        <div className="w-3 h-3 rounded-full bg-green-500/80" />
        <span className="text-white/40 font-sans text-xs ml-4 tracking-wider">bash — vira-assistant</span>
      </div>

      {/* Terminal Body */}
      <div className="flex-1 p-4 sm:p-6 overflow-y-auto w-full text-left space-y-2">
        {children}
      </div>
    </div>
  )
}

export const TypingAnimation = ({ children, delay = 0, className }) => {
  const [displayedText, setDisplayedText] = useState('')
  const [started, setStarted] = useState(false)

  const textToType = typeof children === 'string' ? children : String(children || '')

  useEffect(() => {
    let timeoutId
    let typeIntervalId

    // Start delay
    timeoutId = setTimeout(() => {
      setStarted(true)
      let index = 0
      typeIntervalId = setInterval(() => {
        setDisplayedText(textToType.substring(0, index + 1))
        index++
        if (index === textToType.length) {
          clearInterval(typeIntervalId)
        }
      }, 40) // Typing speed
    }, delay)

    return () => {
      clearTimeout(timeoutId)
      clearInterval(typeIntervalId)
    }
  }, [textToType, delay])

  if (!started) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn("text-white/80 font-mono tracking-tight", className)}
    >
      {displayedText}
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
        className="inline-block w-2.5 h-4 bg-white/60 ml-1 align-middle"
      />
    </motion.div>
  )
}

export const AnimatedSpan = ({ children, delay = 0, className }) => {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const p = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(p)
  }, [delay])

  if (!visible) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("font-mono font-medium tracking-tight whitespace-pre-wrap ml-6", className)}
    >
      {children}
    </motion.div>
  )
}

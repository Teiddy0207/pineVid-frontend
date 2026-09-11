'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'

// Mounted once in the root layout so it never remounts on navigation —
// only the effect below re-fires when the pathname changes.
export function RouteProgressBar() {
  const pathname = usePathname()
  const [progressing, setProgressing] = useState(false)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    setProgressing(true)
    const timer = setTimeout(() => setProgressing(false), 450)
    return () => clearTimeout(timer)
  }, [pathname])

  if (reducedMotion) return null

  return (
    <AnimatePresence>
      {progressing && (
        <motion.div
          key={`progress-${pathname}`}
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            scaleX: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
            opacity: { duration: 0.2, delay: 0.25 },
          }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            transformOrigin: '0% 50%',
            background: 'linear-gradient(90deg, #ff4757 0%, #ff6b81 50%, #7c3aed 100%)',
            boxShadow: '0 0 14px rgba(255, 71, 87, 0.85), 0 0 6px rgba(255, 71, 87, 0.6)',
            zIndex: 99999,
            pointerEvents: 'none',
          }}
        />
      )}
    </AnimatePresence>
  )
}

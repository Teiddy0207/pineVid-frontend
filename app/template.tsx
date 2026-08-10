'use client'

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [progressing, setProgressing] = useState(false)

  useEffect(() => {
    setProgressing(true)
    const timer = setTimeout(() => setProgressing(false), 450)
    return () => clearTimeout(timer)
  }, [pathname])

  return (
    <>
      {/* Top Page Transition Progress Line */}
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

      {/* Page Entrance Animation */}
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{
          duration: 0.38,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="w-full h-full flex flex-col flex-1 min-w-0"
      >
        {children}
      </motion.div>
    </>
  )
}


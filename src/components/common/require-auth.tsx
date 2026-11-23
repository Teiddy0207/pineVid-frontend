'use client'

import React, { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { getAuthToken } from '@/src/lib/api/client'

/**
 * Renders its children only for a signed-in user. A guest is sent to
 * /login?next=<current page> before anything account-specific is shown: no
 * placeholder profile, upload form or stream settings appear even for a
 * moment. The session lives in the browser (localStorage / cookie), so the
 * check runs on the client; the API still refuses guests on its own (401).
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    if (getAuthToken()) {
      setAllowed(true)
      return
    }
    setAllowed(false)
    const next = pathname + window.location.search
    router.replace(`/login?next=${encodeURIComponent(next)}`)
  }, [pathname, router])

  if (!allowed) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
        Vui lòng đăng nhập để tiếp tục…
      </div>
    )
  }
  return <>{children}</>
}

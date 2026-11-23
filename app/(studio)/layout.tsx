import React from 'react'
import { AppShell } from '@/src/components/layout/app-shell'
import { RequireAuth } from '@/src/components/common/require-auth'

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AppShell>
      <RequireAuth>{children}</RequireAuth>
    </AppShell>
  )
}

import React from 'react'
import { AppShell } from '@/src/components/layout/app-shell'

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppShell>{children}</AppShell>
}

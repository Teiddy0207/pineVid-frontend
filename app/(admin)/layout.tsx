import React from 'react'
import { AdminShell } from '@/src/components/layout/admin-shell'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminShell>{children}</AdminShell>
}

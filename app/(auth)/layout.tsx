import React from 'react'
import { PageTransition } from '@/src/components/layout/page-transition'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PageTransition>{children}</PageTransition>
}

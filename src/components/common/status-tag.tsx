import React from 'react'
import { JobStatusType } from '@/src/types'

export function StatusTag({ status }: { status: JobStatusType }) {
  return (
    <span className={`job-status status-${status.toLowerCase().replace(/\s+/g, '-')}`}>
      <i />
      {status}
    </span>
  )
}

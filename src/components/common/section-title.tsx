import React from 'react'
import { ChevronRight } from 'lucide-react'

interface SectionTitleProps {
  title: string
  action?: string
  onActionClick?: () => void
}

export function SectionTitle({ title, action, onActionClick }: SectionTitleProps) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {action && (
        <button className="text-link" onClick={onActionClick}>
          {action}
          <ChevronRight size={15} />
        </button>
      )}
    </div>
  )
}

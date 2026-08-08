import React from 'react'
import { ChevronRight } from 'lucide-react'

interface SectionTitleProps {
  eyebrow?: string
  title: string
  action?: string
  onActionClick?: () => void
}

export function SectionTitle({ eyebrow, title, action, onActionClick }: SectionTitleProps) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="text-link" onClick={onActionClick}>
          {action}
          <ChevronRight size={15} />
        </button>
      )}
    </div>
  )
}

import React from 'react'

interface AvatarProps {
  text: string
  size?: 'normal' | 'large'
}

export function Avatar({ text, size = 'normal' }: AvatarProps) {
  return (
    <span className={`avatar ${size === 'large' ? 'avatar-large' : ''}`}>
      {text}
    </span>
  )
}

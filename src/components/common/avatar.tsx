import React from 'react'

interface AvatarProps {
  text: string
  image?: string
  src?: string
  size?: 'normal' | 'large'
}

export function Avatar({ text, image, src, size = 'normal' }: AvatarProps) {
  const avatarSrc = src || image

  if (avatarSrc) {
    return (
      <span className={`avatar ${size === 'large' ? 'avatar-large' : ''} overflow-hidden p-0 border border-white/10`}>
        <img src={avatarSrc} alt={text} className="w-full h-full object-cover rounded-full" />
      </span>
    )
  }

  return (
    <span className={`avatar ${size === 'large' ? 'avatar-large' : ''}`}>
      {text}
    </span>
  )
}

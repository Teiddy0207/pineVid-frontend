'use client'

import React, { useState } from 'react'
import { MoreHorizontal, ChevronRight } from 'lucide-react'
import { Avatar } from '@/src/components/common/avatar'

export function ChatPanel() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    'This is incredible, look at that nebula ✨',
    'The colors are unreal!',
    'What telescope are you using?',
    'first time catching a live stream here — hi everyone',
  ])

  return (
    <aside className="chat-panel">
      <div className="chat-heading">
        <div>
          <strong>Live chat</strong>
          <small>
            <i /> 24,812 viewers
          </small>
        </div>
        <button aria-label="More options">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="chat-messages">
        {messages.map((m, i) => (
          <div className="chat-message" key={`${m}-${i}`}>
            <Avatar text={['JM', 'A', 'NS', 'TK'][i % 4]} />
            <span>
              <strong>{['julesm', 'alex_r', 'nora.stars', 'the_kid'][i % 4]}</strong>
              {m}
            </span>
          </div>
        ))}
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (message.trim()) {
            setMessages([...messages, message.trim()])
            setMessage('')
          }
        }}
      >
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Say something..."
        />
        <button aria-label="Send message">
          <ChevronRight size={17} />
        </button>
      </form>
    </aside>
  )
}

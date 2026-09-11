'use client'

import React, { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Sparkles, Gamepad2, Music, FlaskConical, Plane, Clapperboard, Coffee, ChevronRight, Loader2 } from 'lucide-react'
import { authApi } from '@/src/lib/api/auth'

const CATEGORIES = [
  { name: 'Gaming', icon: Gamepad2, blurb: 'Thể thao điện tử, chơi game, hướng dẫn' },
  { name: 'Music', icon: Music, blurb: 'Buổi diễn trực tiếp, cover, MV' },
  { name: 'Science', icon: FlaskConical, blurb: 'Khám phá & thí nghiệm' },
  { name: 'Travel', icon: Plane, blurb: 'Phượt, du lịch, khám phá' },
  { name: 'Film', icon: Clapperboard, blurb: 'Hậu trường & điện ảnh' },
  { name: 'Lifestyle', icon: Coffee, blurb: 'Vlog, thói quen, đời sống' },
]

export function CategoryPickerView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next') || '/'

  const [selected, setSelected] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const toggle = (name: string) => {
    setSelected((prev) => (prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]))
  }

  const handleContinue = async () => {
    if (selected.length === 0) {
      router.push(next)
      return
    }
    setSubmitting(true)
    try {
      await authApi.setPreferences(selected)
    } catch (err) {
      console.error('[Onboarding] Failed to save preferences:', err)
    } finally {
      setSubmitting(false)
      router.push(next)
    }
  }

  return (
    <div className="auth-page-wrapper">
      <div className="auth-bg-glow-1" />
      <div className="auth-bg-glow-2" />

      <div className="max-w-2xl mx-auto px-6 py-16 relative z-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 text-coral font-bold text-sm mb-3">
            <Sparkles size={16} /> Chào mừng đến với PipeVid
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            Bạn thích thể loại nào nhất?
          </h1>
          <p className="text-sm text-zinc-400">
            Chọn 1 hoặc nhiều thể loại — chúng tôi sẽ gợi ý video phù hợp ngay từ trang chủ.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-10">
          {CATEGORIES.map(({ name, icon: Icon, blurb }) => {
            const isSelected = selected.includes(name)
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggle(name)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  isSelected
                    ? 'border-coral bg-coral/10 shadow-lg shadow-coral/10'
                    : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                }`}
              >
                <Icon size={22} className={isSelected ? 'text-coral' : 'text-zinc-400'} />
                <div className={`mt-2.5 font-semibold text-sm ${isSelected ? 'text-white' : 'text-zinc-200'}`}>
                  {name}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">{blurb}</div>
              </button>
            )
          })}
        </div>

        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.push(next)}
            disabled={submitting}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors disabled:opacity-50"
          >
            Bỏ qua
          </button>
          <button
            type="button"
            onClick={handleContinue}
            disabled={submitting}
            className="coral-button auth-submit inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Đang lưu...
              </>
            ) : (
              <>
                Tiếp tục <ChevronRight size={16} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

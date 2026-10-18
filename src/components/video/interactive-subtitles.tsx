'use client'

import React, { useState, useEffect } from 'react'
import { Volume2, Bookmark, Check, X, Languages, Sparkles, BookOpen } from 'lucide-react'
import { API_BASE_URL } from '@/src/lib/config'
import { lookupWordAsync, speakWord, DictionaryResult } from '@/src/lib/utils/dictionary'
import { saveWordAsync, isWordSaved } from '@/src/lib/utils/vocabulary-store'

interface SubtitleCue {
  id: string
  start_sec: number
  end_sec: number
  text_en: string
  text_vi: string
}

interface InteractiveSubtitlesProps {
  category?: string
  videoTitle?: string
  videoId?: string
  onPauseVideo?: () => void
  currentTimeSec?: number
}

export type SubtitleMode = 'off' | 'en' | 'vi' | 'dual'

export function InteractiveSubtitles({
  category = 'Education',
  videoTitle = '',
  videoId = '',
  onPauseVideo,
  currentTimeSec = 0,
}: InteractiveSubtitlesProps) {
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('dual')
  const [selectedWord, setSelectedWord] = useState<DictionaryResult | null>(null)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [cues, setCues] = useState<SubtitleCue[]>([])
  const [activeCueIndex, setActiveCueIndex] = useState<number>(0)

  // Live Speech Recognition (STT) State
  const [isListening, setIsListening] = useState(false)
  const [sttLang, setSttLang] = useState('auto')
  const [liveTranscript, setLiveTranscript] = useState<string>('')

  const isEducation = category.toLowerCase() === 'education' || category.toLowerCase() === 'giáo dục' || true

  const [sttStatus, setSttStatus] = useState<string>('')

  // Real-time Speech Recognition listener (Web Speech API STT)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setSttStatus('Trình duyệt chưa hỗ trợ Web Speech API STT')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    if (sttLang && sttLang !== 'auto') {
      recognition.lang = sttLang
    }

    recognition.onstart = () => {
      const displayLang = sttLang === 'auto' ? 'Tự động AI' : sttLang
      setSttStatus(`🎙️ Đang nhận diện giọng nói tự động (${displayLang})... Hãy phát âm vào Micro!`)
    }

    recognition.onresult = (event: any) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      if (transcript.trim()) {
        setLiveTranscript(transcript.trim())
        setSttStatus(`Đã nhận diện: "${transcript.trim()}"`)
      }
    }

    recognition.onerror = (event: any) => {
      console.warn('SpeechRecognition error:', event.error)
      if (event.error === 'not-allowed') {
        setSttStatus('⚠️ Vui lòng cấp quyền Micro (Microphone Permission) cho trình duyệt!')
      } else if (event.error === 'no-speech') {
        setSttStatus(`🎙️ Chưa nghe thấy phát âm... Hãy nói rõ vào Micro (${sttLang})`)
      } else {
        setSttStatus(`Lỗi STT: ${event.error}`)
      }
    }

    if (isListening) {
      try {
        recognition.start()
      } catch (err) {}
    } else {
      setSttStatus('')
      try {
        recognition.stop()
      } catch (err) {}
    }

    return () => {
      try {
        recognition.stop()
      } catch (err) {}
    }
  }, [isListening, sttLang])

  // Fetch dynamic subtitle cues from Go backend API /v1/videos/:id/subtitles
  useEffect(() => {
    if (!videoId) return
    fetch(`${API_BASE_URL}/v1/videos/${videoId}/subtitles`)
      .then((res) => res.json())
      .then((json) => {
        if (json && json.data && json.data.cues && json.data.cues.length > 0) {
          setCues(json.data.cues)
        }
      })
      .catch((err) => console.error('Failed to load subtitles from backend API:', err))
  }, [videoId])

  // Auto-advance the active cue to match actual video playback time, instead
  // of only moving via the manual prev/next buttons.
  useEffect(() => {
    if (cues.length === 0) return
    const idx = cues.findIndex(
      (c) => currentTimeSec >= c.start_sec && currentTimeSec <= c.end_sec
    )
    if (idx !== -1 && idx !== activeCueIndex) {
      setActiveCueIndex(idx)
    }
  }, [currentTimeSec, cues])

  const activeCue = cues[activeCueIndex] || null

  const displayTextEN = liveTranscript || (activeCue ? activeCue.text_en : '')
  const englishWords = displayTextEN ? displayTextEN.split(' ').filter(Boolean) : []

  const handleWordClick = async (rawWord: string) => {
    // 1. Auto Pause video if callback provided
    if (onPauseVideo) {
      onPauseVideo()
    }

    // 2. Tra từ điển async từ Backend API
    const result = await lookupWordAsync(rawWord)
    setSelectedWord(result)
    setSavedSuccess(isWordSaved(result.word))

    // 3. Tự động phát âm AI TTS
    speakWord(result.word)
  }

  const handleBookmarkWord = async () => {
    if (!selectedWord) return
    await saveWordAsync({
      word: selectedWord.word,
      ipa: selectedWord.ipa,
      partOfSpeech: selectedWord.partOfSpeech,
      meaning: selectedWord.meaning,
      example: selectedWord.example,
      videoId,
      videoTitle,
    })
    setSavedSuccess(true)
  }

  if (subtitleMode === 'off') {
    return (
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
        <button
          onClick={() => setSubtitleMode('dual')}
          className="bg-black/60 hover:bg-black/80 text-white text-xs px-3 py-1.5 rounded-full border border-white/20 backdrop-blur-md flex items-center gap-1.5 transition-all shadow-lg"
        >
          <Languages size={14} className="text-coral" /> Bật Phụ Đề
        </button>
      </div>
    )
  }

  return (
    <div className="relative w-full">
      {/* Subtitle Controls Overlay Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-black/60 backdrop-blur-md border-b border-white/10 text-white text-xs">


      </div>

      {/* Subtitle Text Container Displayed Over Player */}


      {/* Smart Dictionary Popup Modal */}
      {selectedWord && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#18181b] border border-coral/30 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 text-white relative">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-coral/20 text-coral rounded-2xl border border-coral/30">
                  <BookOpen size={18} />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold capitalize text-white flex items-center gap-2">
                    {selectedWord.word}
                    <button
                      onClick={() => speakWord(selectedWord.word)}
                      className="p-1.5 bg-white/10 hover:bg-coral rounded-xl text-coral hover:text-white transition-all"
                      title="Nghe phát âm AI"
                    >
                      <Volume2 size={16} />
                    </button>
                  </h3>
                  <span className="text-xs text-amber-400 font-mono font-bold">
                    {selectedWord.ipa}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedWord(null)}
                className="text-gray-400 hover:text-white p-1 rounded-xl hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content Body */}
            <div className="space-y-3 text-left">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-white/5 px-2 py-0.5 rounded">
                  {selectedWord.partOfSpeech}
                </span>
                <p className="text-sm font-semibold text-white mt-1 leading-snug">
                  👉 {selectedWord.meaning}
                </p>
              </div>

              {/* Multilingual Dictionaries Grid */}
              <div className="p-3 bg-zinc-900/90 rounded-2xl border border-white/10 space-y-2">
                <span className="text-[10px] font-bold text-coral uppercase tracking-wider flex items-center gap-1">
                  <Languages size={12} /> Bản dịch đa ngôn ngữ (Từ điển AI đa ngôn ngữ):
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇺🇸 EN:</span>
                    <span className="text-sky-300 font-medium">{selectedWord.translations?.en || selectedWord.word}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇻🇳 VI:</span>
                    <span className="text-amber-300 font-medium">{selectedWord.translations?.vi || selectedWord.meaning}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇯🇵 JA:</span>
                    <span className="text-emerald-300 font-medium">{selectedWord.translations?.ja || selectedWord.word}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇫🇷 FR:</span>
                    <span className="text-cyan-300 font-medium">{selectedWord.translations?.fr || selectedWord.word}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇪🇸 ES:</span>
                    <span className="text-purple-300 font-medium">{selectedWord.translations?.es || selectedWord.word}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇩🇪 DE:</span>
                    <span className="text-blue-300 font-medium">{selectedWord.translations?.de || selectedWord.word}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇨🇳 ZH:</span>
                    <span className="text-rose-300 font-medium">{selectedWord.translations?.zh || selectedWord.word}</span>
                  </div>
                  <div className="bg-zinc-950 p-1.5 rounded-xl border border-white/5">
                    <span className="text-zinc-400 font-bold mr-1">🇰🇷 KO:</span>
                    <span className="text-indigo-300 font-medium">{selectedWord.translations?.ko || selectedWord.word}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-zinc-900/80 rounded-2xl border border-white/5 space-y-1">
                <span className="text-[10px] font-bold text-coral uppercase tracking-wider">
                  Ví dụ minh họa:
                </span>
                <p className="text-xs text-zinc-300 italic">
                  "{selectedWord.example}"
                </p>
              </div>
            </div>

            {/* Action Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <button
                onClick={() => speakWord(selectedWord.word)}
                className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-xs font-bold rounded-2xl flex items-center gap-1.5 transition-all"
              >
                <Volume2 size={14} className="text-coral" /> Nghe lại âm chuẩn
              </button>

              {/* Nút "Lưu từ vựng" tạm ẩn cùng trang Sổ từ vựng (app/(public)/_vocabulary).
                  Bỏ comment khối dưới để bật lại.
              <button
                onClick={handleBookmarkWord}
                disabled={savedSuccess}
                className={`px-4 py-2 text-xs font-bold rounded-2xl flex items-center gap-1.5 transition-all shadow ${
                  savedSuccess
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-gradient-to-r from-rose-600 to-coral hover:brightness-110 text-white'
                }`}
              >
                {savedSuccess ? (
                  <>
                    <Check size={14} /> Đã lưu vào sổ từ vựng
                  </>
                ) : (
                  <>
                    <Bookmark size={14} /> Lưu từ vựng
                  </>
                )}
              </button>
              */}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

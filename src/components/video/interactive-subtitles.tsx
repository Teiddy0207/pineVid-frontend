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
      <div className="flex items-center justify-between px-4 py-2 bg-black/60 backdrop-blur-md border-b border-white/10 text-white text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-coral flex items-center gap-1">
            <Sparkles size={13} /> Phụ Đề Song Ngữ
          </span>
          {isEducation && (
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <BookOpen size={11} /> Chế Độ Học Tập Đang Bật (Click từ để tra từ điển)
            </span>
          )}
        </div>

        {/* Track Selector & Live STT Buttons */}
        <div className="flex items-center gap-1.5 bg-white/10 p-0.5 rounded-xl border border-white/10">
          <button
            onClick={() => setIsListening(!isListening)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
              isListening ? 'bg-rose-600 text-white animate-pulse shadow-lg' : 'text-zinc-300 hover:text-white hover:bg-white/10'
            }`}
            title="Bắt giọng nói âm thanh video trực tiếp thời gian thực (Live Speech-to-Text STT)"
          >
            <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-white animate-ping' : 'bg-rose-500'}`} />
            {isListening ? 'Đang Bắt Giọng Nói' : '🎙️ Bắt Giọng Nói'}
          </button>

          <select
            value={sttLang}
            onChange={(e) => setSttLang(e.target.value)}
            className="bg-black/60 border border-white/15 text-white text-[10px] font-bold px-1.5 py-1 rounded-lg focus:outline-none"
            title="Chọn ngôn ngữ phát âm cần nhận diện"
          >
            <option value="auto">🌐 Tự Động AI Detect</option>
            <option value="en-US">🇺🇸 EN (English)</option>
            <option value="ja-JP">🇯🇵 JA (日本語)</option>
            <option value="vi-VN">🇻🇳 VI (Tiếng Việt)</option>
            <option value="fr-FR">🇫🇷 FR (Français)</option>
            <option value="es-ES">🇪🇸 ES (Español)</option>
            <option value="de-DE">🇩🇪 DE (Deutsch)</option>
            <option value="zh-CN">🇨🇳 ZH (中文)</option>
            <option value="ko-KR">🇰🇷 KO (한국어)</option>
          </select>

          <button
            onClick={() => setSubtitleMode('dual')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
              subtitleMode === 'dual' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Song Ngữ (EN + VI)
          </button>
          <button
            onClick={() => setSubtitleMode('en')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
              subtitleMode === 'en' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Chỉ Tiếng Anh
          </button>
          <button
            onClick={() => setSubtitleMode('vi')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
              subtitleMode === 'vi' ? 'bg-coral text-white shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Tiếng Việt
          </button>
          <button
            onClick={() => setSubtitleMode('off')}
            className="px-2 py-1 text-zinc-400 hover:text-rose-400 text-[11px] transition-colors"
          >
            Tắt
          </button>
        </div>
      </div>

      {/* Subtitle Text Container Displayed Over Player */}
      <div className="p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent text-center space-y-1 z-20">
        {/* English Track (Clickable words in EdTech Mode) */}
        {(subtitleMode === 'dual' || subtitleMode === 'en') && (
          <div className="text-sm md:text-base font-bold text-white tracking-wide leading-relaxed flex flex-wrap items-center justify-center gap-1.5 drop-shadow-md">
            {englishWords.length > 0 ? (
              englishWords.map((word, idx) => (
                <span
                  key={idx}
                  onClick={() => handleWordClick(word)}
                  className="px-1.5 py-0.5 rounded-md hover:bg-coral/80 hover:text-white cursor-pointer transition-all border border-transparent hover:border-white/40 active:scale-95"
                  title="Click để tra từ điển & nghe phát âm AI"
                >
                  {word}
                </span>
              ))
            ) : (
              <span className="text-xs text-zinc-400 font-normal italic">
                {sttStatus ||
                  (isListening
                    ? '🎙️ Đang nhận diện giọng nói âm thanh video thời gian thực...'
                    : 'Bấm nút [🎙️ Bắt Giọng Nói] phía trên để bật nhận diện âm thanh trực tiếp từ video')}
              </span>
            )}
          </div>
        )}

        {/* Vietnamese Track */}
        {(subtitleMode === 'dual' || subtitleMode === 'vi') && activeCue?.text_vi && (
          <p className="text-xs md:text-sm font-medium text-amber-300 drop-shadow">
            {activeCue.text_vi}
          </p>
        )}

        {/* Cue Switcher Controls if multiple cues */}
        {cues.length > 1 && (
          <div className="flex items-center justify-center gap-2 pt-1 text-[10px] text-zinc-400">
            <button
              onClick={() => setActiveCueIndex((prev) => Math.max(0, prev - 1))}
              disabled={activeCueIndex <= 0}
              className="px-2 py-0.5 bg-white/10 hover:bg-white/20 disabled:opacity-30 rounded-lg text-white font-bold transition-all"
            >
              ◄ Câu trước
            </button>
            <span className="font-mono">
              Câu {activeCueIndex + 1} / {cues.length} ({activeCue.start_sec}s - {activeCue.end_sec}s)
            </span>
            <button
              onClick={() => setActiveCueIndex((prev) => Math.min(cues.length - 1, prev + 1))}
              disabled={activeCueIndex >= cues.length - 1}
              className="px-2 py-0.5 bg-white/10 hover:bg-white/20 disabled:opacity-30 rounded-lg text-white font-bold transition-all"
            >
              Câu tiếp ►
            </button>
          </div>
        )}
      </div>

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

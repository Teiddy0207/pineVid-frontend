'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { BookOpen, Volume2, Trash2, Search, Sparkles, Video, ArrowLeft, Bookmark } from 'lucide-react'
import { fetchSavedWordsAsync, removeSavedWordAsync, SavedWord } from '@/src/lib/utils/vocabulary-store'
import { speakWord } from '@/src/lib/utils/dictionary'

export default function VocabularyPage() {
  const [words, setWords] = useState<SavedWord[]>([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchSavedWordsAsync().then((data) => setWords(data))
  }, [])

  const handleDelete = async (id: string) => {
    const updated = await removeSavedWordAsync(id)
    setWords(updated)
  }

  const filteredWords = words.filter(
    (w) =>
      w.word.toLowerCase().includes(search.toLowerCase()) ||
      w.meaning.toLowerCase().includes(search.toLowerCase()) ||
      w.partOfSpeech.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="content-view max-w-5xl mx-auto py-6 px-4 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-gradient-to-r from-purple-900/40 via-zinc-900 to-zinc-950 p-6 rounded-3xl border border-white/10 shadow-2xl backdrop-blur-xl">
        <div className="space-y-1.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors mb-1"
          >
            <ArrowLeft size={14} /> Quay lại trang chủ
          </Link>
          <div className="flex items-center gap-2">
            <span className="p-2.5 bg-coral/20 text-coral rounded-2xl border border-coral/30">
              <BookOpen size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                Sổ Từ Vựng EdTech <Sparkles size={18} className="text-amber-400" />
              </h1>
              <p className="text-xs text-zinc-400">
                Các từ vựng tiếng Anh đã lưu từ phụ đề tương tác các video giáo dục.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="block text-2xl font-extrabold text-coral">{words.length}</span>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Từ vựng đã lưu</span>
          </div>
        </div>
      </div>

      {/* Control Panel: Search */}
      <div className="flex items-center justify-between gap-4 bg-zinc-900/60 p-3 rounded-2xl border border-white/10">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Tìm kiếm từ vựng, nghĩa Tiếng Việt hoặc loại từ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950/80 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-coral"
          />
        </div>
      </div>

      {/* Words Grid */}
      {filteredWords.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredWords.map((w) => (
            <div
              key={w.id}
              className="bg-zinc-950/90 border border-white/10 hover:border-coral/40 rounded-2xl p-4 space-y-3 shadow-lg transition-all group hover:bg-zinc-900/90"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-extrabold text-white capitalize group-hover:text-coral transition-colors">
                      {w.word}
                    </h3>
                    <button
                      onClick={() => speakWord(w.word)}
                      className="p-1.5 bg-white/10 hover:bg-coral text-coral hover:text-white rounded-xl transition-all"
                      title="Nghe phát âm AI"
                    >
                      <Volume2 size={15} />
                    </button>
                  </div>
                  <span className="text-xs text-amber-400 font-mono font-bold">{w.ipa}</span>
                </div>

                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                    {w.partOfSpeech}
                  </span>
                  <button
                    onClick={() => handleDelete(w.id)}
                    className="p-1 text-zinc-500 hover:text-rose-400 transition-colors"
                    title="Xóa từ khỏi sổ"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-zinc-200">
                  👉 {w.meaning}
                </p>
                {w.example && (
                  <p className="text-[11px] text-zinc-400 italic bg-zinc-900/60 p-2 rounded-xl border border-white/5">
                    "{w.example}"
                  </p>
                )}
              </div>

              {w.videoTitle && (
                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-500">
                  <span className="flex items-center gap-1 truncate max-w-[240px]">
                    <Video size={11} className="text-coral shrink-0" /> {w.videoTitle}
                  </span>
                  <span>{new Date(w.savedAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center text-zinc-400 bg-zinc-950/60 rounded-3xl border border-white/10 space-y-3">
          <Bookmark size={36} className="mx-auto text-zinc-600 mb-1" />
          <h3 className="text-base font-bold text-white">Chưa có từ vựng nào trong sổ</h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Xem các video chuyên mục 教育 (Education), bật phụ đề song ngữ và nhấp trực tiếp vào bất kỳ từ tiếng Anh nào để học và lưu tại đây.
          </p>
          <Link
            href="/"
            className="inline-block coral-button text-xs px-4 py-2 font-bold rounded-xl mt-2"
          >
            Khám phá Video Education ngay
          </Link>
        </div>
      )}
    </div>
  )
}

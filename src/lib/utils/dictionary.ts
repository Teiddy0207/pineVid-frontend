import { API_BASE_URL } from '../config'

export interface MultiLangTranslations {
  en: string
  vi: string
  ja: string
  fr: string
  es: string
  de: string
  zh: string
  ko: string
}

export interface DictionaryResult {
  word: string
  ipa: string
  partOfSpeech: string
  meaning: string
  example: string
  translations?: MultiLangTranslations
}

export async function lookupWordAsync(rawWord: string): Promise<DictionaryResult> {
  const clean = rawWord.trim().replace(/[^\p{L}\p{N}]/gu, '') || rawWord.trim()
  try {
    const res = await fetch(`${API_BASE_URL}/v1/dictionary/lookup?word=${encodeURIComponent(clean)}`)
    if (res.ok) {
      const data = await res.json()
      if (data && data.data) {
        return {
          word: data.data.word || clean,
          ipa: data.data.ipa || `/${clean}/`,
          partOfSpeech: data.data.part_of_speech || 'word',
          meaning: data.data.meaning || clean,
          example: data.data.example || `Context sentence featuring "${clean}".`,
          translations: data.data.translations || {
            en: clean,
            vi: data.data.meaning || clean,
            ja: clean,
            fr: clean,
            es: clean,
            de: clean,
            zh: clean,
            ko: clean,
          },
        }
      }
    }
  } catch (err) {
    console.error('API Lookup error:', err)
  }

  return lookupWord(rawWord)
}

export function lookupWord(rawWord: string): DictionaryResult {
  const clean = rawWord.trim().replace(/[^\p{L}\p{N}]/gu, '') || rawWord.trim()
  return {
    word: clean || rawWord,
    ipa: `/${clean}/`,
    partOfSpeech: 'word',
    meaning: `Từ vựng: "${clean}"`,
    example: `Context sentence featuring the word "${clean}".`,
    translations: {
      en: clean,
      vi: `Từ vựng: "${clean}"`,
      ja: clean,
      fr: clean,
      es: clean,
      de: clean,
      zh: clean,
      ko: clean,
    },
  }
}

export function speakWord(word: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(word)
    utterance.lang = 'en-US'
    utterance.rate = 0.9
    window.speechSynthesis.speak(utterance)
  }
}


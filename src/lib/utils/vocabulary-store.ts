import { API_BASE_URL } from '../config';
import { getAuthToken } from '../api/client';

export interface SavedWord {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  videoId?: string;
  videoTitle?: string;
  savedAt: string;
}

const STORAGE_KEY = 'pipevid_saved_vocabulary';

export async function fetchSavedWordsAsync(): Promise<SavedWord[]> {
  const token = getAuthToken();
  if (token) {
    try {
      const res = await fetch(`${API_BASE_URL}/v1/vocabulary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) {
          const mapped: SavedWord[] = json.data.map((item: any) => ({
            id: item.id,
            word: item.word,
            ipa: item.ipa,
            partOfSpeech: item.part_of_speech,
            meaning: item.meaning,
            example: item.example,
            videoId: item.video_id,
            videoTitle: item.video_title,
            savedAt: item.created_at,
          }));
          // cache local
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
          } catch (e) {}
          return mapped;
        }
      }
    } catch (err) {
      // fallback local
    }
  }
  return getSavedWords();
}

export function getSavedWords(): SavedWord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

export async function saveWordAsync(wordItem: Omit<SavedWord, 'id' | 'savedAt'>): Promise<SavedWord[]> {
  const token = getAuthToken();
  if (token) {
    try {
      const res = await fetch(`${API_BASE_URL}/v1/vocabulary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          word: wordItem.word,
          ipa: wordItem.ipa,
          part_of_speech: wordItem.partOfSpeech,
          meaning: wordItem.meaning,
          example: wordItem.example,
          video_id: wordItem.videoId || '',
          video_title: wordItem.videoTitle || '',
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) {
          // Use the server-assigned id (not a locally-generated one) so a
          // later removeSavedWordAsync(id) actually deletes the right row —
          // a local-only id would silently fail the DELETE server-side.
          const saved: SavedWord = {
            id: json.data.id,
            word: json.data.word,
            ipa: json.data.ipa,
            partOfSpeech: json.data.part_of_speech,
            meaning: json.data.meaning,
            example: json.data.example,
            videoId: json.data.video_id,
            videoTitle: json.data.video_title,
            savedAt: json.data.created_at,
          };
          const current = getSavedWords().filter(
            (w) => w.word.toLowerCase() !== saved.word.toLowerCase()
          );
          const updated = [saved, ...current];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          } catch (e) {}
          return updated;
        }
      }
    } catch (err) {}
  }

  return saveWord(wordItem);
}

export function saveWord(wordItem: Omit<SavedWord, 'id' | 'savedAt'>): SavedWord[] {
  const current = getSavedWords();
  const exists = current.some((w) => w.word.toLowerCase() === wordItem.word.toLowerCase());
  if (exists) return current;

  const newWord: SavedWord = {
    ...wordItem,
    id: `word_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    savedAt: new Date().toISOString(),
  };

  const updated = [newWord, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save word to localStorage:', err);
  }
  return updated;
}

export async function removeSavedWordAsync(id: string): Promise<SavedWord[]> {
  const token = getAuthToken();
  if (token) {
    try {
      await fetch(`${API_BASE_URL}/v1/vocabulary/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {}
  }
  return removeSavedWord(id);
}

export function removeSavedWord(id: string): SavedWord[] {
  const current = getSavedWords();
  const updated = current.filter((w) => w.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to remove word from localStorage:', err);
  }
  return updated;
}

export function isWordSaved(word: string): boolean {
  const current = getSavedWords();
  return current.some((w) => w.word.toLowerCase() === word.toLowerCase());
}

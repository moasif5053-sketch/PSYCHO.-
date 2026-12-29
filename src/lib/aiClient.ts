import type { Language, ParsedNoteDraft, YaadNote } from '../types';
import { toLocalDateTimeInput } from './dateUtils';

export interface AskApiResult {
  answer: string;
  found: boolean;
  matchedNoteIds: string[];
}

export async function transcribeAudioApi(
  audioBase64: string,
  mimeType: string,
  language: Language
): Promise<string> {
  const res = await fetch('/api/ai/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType, language }),
  });
  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok || !data.text) {
    throw new Error(data.error || (language === 'en' ? 'Could not transcribe audio.' : 'Awaaz samajh nahi aayi.'));
  }
  return data.text;
}

export async function parseNoteApi(transcript: string, language: Language): Promise<ParsedNoteDraft> {
  const now = new Date();
  const timezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata' : 'Asia/Kolkata';

  const res = await fetch('/api/ai/parse-note', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transcript,
      language,
      nowIso: now.toISOString(),
      localNow: toLocalDateTimeInput(now),
      timezone,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<ParsedNoteDraft> & { error?: string };
  if (!res.ok || !data.title) {
    throw new Error(data.error || (language === 'en' ? 'Could not build note draft.' : 'Note nahi ban paya.'));
  }
  return {
    title: data.title,
    description: data.description || '',
    category: data.category || 'ghar',
    hasDate: Boolean(data.hasDate),
    hasTime: Boolean(data.hasTime),
    reminderDate: data.reminderDate || '',
    reminderIso: data.reminderIso || '',
    needsTimeClarification: Boolean(data.needsTimeClarification),
    clarificationQuestion: data.clarificationQuestion || '',
    isPinned: Boolean(data.isPinned),
  };
}

export async function askNotesApi(
  question: string,
  notes: YaadNote[],
  language: Language
): Promise<AskApiResult> {
  const now = new Date();
  const payloadNotes = notes.map((n) => ({
    id: n.id,
    title: n.title,
    description: n.description,
    category: n.category,
    status: n.status,
    pinned: n.pinned,
    reminderAt: n.reminderAt,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
    photoCount: n.photos.length,
  }));

  const res = await fetch('/api/ai/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      notes: payloadNotes,
      language,
      localNow: toLocalDateTimeInput(now),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AskApiResult> & { error?: string };
  if (!res.ok || typeof data.answer !== 'string') {
    throw new Error(data.error || (language === 'en' ? 'Could not answer right now.' : 'Abhi jawab nahi mil paya.'));
  }
  return {
    answer: data.answer,
    found: Boolean(data.found),
    matchedNoteIds: Array.isArray(data.matchedNoteIds) ? data.matchedNoteIds : [],
  };
}

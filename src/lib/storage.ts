import type { AppSettings, QaEntry, YaadNote } from '../types';
import { pad2, toLocalDateString } from './dateUtils';

const DB_NAME = 'yaad_saathi_offline_db';
const DB_VERSION = 1;
const STORE_NOTES = 'notes';
const SETTINGS_KEY = 'yaad_saathi_settings_v1';
const SEEDED_KEY = 'yaad_saathi_seeded_v1';
const QA_KEY = 'yaad_saathi_qa_v1';
const FALLBACK_NOTES_KEY = 'yaad_saathi_notes_fallback_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'hinglish',
  pinEnabled: false,
  pinHash: '',
  notificationsEnabled: false,
  lastBackupAt: '',
};

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`yaad_saathi_pin::${pin}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Simple fallback if SubtleCrypto is unavailable
  let acc = 0;
  for (let i = 0; i < pin.length; i++) {
    acc = (acc * 31 + pin.charCodeAt(i)) >>> 0;
  }
  return `fb_${acc}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function buildStarterNotes(): YaadNote[] {
  const now = new Date();
  const todayStr = toLocalDateString(now);
  const laterHour = Math.min(22, Math.max(9, now.getHours() + 2));
  const morningDate = new Date(now);
  morningDate.setHours(9, 0, 0, 0);
  const isoNow = now.toISOString();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowStr = toLocalDateString(tomorrow);

  return [
    {
      id: 'starter_keys',
      title: 'Ghar ki extra chabi',
      description: 'Extra chabi drawing room ki neeli almari ke upar wale dabbe me rakhi hai.',
      category: 'ghar',
      status: 'baaki',
      pinned: true,
      reminderAt: '',
      photos: [],
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: 'starter_medicine',
      title: 'BP ki dawai leni hai',
      description: 'Khana khane ke baad 1 goli paani ke saath leni hai.',
      category: 'zaroori',
      status: 'baaki',
      pinned: false,
      reminderAt: `${todayStr}T${pad2(laterHour)}:00`,
      photos: [],
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: 'starter_groceries',
      title: 'Doodh aur taazi sabzi',
      description: '2 packet doodh, tamatar, pyaz, dhaniya aur adrak lana hai.',
      category: 'khareedari',
      status: 'baaki',
      pinned: false,
      reminderAt: `${tomorrowStr}T09:00`,
      photos: [],
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];
}

export async function loadAllNotes(): Promise<YaadNote[]> {
  let notes: YaadNote[] = [];
  try {
    const db = await openDb();
    notes = await new Promise<YaadNote[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readonly');
      const req = tx.objectStore(STORE_NOTES).getAll();
      req.onsuccess = () => resolve((req.result as YaadNote[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_NOTES_KEY);
      notes = raw ? (JSON.parse(raw) as YaadNote[]) : [];
    } catch {
      notes = [];
    }
  }

  const alreadySeeded = localStorage.getItem(SEEDED_KEY) === '1';
  if (!alreadySeeded && notes.length === 0) {
    const starters = buildStarterNotes();
    localStorage.setItem(SEEDED_KEY, '1');
    for (const n of starters) {
      await upsertNote(n);
    }
    return starters;
  }

  return sortNotes(notes);
}

export function sortNotes(notes: YaadNote[]): YaadNote[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export async function upsertNote(note: YaadNote): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readwrite');
      tx.objectStore(STORE_NOTES).put(note);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_NOTES_KEY);
      const list: YaadNote[] = raw ? (JSON.parse(raw) as YaadNote[]) : [];
      const idx = list.findIndex((item) => item.id === note.id);
      if (idx >= 0) list[idx] = note;
      else list.unshift(note);
      localStorage.setItem(FALLBACK_NOTES_KEY, JSON.stringify(list));
    } catch {
      // ignore storage quota errors gracefully
    }
  }
}

export async function deleteNoteById(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, 'readwrite');
      tx.objectStore(STORE_NOTES).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_NOTES_KEY);
      const list: YaadNote[] = raw ? (JSON.parse(raw) as YaadNote[]) : [];
      localStorage.setItem(FALLBACK_NOTES_KEY, JSON.stringify(list.filter((n) => n.id !== id)));
    } catch {
      // ignore
    }
  }
}

export async function bulkImportNotes(incoming: YaadNote[]): Promise<number> {
  let count = 0;
  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object' || typeof raw.title !== 'string') continue;
    const validCat = ['ghar', 'kaam', 'khareedari', 'zaroori'].includes(raw.category) ? raw.category : 'ghar';
    const validStatus = raw.status === 'ho_gaya' ? 'ho_gaya' : 'baaki';
    const note: YaadNote = {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `note_${Date.now()}_${count}`,
      title: raw.title.trim().slice(0, 140),
      description: typeof raw.description === 'string' ? raw.description.slice(0, 4000) : '',
      category: validCat,
      status: validStatus,
      pinned: Boolean(raw.pinned),
      reminderAt: typeof raw.reminderAt === 'string' ? raw.reminderAt : '',
      photos: Array.isArray(raw.photos)
        ? raw.photos
            .filter((p) => p && typeof p.dataUrl === 'string' && p.dataUrl.startsWith('data:image/'))
            .slice(0, 10)
        : [],
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    };
    await upsertNote(note);
    count++;
  }
  if (count > 0) {
    localStorage.setItem(SEEDED_KEY, '1');
  }
  return count;
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadQaHistory(): QaEntry[] {
  try {
    const raw = localStorage.getItem(QA_KEY);
    return raw ? (JSON.parse(raw) as QaEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveQaHistory(entries: QaEntry[]): void {
  try {
    localStorage.setItem(QA_KEY, JSON.stringify(entries.slice(-30)));
  } catch {
    // ignore
  }
}

export type Language = 'hi' | 'hinglish' | 'en';

export type NoteCategory = 'ghar' | 'kaam' | 'khareedari' | 'zaroori';

export type NoteStatus = 'baaki' | 'ho_gaya';

export type TabId = 'aaj' | 'notes' | 'poochhein' | 'settings';

export interface NotePhoto {
  id: string;
  dataUrl: string;
  createdAt: string;
  caption?: string;
}

export interface YaadNote {
  id: string;
  title: string;
  description: string;
  category: NoteCategory;
  status: NoteStatus;
  pinned: boolean;
  /** Local datetime string "YYYY-MM-DDTHH:mm" or "" */
  reminderAt: string;
  reminderNotifiedAt?: string;
  photos: NotePhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface ParsedNoteDraft {
  title: string;
  description: string;
  category: NoteCategory;
  hasDate: boolean;
  hasTime: boolean;
  reminderDate: string;
  reminderIso: string;
  needsTimeClarification: boolean;
  clarificationQuestion: string;
  isPinned: boolean;
}

export interface QaEntry {
  id: string;
  question: string;
  answer: string;
  found: boolean;
  matchedNoteIds: string[];
  createdAt: string;
}

export interface AppSettings {
  language: Language;
  pinEnabled: boolean;
  pinHash: string;
  notificationsEnabled: boolean;
  lastBackupAt: string;
}

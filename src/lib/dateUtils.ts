import type { Language, YaadNote } from '../types';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalDateTimeInput(date: Date): string {
  return `${toLocalDateString(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseLocalDateTime(value: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  const [datePart, timePart] = value.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isNoteToday(note: YaadNote, now: Date = new Date()): boolean {
  if (!note.reminderAt) return false;
  const dt = parseLocalDateTime(note.reminderAt);
  return dt ? isSameDay(dt, now) : false;
}

export function isNoteOverdue(note: YaadNote, now: Date = new Date()): boolean {
  if (note.status === 'ho_gaya' || !note.reminderAt) return false;
  const dt = parseLocalDateTime(note.reminderAt);
  if (!dt) return false;
  return dt.getTime() < now.getTime() - 60_000;
}

export function isNoteUpcoming(note: YaadNote, now: Date = new Date()): boolean {
  if (note.status === 'ho_gaya' || !note.reminderAt) return false;
  const dt = parseLocalDateTime(note.reminderAt);
  if (!dt) return false;
  return !isSameDay(dt, now) && dt.getTime() > now.getTime();
}

export function formatReminderDisplay(reminderAt: string, language: Language, now: Date = new Date()): string {
  const dt = parseLocalDateTime(reminderAt);
  if (!dt) return '';

  const timeStr = dt.toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(dt, now)) {
    const label = language === 'hi' ? 'आज' : language === 'en' ? 'Today' : 'Aaj';
    return `${label}, ${timeStr}`;
  }
  if (isSameDay(dt, tomorrow)) {
    const label = language === 'hi' ? 'कल' : language === 'en' ? 'Tomorrow' : 'Kal';
    return `${label}, ${timeStr}`;
  }
  if (isSameDay(dt, yesterday)) {
    const label = language === 'hi' ? 'कल' : language === 'en' ? 'Yesterday' : 'Kal';
    return `${label}, ${timeStr}`;
  }

  const dateStr = dt.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
  });
  return `${dateStr}, ${timeStr}`;
}

export function formatTodayHeading(language: Language, now: Date = new Date()): string {
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  return now.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function getTimeGreetingKey(now: Date = new Date()): 'morning' | 'afternoon' | 'evening' {
  const h = now.getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export function buildQuickReminderIso(baseDateStr: string, hour: number, minute: number = 0): string {
  let targetDate = baseDateStr;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    const d = new Date();
    // If hour has already passed today, schedule for tomorrow
    if (d.getHours() > hour || (d.getHours() === hour && d.getMinutes() >= minute)) {
      d.setDate(d.getDate() + 1);
    }
    targetDate = toLocalDateString(d);
  }
  return `${targetDate}T${pad2(hour)}:${pad2(minute)}`;
}

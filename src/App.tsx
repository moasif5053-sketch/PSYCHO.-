import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BellRing,
  BookOpen,
  CalendarDays,
  MessageSquareText,
  Mic,
  Plus,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { AskView } from './components/AskView';
import { NoteCard } from './components/NoteCard';
import { NoteEditorModal } from './components/NoteEditorModal';
import { PinLockModal } from './components/PinLockModal';
import { SettingsView } from './components/SettingsView';
import { VoiceRecorderModal } from './components/VoiceRecorderModal';
import { getCategoryLabel, getStatusLabel, getStrings } from './i18n';
import {
  formatTodayHeading,
  getTimeGreetingKey,
  isNoteOverdue,
  isNoteToday,
  isNoteUpcoming,
  parseLocalDateTime,
  toLocalDateTimeInput,
} from './lib/dateUtils';
import {
  downloadDriveBackup,
  driveSignOut,
  getDriveAccessToken,
  googleDriveSignIn,
  initDriveAuth,
  listDriveBackups,
  uploadBackupToDrive,
} from './lib/googleDriveAuth';
import {
  bulkImportNotes,
  deleteNoteById,
  loadAllNotes,
  loadQaHistory,
  loadSettings,
  saveQaHistory,
  saveSettings,
  sortNotes,
  upsertNote,
} from './lib/storage';
import type {
  AppSettings,
  Language,
  NoteCategory,
  NoteStatus,
  QaEntry,
  TabId,
  YaadNote,
} from './types';

function playReminderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.18 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.18);
      osc.stop(now + i * 0.18 + 0.45);
    });
  } catch {
    // ignore if browser blocks autoplay
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [notes, setNotes] = useState<YaadNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [qaHistory, setQaHistory] = useState<QaEntry[]>(() => loadQaHistory());
  const [activeTab, setActiveTab] = useState<TabId>('aaj');

  // Google Drive Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [isDriveSyncing, setIsDriveSyncing] = useState(false);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<NoteCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<NoteStatus | 'all'>('all');

  // Modals
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<YaadNote | null>(null);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [locked, setLocked] = useState<boolean>(() => {
    const initial = loadSettings();
    return Boolean(initial.pinEnabled && initial.pinHash);
  });

  // Reminder alert overlay & toast
  const [activeAlertNote, setActiveAlertNote] = useState<YaadNote | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });

  const s = getStrings(settings.language);

  useEffect(() => {
    void loadAllNotes().then((loaded) => {
      setNotes(sortNotes(loaded));
      setLoadingNotes(false);
    });
  }, []);

  // Initialize Google Drive Auth
  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user, token) => {
        setCurrentUser(user);
        setDriveToken(token);
      },
      () => {
        setCurrentUser(null);
        setDriveToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  async function handleGoogleDriveSignIn() {
    try {
      const res = await googleDriveSignIn();
      setCurrentUser(res.user);
      setDriveToken(res.accessToken);
      showToast(settings.language === 'hi' ? 'Google Drive से जुड़ गए' : 'Connected to Google Drive');
    } catch (err) {
      console.error(err);
      showToast(
        settings.language === 'hi'
          ? 'Google Sign-In रद्द हो गया या ब्लॉक है।'
          : 'Google Sign-in was cancelled or blocked.'
      );
    }
  }

  async function handleGoogleDriveSignOut() {
    await driveSignOut();
    setCurrentUser(null);
    setDriveToken(null);
    showToast(settings.language === 'hi' ? 'Google Drive से साइन आउट हो गए' : 'Signed out of Google Drive');
  }

  async function handleUploadToDrive() {
    const token = driveToken || (await getDriveAccessToken());
    if (!token) {
      showToast(settings.language === 'hi' ? 'पहले Google Sign-In करें' : 'Please sign in with Google first');
      return;
    }
    try {
      setIsDriveSyncing(true);
      const payload = {
        app: 'Yaad Saathi',
        exportedAt: new Date().toISOString(),
        notes,
      };
      await uploadBackupToDrive(token, JSON.stringify(payload, null, 2));
      updateSettings({ lastBackupAt: new Date().toISOString() });
      showToast(settings.language === 'hi' ? 'Google Drive पर बैकअप सेव हो गया' : 'Backed up to Google Drive successfully');
    } catch (err) {
      console.error(err);
      showToast(settings.language === 'hi' ? 'Google Drive बैकअप में त्रुटि' : 'Drive backup failed');
    } finally {
      setIsDriveSyncing(false);
    }
  }

  async function handleRestoreFromDrive() {
    const token = driveToken || (await getDriveAccessToken());
    if (!token) {
      showToast(settings.language === 'hi' ? 'पहले Google Sign-In करें' : 'Please sign in with Google first');
      return;
    }
    try {
      setIsDriveSyncing(true);
      const files = await listDriveBackups(token);
      if (files.length === 0) {
        showToast(
          settings.language === 'hi'
            ? 'Google Drive पर कोई बैकअप फ़ाइल नहीं मिली'
            : 'No backup files found in Google Drive'
        );
        return;
      }
      const latestFile = files[0];
      const jsonStr = await downloadDriveBackup(token, latestFile.id);
      const parsed = JSON.parse(jsonStr) as { notes?: YaadNote[] } | YaadNote[];
      const incoming = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.notes) ? parsed.notes : null;
      if (!incoming) {
        showToast(s.restoreErrorToast);
        return;
      }
      const count = await bulkImportNotes(incoming);
      const refreshed = await loadAllNotes();
      setNotes(sortNotes(refreshed));
      showToast(s.restoreSuccessToast(count));
    } catch (err) {
      console.error(err);
      showToast(s.restoreErrorToast);
    } finally {
      setIsDriveSyncing(false);
    }
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
    }, 2600);
  }

  function updateSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }

  async function handleSaveNote(note: YaadNote) {
    await upsertNote(note);
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === note.id);
      const next = exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev];
      return sortNotes(next);
    });
    showToast(s.noteSavedToast);
  }

  async function handleDeleteNote(id: string) {
    await deleteNoteById(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast(s.noteDeletedToast);
  }

  async function handleToggleStatus(note: YaadNote) {
    const updated: YaadNote = {
      ...note,
      status: note.status === 'ho_gaya' ? 'baaki' : 'ho_gaya',
      updatedAt: new Date().toISOString(),
    };
    await upsertNote(updated);
    setNotes((prev) => sortNotes(prev.map((n) => (n.id === updated.id ? updated : n))));
  }

  async function handleTogglePin(note: YaadNote) {
    const updated: YaadNote = {
      ...note,
      pinned: !note.pinned,
      updatedAt: new Date().toISOString(),
    };
    await upsertNote(updated);
    setNotes((prev) => sortNotes(prev.map((n) => (n.id === updated.id ? updated : n))));
  }

  // Background reminder check while app is open
  useEffect(() => {
    if (loadingNotes || locked) return;

    const checkDueReminders = () => {
      const now = Date.now();
      for (const note of notes) {
        if (note.status === 'ho_gaya' || !note.reminderAt || note.reminderNotifiedAt) continue;
        const dt = parseLocalDateTime(note.reminderAt);
        if (!dt) continue;
        const diff = now - dt.getTime();
        if (diff >= 0 && diff <= 2 * 60 * 60 * 1000) {
          const notifiedNote: YaadNote = {
            ...note,
            reminderNotifiedAt: new Date().toISOString(),
          };
          void upsertNote(notifiedNote);
          setNotes((prev) => sortNotes(prev.map((n) => (n.id === note.id ? notifiedNote : n))));
          setActiveAlertNote(notifiedNote);
          playReminderChime();
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`Yaad Saathi: ${note.title}`, {
                body: note.description || s.reminderAlertHeading,
              });
            } catch {
              // ignore
            }
          }
          break;
        }
      }
    };

    checkDueReminders();
    const interval = window.setInterval(checkDueReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [notes, loadingNotes, locked, s.reminderAlertHeading]);

  async function handleSnooze10(note: YaadNote) {
    const nextDate = new Date(Date.now() + 10 * 60_000);
    const updated: YaadNote = {
      ...note,
      reminderAt: toLocalDateTimeInput(nextDate),
      reminderNotifiedAt: undefined,
      updatedAt: new Date().toISOString(),
    };
    setActiveAlertNote(null);
    await handleSaveNote(updated);
  }

  async function handleEnableNotifications() {
    if (typeof Notification === 'undefined') {
      setNotifPerm('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
      updateSettings({ notificationsEnabled: result === 'granted' });
    } catch {
      setNotifPerm('unsupported');
    }
  }

  function handleTestAlert() {
    playReminderChime();
    const sample: YaadNote = {
      id: 'test_alert',
      title: notes[0]?.title || s.voiceExample1,
      description: notes[0]?.description || s.reminderAlertHeading,
      category: 'zaroori',
      status: 'baaki',
      pinned: false,
      reminderAt: toLocalDateTimeInput(new Date()),
      photos: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setActiveAlertNote(sample);
  }

  function handleDownloadBackup() {
    const payload = {
      app: 'Yaad Saathi',
      exportedAt: new Date().toISOString(),
      notes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yaad-saathi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    updateSettings({ lastBackupAt: new Date().toISOString() });
    showToast(s.backupSuccessToast);
  }

  async function handleRestoreBackupFile(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { notes?: YaadNote[] } | YaadNote[];
      const incoming = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.notes) ? parsed.notes : null;
      if (!incoming) {
        showToast(s.restoreErrorToast);
        return;
      }
      const count = await bulkImportNotes(incoming);
      const refreshed = await loadAllNotes();
      setNotes(sortNotes(refreshed));
      showToast(s.restoreSuccessToast(count));
    } catch {
      showToast(s.restoreErrorToast);
    }
  }

  // Derived collections for Aaj screen
  const overdueNotes = useMemo(() => notes.filter((n) => isNoteOverdue(n)), [notes]);
  const todayNotes = useMemo(
    () =>
      notes
        .filter((n) => isNoteToday(n) && !isNoteOverdue(n))
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'baaki' ? -1 : 1;
          return a.reminderAt.localeCompare(b.reminderAt);
        }),
    [notes]
  );
  const pinnedNotes = useMemo(
    () => notes.filter((n) => n.pinned && n.status === 'baaki' && !isNoteOverdue(n) && !isNoteToday(n)),
    [notes]
  );
  const upcomingNotes = useMemo(
    () =>
      notes
        .filter((n) => isNoteUpcoming(n) && !n.pinned)
        .sort((a, b) => a.reminderAt.localeCompare(b.reminderAt))
        .slice(0, 4),
    [notes]
  );
  const pendingCount = useMemo(() => notes.filter((n) => n.status === 'baaki').length, [notes]);

  // Filtered notes for Notes screen
  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (categoryFilter !== 'all' && note.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && note.status !== statusFilter) return false;
      if (q) {
        const hay = `${note.title} ${note.description} ${getCategoryLabel(note.category, settings.language)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, searchQuery, categoryFilter, statusFilter, settings.language]);

  const greetingKey = getTimeGreetingKey();
  const greetingText =
    greetingKey === 'morning' ? s.goodMorning : greetingKey === 'afternoon' ? s.goodAfternoon : s.goodEvening;

  function openNewEditor() {
    setEditingNote(null);
    setEditorOpen(true);
  }

  function openEditNote(note: YaadNote) {
    setEditingNote(note);
    setEditorOpen(true);
  }

  const navItems: { id: TabId; label: string; icon: typeof CalendarDays }[] = [
    { id: 'aaj', label: s.navAaj, icon: CalendarDays },
    { id: 'notes', label: s.navNotes, icon: BookOpen },
    { id: 'poochhein', label: s.navAsk, icon: MessageSquareText },
    { id: 'settings', label: s.navSettings, icon: Shield },
  ];

  const hasActiveFilters = searchQuery.trim() !== '' || categoryFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#14231F] flex flex-col md:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:fixed md:inset-y-0 md:left-0 bg-white border-r border-[#DCE3DF] p-5">
        <div className="mb-8 px-1">
          <span className="font-display text-2xl font-bold tracking-tight text-[#0F6B5D] whitespace-nowrap block">
            {s.appName}
          </span>
          <span className="text-xs text-[#50615B] mt-1 block">{s.tagline}</span>
        </div>

        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          className="w-full min-h-[52px] px-4 rounded-2xl bg-[#0F6B5D] text-white font-semibold text-sm hover:bg-[#0B5247] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 mb-6 whitespace-nowrap"
        >
          <Mic className="w-5 h-5 shrink-0" />
          <span className="truncate">{s.voiceCta}</span>
        </button>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#E6F2EF] text-[#0F6B5D]'
                    : 'text-[#50615B] hover:bg-[#F6F8F7] hover:text-[#14231F]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
                {item.id === 'aaj' && overdueNotes.length > 0 && (
                  <span className="ml-auto text-xs font-bold text-[#B9382C] tabular-nums">
                    {overdueNotes.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#EEF2F0]">
          <button
            type="button"
            onClick={openNewEditor}
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {s.typeCta}
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (56px) */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#DCE3DF] px-4 flex items-center justify-between pt-safe">
        <span className="font-display text-lg font-bold tracking-tight text-[#0F6B5D] whitespace-nowrap shrink-0">
          {s.appName}
        </span>
        <button
          type="button"
          onClick={openNewEditor}
          aria-label={s.newNoteBtn}
          className="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#0F6B5D] hover:bg-[#E6F2EF] flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {s.newNoteBtn}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 px-4 sm:px-6 lg:px-10 py-6 pb-24 md:py-9 md:pb-12 max-w-6xl w-full mx-auto">
        {/* TAB 1: AAJ (HOME) */}
        {activeTab === 'aaj' && (
          <div className="space-y-8 animate-ys-fade-up">
            {/* Hero Greeting + Big Voice Action */}
            <section className="grid gap-5 lg:grid-cols-[1.45fr_1fr] items-stretch">
              <div className="rounded-3xl bg-white border border-[#DCE3DF] p-5 sm:p-7 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-sm font-medium text-[#50615B]">{formatTodayHeading(settings.language)}</p>
                  <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#14231F] tracking-tight">
                    {greetingText}
                  </h1>
                  <p className="mt-2 text-base text-[#50615B] max-w-xl leading-relaxed">
                    {s.todayHeroSub}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setVoiceOpen(true)}
                    className="min-h-[54px] px-6 rounded-2xl bg-[#0F6B5D] text-white text-base font-semibold hover:bg-[#0B5247] active:scale-[0.98] transition-all flex items-center gap-2.5 whitespace-nowrap"
                  >
                    <Mic className="w-5 h-5" />
                    {s.voiceCta}
                  </button>
                  <button
                    type="button"
                    onClick={openNewEditor}
                    className="min-h-[54px] px-5 rounded-2xl bg-[#EEF2F0] text-[#14231F] text-base font-semibold hover:bg-[#DFE6E3] transition-colors flex items-center gap-2 whitespace-nowrap"
                  >
                    <Plus className="w-5 h-5" />
                    {s.typeCta}
                  </button>
                </div>
              </div>

              {/* Clean 3-stat summary panel */}
              <div className="rounded-3xl bg-white border border-[#DCE3DF] p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-3 gap-3 h-full items-center">
                  <div className="space-y-1">
                    <p
                      className={`text-3xl sm:text-4xl font-bold tabular-nums ${
                        overdueNotes.length > 0 ? 'text-[#B9382C]' : 'text-[#14231F]'
                      }`}
                    >
                      {overdueNotes.length}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-[#50615B]">{s.statOverdue}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl sm:text-4xl font-bold text-[#0F6B5D] tabular-nums">
                      {todayNotes.filter((n) => n.status === 'baaki').length}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-[#50615B]">{s.statToday}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl sm:text-4xl font-bold text-[#14231F] tabular-nums">
                      {pendingCount}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-[#50615B]">{s.statPending}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('poochhein')}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F8F7] border border-[#DCE3DF] text-sm font-semibold text-[#14231F] hover:border-[#0F6B5D] hover:text-[#0F6B5D] transition-colors flex items-center justify-between"
                >
                  <span className="truncate">{s.askChip1}</span>
                  <MessageSquareText className="w-4 h-4 shrink-0 ml-2 text-[#0F6B5D]" />
                </button>
              </div>
            </section>

            {/* Overdue Tasks */}
            {overdueNotes.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-xl font-bold text-[#B9382C]">{s.overdueTitle}</h2>
                  <span className="text-sm font-medium text-[#B9382C] tabular-nums">
                    {overdueNotes.length}
                  </span>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  {overdueNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      language={settings.language}
                      onOpen={openEditNote}
                      onToggleStatus={(n) => void handleToggleStatus(n)}
                      onTogglePin={(n) => void handleTogglePin(n)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Today's Tasks */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-bold text-[#14231F]">{s.todayTitle}</h2>
                <span className="text-sm font-medium text-[#50615B] tabular-nums">{todayNotes.length}</span>
              </div>
              {todayNotes.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#DCE3DF] p-6 text-center">
                  <p className="text-base font-semibold text-[#14231F]">{s.noTodayTitle}</p>
                  <p className="text-sm text-[#50615B] mt-1">{s.noTodaySub}</p>
                </div>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {todayNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      language={settings.language}
                      onOpen={openEditNote}
                      onToggleStatus={(n) => void handleToggleStatus(n)}
                      onTogglePin={(n) => void handleTogglePin(n)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Pinned Notes */}
            {pinnedNotes.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-xl font-bold text-[#14231F]">{s.pinnedTitle}</h2>
                  <span className="text-sm font-medium text-[#50615B] tabular-nums">{pinnedNotes.length}</span>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  {pinnedNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      language={settings.language}
                      onOpen={openEditNote}
                      onToggleStatus={(n) => void handleToggleStatus(n)}
                      onTogglePin={(n) => void handleTogglePin(n)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming Reminders */}
            {upcomingNotes.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-xl font-bold text-[#14231F]">{s.upcomingTitle}</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('notes')}
                    className="text-sm font-semibold text-[#0F6B5D] hover:underline"
                  >
                    {s.navNotes}
                  </button>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  {upcomingNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      language={settings.language}
                      onOpen={openEditNote}
                      onToggleStatus={(n) => void handleToggleStatus(n)}
                      onTogglePin={(n) => void handleTogglePin(n)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: SABHI NOTES (SEARCH & FILTERS) */}
        {activeTab === 'notes' && (
          <div className="space-y-5 animate-ys-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#14231F] tracking-tight">
                {s.navNotes}
                <span className="ml-2 text-lg font-medium text-[#50615B] tabular-nums">
                  {filteredNotes.length}
                </span>
              </h1>
              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="min-h-[46px] px-4 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] flex items-center gap-2 whitespace-nowrap"
              >
                <Mic className="w-4 h-4" />
                {s.voiceCta}
              </button>
            </div>

            {/* Search bar */}
            <div className="relative">
              <Search className="w-5 h-5 text-[#667872] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={s.searchPlaceholder}
                className="w-full min-h-[52px] rounded-2xl bg-white border border-[#DCE3DF] pl-12 pr-12 text-base text-[#14231F] placeholder:text-[#788882] focus:outline-none focus:border-[#0F6B5D] focus:ring-2 focus:ring-[#0F6B5D]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#50615B] hover:bg-[#EEF2F0]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Interactive filter controls */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {(['all', 'ghar', 'kaam', 'khareedari', 'zaroori'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors border ${
                      categoryFilter === cat
                        ? 'bg-[#0F6B5D] border-[#0F6B5D] text-white'
                        : 'bg-white border-[#DCE3DF] text-[#50615B] hover:text-[#14231F]'
                    }`}
                  >
                    {cat === 'all' ? s.catAll : getCategoryLabel(cat, settings.language)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EEF2F0] self-start">
                {(['all', 'baaki', 'ho_gaya'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      statusFilter === st
                        ? 'bg-white text-[#14231F] shadow-xs'
                        : 'text-[#50615B] hover:text-[#14231F]'
                    }`}
                  >
                    {st === 'all' ? s.statusAll : getStatusLabel(st, settings.language)}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes Grid */}
            {filteredNotes.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#DCE3DF] p-8 text-center space-y-3">
                <p className="text-base font-semibold text-[#14231F]">
                  {hasActiveFilters ? s.noSearchResults : s.noNotesTitle}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setStatusFilter('all');
                    }}
                    className="min-h-[44px] px-5 rounded-xl bg-[#EEF2F0] text-sm font-semibold text-[#14231F] hover:bg-[#DFE6E3]"
                  >
                    {s.clearFilters}
                  </button>
                ) : (
                  <p className="text-sm text-[#50615B]">{s.noNotesSub}</p>
                )}
              </div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {filteredNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    language={settings.language}
                    onOpen={openEditNote}
                    onToggleStatus={(n) => void handleToggleStatus(n)}
                    onTogglePin={(n) => void handleTogglePin(n)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: POOCHHEIN (AI Q&A) */}
        {activeTab === 'poochhein' && (
          <div className="animate-ys-fade-up">
            <AskView
              language={settings.language}
              notes={notes}
              history={qaHistory}
              onAddHistory={(entry) => {
                setQaHistory((prev) => {
                  const next = [...prev, entry].slice(-30);
                  saveQaHistory(next);
                  return next;
                });
              }}
              onClearHistory={() => {
                setQaHistory([]);
                saveQaHistory([]);
              }}
              onOpenNote={openEditNote}
              onOpenVoiceCreate={() => setVoiceOpen(true)}
            />
          </div>
        )}

        {/* TAB 4: SURAKSHA & SETTINGS */}
        {activeTab === 'settings' && (
          <div className="animate-ys-fade-up">
            <SettingsView
              settings={settings}
              notesCount={notes.length}
              notificationPermission={notifPerm}
              user={currentUser}
              isDriveSyncing={isDriveSyncing}
              onChangeLanguage={(lang: Language) => updateSettings({ language: lang })}
              onEnableNotifications={handleEnableNotifications}
              onTestAlert={handleTestAlert}
              onOpenPinSetup={() => setPinSetupOpen(true)}
              onDisablePin={() => {
                updateSettings({ pinEnabled: false, pinHash: '' });
                showToast(s.pinDisabledToast);
              }}
              onDownloadBackup={handleDownloadBackup}
              onRestoreBackupFile={handleRestoreBackupFile}
              onGoogleDriveSignIn={handleGoogleDriveSignIn}
              onGoogleDriveSignOut={handleGoogleDriveSignOut}
              onUploadToDrive={handleUploadToDrive}
              onRestoreFromDrive={handleRestoreFromDrive}
            />
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DCE3DF] grid grid-cols-4 h-16 pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                active ? 'text-[#0F6B5D]' : 'text-[#667872]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Voice Note & AI Review Modal */}
      <VoiceRecorderModal
        open={voiceOpen}
        language={settings.language}
        onClose={() => setVoiceOpen(false)}
        onSaveNote={handleSaveNote}
        onToast={showToast}
      />

      {/* Note Detail / Create / Edit Modal */}
      <NoteEditorModal
        open={editorOpen}
        initialNote={editingNote}
        language={settings.language}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveNote}
        onDelete={handleDeleteNote}
        onToast={showToast}
      />

      {/* PIN Setup Modal */}
      {pinSetupOpen && (
        <PinLockModal
          mode="setup"
          language={settings.language}
          onPinSet={(hash) => {
            updateSettings({ pinEnabled: true, pinHash: hash });
            setPinSetupOpen(false);
            showToast(s.pinEnabledToast);
          }}
          onClose={() => setPinSetupOpen(false)}
        />
      )}

      {/* App Lock Screen */}
      {locked && settings.pinEnabled && settings.pinHash && (
        <PinLockModal
          mode="unlock"
          language={settings.language}
          expectedPinHash={settings.pinHash}
          onUnlock={() => setLocked(false)}
        />
      )}

      {/* Active Reminder Alert Dialog */}
      {activeAlertNote && (
        <div
          className="fixed inset-0 z-[65] bg-[#14231F]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#DCE3DF] p-6 text-center space-y-4 animate-ys-fade-up">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FEF5E6] text-[#8C5205] flex items-center justify-center">
              <BellRing className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#8C5205]">{s.reminderAlertHeading}</p>
              <h3 className="mt-1 text-xl font-bold text-[#14231F]">{activeAlertNote.title}</h3>
              {activeAlertNote.description && (
                <p className="mt-2 text-sm text-[#50615B] leading-relaxed">
                  {activeAlertNote.description}
                </p>
              )}
            </div>
            <div className="flex gap-2.5 pt-2">
              {activeAlertNote.id !== 'test_alert' && (
                <button
                  type="button"
                  onClick={() => void handleSnooze10(activeAlertNote)}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3]"
                >
                  {s.snooze10}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveAlertNote(null)}
                className="flex-1 min-h-[48px] rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247]"
              >
                {s.dismissAlert}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[80] rounded-xl bg-[#14231F] text-white px-5 py-3 text-sm font-medium shadow-lg whitespace-nowrap animate-ys-fade-up"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

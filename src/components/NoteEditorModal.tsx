import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Mic,
  Pin,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { getCategoryLabel, getSpeechLocale, getStatusLabel, getStrings } from '../i18n';
import { buildQuickReminderIso, toLocalDateString } from '../lib/dateUtils';
import { compressImageFile } from '../lib/imageUtils';
import type { Language, NoteCategory, NotePhoto, NoteStatus, YaadNote } from '../types';

interface NoteEditorModalProps {
  open: boolean;
  initialNote: YaadNote | null;
  language: Language;
  onClose: () => void;
  onSave: (note: YaadNote) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

const CATEGORIES: NoteCategory[] = ['ghar', 'kaam', 'khareedari', 'zaroori'];

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function NoteEditorModal({
  open,
  initialNote,
  language,
  onClose,
  onSave,
  onDelete,
  onToast,
}: NoteEditorModalProps) {
  const s = getStrings(language);
  const isNew = !initialNote;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<NoteCategory>('ghar');
  const [status, setStatus] = useState<NoteStatus>('baaki');
  const [pinned, setPinned] = useState(false);
  const [reminderAt, setReminderAt] = useState('');
  const [photos, setPhotos] = useState<NotePhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const baseDescRef = useRef('');

  useEffect(() => {
    if (!open) {
      stopDictation();
      return;
    }
    setTitle(initialNote?.title || '');
    setDescription(initialNote?.description || '');
    setCategory(initialNote?.category || 'ghar');
    setStatus(initialNote?.status || 'baaki');
    setPinned(Boolean(initialNote?.pinned));
    setReminderAt(initialNote?.reminderAt || '');
    setPhotos(initialNote?.photos ? [...initialNote.photos] : []);
    setErrorMsg('');
    setConfirmDelete(false);
    setLightboxUrl(null);
    setSaving(false);
  }, [open, initialNote]);

  function stopDictation() {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    setDictating(false);
  }

  function toggleDictation() {
    if (dictating) {
      stopDictation();
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setErrorMsg(
        language === 'en'
          ? 'Live dictation is not supported in this browser. You can type here or use the main Voice Note button.'
          : 'Is browser me direct dictation supported nahi hai. Yahan likhein ya Voice Note button use karein.'
      );
      return;
    }
    try {
      baseDescRef.current = description.trim();
      const rec = new Ctor();
      rec.lang = getSpeechLocale(language);
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let spoken = '';
        for (let i = 0; i < e.results.length; i++) {
          spoken += e.results[i][0].transcript + ' ';
        }
        const combined = [baseDescRef.current, spoken.trim()].filter(Boolean).join(' ');
        setDescription(combined);
      };
      rec.onerror = () => setDictating(false);
      rec.onend = () => setDictating(false);
      rec.start();
      recRef.current = rec;
      setDictating(true);
      setErrorMsg('');
    } catch {
      setDictating(false);
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    try {
      const added: NotePhoto[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        const photo = await compressImageFile(file);
        added.push(photo);
      }
      setPhotos((prev) => [...prev, ...added].slice(0, 10));
      onToast(s.photoAddedToast);
    } catch {
      setErrorMsg(language === 'en' ? 'Could not attach photo.' : 'Photo nahi jud saki.');
    }
  }

  async function handleSave() {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg(language === 'en' ? 'Please enter a title.' : 'Kripya note ka title likhein.');
      return;
    }
    setSaving(true);
    stopDictation();
    const nowIso = new Date().toISOString();
    const updated: YaadNote = {
      id: initialNote?.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      description: description.trim(),
      category,
      status,
      pinned,
      reminderAt,
      reminderNotifiedAt:
        initialNote?.reminderAt === reminderAt ? initialNote?.reminderNotifiedAt : undefined,
      photos,
      createdAt: initialNote?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    await onSave(updated);
    setSaving(false);
    onClose();
  }

  async function handleDeleteConfirmed() {
    if (!initialNote) return;
    stopDictation();
    await onDelete(initialNote.id);
    onClose();
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#14231F]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? s.createNoteTitle : s.editNoteTitle}
    >
      <div className="w-full md:max-w-xl max-h-[92vh] bg-white rounded-t-3xl md:rounded-3xl border border-[#DCE3DF] flex flex-col overflow-hidden animate-ys-fade-up">
        <div className="md:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#DCE3DF]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EEF2F0]">
          <h2 className="text-lg font-bold text-[#14231F] truncate">
            {isNew ? s.createNoteTitle : s.editNoteTitle}
          </h2>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              aria-label={pinned ? s.unpinNote : s.pinNote}
              aria-pressed={pinned}
              className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${
                pinned ? 'bg-[#FEF5E6] text-[#8C5205]' : 'text-[#50615B] hover:bg-[#EEF2F0]'
              }`}
            >
              <Pin className={`w-5 h-5 ${pinned ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                stopDictation();
                onClose();
              }}
              aria-label={s.cancel}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#50615B] hover:bg-[#EEF2F0] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-[#FDF1F0] border border-[#F2C9C5] px-4 py-3 text-sm text-[#99291E]">
              {errorMsg}
            </div>
          )}

          {/* Status toggle for existing note */}
          {!isNew && (
            <div className="flex items-center gap-2 p-1 rounded-xl bg-[#EEF2F0]">
              {(['baaki', 'ho_gaya'] as NoteStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`flex-1 min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                    status === st
                      ? 'bg-white text-[#0F6B5D] shadow-xs'
                      : 'text-[#50615B] hover:text-[#14231F]'
                  }`}
                >
                  {getStatusLabel(st, language)}
                </button>
              ))}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="editor-title" className="block text-sm font-semibold text-[#14231F]">
              {s.fieldTitle}
            </label>
            <input
              id="editor-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={s.fieldTitlePlaceholder}
              className="w-full min-h-[48px] rounded-xl border border-[#DCE3DF] bg-white px-4 text-base font-medium text-[#14231F] focus:outline-none focus:border-[#0F6B5D] focus:ring-2 focus:ring-[#0F6B5D]/15"
            />
          </div>

          {/* Description + dictate */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="editor-desc" className="text-sm font-semibold text-[#14231F]">
                {s.fieldDescription}
              </label>
              <button
                type="button"
                onClick={toggleDictation}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  dictating
                    ? 'bg-[#B9382C] text-white'
                    : 'bg-[#E6F2EF] text-[#0F6B5D] hover:bg-[#D4EAE4]'
                }`}
              >
                {dictating ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                {dictating ? s.stopSpeakBtn : s.speakDescBtn}
              </button>
            </div>
            <textarea
              id="editor-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={s.fieldDescPlaceholder}
              className="w-full rounded-xl border border-[#DCE3DF] bg-white px-4 py-3 text-base text-[#14231F] focus:outline-none focus:border-[#0F6B5D] focus:ring-2 focus:ring-[#0F6B5D]/15"
            />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-[#14231F]">{s.fieldCategory}</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[44px] rounded-xl text-sm font-medium border transition-colors whitespace-nowrap px-3 ${
                    category === cat
                      ? 'bg-[#0F6B5D] border-[#0F6B5D] text-white'
                      : 'bg-[#F6F8F7] border-[#DCE3DF] text-[#14231F] hover:bg-[#EEF2F0]'
                  }`}
                >
                  {getCategoryLabel(cat, language)}
                </button>
              ))}
            </div>
          </div>

          {/* Reminder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="editor-reminder" className="text-sm font-semibold text-[#14231F]">
                {s.fieldReminder}
              </label>
              {reminderAt && (
                <button
                  type="button"
                  onClick={() => setReminderAt('')}
                  className="text-xs font-medium text-[#B9382C] hover:underline"
                >
                  {s.clearReminder}
                </button>
              )}
            </div>
            <input
              id="editor-reminder"
              type="datetime-local"
              value={reminderAt}
              onChange={(e) => setReminderAt(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-[#DCE3DF] bg-white px-4 text-sm text-[#14231F] tabular-nums focus:outline-none focus:border-[#0F6B5D]"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: s.presetMorning, hour: 9 },
                { label: s.presetAfternoon, hour: 14 },
                { label: s.presetEvening, hour: 17 },
                { label: s.presetNight, hour: 21 },
              ].map((preset) => (
                <button
                  key={preset.hour}
                  type="button"
                  onClick={() => {
                    const base = reminderAt ? reminderAt.slice(0, 10) : toLocalDateString(new Date());
                    setReminderAt(buildQuickReminderIso(base, preset.hour, 0));
                  }}
                  className="min-h-[40px] rounded-lg bg-[#F6F8F7] border border-[#DCE3DF] text-xs font-medium text-[#50615B] hover:text-[#14231F] hover:bg-[#EEF2F0] whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Photos */}
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-[#14231F]">
              {s.fieldPhotos} {photos.length > 0 ? `(${photos.length})` : ''}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl bg-[#F6F8F7] border border-[#DCE3DF] text-sm font-medium text-[#14231F] hover:bg-[#EEF2F0] flex items-center gap-2 whitespace-nowrap"
              >
                <Camera className="w-4 h-4 text-[#0F6B5D]" />
                {s.takePhoto}
              </button>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl bg-[#F6F8F7] border border-[#DCE3DF] text-sm font-medium text-[#14231F] hover:bg-[#EEF2F0] flex items-center gap-2 whitespace-nowrap"
              >
                <ImageIcon className="w-4 h-4 text-[#0F6B5D]" />
                {s.fromGallery}
              </button>
            </div>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />

            {photos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative aspect-square rounded-xl overflow-hidden border border-[#DCE3DF] bg-[#EEF2F0]"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(photo.dataUrl)}
                      className="w-full h-full block"
                    >
                      <img src={photo.dataUrl} alt="" className="w-full h-full object-cover" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                      aria-label={s.removePhoto}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Delete confirmation box */}
          {!isNew && confirmDelete && (
            <div className="rounded-2xl bg-[#FDF1F0] border border-[#EBC4BF] p-4 space-y-3">
              <div>
                <p className="text-sm font-bold text-[#99291E]">{s.confirmDeleteTitle}</p>
                <p className="text-xs text-[#99291E]/85 mt-0.5">{s.confirmDeleteSub}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-white border border-[#DCE3DF] text-sm font-semibold text-[#14231F]"
                >
                  {s.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteConfirmed()}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#B9382C] text-sm font-semibold text-white hover:bg-[#99291E]"
                >
                  {s.confirmYesDelete}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#EEF2F0] bg-white flex gap-3">
          {!isNew && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={s.deleteNote}
              className="min-h-[50px] px-4 rounded-xl bg-[#FDF1F0] text-[#B9382C] hover:bg-[#F9DFDD] transition-colors flex items-center justify-center gap-2 text-sm font-semibold shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">{s.deleteNote}</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="flex-1 min-h-[50px] px-5 rounded-xl bg-[#0F6B5D] text-white text-base font-semibold hover:bg-[#0B5247] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Check className="w-5 h-5" />
            {saving ? s.saving : s.saveNote}
          </button>
        </div>
      </div>

      {/* Fullscreen photo preview */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label={s.cancel}
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt=""
            className="max-w-full max-h-[85vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

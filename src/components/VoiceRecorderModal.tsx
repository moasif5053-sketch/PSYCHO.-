import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Clock, Image as ImageIcon, Loader2, Mic, Pin, RotateCcw, Square, X } from 'lucide-react';
import { getCategoryLabel, getSpeechLocale, getStrings } from '../i18n';
import { parseNoteApi, transcribeAudioApi } from '../lib/aiClient';
import { buildQuickReminderIso } from '../lib/dateUtils';
import { blobToBase64, compressImageFile } from '../lib/imageUtils';
import type { Language, NoteCategory, NotePhoto, YaadNote } from '../types';

interface VoiceRecorderModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onSaveNote: (note: YaadNote) => Promise<void>;
  onToast: (msg: string) => void;
}

const CATEGORIES: NoteCategory[] = ['ghar', 'kaam', 'khareedari', 'zaroori'];

type Step = 'capture' | 'transcribing' | 'analyzing' | 'review';

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function VoiceRecorderModal({
  open,
  language,
  onClose,
  onSaveNote,
  onToast,
}: VoiceRecorderModalProps) {
  const s = getStrings(language);

  const [step, setStep] = useState<Step>('capture');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [spokenText, setSpokenText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editable draft fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<NoteCategory>('ghar');
  const [reminderAt, setReminderAt] = useState('');
  const [reminderBaseDate, setReminderBaseDate] = useState('');
  const [needsClarification, setNeedsClarification] = useState(false);
  const [clarificationQuestion, setClarificationQuestion] = useState('');
  const [pinned, setPinned] = useState(false);
  const [photos, setPhotos] = useState<NotePhoto[]>([]);
  const [saving, setSaving] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const liveTranscriptRef = useRef('');
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      cleanupRecording();
      return;
    }
    setStep('capture');
    setIsRecording(false);
    setRecordSeconds(0);
    setSpokenText('');
    setErrorMsg('');
    setTitle('');
    setDescription('');
    setCategory('ghar');
    setReminderAt('');
    setReminderBaseDate('');
    setNeedsClarification(false);
    setClarificationQuestion('');
    setPinned(false);
    setPhotos([]);
    setSaving(false);
  }, [open]);

  function cleanupRecording() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // ignore
      }
      speechRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
  }

  async function startRecording() {
    setErrorMsg('');
    liveTranscriptRef.current = '';
    chunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(
        language === 'en'
          ? 'Microphone access is not available here. You can type your note below.'
          : 'Yahan mic available nahi hai. Neeche likhkar note banayein.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime =
        typeof MediaRecorder !== 'undefined'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';

      const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;

      // Also run browser SpeechRecognition for instant visual preview (best effort)
      const SpeechCtor = getSpeechRecognitionCtor();
      if (SpeechCtor) {
        try {
          const rec = new SpeechCtor();
          rec.lang = getSpeechLocale(language);
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (e) => {
            let full = '';
            for (let i = 0; i < e.results.length; i++) {
              full += e.results[i][0].transcript + ' ';
            }
            const clean = full.trim();
            liveTranscriptRef.current = clean;
            setSpokenText(clean);
          };
          rec.onerror = () => {
            // Silently rely on MediaRecorder + Gemini transcription
          };
          rec.start();
          speechRef.current = rec;
        } catch {
          // ignore
        }
      }

      setRecordSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setErrorMsg(
        language === 'en'
          ? 'Microphone permission denied. Please allow mic access or type below.'
          : 'Mic ki permission nahi mili. Browser me mic allow karein ya neeche likhein.'
      );
    }
  }

  async function stopRecordingAndProcess() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // ignore
      }
      speechRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    setIsRecording(false);

    if (!recorder || recorder.state === 'inactive') {
      if (liveTranscriptRef.current.trim()) {
        await runParseNote(liveTranscriptRef.current.trim());
      }
      return;
    }

    setStep('transcribing');

    const audioBlob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        resolve(new Blob(chunksRef.current, { type: mime }));
      };
      recorder.stop();
    });

    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    let finalText = '';
    try {
      const base64 = await blobToBase64(audioBlob);
      finalText = await transcribeAudioApi(base64, audioBlob.type || 'audio/webm', language);
      setSpokenText(finalText);
    } catch (err) {
      // Fall back to live browser transcript if Gemini transcription failed
      if (liveTranscriptRef.current.trim()) {
        finalText = liveTranscriptRef.current.trim();
      } else {
        setStep('capture');
        setErrorMsg(err instanceof Error ? err.message : 'Could not transcribe recording.');
        return;
      }
    }

    await runParseNote(finalText);
  }

  async function runParseNote(inputText: string) {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setErrorMsg(
        language === 'en' ? 'Please speak or type something first.' : 'Pehle kuch bolein ya likhein.'
      );
      setStep('capture');
      return;
    }

    setErrorMsg('');
    setStep('analyzing');
    try {
      const draft = await parseNoteApi(trimmed, language);
      setTitle(draft.title);
      setDescription(draft.description);
      setCategory(draft.category);
      setReminderBaseDate(draft.reminderDate || '');
      setReminderAt(draft.hasTime ? draft.reminderIso : '');
      setNeedsClarification(draft.needsTimeClarification && !draft.hasTime);
      setClarificationQuestion(draft.clarificationQuestion);
      setPinned(draft.isPinned);
      setStep('review');
    } catch (err) {
      setStep('capture');
      setErrorMsg(err instanceof Error ? err.message : 'AI could not parse your note.');
    }
  }

  async function handlePhotoFiles(files: FileList | null) {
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

  function applyQuickTime(hour: number) {
    const iso = buildQuickReminderIso(reminderBaseDate, hour, 0);
    setReminderAt(iso);
    setNeedsClarification(false);
  }

  async function handleSave() {
    const finalTitle = title.trim() || spokenText.trim().slice(0, 60);
    if (!finalTitle) {
      setErrorMsg(language === 'en' ? 'Please enter a title.' : 'Kripya note ka title likhein.');
      return;
    }
    setSaving(true);
    const nowIso = new Date().toISOString();
    const note: YaadNote = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: finalTitle,
      description: description.trim(),
      category,
      status: 'baaki',
      pinned,
      reminderAt: reminderAt || '',
      photos,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await onSaveNote(note);
    setSaving(false);
    onClose();
  }

  if (!open) return null;

  const mins = Math.floor(recordSeconds / 60);
  const secs = String(recordSeconds % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#14231F]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={s.voiceModalTitle}
    >
      <div className="w-full md:max-w-xl max-h-[92vh] bg-white rounded-t-3xl md:rounded-3xl border border-[#DCE3DF] flex flex-col overflow-hidden animate-ys-fade-up">
        {/* Grab handle mobile */}
        <div className="md:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#DCE3DF]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EEF2F0]">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#14231F] truncate">
              {step === 'review' ? s.reviewTitle : s.voiceModalTitle}
            </h2>
            {step === 'review' && <p className="text-sm text-[#50615B] mt-0.5">{s.reviewSub}</p>}
          </div>
          <button
            type="button"
            onClick={() => {
              cleanupRecording();
              onClose();
            }}
            aria-label={s.cancel}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#50615B] hover:bg-[#EEF2F0] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-[#FDF1F0] border border-[#F2C9C5] px-4 py-3 text-sm text-[#99291E]">
              {errorMsg}
            </div>
          )}

          {step === 'capture' && (
            <div className="space-y-6">
              {/* Big central mic area */}
              <div className="flex flex-col items-center text-center py-2">
                <div className="relative flex items-center justify-center mb-4">
                  {isRecording && (
                    <span className="absolute w-28 h-28 rounded-full bg-[#B9382C]/25 animate-ys-mic-ring" />
                  )}
                  <button
                    type="button"
                    onClick={isRecording ? stopRecordingAndProcess : startRecording}
                    className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0F6B5D]/30 ${
                      isRecording ? 'bg-[#B9382C] hover:bg-[#9E2E23]' : 'bg-[#0F6B5D] hover:bg-[#0B5247]'
                    }`}
                    aria-label={isRecording ? s.voiceStopAndAnalyze : s.voiceTapToStart}
                  >
                    {isRecording ? <Square className="w-9 h-9 fill-current" /> : <Mic className="w-10 h-10" />}
                  </button>
                </div>

                <p className="text-base font-semibold text-[#14231F]">
                  {isRecording ? s.voiceListening : s.voiceReady}
                </p>
                {isRecording && (
                  <p className="text-sm font-medium text-[#B9382C] tabular-nums mt-1">
                    {mins}:{secs}
                  </p>
                )}

                {isRecording && (
                  <button
                    type="button"
                    onClick={stopRecordingAndProcess}
                    className="mt-4 min-h-[48px] px-6 rounded-xl bg-[#B9382C] text-white text-sm font-semibold hover:bg-[#9E2E23] transition-colors whitespace-nowrap"
                  >
                    {s.voiceStopAndAnalyze}
                  </button>
                )}
              </div>

              {/* Type or edit text directly */}
              <div className="space-y-2.5 pt-2 border-t border-[#EEF2F0]">
                <label htmlFor="ys-voice-text" className="block text-sm font-medium text-[#50615B]">
                  {s.voiceOrType}
                </label>
                <textarea
                  id="ys-voice-text"
                  rows={3}
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder={s.voiceInputPlaceholder}
                  className="w-full rounded-2xl border border-[#DCE3DF] bg-[#F6F8F7] px-4 py-3 text-base text-[#14231F] placeholder:text-[#788882] focus:outline-none focus:bg-white focus:border-[#0F6B5D] focus:ring-2 focus:ring-[#0F6B5D]/15"
                />

                {/* Quick example buttons */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {[s.voiceExample1, s.voiceExample2, s.voiceExample3].map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setSpokenText(ex)}
                      className="text-left text-xs font-medium text-[#0F6B5D] bg-[#E6F2EF] hover:bg-[#D4EAE4] px-3 py-2 rounded-lg transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(step === 'transcribing' || step === 'analyzing') && (
            <div className="py-12 flex flex-col items-center text-center gap-4">
              <Loader2 className="w-10 h-10 text-[#0F6B5D] animate-spin" />
              <div>
                <p className="text-base font-semibold text-[#14231F]">
                  {step === 'transcribing' ? s.voiceTranscribing : s.voiceAnalyzing}
                </p>
                {spokenText && (
                  <p className="text-sm text-[#50615B] mt-2 max-w-md mx-auto">“{spokenText}”</p>
                )}
              </div>
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-5">
              {/* Time clarification prompt if ambiguous */}
              {needsClarification && (
                <div className="rounded-2xl bg-[#FEF5E6] border border-[#F0D5A3] p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-5 h-5 text-[#8C5205] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#6F4104]">
                        {clarificationQuestion || s.clarifyHeading}
                      </p>
                      <p className="text-xs text-[#8C5205] mt-0.5">{s.pickTimeHint}</p>
                    </div>
                  </div>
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
                        onClick={() => applyQuickTime(preset.hour)}
                        className="min-h-[44px] rounded-xl bg-white border border-[#E5C68C] text-xs font-semibold text-[#6F4104] hover:bg-[#FFF9EE] transition-colors whitespace-nowrap px-2"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Title */}
              <div className="space-y-1.5">
                <label htmlFor="review-title" className="block text-sm font-semibold text-[#14231F]">
                  {s.fieldTitle}
                </label>
                <input
                  id="review-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={s.fieldTitlePlaceholder}
                  className="w-full min-h-[48px] rounded-xl border border-[#DCE3DF] bg-white px-4 text-base font-medium text-[#14231F] focus:outline-none focus:border-[#0F6B5D] focus:ring-2 focus:ring-[#0F6B5D]/15"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label htmlFor="review-desc" className="block text-sm font-semibold text-[#14231F]">
                  {s.fieldDescription}
                </label>
                <textarea
                  id="review-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={s.fieldDescPlaceholder}
                  className="w-full rounded-xl border border-[#DCE3DF] bg-white px-4 py-3 text-base text-[#14231F] focus:outline-none focus:border-[#0F6B5D] focus:ring-2 focus:ring-[#0F6B5D]/15"
                />
              </div>

              {/* Category segmented buttons */}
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

              {/* Reminder & Pin */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="review-reminder" className="text-sm font-semibold text-[#14231F]">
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
                <div className="flex gap-2">
                  <input
                    id="review-reminder"
                    type="datetime-local"
                    value={reminderAt}
                    onChange={(e) => {
                      setReminderAt(e.target.value);
                      if (e.target.value) setNeedsClarification(false);
                    }}
                    className="flex-1 min-h-[48px] rounded-xl border border-[#DCE3DF] bg-white px-3.5 text-sm text-[#14231F] tabular-nums focus:outline-none focus:border-[#0F6B5D]"
                  />
                  <button
                    type="button"
                    onClick={() => setPinned((p) => !p)}
                    aria-pressed={pinned}
                    className={`min-h-[48px] px-4 rounded-xl border flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      pinned
                        ? 'bg-[#FEF5E6] border-[#E5C68C] text-[#6F4104]'
                        : 'bg-[#F6F8F7] border-[#DCE3DF] text-[#50615B] hover:bg-[#EEF2F0]'
                    }`}
                  >
                    <Pin className={`w-4 h-4 ${pinned ? 'fill-current' : ''}`} />
                    {s.pinnedLabel}
                  </button>
                </div>
              </div>

              {/* Optional quick photo attachment */}
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-[#14231F]">{s.fieldPhotos}</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-[#F6F8F7] border border-[#DCE3DF] text-sm font-medium text-[#14231F] hover:bg-[#EEF2F0] flex items-center gap-2 whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4 text-[#0F6B5D]" />
                    {s.takePhoto}
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-[#F6F8F7] border border-[#DCE3DF] text-sm font-medium text-[#14231F] hover:bg-[#EEF2F0] flex items-center gap-2 whitespace-nowrap"
                  >
                    <ImageIcon className="w-4 h-4 text-[#0F6B5D]" />
                    {s.fromGallery}
                  </button>
                </div>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    void handlePhotoFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handlePhotoFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                {photos.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {photos.map((photo) => (
                      <div key={photo.id} className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#DCE3DF]">
                        <img
                          src={photo.dataUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                          aria-label={s.removePhoto}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky footer actions */}
        <div className="px-5 py-4 border-t border-[#EEF2F0] bg-white">
          {step === 'capture' && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  cleanupRecording();
                  onClose();
                }}
                className="min-h-[50px] px-5 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#E1E7E4] transition-colors whitespace-nowrap"
              >
                {s.cancel}
              </button>
              <button
                type="button"
                disabled={isRecording || !spokenText.trim()}
                onClick={() => void runParseNote(spokenText)}
                className="flex-1 min-h-[50px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {s.analyzeBtn}
              </button>
            </div>
          )}

          {step === 'review' && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep('capture');
                  setErrorMsg('');
                }}
                className="min-h-[50px] px-4 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#E1E7E4] transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                {s.reRecord}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="flex-1 min-h-[50px] px-5 rounded-xl bg-[#0F6B5D] text-white text-base font-semibold hover:bg-[#0B5247] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                {saving ? s.saving : s.saveNote}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

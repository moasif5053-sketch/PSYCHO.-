import { useRef, useState } from 'react';
import { ArrowRight, Loader2, Mic, Square, Trash2 } from 'lucide-react';
import { getCategoryLabel, getSpeechLocale, getStrings } from '../i18n';
import { askNotesApi } from '../lib/aiClient';
import { formatReminderDisplay } from '../lib/dateUtils';
import type { Language, QaEntry, YaadNote } from '../types';

interface AskViewProps {
  language: Language;
  notes: YaadNote[];
  history: QaEntry[];
  onAddHistory: (entry: QaEntry) => void;
  onClearHistory: () => void;
  onOpenNote: (note: YaadNote) => void;
  onOpenVoiceCreate: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AskView({
  language,
  notes,
  history,
  onAddHistory,
  onClearHistory,
  onOpenNote,
  onOpenVoiceCreate,
}: AskViewProps) {
  const s = getStrings(language);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  async function submitQuestion(rawQ: string) {
    const clean = rawQ.trim();
    if (!clean || loading) return;
    setErrorMsg('');
    setLoading(true);
    setQuestion('');
    try {
      const result = await askNotesApi(clean, notes, language);
      const entry: QaEntry = {
        id: `qa_${Date.now()}`,
        question: clean,
        answer: result.answer,
        found: result.found,
        matchedNoteIds: result.matchedNoteIds,
        createdAt: new Date().toISOString(),
      };
      onAddHistory(entry);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not answer right now.');
    } finally {
      setLoading(false);
    }
  }

  function toggleVoiceQuestion() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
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
          ? 'Voice input is not supported in this browser. Please type your question.'
          : 'Is browser me voice input nahi chal raha. Sawal type karke poochhein.'
      );
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = getSpeechLocale(language);
      rec.interimResults = false;
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript?.trim() || '';
        if (text) {
          setQuestion(text);
          void submitQuestion(text);
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
      recRef.current = rec;
      setListening(true);
      setErrorMsg('');
    } catch {
      setListening(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14231F] tracking-tight">{s.askTitle}</h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#50615B] leading-relaxed">{s.askSub}</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#50615B] hover:bg-[#EEF2F0] hover:text-[#14231F] flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {s.askClear}
          </button>
        )}
      </div>

      {/* Question Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
        className="bg-white rounded-2xl border border-[#DCE3DF] p-2.5 flex items-center gap-2 focus-within:border-[#0F6B5D] focus-within:ring-2 focus-within:ring-[#0F6B5D]/15"
      >
        <button
          type="button"
          onClick={toggleVoiceQuestion}
          aria-label={listening ? s.stopSpeakBtn : s.voiceTapToStart}
          className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            listening ? 'bg-[#B9382C] text-white' : 'bg-[#E6F2EF] text-[#0F6B5D] hover:bg-[#D4EAE4]'
          }`}
        >
          {listening ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={s.askPlaceholder}
          className="flex-1 min-w-0 min-h-[48px] bg-transparent px-2 text-base text-[#14231F] placeholder:text-[#788882] focus:outline-none"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="min-h-[48px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] disabled:opacity-45 transition-colors flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : s.askSend}
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      {/* Suggestion prompts */}
      <div className="flex flex-wrap gap-2">
        {[s.askChip1, s.askChip2, s.askChip3].map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(chip)}
            className="min-h-[42px] px-4 rounded-xl bg-white border border-[#DCE3DF] text-sm font-medium text-[#14231F] hover:border-[#0F6B5D] hover:text-[#0F6B5D] transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#FDF1F0] border border-[#F2C9C5] px-4 py-3 text-sm text-[#99291E]">
          {errorMsg}
        </div>
      )}

      {loading && (
        <div className="rounded-2xl bg-white border border-[#DCE3DF] p-5 flex items-center gap-3 text-sm font-medium text-[#50615B]">
          <Loader2 className="w-5 h-5 text-[#0F6B5D] animate-spin shrink-0" />
          {s.askThinking}
        </div>
      )}

      {/* History */}
      <div className="space-y-4">
        {[...history].reverse().map((entry) => {
          const matchedNotes = entry.matchedNoteIds
            .map((id) => notes.find((n) => n.id === id))
            .filter((n): n is YaadNote => Boolean(n));

          return (
            <div
              key={entry.id}
              className="rounded-2xl bg-white border border-[#DCE3DF] p-4 sm:p-5 space-y-3"
            >
              <p className="text-sm font-semibold text-[#50615B]">{entry.question}</p>
              <div className="h-px bg-[#EEF2F0]" />
              {!entry.found && (
                <p className="text-xs font-semibold text-[#8C5205]">{s.askNotFoundLabel}</p>
              )}
              <p className="text-base text-[#14231F] leading-relaxed whitespace-pre-line">
                {entry.answer}
              </p>

              {!entry.found && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onOpenVoiceCreate}
                    className="min-h-[44px] px-4 rounded-xl bg-[#E6F2EF] text-[#0F6B5D] text-sm font-semibold hover:bg-[#D4EAE4] inline-flex items-center gap-2 transition-colors"
                  >
                    <Mic className="w-4 h-4" />
                    {s.voiceCta}
                  </button>
                </div>
              )}

              {matchedNotes.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#50615B]">{s.askMatchedHeading}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {matchedNotes.map((mn) => (
                      <button
                        key={mn.id}
                        type="button"
                        onClick={() => onOpenNote(mn)}
                        className="text-left rounded-xl bg-[#F6F8F7] hover:bg-[#EEF2F0] border border-[#E2E8E4] px-3.5 py-3 transition-colors"
                      >
                        <p className="text-sm font-semibold text-[#14231F] truncate">{mn.title}</p>
                        <p className="text-xs text-[#50615B] mt-0.5 tabular-nums truncate">
                          {getCategoryLabel(mn.category, language)}
                          {mn.reminderAt ? ` · ${formatReminderDisplay(mn.reminderAt, language)}` : ''}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { Check, Clock, Pin } from 'lucide-react';
import { getCategoryLabel, getStatusLabel, getStrings } from '../i18n';
import { formatReminderDisplay, isNoteOverdue, isNoteToday } from '../lib/dateUtils';
import type { Language, YaadNote } from '../types';

interface NoteCardProps {
  note: YaadNote;
  language: Language;
  onOpen: (note: YaadNote) => void;
  onToggleStatus: (note: YaadNote) => void;
  onTogglePin: (note: YaadNote) => void;
}

export function NoteCard({ note, language, onOpen, onToggleStatus, onTogglePin }: NoteCardProps) {
  const s = getStrings(language);
  const done = note.status === 'ho_gaya';
  const overdue = isNoteOverdue(note);
  const today = isNoteToday(note) && !done && !overdue;
  const reminderLabel = note.reminderAt ? formatReminderDisplay(note.reminderAt, language) : '';

  return (
    <article
      className={`group rounded-2xl border transition-colors ${
        overdue
          ? 'bg-[#FDF1F0]/65 border-[#EBC4BF]'
          : done
            ? 'bg-[#F8FAF9] border-[#E3E9E6]'
            : 'bg-white border-[#DCE3DF] hover:border-[#B9C8C2]'
      }`}
    >
      <div className="flex items-start gap-2.5 p-3.5 sm:p-4">
        {/* Big touch target status checkbox */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(note);
          }}
          aria-label={done ? s.markPending : s.markDone}
          className="min-h-[44px] min-w-[44px] -ml-1 -mt-1 flex items-center justify-center rounded-xl shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5D]"
        >
          <span
            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
              done
                ? 'bg-[#0F6B5D] border-[#0F6B5D] text-white'
                : overdue
                  ? 'border-[#B9382C] bg-white'
                  : 'border-[#96A8A1] bg-white group-hover:border-[#0F6B5D]'
            }`}
          >
            {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </span>
        </button>

        {/* Main tappable note content */}
        <button
          type="button"
          onClick={() => onOpen(note)}
          className="flex-1 min-w-0 text-left focus-visible:outline-none"
        >
          <h3
            className={`text-base font-semibold leading-snug ${
              done ? 'line-through text-[#667872]' : 'text-[#14231F]'
            }`}
          >
            {note.title}
          </h3>

          {note.description && (
            <p className={`mt-1 text-sm leading-relaxed line-clamp-2 ${done ? 'text-[#7B8B85]' : 'text-[#50615B]'}`}>
              {note.description}
            </p>
          )}

          {/* Unboxed clean metadata line (zero-pill discipline) */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#50615B] tabular-nums">
            <span>{getCategoryLabel(note.category, language)}</span>

            {note.pinned && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#8C5205]">{s.pinnedLabel}</span>
              </>
            )}

            {reminderLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    overdue ? 'text-[#B9382C] font-semibold' : today ? 'text-[#0F6B5D] font-semibold' : 'text-[#50615B]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {overdue ? `${s.overdueLabel} — ${reminderLabel}` : reminderLabel}
                </span>
              </>
            )}

            {note.photos.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{s.photosCount(note.photos.length)}</span>
              </>
            )}

            {done && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#0F6B5D]">{getStatusLabel(note.status, language)}</span>
              </>
            )}
          </div>

          {/* Photo thumbnails strip */}
          {note.photos.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-hidden">
              {note.photos.slice(0, 4).map((photo) => (
                <div
                  key={photo.id}
                  className="w-14 h-14 rounded-lg overflow-hidden border border-[#DCE3DF] shrink-0 bg-[#EEF2F0]"
                >
                  <img src={photo.dataUrl} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
              {note.photos.length > 4 && (
                <div className="w-14 h-14 rounded-lg bg-[#EEF2F0] text-[#50615B] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                  +{note.photos.length - 4}
                </div>
              )}
            </div>
          )}
        </button>

        {/* Pin toggle touch target */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(note);
          }}
          aria-label={note.pinned ? s.unpinNote : s.pinNote}
          aria-pressed={note.pinned}
          className={`min-h-[44px] min-w-[44px] -mr-1 -mt-1 flex items-center justify-center rounded-xl shrink-0 transition-colors ${
            note.pinned ? 'text-[#8C5205] hover:bg-[#FEF5E6]' : 'text-[#869791] hover:bg-[#EEF2F0] hover:text-[#14231F]'
          }`}
        >
          <Pin className={`w-4 h-4 ${note.pinned ? 'fill-current' : ''}`} />
        </button>
      </div>
    </article>
  );
}

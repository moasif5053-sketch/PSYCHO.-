import { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';
import { getStrings } from '../i18n';
import { hashPin } from '../lib/storage';
import type { Language } from '../types';

interface PinLockModalProps {
  mode: 'unlock' | 'setup';
  language: Language;
  expectedPinHash?: string;
  onUnlock?: () => void;
  onPinSet?: (newHash: string) => void;
  onClose?: () => void;
}

export function PinLockModal({
  mode,
  language,
  expectedPinHash,
  onUnlock,
  onPinSet,
  onClose,
}: PinLockModalProps) {
  const s = getStrings(language);
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (digits.length === 4) {
      void handleComplete(digits);
    }
  }, [digits]);

  async function handleComplete(code: string) {
    if (mode === 'unlock') {
      const hashed = await hashPin(code);
      if (hashed === expectedPinHash) {
        setError('');
        setDigits('');
        onUnlock?.();
      } else {
        setError(s.pinWrong);
        setDigits('');
      }
      return;
    }

    // setup mode
    if (!confirmStep) {
      setFirstPin(code);
      setDigits('');
      setConfirmStep(true);
      setError('');
    } else if (code === firstPin) {
      const hashed = await hashPin(code);
      setDigits('');
      setFirstPin('');
      setConfirmStep(false);
      setError('');
      onPinSet?.(hashed);
    } else {
      setError(s.pinMismatch);
      setDigits('');
      setFirstPin('');
      setConfirmStep(false);
    }
  }

  function pressDigit(d: string) {
    if (digits.length >= 4) return;
    setError('');
    setDigits((prev) => prev + d);
  }

  function backspace() {
    setDigits((prev) => prev.slice(0, -1));
  }

  const promptText =
    mode === 'unlock'
      ? s.pinEnterToUnlock
      : confirmStep
        ? s.pinConfirmNew
        : s.pinEnterNew;

  return (
    <div className="fixed inset-0 z-[70] bg-[#F6F8F7] flex flex-col items-center justify-center p-6">
      {mode === 'setup' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={s.cancel}
          className="absolute top-5 right-5 min-h-[44px] min-w-[44px] rounded-xl bg-white border border-[#DCE3DF] text-[#50615B] flex items-center justify-center hover:bg-[#EEF2F0]"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#E6F2EF] text-[#0F6B5D] flex items-center justify-center mb-4">
          <Lock className="w-7 h-7" />
        </div>

        <h2 className="text-2xl font-bold text-[#14231F]">{s.appName}</h2>
        <p className="mt-1.5 text-sm text-[#50615B]">{promptText}</p>

        {/* 4 PIN dots */}
        <div className="flex items-center justify-center gap-4 my-7" aria-label={`Entered ${digits.length} of 4 digits`}>
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-colors ${
                idx < digits.length
                  ? 'bg-[#0F6B5D] border-[#0F6B5D]'
                  : 'bg-white border-[#B4C3BC]'
              }`}
            />
          ))}
        </div>

        {error && <p className="mb-4 text-sm font-medium text-[#B9382C]">{error}</p>}

        {/* Large numeric keypad */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => pressDigit(num)}
              className="min-h-[60px] rounded-2xl bg-white border border-[#DCE3DF] text-2xl font-semibold text-[#14231F] hover:bg-[#EEF2F0] active:scale-95 transition-all tabular-nums"
            >
              {num}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="min-h-[60px] rounded-2xl bg-white border border-[#DCE3DF] text-2xl font-semibold text-[#14231F] hover:bg-[#EEF2F0] active:scale-95 transition-all tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            onClick={backspace}
            aria-label="Backspace"
            className="min-h-[60px] rounded-2xl bg-[#EEF2F0] text-[#14231F] hover:bg-[#DFE6E3] active:scale-95 transition-all flex items-center justify-center"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

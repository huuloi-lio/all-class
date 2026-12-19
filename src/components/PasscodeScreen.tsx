import { useCallback, useEffect, useState } from 'react';
import { Check, Delete } from 'lucide-react';
import { PASSCODE_CLASS, PASSCODE_SPECIAL } from '../data/members';
import { audioEngine } from '../utils/audio';

interface PasscodeScreenProps {
  onSuccess: (mode: 'class' | 'special') => void;
  onFirstInteraction: () => void;
}

const MAX_LEN = 8;
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function PasscodeScreen({ onSuccess, onFirstInteraction }: PasscodeScreenProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const flashKey = (key: string) => {
    setPressedKey(key);
    window.setTimeout(() => {
      setPressedKey((cur) => (cur === key ? null : cur));
    }, 140);
  };

  const triggerError = useCallback((message: string) => {
    audioEngine.playErrorTone();
    setError(message);
    setShaking(true);
    window.setTimeout(() => {
      setShaking(false);
      setCode('');
    }, 560);
  }, []);

  const handleSubmit = useCallback(
    (value?: string) => {
      if (exiting) return;
      const target = value ?? code;
      if (target.length < MAX_LEN) {
        flashKey('enter');
        triggerError(`Vui lòng nhập đủ ${MAX_LEN} chữ số nhé!`);
        return;
      }

      if (target === PASSCODE_CLASS || target === PASSCODE_SPECIAL) {
        flashKey('enter');
        setError(null);
        setExiting(true);
        const mode: 'class' | 'special' = target === PASSCODE_CLASS ? 'class' : 'special';
        audioEngine.playUnlockSuccess();
        if (mode === 'class') {
          audioEngine.prime();
        }
        window.setTimeout(() => {
          onSuccess(mode);
        }, 720);
      } else {
        flashKey('enter');
        triggerError('Mật khẩu chưa đúng, thử lại nhé!');
      }
    },
    [code, exiting, onSuccess, triggerError],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (exiting || shaking) return;
      flashKey(digit);
      audioEngine.playDigitPress(digit);
      setError(null);
      setCode((prev) => {
        if (prev.length >= MAX_LEN) return prev;
        return prev + digit;
      });
    },
    [exiting, shaking],
  );

  const handleDelete = useCallback(() => {
    if (exiting || shaking) return;
    flashKey('del');
    audioEngine.playDeletePress();
    setError(null);
    setCode((prev) => prev.slice(0, -1));
  }, [exiting, shaking]);

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleDelete, handleSubmit]);

  return (
    <div
      className={`relative z-20 flex min-h-screen w-full flex-col items-center justify-center px-5 py-8 transition-all duration-700 ease-out ${
        exiting ? 'scale-105 opacity-0 pointer-events-none' : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle golden crown halo behind title (pure radial gradient, zero GPU blur filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[12%] h-72 w-96 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(245, 208, 110, 0.14) 0%, rgba(245, 208, 110, 0) 70%)',
        }}
      />

      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        {/* Title & Subtitle */}
        <h1
          className="font-display text-[clamp(2rem,6vw,3.1rem)] font-semibold tracking-[0.14em] text-gold-foil text-gold-glow leading-tight"
          style={{ textWrap: 'balance' }}
        >
          MERRY CHRISTMAS
        </h1>
        <p className="mt-2.5 text-[11px] font-medium tracking-[0.3em] text-slate-300/85 sm:text-xs">
          A LITTLE CHRISTMAS SURPRISE
        </p>

        {/* Subtle ornamental gold divider line */}
        <div className="my-6 flex w-44 items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300/50" />
          <span className="h-1.5 w-1.5 rotate-45 bg-amber-300/80 shadow-[0_0_8px_rgba(245,210,123,0.9)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300/50" />
        </div>

        {/* 8 Passcode Dots */}
        <div
          className={`flex items-center justify-center gap-3.5 py-2 sm:gap-4 ${shaking ? 'animate-shake' : ''}`}
          role="status"
          aria-live="polite"
          aria-label={`Đã nhập ${code.length} trên ${MAX_LEN} chữ số`}
        >
          {Array.from({ length: MAX_LEN }).map((_, idx) => {
            const filled = idx < code.length;
            return (
              <span
                key={idx}
                className={`h-3.5 w-3.5 rounded-full border transition-all duration-200 ${
                  error && !exiting
                    ? 'border-rose-400/80 bg-rose-400/20'
                    : filled
                      ? 'animate-dot-pop border-amber-200 bg-gradient-to-b from-amber-100 to-amber-400 shadow-[0_0_12px_rgba(245,208,110,0.85)]'
                      : 'border-slate-300/35 bg-white/5'
                }`}
              />
            );
          })}
        </div>

        {/* Error message (fixed height so layout never shifts) */}
        <div className="mt-2.5 flex h-6 items-center justify-center">
          {error && (
            <p className="text-xs font-medium tracking-wide text-rose-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.35)]">
              {error}
            </p>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="mt-3 grid w-full max-w-[276px] grid-cols-3 gap-3.5 sm:max-w-[296px] sm:gap-4">
          {KEYPAD_ROWS.flat().map((digit) => {
            const active = pressedKey === digit;
            return (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                aria-label={`Số ${digit}`}
                className={`group flex aspect-square min-h-[58px] items-center justify-center rounded-full border text-xl font-medium tabular-nums transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 sm:text-2xl ${
                  active
                    ? 'scale-92 border-amber-300/80 bg-amber-300/25 text-amber-100 shadow-[0_0_20px_rgba(245,208,110,0.35)]'
                    : 'border-slate-200/20 bg-slate-900/72 text-slate-100 hover:border-amber-300/50 hover:bg-slate-800/80 hover:text-amber-100 active:scale-92 sm:bg-slate-900/50 sm:backdrop-blur-sm'
                }`}
              >
                {digit}
              </button>
            );
          })}

          {/* Delete button */}
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Xóa một số"
            className={`flex aspect-square min-h-[58px] items-center justify-center rounded-full border transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 ${
              pressedKey === 'del'
                ? 'scale-92 border-amber-300/70 bg-amber-300/20 text-amber-100'
                : 'border-slate-200/16 bg-slate-900/65 text-slate-300 hover:border-slate-200/35 hover:bg-slate-800/75 hover:text-white active:scale-92 sm:bg-slate-900/40 sm:backdrop-blur-sm'
            }`}
          >
            <Delete className="h-5 w-5" />
          </button>

          {/* Zero button */}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            aria-label="Số 0"
            className={`flex aspect-square min-h-[58px] items-center justify-center rounded-full border text-xl font-medium tabular-nums transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 sm:text-2xl ${
              pressedKey === '0'
                ? 'scale-92 border-amber-300/80 bg-amber-300/25 text-amber-100 shadow-[0_0_20px_rgba(245,208,110,0.35)]'
                : 'border-slate-200/20 bg-slate-900/72 text-slate-100 hover:border-amber-300/50 hover:bg-slate-800/80 hover:text-amber-100 active:scale-92 sm:bg-slate-900/50 sm:backdrop-blur-sm'
            }`}
          >
            0
          </button>

          {/* Confirm button */}
          <button
            type="button"
            onClick={() => handleSubmit()}
            aria-label="Xác nhận mật khẩu"
            className={`flex aspect-square min-h-[58px] items-center justify-center rounded-full border transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${
              pressedKey === 'enter'
                ? 'scale-92 border-amber-100 bg-amber-300 text-slate-950 shadow-[0_0_24px_rgba(245,208,110,0.65)]'
                : code.length === MAX_LEN
                  ? 'border-amber-200/90 bg-gradient-to-b from-amber-200 to-amber-400 text-slate-950 shadow-[0_0_22px_rgba(245,208,110,0.45)] hover:brightness-110 active:scale-92'
                  : 'border-amber-300/38 bg-amber-300/18 text-amber-200 hover:border-amber-300/65 hover:bg-amber-300/26 active:scale-92 sm:backdrop-blur-sm'
            }`}
          >
            <Check className="h-5 w-5 stroke-[2.5]" />
          </button>
        </div>

        <p className="mt-7 text-[11px] tracking-[0.16em] text-slate-400/75">
          Nhập mật khẩu gồm 8 chữ số để mở cánh cửa Giáng Sinh
        </p>
      </div>
    </div>
  );
}

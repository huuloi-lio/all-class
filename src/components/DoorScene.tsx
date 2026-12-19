import { useEffect, useState } from 'react';
import { audioEngine } from '../utils/audio';

type DoorPhase = 'appear' | 'key-in' | 'key-turn' | 'lock-fade' | 'door-open' | 'zoom';

interface DoorSceneProps {
  onComplete: () => void;
}

const SPARKS = Array.from({ length: 14 }).map((_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 42 + (i % 3) * 18;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
    size: i % 2 === 0 ? 5 : 3.5,
  };
});

export function DoorScene({ onComplete }: DoorSceneProps) {
  const [phase, setPhase] = useState<DoorPhase>('appear');
  const [brightFade, setBrightFade] = useState(false);

  useEffect(() => {
    const timers: number[] = [];

    audioEngine.playDoorAppear();
    timers.push(
      window.setTimeout(() => {
        setPhase('key-in');
        audioEngine.playKeyGlide();
      }, 750),
    );
    timers.push(
      window.setTimeout(() => {
        setPhase('key-turn');
        audioEngine.playKeyInsert();
      }, 2450),
    );
    timers.push(window.setTimeout(() => audioEngine.playKeyTurnUnlock(), 2950));
    timers.push(
      window.setTimeout(() => {
        setPhase('lock-fade');
        audioEngine.playUnlockChime();
      }, 3850),
    );
    timers.push(
      window.setTimeout(() => {
        setPhase('door-open');
        audioEngine.playDoorOpenCreak();
      }, 4500),
    );
    timers.push(
      window.setTimeout(() => {
        setPhase('zoom');
        audioEngine.playPortalWhoosh();
      }, 6150),
    );
    timers.push(window.setTimeout(() => setBrightFade(true), 7150));
    timers.push(window.setTimeout(() => onComplete(), 8300));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [onComplete]);

  const showKey = phase === 'key-in' || phase === 'key-turn';
  const showLock = phase === 'appear' || phase === 'key-in' || phase === 'key-turn';
  const showSparks = phase === 'lock-fade';
  const isDoorOpen = phase === 'door-open' || phase === 'zoom';
  const isZooming = phase === 'zoom';

  return (
    <div className="relative z-20 flex h-full w-full items-center justify-center overflow-hidden">
      {/* Camera container that smoothly pushes through the doorway */}
      <div
        className="relative flex items-center justify-center will-change-transform"
        style={{
          perspective: '1200px',
          transform: isZooming ? 'scale(3.8) translateZ(100px)' : 'scale(1) translateZ(0px)',
          transition: isZooming ? 'transform 2.1s cubic-bezier(0.55, 0.04, 0.68, 0.32)' : 'none',
        }}
      >
        {/* Warm ambient moonlit ring behind the doorway (pure radial gradient, zero GPU blur filter) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-28 rounded-full transition-opacity duration-[1600ms] ${
            isDoorOpen ? 'opacity-100' : 'opacity-60'
          }`}
          style={{
            background: isDoorOpen
              ? 'radial-gradient(circle, rgba(252, 211, 110, 0.36) 0%, rgba(252, 211, 110, 0) 68%)'
              : 'radial-gradient(circle, rgba(125, 195, 252, 0.16) 0%, rgba(125, 195, 252, 0) 68%)',
          }}
        />

        {/* Doorway architecture frame */}
        <div
          className={`relative transition-all duration-1000 ease-out ${
            phase === 'appear' ? 'opacity-100 scale-100' : 'opacity-100 scale-100'
          }`}
          style={{
            width: 'clamp(230px, 62vw, 290px)',
            height: 'clamp(360px, 62vh, 450px)',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Outer arched stone/navy molding */}
          <div className="door-frame absolute -inset-4 rounded-t-[160px] rounded-b-lg border border-amber-200/25 shadow-[0_32px_90px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,235,180,0.22)]" />
          {/* Inner brass trim */}
          <div className="pointer-events-none absolute -inset-1 rounded-t-[146px] rounded-b-md border border-amber-300/40" />

          {/* Glowing interior portal behind the door */}
          <div className="absolute inset-0 overflow-hidden rounded-t-[142px] rounded-b-sm bg-[#0b1020]">
            {/* Golden interior radiance */}
            <div
              className={`absolute inset-0 transition-opacity duration-[1600ms] ${
                isDoorOpen ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse 90% 80% at 50% 45%, #fffdf2 0%, #ffe6a0 34%, #e5a93b 72%, #8a5210 100%)',
              }}
            />

            {/* Soft volumetric rays fanning out */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-[1400ms] ${
                isDoorOpen ? 'animate-rays opacity-95' : 'opacity-0'
              }`}
              style={{
                background:
                  'conic-gradient(from 180deg at 50% 42%, transparent 0deg, rgba(255,248,220,0.55) 28deg, transparent 58deg, rgba(255,235,170,0.4) 98deg, transparent 140deg, rgba(255,250,230,0.5) 210deg, transparent 265deg, rgba(255,238,180,0.35) 315deg, transparent 360deg)',
              }}
            />

            {/* Subtle silhouette of distant winter sparkle inside the portal */}
            <div
              className={`absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-amber-200/80 to-transparent transition-opacity duration-1000 ${
                isDoorOpen ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>

          {/* 3D Hinged Door Leaf */}
          <div
            className="door-wood absolute inset-0 rounded-t-[142px] rounded-b-sm border border-amber-200/35 shadow-[inset_0_0_24px_rgba(0,0,0,0.65)] will-change-transform"
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: isDoorOpen ? 'rotateY(-112deg)' : 'rotateY(0deg)',
              transition: 'transform 2.4s cubic-bezier(0.22, 0.72, 0.25, 1)',
            }}
          >
            {/* Outer gold hairline bevel */}
            <div className="pointer-events-none absolute inset-2.5 rounded-t-[132px] rounded-b-[2px] border border-amber-300/28" />

            {/* Decorative upper Christmas wreath SVG */}
            <div className="pointer-events-none absolute left-1/2 top-[15%] -translate-x-1/2">
              <svg
                width="96"
                height="96"
                viewBox="0 0 100 100"
                className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="wreath-gold" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fde8a6" />
                    <stop offset="100%" stopColor="#c28c2c" />
                  </radialGradient>
                </defs>
                {/* Pine ring */}
                <circle
                  cx="50"
                  cy="50"
                  r="30"
                  fill="none"
                  stroke="#1c4a35"
                  strokeWidth="13"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="30"
                  fill="none"
                  stroke="#296347"
                  strokeWidth="8"
                  strokeDasharray="6 5"
                />
                {/* Tiny golden baubles */}
                <circle cx="28" cy="34" r="3" fill="url(#wreath-gold)" />
                <circle cx="72" cy="36" r="2.8" fill="url(#wreath-gold)" />
                <circle cx="25" cy="60" r="2.8" fill="#d9414d" />
                <circle cx="74" cy="62" r="3" fill="#d9414d" />
                <circle cx="50" cy="80" r="3" fill="url(#wreath-gold)" />
                {/* Crimson ribbon bow */}
                <path
                  d="M50 22 C38 10, 26 20, 42 26 Z"
                  fill="#b82936"
                  stroke="#871923"
                  strokeWidth="0.8"
                />
                <path
                  d="M50 22 C62 10, 74 20, 58 26 Z"
                  fill="#b82936"
                  stroke="#871923"
                  strokeWidth="0.8"
                />
                <circle cx="50" cy="24" r="4" fill="#d93846" />
              </svg>
            </div>

            {/* Lower recessed wood panel */}
            <div className="pointer-events-none absolute bottom-[10%] left-[14%] right-[14%] h-[34%] rounded-sm border border-amber-200/22 bg-black/22 shadow-[inset_0_4px_14px_rgba(0,0,0,0.65),0_1px_0_rgba(255,215,140,0.12)]" />

            {/* Subtle metallic door edge rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-amber-200/40 via-amber-400/25 to-amber-200/35"
            />

            {/* Brass Lock Plate & Keyhole */}
            <div
              className={`absolute right-[13%] top-[53%] -translate-y-1/2 transition-all duration-500 ${
                showLock ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
              }`}
            >
              {/* Ornate escutcheon */}
              <div className="relative flex h-16 w-9 flex-col items-center justify-center rounded-full border border-amber-200/80 bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 shadow-[0_6px_16px_rgba(0,0,0,0.7),0_0_14px_rgba(245,205,105,0.4)]">
                {/* Round doorknob above keyhole */}
                <div className="h-5 w-5 rounded-full border border-amber-100/80 bg-gradient-to-br from-amber-100 via-amber-300 to-amber-600 shadow-[0_2px_6px_rgba(0,0,0,0.5)]" />
                {/* Keyhole */}
                <div className="mt-2 flex flex-col items-center">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1a0f08] shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]" />
                  <span className="-mt-1 h-3 w-1.5 rounded-b-sm bg-[#1a0f08]" />
                </div>

                {/* Unlock glow halo behind keyhole */}
                {(phase === 'key-turn' || phase === 'lock-fade') && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-4 rounded-full bg-amber-200/60 blur-lg"
                  />
                )}
              </div>

              {/* Spark burst when lock opens */}
              {showSparks && (
                <div className="pointer-events-none absolute left-1/2 top-[60%] -translate-x-1/2 -translate-y-1/2">
                  {SPARKS.map((sp) => (
                    <span
                      key={sp.id}
                      className="animate-spark absolute block rounded-full bg-amber-200 shadow-[0_0_10px_#ffe69b]"
                      style={
                        {
                          width: `${sp.size}px`,
                          height: `${sp.size}px`,
                          '--tx': sp.tx,
                          '--ty': sp.ty,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              )}

              {/* Golden Key gliding to keyhole & rotating */}
              {showKey && (
                <div
                  className={`pointer-events-none absolute left-1/2 top-[60%] z-30 -translate-x-1/2 -translate-y-1/2 ${
                    phase === 'key-in' ? 'key-glide' : 'key-turn'
                  }`}
                >
                  <svg
                    width="88"
                    height="44"
                    viewBox="0 0 88 44"
                    className="drop-shadow-[0_0_18px_rgba(255,220,120,0.85)]"
                    style={{ transform: 'translateX(-28px)' }}
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="key-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fff7d6" />
                        <stop offset="45%" stopColor="#f4c762" />
                        <stop offset="100%" stopColor="#a8721d" />
                      </linearGradient>
                    </defs>
                    {/* Ornate bow (handle) */}
                    <circle
                      cx="18"
                      cy="22"
                      r="12"
                      fill="none"
                      stroke="url(#key-gold)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="18"
                      cy="22"
                      r="5"
                      fill="none"
                      stroke="#fff2bd"
                      strokeWidth="1.5"
                    />
                    {/* Collar */}
                    <rect x="30" y="18" width="5" height="8" rx="1.5" fill="url(#key-gold)" />
                    {/* Shaft */}
                    <rect x="34" y="19.5" width="44" height="5" rx="2.5" fill="url(#key-gold)" />
                    {/* Teeth */}
                    <rect x="62" y="24" width="5" height="9" rx="1" fill="url(#key-gold)" />
                    <rect x="70" y="24" width="5" height="7" rx="1" fill="url(#key-gold)" />
                    {/* Metallic highlight */}
                    <line
                      x1="36"
                      y1="21"
                      x2="74"
                      y2="21"
                      stroke="#fff9e2"
                      strokeOpacity="0.7"
                      strokeWidth="1"
                    />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Warm golden floor spill when door opens */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-16 left-1/2 h-24 w-[180%] -translate-x-1/2 rounded-full transition-opacity duration-[1600ms] ${
              isDoorOpen ? 'opacity-100' : 'opacity-40'
            }`}
            style={{
              background: isDoorOpen
                ? 'radial-gradient(ellipse at top, rgba(253, 224, 140, 0.52) 0%, rgba(253, 224, 140, 0) 70%)'
                : 'radial-gradient(ellipse at top, rgba(186, 224, 255, 0.12) 0%, rgba(186, 224, 255, 0) 70%)',
            }}
          />
        </div>
      </div>

      {/* Golden bloom screen fade into next scene */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 transition-opacity duration-[1100ms] ease-in-out ${
          brightFade ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, #fff8df 0%, #f5d896 28%, #1e355c 78%, #040915 100%)',
        }}
      />
    </div>
  );
}

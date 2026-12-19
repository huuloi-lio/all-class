import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { WinterCanvas } from './components/WinterCanvas';
import { PasscodeScreen } from './components/PasscodeScreen';
import { DoorScene } from './components/DoorScene';
import { SantaGreeting } from './components/SantaGreeting';
import { NameTreeScene } from './components/NameTreeScene';
import { SPECIAL_REDIRECT_URL } from './data/members';
import { audioEngine } from './utils/audio';

type Scene = 'lock' | 'door' | 'greeting' | 'tree' | 'redirect';
type UnlockMode = 'class' | 'special';

export function App() {
  const [scene, setScene] = useState<Scene>('lock');
  const [unlockMode, setUnlockMode] = useState<UnlockMode>('class');
  const [finaleActive, setFinaleActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioStarted, setAudioStarted] = useState(false);

  useEffect(() => {
    audioEngine.preload();
  }, []);

  const handleFirstInteraction = useCallback(() => {
    if (!audioStarted) {
      audioEngine.start();
      setAudioStarted(true);
    }
  }, [audioStarted]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
    if (!next && scene !== 'lock' && !audioStarted && unlockMode === 'class') {
      audioEngine.playImmediately();
      setAudioStarted(true);
    }
  }, [audioStarted, muted, scene, unlockMode]);

  const handlePasscodeSuccess = useCallback((mode: UnlockMode) => {
    setUnlockMode(mode);
    setFinaleActive(false);
    setScene('door');
  }, []);

  const handleDoorComplete = useCallback(() => {
    if (unlockMode === 'special') {
      setScene('redirect');
    } else {
      audioEngine.playImmediately();
      setAudioStarted(true);
      setScene('greeting');
    }
  }, [unlockMode]);

  const handleGreetingComplete = useCallback(() => {
    setScene('tree');
  }, []);

  const handleFinaleZoom = useCallback(() => {
    setFinaleActive(true);
  }, []);

  const handleFinaleMusicFade = useCallback(() => {
    audioEngine.fadeOut(8.0);
  }, []);

  const handleReplay = useCallback(() => {
    setFinaleActive(false);
    setScene('lock');
    if (audioStarted && !muted) {
      audioEngine.fadeIn(2.2);
    }
  }, [audioStarted, muted]);

  // Attempt automatic navigation after the 3D door opens for the special passcode
  useEffect(() => {
    if (scene !== 'redirect') return;
    const timer = window.setTimeout(() => {
      try {
        window.location.href = SPECIAL_REDIRECT_URL;
      } catch {
        // Fallback link button stays visible if navigation is restricted by a sandbox iframe
      }
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [scene]);

  const isAfterDoor = scene === 'greeting' || scene === 'tree';

  return (
    <main
      className={`relative h-screen w-full overflow-hidden ${
        scene === 'lock' || scene === 'door' ? 'winter-bg' : 'winter-bg-deep'
      }`}
    >
      {/* Persistent winter night sky canvas */}
      <WinterCanvas
        snowDensity={finaleActive ? 'heavy' : 'normal'}
        showStars={true}
        starsBright={finaleActive || isAfterDoor}
        showRisingLights={isAfterDoor}
      />

      {/* Minimal top-right audio toggle */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted || !audioStarted ? 'Bật nhạc nền Giáng Sinh' : 'Tắt nhạc nền'}
        className="fixed right-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-full border border-amber-200/25 bg-slate-950/75 text-amber-100/90 transition-all hover:border-amber-200/60 hover:bg-slate-900/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 sm:right-5 sm:top-5 sm:bg-slate-950/45 sm:backdrop-blur-sm"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      {/* Scene 1: Passcode lock */}
      {scene === 'lock' && (
        <PasscodeScreen
          onSuccess={handlePasscodeSuccess}
          onFirstInteraction={handleFirstInteraction}
        />
      )}

      {/* Scene 2: 3D door & golden key reveal */}
      {scene === 'door' && <DoorScene onComplete={handleDoorComplete} />}

      {/* Scene 3: Animated Santa & warm greeting */}
      {scene === 'greeting' && <SantaGreeting onComplete={handleGreetingComplete} />}

      {/* Scene 4: 40-member Christmas Name Tree + 4-scene Finale */}
      {scene === 'tree' && (
        <NameTreeScene
          onFinaleZoom={handleFinaleZoom}
          onFinaleMusicFade={handleFinaleMusicFade}
        />
      )}

      {/* Special passcode (31012013) doorway destination */}
      {scene === 'redirect' && (
        <div className="relative z-20 flex min-h-screen w-full flex-col items-center justify-center px-6 text-center">
          <p className="animate-reveal-up font-display text-[clamp(1.4rem,4vw,2.2rem)] font-semibold tracking-[0.14em] text-gold-foil text-gold-glow">
            MERRY CHRISTMAS
          </p>
          <p className="animate-reveal-up mt-3 max-w-md text-sm leading-relaxed text-slate-200/90 sm:text-base">
            Đang mở món quà đặc biệt dành riêng cho bạn...
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href={SPECIAL_REDIRECT_URL}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-amber-200/75 bg-gradient-to-b from-amber-200 to-amber-400 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-slate-950 transition-all hover:brightness-110"
            >
              <span>Mở ngay</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-2 border border-slate-200/25 bg-slate-900/72 px-5 py-2.5 text-xs font-medium tracking-[0.12em] text-slate-200 transition-all hover:border-amber-200/50 hover:text-amber-100 sm:bg-slate-900/45 sm:backdrop-blur-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Quay lại</span>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;

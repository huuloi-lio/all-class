import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PEAK_MEMBER, TRIANGLE_ROWS } from '../data/members';
import { audioEngine } from '../utils/audio';

interface NameTreeSceneProps {
  onFinaleZoom: () => void;
  onFinaleMusicFade: () => void;
}

// Feathered fairy-light orbs and diamond starlight glints framing the linear isosceles triangle
const ORNAMENTS: Array<{
  top: string;
  left: string;
  color: string;
  rgb: string;
  delay: string;
  glint?: boolean;
}> = [
  { top: '20%', left: '43%', color: '#ffe594', rgb: '255, 229, 148', delay: '0.2s', glint: true },
  { top: '22%', left: '57%', color: '#ffadb3', rgb: '255, 173, 179', delay: '1.1s' },
  { top: '34%', left: '36%', color: '#fff0bf', rgb: '255, 240, 191', delay: '0.7s' },
  { top: '35%', left: '64%', color: '#b8e2ff', rgb: '184, 226, 255', delay: '1.8s', glint: true },
  { top: '48%', left: '28%', color: '#ffadb3', rgb: '255, 173, 179', delay: '0.4s' },
  { top: '49%', left: '72%', color: '#ffe085', rgb: '255, 224, 133', delay: '1.3s' },
  { top: '62%', left: '19%', color: '#b8e2ff', rgb: '184, 226, 255', delay: '0.9s', glint: true },
  { top: '63%', left: '81%', color: '#ffe594', rgb: '255, 229, 148', delay: '1.6s' },
  { top: '76%', left: '10%', color: '#ffadb3', rgb: '255, 173, 179', delay: '0.3s' },
  { top: '77%', left: '90%', color: '#fff0bf', rgb: '255, 240, 191', delay: '1.2s', glint: true },
  { top: '43%', left: '50%', color: '#ffe8a3', rgb: '255, 232, 163', delay: '0.6s', glint: true },
  { top: '70%', left: '49%', color: '#fff4cf', rgb: '255, 244, 207', delay: '1.4s', glint: true },
];

export function NameTreeScene({ onFinaleZoom, onFinaleMusicFade }: NameTreeSceneProps) {
  const [peakVisible, setPeakVisible] = useState(false);
  const [revealedRows, setRevealedRows] = useState(0);
  const [trunkVisible, setTrunkVisible] = useState(false);

  // Finale timeline:
  // 'build'    -> building tree sequentially, then HOLDING completed tree cleanly (~6.2s)
  // 'zoom'     -> Cảnh 1: camera zooms out slowly, warm golden light radiates, thicker snow
  // 'scene2'   -> Cảnh 2: "Một mùa Giáng Sinh nữa lại đến..." + 2 warm class wishes
  // 'scene2Out'-> fade out Cảnh 2 cleanly
  // 'scene3'   -> Cảnh 3: nostalgic 8A4 youth message
  // 'scene3Out'-> fade out Cảnh 3 cleanly
  // 'scene4'   -> Cảnh 4: "MERRY CHRISTMAS 8A4!" + "Chúc mọi người một mùa Noel thật vui vẻ! 🎄" + music fade out
  const [stage, setStage] = useState<
    'build' | 'zoom' | 'scene2' | 'scene2Out' | 'scene3' | 'scene3Out' | 'scene4'
  >('build');
  const [scene2Step, setScene2Step] = useState(0);

  const totalRows = TRIANGLE_ROWS.length;

  // Dynamic responsive scaling:
  // - buildScale fits strictly to viewport width so names stay BIG and crisp (camera pans vertically if tall)
  // - fitScale fits the entire towering tree cleanly on screen during Cảnh 1 zoom-out
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const treeInnerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [treeLayout, setTreeLayout] = useState<{
    buildScale: number;
    fitScale: number;
    naturalHeight: number;
  }>({
    buildScale: 1,
    fitScale: 1,
    naturalHeight: 0,
  });

  useLayoutEffect(() => {
    const measure = () => {
      const el = treeInnerRef.current;
      if (!el) return;
      const naturalWidth = el.scrollWidth;
      const naturalHeight = el.scrollHeight;
      const availWidth = Math.max(300, window.innerWidth - 16);
      const availHeight = Math.max(420, window.innerHeight - 28);
      const scaleW = naturalWidth > 0 ? availWidth / naturalWidth : 1;
      const scaleH = naturalHeight > 0 ? availHeight / naturalHeight : 1;
      const buildScale = Math.min(1.06, scaleW);
      const fitScale = Math.min(1.02, scaleW, scaleH);
      setTreeLayout({
        buildScale,
        fitScale,
        naturalHeight,
      });
    };

    measure();
    if ('fonts' in document) {
      void document.fonts.ready.then(measure);
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    const timers: number[] = [];

    // Peak THẢO ANH + glowing star appear first
    timers.push(
      window.setTimeout(() => {
        setPeakVisible(true);
        audioEngine.playStarSparkle();
      }, 450),
    );

    // Reveal all 8 strictly widening triangle rows one by one from top to bottom
    const rowStartMs = 1500;
    const rowIntervalMs = 780;
    for (let i = 1; i <= totalRows; i++) {
      timers.push(
        window.setTimeout(() => setRevealedRows(i), rowStartMs + (i - 1) * rowIntervalMs),
      );
    }

    const lastRowDone = rowStartMs + (totalRows - 1) * rowIntervalMs;
    const trunkAt = lastRowDone + 750;
    timers.push(window.setTimeout(() => setTrunkVisible(true), trunkAt));

    // Hold completed Christmas tree peacefully on screen for ~6.2 seconds (no rushing!)
    const zoomAt = trunkAt + 6200;

    // Cảnh 1: Camera zoom out + radiating golden light + thicker snow & brighter stars
    timers.push(
      window.setTimeout(() => {
        setStage('zoom');
        audioEngine.playFinaleSwell();
        onFinaleZoom();
      }, zoomAt),
    );

    // Cảnh 2: Wishes (appears cleanly after camera completes initial zoom-out reveal)
    const scene2At = zoomAt + 3800;
    timers.push(
      window.setTimeout(() => {
        setStage('scene2');
        setScene2Step(1);
      }, scene2At),
    );
    timers.push(window.setTimeout(() => setScene2Step(2), scene2At + 3100));
    timers.push(window.setTimeout(() => setScene2Step(3), scene2At + 7900));
    timers.push(window.setTimeout(() => setStage('scene2Out'), scene2At + 13200));

    // Cảnh 3: Nostalgic message
    const scene3At = scene2At + 14500;
    timers.push(window.setTimeout(() => setStage('scene3'), scene3At));
    timers.push(window.setTimeout(() => setStage('scene3Out'), scene3At + 6300));

    // Cảnh 4: Final headline + gentle music fade-out
    const scene4At = scene3At + 7600;
    timers.push(
      window.setTimeout(() => {
        setStage('scene4');
        onFinaleMusicFade();
      }, scene4At),
    );

    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [onFinaleMusicFade, onFinaleZoom, totalRows]);

  // Gently follow newly revealed rows downward when the tall tree exceeds screen height
  useEffect(() => {
    if (stage !== 'build') return;
    const container = scrollRef.current;
    if (!container) return;
    if (trunkVisible) {
      container.scrollTo({
        top: Math.max(0, container.scrollHeight - container.clientHeight),
        behavior: 'smooth',
      });
      return;
    }
    if (revealedRows > 0) {
      const targetRow = rowRefs.current[revealedRows - 1];
      if (targetRow) {
        const containerRect = container.getBoundingClientRect();
        const rowRect = targetRow.getBoundingClientRect();
        const targetBottom = rowRect.bottom - containerRect.top + container.scrollTop;
        const desiredTop = Math.max(0, targetBottom - container.clientHeight * 0.72);
        if (desiredTop > container.scrollTop) {
          container.scrollTo({ top: desiredTop, behavior: 'smooth' });
        }
      }
    }
  }, [revealedRows, trunkVisible, stage]);

  // Smoothly return to center when zooming out in Cảnh 1
  useEffect(() => {
    if (stage !== 'zoom') return;
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage]);

  const isZoomedOut = stage !== 'build';
  const showOverlay = stage !== 'build' && stage !== 'zoom';
  const activeScale = isZoomedOut ? treeLayout.fitScale * 0.92 : treeLayout.buildScale;
  const scaledHeight =
    treeLayout.naturalHeight > 0 ? Math.ceil(treeLayout.naturalHeight * activeScale) : null;

  return (
    <div
      ref={scrollRef}
      className={`relative z-20 flex h-screen w-full justify-center px-2 py-4 ${
        isZoomedOut
          ? 'items-center overflow-hidden'
          : 'items-start overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
      }`}
    >
      {/* Radiant golden background swell expanding during Cảnh 1–4 */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 transition-all duration-[3600ms] ease-out ${
          isZoomedOut ? 'opacity-100 scale-110' : 'opacity-0 scale-90'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 68% 62% at 50% 48%, rgba(246, 206, 108, 0.20) 0%, rgba(212, 160, 56, 0.08) 46%, rgba(4, 9, 21, 0) 78%)',
        }}
      />

      {/* Centered Isosceles Triangle Christmas Tree */}
      <div
        className={`relative my-auto flex w-full items-center justify-center transition-opacity duration-[1600ms] ease-out ${
          showOverlay ? 'opacity-22' : 'opacity-100'
        }`}
        style={{
          height: scaledHeight !== null ? `${scaledHeight}px` : 'auto',
        }}
      >
        <div
          ref={treeInnerRef}
          className="relative flex w-max flex-col items-center px-2 py-3 will-change-transform"
          style={{
            transform: `scale(${activeScale})`,
            transformOrigin: 'center center',
            transition:
              stage === 'build'
                ? 'none'
                : 'transform 2.8s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Soft triangular evergreen + golden aura (pure feathered gradient, zero GPU blur filter) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 top-[11%] -translate-x-1/2 transition-opacity duration-[2000ms] ${
              isZoomedOut
                ? 'opacity-100'
                : trunkVisible
                  ? 'opacity-85'
                  : peakVisible
                    ? 'opacity-55'
                    : 'opacity-0'
            }`}
            style={{
              width: '102%',
              height: '78%',
              clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)',
              background: isZoomedOut
                ? 'radial-gradient(ellipse 68% 72% at 50% 58%, rgba(250, 216, 128, 0.24) 0%, rgba(36, 92, 68, 0.32) 48%, rgba(4, 9, 21, 0) 88%)'
                : 'radial-gradient(ellipse 65% 68% at 50% 58%, rgba(245, 206, 110, 0.14) 0%, rgba(24, 72, 54, 0.24) 50%, rgba(4, 9, 21, 0) 88%)',
            }}
          />

          {/* Subtle glowing triangle silhouette edge shimmer once completed */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={`pointer-events-none absolute left-1/2 top-[11%] h-[78%] w-[98%] -translate-x-1/2 transition-opacity duration-[2000ms] ${
              trunkVisible ? (isZoomedOut ? 'opacity-55' : 'opacity-28') : 'opacity-0'
            }`}
          >
            <polygon
              points="50,0 100,100 0,100"
              fill="none"
              stroke="rgba(248, 216, 128, 0.55)"
              strokeWidth="0.35"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Feathered radial fairy lights & 4-point starlight glints (zero heavy box-shadow cost on mobile) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-[1600ms] ${
              trunkVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {ORNAMENTS.map((o, idx) =>
              o.glint ? (
                <svg
                  key={idx}
                  viewBox="0 0 24 24"
                  className="animate-glint absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    top: o.top,
                    left: o.left,
                    width: isZoomedOut ? '24px' : '18px',
                    height: isZoomedOut ? '24px' : '18px',
                    animationDelay: o.delay,
                  }}
                >
                  <path
                    d="M12 0 L13.8 10.2 L24 12 L13.8 13.8 L12 24 L10.2 13.8 L0 12 L10.2 10.2 Z"
                    fill={o.color}
                  />
                </svg>
              ) : (
                <span
                  key={idx}
                  className="animate-twinkle absolute block -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    top: o.top,
                    left: o.left,
                    width: isZoomedOut ? '32px' : '22px',
                    height: isZoomedOut ? '32px' : '22px',
                    background: `radial-gradient(circle, #fffdf4 0%, ${o.color} 22%, rgba(${o.rgb}, 0.36) 50%, rgba(${o.rgb}, 0) 76%)`,
                    animationDelay: o.delay,
                  }}
                />
              ),
            )}
          </div>

          {/* 1. PEAK NAME ABOVE THE STAR: THẢO ANH */}
          <div
            className={`relative z-10 mb-2 text-center transition-all duration-[1100ms] ease-out ${
              peakVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
          >
            <span
              className={`whitespace-nowrap font-display text-[26px] font-bold tracking-[0.18em] uppercase transition-all duration-[1600ms] sm:text-[32px] ${
                isZoomedOut ? 'text-amber-100 tree-name-radiant' : 'text-gold-foil text-gold-glow'
              }`}
            >
              {PEAK_MEMBER.toLocaleUpperCase('vi-VN')}
            </span>
          </div>

          {/* 2. GLOWING STAR CENTERED AT TOP */}
          <div
            className={`relative z-10 mb-9 transition-all duration-[1100ms] ease-out sm:mb-11 ${
              peakVisible ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-[1600ms] ${
                isZoomedOut ? 'h-40 w-40 opacity-100' : 'h-28 w-28 opacity-85'
              }`}
              style={{
                background:
                  'radial-gradient(circle, rgba(255, 240, 184, 0.62) 0%, rgba(248, 208, 102, 0.24) 42%, rgba(245, 200, 96, 0) 72%)',
              }}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-[1200ms] sm:h-28 sm:w-28 ${
                peakVisible ? 'opacity-65' : 'opacity-0'
              }`}
            >
              <svg
                viewBox="0 0 40 40"
                className={`h-full w-full ${peakVisible ? 'animate-glint' : ''}`}
              >
                <path
                  d="M20 0 L21.1 18.9 L40 20 L21.1 21.1 L20 40 L18.9 21.1 L0 20 L18.9 18.9 Z"
                  fill="rgba(255, 243, 198, 0.78)"
                />
              </svg>
            </div>
            <svg
              viewBox="0 0 64 64"
              className={`relative h-12 w-12 sm:h-14 sm:w-14 ${
                peakVisible ? 'animate-star-pulse' : ''
              }`}
              role="img"
              aria-label="Ngôi sao Giáng Sinh phát sáng"
            >
              <defs>
                <linearGradient id="tree-star-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fffdf0" />
                  <stop offset="48%" stopColor="#ffe085" />
                  <stop offset="100%" stopColor="#d99626" />
                </linearGradient>
              </defs>
              <path
                d="M32 3 L39.8 22.8 L61 24.4 L44.8 38.2 L49.9 59 L32 47.6 L14.1 59 L19.2 38.2 L3 24.4 L24.2 22.8 Z"
                fill="url(#tree-star-gold)"
                stroke="#fff7d6"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          {/* 3. STRICTLY WIDENING TALL ISOSCELES TRIANGLE ROWS — 1 blank row gap between every row */}
          <div className="relative z-10 flex flex-col items-center gap-y-10 sm:gap-y-12 md:gap-y-14">
            {TRIANGLE_ROWS.map((row, rowIdx) => {
              const isVisible = rowIdx < revealedRows;
              return (
                <div
                  key={rowIdx}
                  ref={(el) => {
                    rowRefs.current[rowIdx] = el;
                  }}
                  className={`flex flex-nowrap items-center justify-center gap-x-2.5 transition-all duration-[900ms] ease-out sm:gap-x-3.5 ${
                    isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
                  }`}
                >
                  {row.map((member, mIdx) => {
                    const isWarmGold = (rowIdx + mIdx) % 3 === 0;
                    return (
                      <span
                        key={member}
                        className={`whitespace-nowrap font-sans text-[19px] leading-tight font-bold tracking-[0.01em] transition-all duration-[1800ms] sm:text-[21px] md:text-[23px] ${
                          isZoomedOut
                            ? isWarmGold
                              ? 'text-amber-100 tree-name-radiant'
                              : 'text-white tree-name-radiant'
                            : isWarmGold
                              ? 'text-amber-200 tree-name-glow'
                              : 'text-slate-100 tree-name-glow'
                        }`}
                      >
                        {member}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* 4. TALL CENTERED TREE TRUNK (spaced 1 blank row below base) */}
          <div
            className={`relative z-10 mt-10 flex flex-col items-center transition-all duration-[1100ms] ease-out sm:mt-12 ${
              trunkVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
            aria-hidden="true"
          >
            <div
              className="h-20 w-13 rounded-t-sm rounded-b-md border border-amber-200/25 shadow-[0_12px_30px_rgba(0,0,0,0.65)] sm:h-24 sm:w-16"
              style={{
                background: 'linear-gradient(90deg, #3c2214 0%, #704226 48%, #422414 100%)',
              }}
            />
            <div
              className={`-mt-2 h-8 w-64 rounded-full transition-opacity duration-[1800ms] ${
                isZoomedOut ? 'opacity-100' : 'opacity-65'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(253, 224, 140, 0.45) 0%, rgba(253, 224, 140, 0) 70%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Soft cinematic scrim during Cảnh 2, 3, 4 so text reads effortlessly over the glowing tree */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-[1600ms] ${
          showOverlay ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 50%, rgba(5, 13, 28, 0.72) 0%, rgba(4, 9, 21, 0.48) 65%, rgba(3, 7, 17, 0.65) 100%)',
        }}
      />

      {/* Cảnh 2: Wishes */}
      {(stage === 'scene2' || stage === 'scene2Out') && (
        <div
          className={`pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center transition-all duration-[1050ms] ease-out ${
            stage === 'scene2Out' ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="flex max-w-2xl flex-col items-center gap-6">
            {scene2Step >= 1 && (
              <p className="animate-reveal-up font-sans text-[clamp(1.3rem,4vw,2rem)] font-semibold tracking-wide text-gold-foil text-gold-glow">
                Một mùa Giáng Sinh nữa lại đến...
              </p>
            )}
            {scene2Step >= 2 && (
              <p
                className="animate-reveal-up max-w-[40ch] text-[clamp(1.02rem,3vw,1.38rem)] leading-relaxed font-normal text-slate-100/95"
                style={{ textWrap: 'balance' }}
              >
                Chúc tất cả các thành viên 8A4 luôn vui vẻ, mạnh khỏe, học tập thật tốt và gặp thật
                nhiều may mắn!
              </p>
            )}
            {scene2Step >= 3 && (
              <p
                className="animate-reveal-up max-w-[40ch] text-[clamp(1rem,2.85vw,1.3rem)] leading-relaxed font-normal text-amber-100/92"
                style={{ textWrap: 'balance' }}
              >
                Chúc những ai đã có người thương luôn hạnh phúc, còn ai chưa có thì sớm tìm được
                người cùng mình đón Noel nhé :)))
              </p>
            )}
          </div>
        </div>
      )}

      {/* Cảnh 3: Youth memories message */}
      {(stage === 'scene3' || stage === 'scene3Out') && (
        <div
          className={`pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center transition-all duration-[1050ms] ease-out ${
            stage === 'scene3Out' ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <p
            className="animate-reveal-up max-w-[38ch] text-[clamp(1.12rem,3.4vw,1.6rem)] leading-relaxed font-medium italic tracking-wide text-slate-100 text-gold-glow sm:max-w-[44ch]"
            style={{ textWrap: 'balance' }}
          >
            Dù sau này chúng ta có đi đến đâu, mong rằng những kỷ niệm của 8A4 vẫn luôn là một phần
            thật đẹp trong thanh xuân.
          </p>
        </div>
      )}

      {/* Cảnh 4: Grand Final Title */}
      {stage === 'scene4' && (
        <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center">
          <h2
            className="animate-reveal-up font-display text-[clamp(2rem,7vw,4.1rem)] font-bold tracking-[0.14em] text-gold-foil text-gold-glow leading-tight"
            style={{ textWrap: 'balance' }}
          >
            MERRY CHRISTMAS 8A4!
          </h2>
          <p className="animate-reveal-up mt-4 font-sans text-[clamp(1.02rem,3vw,1.4rem)] font-medium tracking-wide text-amber-100/95 drop-shadow-[0_0_16px_rgba(245,205,110,0.4)]">
            Chúc mọi người một mùa Noel thật vui vẻ! 🎄
          </p>
          <div
            className="animate-reveal-up mt-7 flex flex-col items-center gap-2.5"
            style={{ animationDelay: '450ms', animationFillMode: 'both' }}
          >
            <span
              aria-hidden="true"
              className="h-px w-16 bg-gradient-to-r from-transparent via-amber-200/55 to-transparent"
            />
            <p className="font-sans text-[clamp(0.95rem,2.6vw,1.18rem)] italic tracking-wider text-amber-200/88 tree-name-glow">
              Của Hữu Lợi gửi tặng 8A4
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

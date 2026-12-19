import { useEffect, useState } from 'react';

interface SantaGreetingProps {
  onComplete: () => void;
}

export function SantaGreeting({ onComplete }: SantaGreetingProps) {
  // 0: Mascot arrives (calm friendly smile)
  // 1: "Chào đằng ấy :)))" (joyful smiling greeting)
  // 2: Long funny wish (playful cheekily winking expression)
  // 3: Soft crossfade out
  // 4: "Và nhân dịp Giáng Sinh..." (warm gentle anticipation)
  // 5: "Tớ muốn chúc..." (heartfelt beaming smile)
  // 6: Fade out into the Christmas tree
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers: number[] = [
      window.setTimeout(() => setStep(1), 850),
      window.setTimeout(() => setStep(2), 3200),
      window.setTimeout(() => setStep(3), 8500),
      window.setTimeout(() => setStep(4), 9450),
      window.setTimeout(() => setStep(5), 11850),
      window.setTimeout(() => setStep(6), 15600),
      window.setTimeout(() => onComplete(), 16750),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [onComplete]);

  // Dynamic facial expression state synced naturally to dialogue
  const isGreeting = step === 1;
  const isWinking = step === 2;
  const isWarm = step === 4;
  const isBeaming = step === 5;
  const headTilt =
    step === 1
      ? 'rotate(-2deg) scale(1.03)'
      : step === 2
        ? 'rotate(2.4deg) scale(1.02)'
        : step === 4
          ? 'rotate(-1.8deg) scale(1)'
          : step === 5
            ? 'rotate(0deg) scale(1.04)'
            : 'rotate(0deg) scale(1)';

  return (
    <div
      className={`relative z-20 flex min-h-screen w-full flex-col items-center justify-center px-6 py-10 text-center transition-all duration-[1150ms] ease-out ${
        step === 6 ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Soft warm halo behind the mascot (radial gradient, zero GPU blur filter) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[20%] h-80 w-80 rounded-full transition-opacity duration-1000 ${
          isBeaming || isGreeting ? 'opacity-100' : 'opacity-65'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(252, 211, 128, 0.24) 0%, rgba(252, 211, 128, 0) 68%)',
        }}
      />

      {/* Animated Square Cream Mascot with Mini Santa Sticker (faithful to attached image) */}
      <div className="animate-float relative mb-8 sm:mb-10">
        <div
          className="transition-transform duration-700 ease-out will-change-transform"
          style={{ transform: headTilt }}
        >
          <svg
            width="196"
            height="206"
            viewBox="0 0 210 220"
            className="h-[168px] w-[160px] drop-shadow-[0_18px_36px_rgba(0,0,0,0.52)] sm:h-[206px] sm:w-[196px]"
            role="img"
            aria-label="Khuôn mặt hoạt hình vuông dễ thương đội sticker ông già Noel"
          >
            <defs>
              <linearGradient id="mascot-cream" x1="15%" y1="5%" x2="85%" y2="95%">
                <stop offset="0%" stopColor="#fffaf0" />
                <stop offset="68%" stopColor="#fbf0d9" />
                <stop offset="100%" stopColor="#f2e0c0" />
              </linearGradient>
              <radialGradient id="mascot-blush" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f5a59e" stopOpacity={isBeaming || isGreeting || isWinking ? '0.92' : '0.72'} />
                <stop offset="100%" stopColor="#f5a59e" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="sticker-hat" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f04235" />
                <stop offset="100%" stopColor="#c72b20" />
              </linearGradient>
            </defs>

            {/* Soft grounded shadow offset like original mascot */}
            <rect
              x="36"
              y="60"
              width="148"
              height="148"
              rx="42"
              fill="#0d1b29"
              opacity="0.38"
            />

            {/* Main Rounded Cream Square Head */}
            <rect
              x="28"
              y="50"
              width="148"
              height="148"
              rx="40"
              fill="url(#mascot-cream)"
              stroke="#243846"
              strokeWidth="7.5"
            />

            {/* Subtle top-right cream shine highlight */}
            <path
              d="M114 63 Q146 63 159 84"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.65"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Eyebrows (expressive subtle movement) */}
            <path
              d={
                isWinking
                  ? 'M56 96 Q68 89 80 94'
                  : isWarm
                    ? 'M56 95 Q68 88 80 92'
                    : isGreeting || isBeaming
                      ? 'M57 93 Q68 87 79 92'
                      : 'M58 98 Q68 94 78 97'
              }
              fill="none"
              stroke="#243846"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity={isGreeting || isWinking || isWarm || isBeaming ? '0.68' : '0.32'}
              style={{ transition: 'all 0.45s ease' }}
            />
            <path
              d={
                isWinking
                  ? 'M122 93 Q134 86 146 94'
                  : isWarm
                    ? 'M122 92 Q134 88 146 95'
                    : isGreeting || isBeaming
                      ? 'M123 92 Q134 87 145 93'
                      : 'M124 97 Q134 94 144 98'
              }
              fill="none"
              stroke="#243846"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity={isGreeting || isWinking || isWarm || isBeaming ? '0.68' : '0.32'}
              style={{ transition: 'all 0.45s ease' }}
            />

            {/* Left Eye — dark rounded pill from original image with natural blink & shine */}
            <g className={isGreeting || isBeaming ? '' : 'animate-santa-blink'}>
              {isGreeting || isBeaming ? (
                /* Happy curved laughing eye */
                <path
                  d="M55 123 Q68 104 81 123"
                  fill="none"
                  stroke="#243846"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <rect
                    x="57"
                    y="102"
                    width="22"
                    height="33"
                    rx="7.5"
                    fill="#243846"
                  />
                  {/* Soft natural catchlight glint */}
                  <circle cx="63.5" cy="111" r="3.4" fill="#ffffff" opacity="0.88" />
                  <circle cx="71" cy="122" r="1.6" fill="#ffffff" opacity="0.45" />
                </>
              )}
            </g>

            {/* Right Eye — winks playfully during step 2, joyful arc during greeting/beaming */}
            <g className={isGreeting || isWinking || isBeaming ? '' : 'animate-santa-blink'}>
              {isWinking ? (
                /* Playful wink arc */
                <path
                  d="M121 121 Q134 108 147 121"
                  fill="none"
                  stroke="#243846"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              ) : isGreeting || isBeaming ? (
                <path
                  d="M121 123 Q134 104 147 123"
                  fill="none"
                  stroke="#243846"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <rect
                    x="123"
                    y="102"
                    width="22"
                    height="33"
                    rx="7.5"
                    fill="#243846"
                  />
                  <circle cx="129.5" cy="111" r="3.4" fill="#ffffff" opacity="0.88" />
                  <circle cx="137" cy="122" r="1.6" fill="#ffffff" opacity="0.45" />
                </>
              )}
            </g>

            {/* Rosy Oval Cheeks (warm flush on joyful moments) */}
            <ellipse
              cx="50"
              cy="145"
              rx={isBeaming || isGreeting ? '15.5' : '13'}
              ry={isBeaming || isGreeting ? '8.8' : '7.5'}
              fill="url(#mascot-blush)"
              style={{ transition: 'all 0.5s ease' }}
            />
            <ellipse
              cx="154"
              cy="145"
              rx={isBeaming || isGreeting ? '15.5' : '13'}
              ry={isBeaming || isGreeting ? '8.8' : '7.5'}
              fill="url(#mascot-blush)"
              style={{ transition: 'all 0.5s ease' }}
            />

            {/* Expressive Natural Mouth */}
            {isBeaming ? (
              /* Big heartfelt open happy smile */
              <g>
                <path
                  d="M80 156 Q102 183 124 156 Z"
                  fill="#243846"
                  stroke="#243846"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <ellipse cx="102" cy="168" rx="10" ry="5" fill="#ee8e92" />
              </g>
            ) : isWinking ? (
              /* Playful tilted cheeky smirk */
              <path
                d="M81 160 Q105 174 126 153"
                fill="none"
                stroke="#243846"
                strokeWidth="5.8"
                strokeLinecap="round"
              />
            ) : isGreeting ? (
              /* Wide joyful friendly smile */
              <path
                d="M78 156 Q102 178 126 156"
                fill="none"
                stroke="#243846"
                strokeWidth="6"
                strokeLinecap="round"
              />
            ) : isWarm ? (
              /* Gentle sweet small smile */
              <path
                d="M86 159 Q102 170 118 159"
                fill="none"
                stroke="#243846"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ) : (
              /* Original signature sweet calm smile */
              <path
                d="M82 158 Q102 171 122 158"
                fill="none"
                stroke="#243846"
                strokeWidth="5.4"
                strokeLinecap="round"
              />
            )}

            {/* Mini Santa Sticker pinned tilted on top-left corner (sways softly!) */}
            <g className="animate-hat-sway" style={{ transformOrigin: '58px 54px' }}>
              <g transform="translate(56, 54) rotate(-13)">
                {/* Thick bold black sticker outer contour */}
                <g
                  fill="#0a0d12"
                  stroke="#0a0d12"
                  strokeWidth="9.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d="M-26 -14 C-24 -36, 4 -44, 24 -28 C30 -24, 34 -18, 28 -14 Z" />
                  <circle cx="30" cy="-28" r="6" />
                  <rect x="-30" y="-16" width="60" height="10" rx="5" />
                  <circle cx="-27" cy="2" r="5" />
                  <circle cx="27" cy="2" r="5" />
                  <ellipse cx="0" cy="4" rx="26" ry="22" />
                  <circle cx="-16" cy="21" r="9" />
                  <circle cx="0" cy="25" r="10" />
                  <circle cx="16" cy="21" r="9" />
                </g>

                {/* Cute mini Santa colors */}
                {/* Ears */}
                <circle cx="-26" cy="2" r="5.5" fill="#f7cfb8" />
                <circle cx="26" cy="2" r="5.5" fill="#f7cfb8" />

                {/* Face */}
                <ellipse cx="0" cy="3" rx="24" ry="19" fill="#fae0cf" />

                {/* Fluffy cloud white beard */}
                <path
                  d="M-25 4 C-26 24, -14 31, 0 32 C14 31, 26 24, 25 4 C20 12, 10 15, 0 15 C-10 15, -20 12, -25 4 Z"
                  fill="#ffffff"
                />
                <circle cx="-15" cy="20" r="8.5" fill="#ffffff" />
                <circle cx="0" cy="24" r="9.5" fill="#ffffff" />
                <circle cx="15" cy="20" r="8.5" fill="#ffffff" />

                {/* Red cap */}
                <path
                  d="M-25 -14 C-22 -36, 4 -42, 24 -27 C27 -24, 26 -17, 24 -14 Z"
                  fill="url(#sticker-hat)"
                />
                {/* Pom-pom */}
                <circle cx="29" cy="-28" r="5.8" fill="#ffffff" />
                {/* White hat brim */}
                <rect x="-29" y="-16" width="58" height="10" rx="5" fill="#ffffff" />

                {/* Tiny pill eyes */}
                <rect x="-13.5" y="-5" width="5.5" height="9.5" rx="2.75" fill="#13161b" />
                <rect x="8" y="-5" width="5.5" height="9.5" rx="2.75" fill="#13161b" />

                {/* Tiny nose & warm smile */}
                <path
                  d="M-3 4 Q0 7.5 3 4"
                  fill="none"
                  stroke="#bf8b62"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M-8 14 Q0 20 8 14"
                  fill="none"
                  stroke="#b47e54"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* Sequential Greeting Text Area — zero manual buttons, pure auto-play flow */}
      <div className="relative flex min-h-[172px] w-full max-w-2xl flex-col items-center justify-start px-2">
        {step >= 1 && step <= 3 && (
          <div
            className={`flex flex-col items-center gap-5 transition-all duration-[850ms] ease-out ${
              step === 3 ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
            }`}
          >
            <p className="animate-reveal-up font-sans text-[clamp(1.45rem,4.5vw,2.2rem)] font-semibold tracking-wide text-gold-foil text-gold-glow">
              Chào đằng ấy :)))
            </p>
            {step >= 2 && (
              <p
                className="animate-reveal-up max-w-[34ch] text-[clamp(1.02rem,3vw,1.35rem)] leading-relaxed font-normal text-slate-100/95 sm:max-w-[44ch]"
                style={{ textWrap: 'balance' }}
              >
                Chúc cả hội Noel an lành bên gia đình, người thân và người yêu. Ai chưa có người
                yêu thì... bên chiếc điện thoại cũng được :)))
              </p>
            )}
          </div>
        )}

        {step >= 4 && (
          <div className="flex flex-col items-center gap-5">
            <p className="animate-reveal-up font-sans text-[clamp(1.2rem,3.6vw,1.7rem)] font-medium tracking-wide text-amber-200/95 text-gold-glow">
              Và nhân dịp Giáng Sinh...
            </p>
            {step >= 5 && (
              <p
                className="animate-reveal-up max-w-[34ch] text-[clamp(1.08rem,3.2vw,1.45rem)] leading-relaxed font-medium text-white sm:max-w-[44ch]"
                style={{ textWrap: 'balance' }}
              >
                Tớ muốn chúc tất cả các bạn có tên sau đây một mùa Noel an lành :)))
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

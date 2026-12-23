import { useEffect, useRef } from 'react';

interface WinterCanvasProps {
  snowDensity?: 'normal' | 'heavy';
  showStars?: boolean;
  starsBright?: boolean;
  showRisingLights?: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  swayPhase: number;
  swayAmp: number;
  soft: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  warm: boolean;
  hero: boolean;
}

interface RisingParticle {
  x: number;
  y: number;
  size: number;
  vy: number;
  vx: number;
  alpha: number;
  life: number;
  maxLife: number;
  champagne: boolean;
}

// Pre-render soft radial glow sprites once so the 60fps loop never allocates gradients per frame.
function createGlowSprite(size: number, innerColor: string, midColor: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const half = size / 2;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.38, midColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
  return c;
}

// Pre-render a delicate 4-point diamond starlight glint sprite for artistic sparkle on phones.
function createSparkleSprite(size: number, coreColor: string, rayColor: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (!gctx) return c;
  const half = size / 2;

  // Soft circular halo
  const halo = gctx.createRadialGradient(half, half, 0, half, half, half * 0.65);
  halo.addColorStop(0, coreColor);
  halo.addColorStop(0.32, rayColor);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = halo;
  gctx.fillRect(0, 0, size, size);

  // Horizontal & vertical diamond rays
  const drawRay = (horizontal: boolean) => {
    gctx.save();
    gctx.translate(half, half);
    if (!horizontal) gctx.rotate(Math.PI / 2);
    const grad = gctx.createLinearGradient(-half, 0, half, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, rayColor);
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(0.55, rayColor);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    gctx.fillStyle = grad;
    gctx.beginPath();
    gctx.moveTo(-half * 0.92, 0);
    gctx.quadraticCurveTo(0, -size * 0.055, half * 0.92, 0);
    gctx.quadraticCurveTo(0, size * 0.055, -half * 0.92, 0);
    gctx.fill();
    gctx.restore();
  };

  drawRay(true);
  drawRay(false);
  return c;
}

export function WinterCanvas({
  snowDensity = 'normal',
  showStars = true,
  starsBright = false,
  showRisingLights = false,
}: WinterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ snowDensity, showStars, starsBright, showRisingLights });
  propsRef.current = { snowDensity, showStars, starsBright, showRisingLights };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 640;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 640;
      // Keep DPR at 1 on phones (huge fill-rate win with soft snow/stars) and cap at 1.5 on desktop
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Build reusable glow & sparkle sprites once
    const bokehGoldSprite = createGlowSprite(
      48,
      'rgba(255, 224, 134, 0.92)',
      'rgba(240, 184, 70, 0.36)',
    );
    const bokehChampagneSprite = createGlowSprite(
      48,
      'rgba(255, 248, 224, 0.88)',
      'rgba(246, 214, 146, 0.28)',
    );
    const snowSoftSprite = createGlowSprite(
      24,
      'rgba(255, 255, 255, 0.96)',
      'rgba(220, 236, 255, 0.42)',
    );
    const starWarmSprite = createGlowSprite(
      32,
      'rgba(255, 245, 214, 0.92)',
      'rgba(255, 228, 156, 0.3)',
    );
    const starCoolSprite = createGlowSprite(
      32,
      'rgba(228, 242, 255, 0.88)',
      'rgba(196, 224, 255, 0.26)',
    );
    const sparkleWarmSprite = createSparkleSprite(
      44,
      'rgba(255, 252, 235, 0.98)',
      'rgba(255, 220, 132, 0.55)',
    );
    const sparkleCoolSprite = createSparkleSprite(
      44,
      'rgba(246, 251, 255, 0.96)',
      'rgba(196, 228, 255, 0.5)',
    );

    const maxSnow = isMobile ? 60 : 165;
    const starCount = isMobile ? 38 : 88;
    const maxRising = isMobile ? 14 : 30;

    const snowflakes: Snowflake[] = Array.from({ length: maxSnow }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.95 + depth * 2.55,
        vy: 0.44 + depth * 1.12,
        vx: (Math.random() - 0.5) * 0.26,
        alpha: 0.32 + depth * 0.62,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.22 + depth * 0.46,
        soft: depth > 0.72,
      };
    });

    const stars: Star[] = Array.from({ length: starCount }, (_, idx) => {
      const hero = idx % 3 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * (height * 0.8),
        r: hero ? 1.15 + Math.random() * 0.95 : 0.65 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: hero ? 0.02 + Math.random() * 0.028 : 0.014 + Math.random() * 0.024,
        warm: Math.random() > 0.28,
        hero,
      };
    });

    const resetRising = (p: RisingParticle, randomY: boolean) => {
      p.x = Math.random() * width;
      p.y = randomY ? Math.random() * height : height + 16 + Math.random() * 24;
      p.size = 11 + Math.random() * 20;
      p.vy = 0.38 + Math.random() * 0.62;
      p.vx = (Math.random() - 0.5) * 0.26;
      p.alpha = 0.3 + Math.random() * 0.48;
      p.maxLife = 200 + Math.random() * 200;
      p.life = randomY ? Math.random() * p.maxLife : 0;
      p.champagne = Math.random() > 0.45;
    };

    const rising: RisingParticle[] = Array.from({ length: maxRising }, () => {
      const p: RisingParticle = {
        x: 0,
        y: 0,
        size: 16,
        vy: 0.5,
        vx: 0,
        alpha: 0.4,
        life: 0,
        maxLife: 240,
        champagne: false,
      };
      resetRising(p, true);
      return p;
    });

    let rafId = 0;
    let frame = 0;
    let paused = document.hidden;

    const onVisibility = () => {
      paused = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      if (paused) return;

      frame += 1;
      const {
        snowDensity: density,
        showStars: sShow,
        starsBright: sBright,
        showRisingLights: rShow,
      } = propsRef.current;

      ctx.clearRect(0, 0, width, height);

      // Stars with delicate 4-point diamond glints on hero stars (zero per-frame gradient allocations)
      if (sShow) {
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          if (!prefersReduced) st.phase += st.speed;
          const wave = 0.5 + 0.5 * Math.sin(st.phase);
          const twinkle = 0.24 + 0.76 * wave;
          const alpha = Math.min(1, twinkle * (sBright ? 0.98 : 0.72));
          const radius = st.r * (sBright ? 1.15 : 1);

          if (st.hero && (wave > 0.48 || sBright)) {
            const glintSize = radius * (sBright ? 13 : 10.5) * (0.72 + wave * 0.42);
            ctx.globalAlpha = alpha * (sBright ? 0.95 : 0.78);
            ctx.drawImage(
              st.warm ? sparkleWarmSprite : sparkleCoolSprite,
              st.x - glintSize * 0.5,
              st.y - glintSize * 0.5,
              glintSize,
              glintSize,
            );
          } else if (sBright && radius > 1.35) {
            const haloSize = radius * 6.5;
            ctx.globalAlpha = alpha * 0.72;
            ctx.drawImage(
              st.warm ? starWarmSprite : starCoolSprite,
              st.x - haloSize * 0.5,
              st.y - haloSize * 0.5,
              haloSize,
              haloSize,
            );
          }

          ctx.globalAlpha = alpha;
          ctx.fillStyle = st.warm ? '#fff6da' : '#dceeff';
          ctx.beginPath();
          ctx.arc(st.x, st.y, radius * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rising dual-tone golden & champagne bokeh lights (fast drawImage sprite stamp)
      if (rShow) {
        for (let i = 0; i < rising.length; i++) {
          const p = rising[i];
          if (!prefersReduced) {
            p.y -= p.vy;
            p.x += p.vx + Math.sin(frame * 0.014 + i) * 0.18;
            p.life += 1;
            if (p.y < -p.size || p.life >= p.maxLife) {
              resetRising(p, false);
              continue;
            }
          }
          const fade = Math.sin((p.life / p.maxLife) * Math.PI);
          ctx.globalAlpha = p.alpha * fade;
          ctx.drawImage(
            p.champagne ? bokehChampagneSprite : bokehGoldSprite,
            p.x - p.size * 0.5,
            p.y - p.size * 0.5,
            p.size,
            p.size,
          );
        }
      }

      // Falling snow: crisp dots in background + soft bokeh flakes in foreground for cinematic depth
      const activeCount = density === 'heavy' ? maxSnow : Math.floor(maxSnow * 0.54);
      const speedMul = density === 'heavy' ? 1.45 : 1;
      ctx.fillStyle = '#f4f9ff';

      for (let i = 0; i < activeCount; i++) {
        const f = snowflakes[i];
        if (!prefersReduced) {
          f.y += f.vy * speedMul;
          f.x += f.vx + Math.sin(frame * 0.012 + f.swayPhase) * f.swayAmp * 0.42;
          if (f.y > height + 12) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x > width + 12) f.x = -12;
          if (f.x < -12) f.x = width + 12;
        }
        ctx.globalAlpha = f.alpha;
        if (f.soft) {
          const s = f.r * 3.8;
          ctx.drawImage(snowSoftSprite, f.x - s * 0.5, f.y - s * 0.5, s, s);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}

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
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  warm: boolean;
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
    grad.addColorStop(0.42, midColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
  }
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

    // Build reusable glow sprites once
    const bokehSprite = createGlowSprite(
      48,
      'rgba(255, 226, 142, 0.92)',
      'rgba(240, 188, 76, 0.34)',
    );
    const starWarmSprite = createGlowSprite(
      32,
      'rgba(255, 245, 214, 0.9)',
      'rgba(255, 232, 168, 0.28)',
    );
    const starCoolSprite = createGlowSprite(
      32,
      'rgba(224, 240, 255, 0.85)',
      'rgba(196, 224, 255, 0.24)',
    );

    const maxSnow = isMobile ? 54 : 165;
    const starCount = isMobile ? 32 : 85;
    const maxRising = isMobile ? 10 : 28;

    const snowflakes: Snowflake[] = Array.from({ length: maxSnow }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.0 + depth * 2.4,
        vy: 0.45 + depth * 1.1,
        vx: (Math.random() - 0.5) * 0.25,
        alpha: 0.32 + depth * 0.58,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.2 + depth * 0.45,
      };
    });

    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.78),
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.03,
      warm: Math.random() > 0.3,
    }));

    const resetRising = (p: RisingParticle, randomY: boolean) => {
      p.x = Math.random() * width;
      p.y = randomY ? Math.random() * height : height + 16 + Math.random() * 24;
      p.size = 10 + Math.random() * 18;
      p.vy = 0.4 + Math.random() * 0.65;
      p.vx = (Math.random() - 0.5) * 0.28;
      p.alpha = 0.28 + Math.random() * 0.45;
      p.maxLife = 190 + Math.random() * 200;
      p.life = randomY ? Math.random() * p.maxLife : 0;
    };

    const rising: RisingParticle[] = Array.from({ length: maxRising }, () => {
      const p: RisingParticle = { x: 0, y: 0, size: 16, vy: 0.5, vx: 0, alpha: 0.4, life: 0, maxLife: 240 };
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

      // Stars (zero per-frame gradient allocations)
      if (sShow) {
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          if (!prefersReduced) st.phase += st.speed;
          const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(st.phase));
          const alpha = Math.min(1, twinkle * (sBright ? 0.95 : 0.68));
          const radius = st.r * (sBright ? 1.15 : 1);

          if (sBright && radius > 1.5) {
            const haloSize = radius * 7;
            ctx.globalAlpha = alpha * 0.75;
            ctx.drawImage(
              st.warm ? starWarmSprite : starCoolSprite,
              st.x - haloSize * 0.5,
              st.y - haloSize * 0.5,
              haloSize,
              haloSize,
            );
          }

          ctx.globalAlpha = alpha;
          ctx.fillStyle = st.warm ? '#fff5d6' : '#dcecff';
          ctx.beginPath();
          ctx.arc(st.x, st.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rising warm golden bokeh lights (fast drawImage sprite stamp, mutated in place)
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
          ctx.drawImage(bokehSprite, p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        }
      }

      // Falling snow (batched solid color + simple arcs)
      const activeCount = density === 'heavy' ? maxSnow : Math.floor(maxSnow * 0.52);
      const speedMul = density === 'heavy' ? 1.45 : 1;
      ctx.fillStyle = '#f4f9ff';

      for (let i = 0; i < activeCount; i++) {
        const f = snowflakes[i];
        if (!prefersReduced) {
          f.y += f.vy * speedMul;
          f.x += f.vx + Math.sin(frame * 0.012 + f.swayPhase) * f.swayAmp * 0.42;
          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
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

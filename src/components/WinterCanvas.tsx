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
  tint: string;
}

interface RisingParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  life: number;
  maxLife: number;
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isMobile = width < 640;
    const maxSnow = isMobile ? 115 : 210;
    const starCount = isMobile ? 55 : 110;
    const maxRising = isMobile ? 26 : 44;

    const createSnow = (randomY: boolean): Snowflake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 40,
        r: 0.9 + depth * 2.7,
        vy: 0.42 + depth * 1.15,
        vx: (Math.random() - 0.5) * 0.28,
        alpha: 0.28 + depth * 0.62,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.25 + depth * 0.55,
      };
    };

    const createStar = (): Star => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.78),
      r: 0.6 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.032,
      tint: Math.random() > 0.3 ? '255, 245, 214' : '220, 236, 255',
    });

    const createRising = (randomY: boolean): RisingParticle => {
      const maxLife = 180 + Math.random() * 220;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 10 + Math.random() * 30,
        r: 1.4 + Math.random() * 2.6,
        vy: 0.35 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.3,
        alpha: 0.2 + Math.random() * 0.5,
        life: randomY ? Math.random() * maxLife : 0,
        maxLife,
      };
    };

    const snowflakes: Snowflake[] = Array.from({ length: maxSnow }, () => createSnow(true));
    const stars: Star[] = Array.from({ length: starCount }, createStar);
    const rising: RisingParticle[] = Array.from({ length: maxRising }, () => createRising(true));

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      const { snowDensity: density, showStars: sShow, starsBright: sBright, showRisingLights: rShow } =
        propsRef.current;

      ctx.clearRect(0, 0, width, height);

      // Stars
      if (sShow) {
        const starBoost = sBright ? 1.25 : 1;
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          if (!prefersReduced) st.phase += st.speed;
          const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(st.phase));
          const alpha = Math.min(1, twinkle * (sBright ? 0.98 : 0.72));
          const radius = st.r * (sBright ? 1.15 : 1);

          if (radius > 1.45 && sBright) {
            const g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, radius * 3.8);
            g.addColorStop(0, `rgba(${st.tint}, ${alpha * 0.85})`);
            g.addColorStop(1, `rgba(${st.tint}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(st.x, st.y, radius * 3.8 * starBoost * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = `rgba(${st.tint}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rising warm golden bokeh lights
      if (rShow) {
        for (let i = 0; i < rising.length; i++) {
          const p = rising[i];
          if (!prefersReduced) {
            p.y -= p.vy;
            p.x += p.vx + Math.sin(frame * 0.014 + i) * 0.2;
            p.life += 1;
            if (p.y < -20 || p.life >= p.maxLife) {
              rising[i] = createRising(false);
              continue;
            }
          }
          const progress = p.life / p.maxLife;
          const fade = Math.sin(progress * Math.PI);
          const alpha = p.alpha * fade;

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.6);
          grad.addColorStop(0, `rgba(255, 224, 138, ${alpha})`);
          grad.addColorStop(0.45, `rgba(240, 190, 82, ${alpha * 0.35})`);
          grad.addColorStop(1, 'rgba(240, 190, 82, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Falling snow
      const activeCount = density === 'heavy' ? maxSnow : Math.floor(maxSnow * 0.48);
      const speedMul = density === 'heavy' ? 1.48 : 1;

      for (let i = 0; i < activeCount; i++) {
        const f = snowflakes[i];
        if (!prefersReduced) {
          f.y += f.vy * speedMul;
          f.x += f.vx + Math.sin(frame * 0.012 + f.swayPhase) * f.swayAmp * 0.45;
          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }

        ctx.fillStyle = `rgba(244, 249, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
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

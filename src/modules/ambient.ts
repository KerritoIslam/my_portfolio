interface Breeze {
  x: number;
  y: number;
  length: number;
  speed: number;
  amplitude: number;
  phase: number;
  alpha: number;
  width: number;
  color: string;
}

const BREEZE_COLORS = ['236,232,225', '207,231,234', '207,231,234', '255,70,85'];

export function initAmbient(): void {
  const canvas = document.getElementById('ambient-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  let lastFrame = performance.now();

  const count = Math.max(16, Math.min(34, Math.round(width / 48)));
  const breezes: Breeze[] = [];

  const createBreeze = (initial: boolean): Breeze => {
    const length = 90 + Math.random() * 220;
    return {
      x: initial ? Math.random() * (width + 320) - 120 : -length - Math.random() * 160,
      y: Math.random() * height,
      length,
      speed: 14 + Math.random() * 34,
      amplitude: 5 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.05 + Math.random() * 0.1,
      width: 0.6 + Math.random() * 0.9,
      color: BREEZE_COLORS[Math.floor(Math.random() * BREEZE_COLORS.length)],
    };
  };

  for (let i = 0; i < count; i += 1) {
    breezes.push(createBreeze(true));
  }

  const resize = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const draw = (now: number): void => {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    if (!document.hidden) {
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';

      for (const breeze of breezes) {
        breeze.x += breeze.speed * dt;
        if (breeze.x - breeze.length > width + 40) {
          const next = createBreeze(false);
          Object.assign(breeze, next);
        }

        const tailX = breeze.x - breeze.length;
        const headX = breeze.x;
        const midX = breeze.x - breeze.length * 0.5;
        const wave = Math.sin(now / 2400 + breeze.phase);
        const tailY = breeze.y + wave * breeze.amplitude * 0.4;
        const midY = breeze.y - wave * breeze.amplitude;
        const headY = breeze.y + Math.sin(now / 2400 + breeze.phase + 0.9) * breeze.amplitude * 0.5;

        ctx.strokeStyle = `rgba(${breeze.color},${breeze.alpha})`;
        ctx.lineWidth = breeze.width;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.quadraticCurveTo(midX, midY, headX, headY);
        ctx.stroke();
      }
    }

    window.requestAnimationFrame(draw);
  };

  window.requestAnimationFrame(draw);
}

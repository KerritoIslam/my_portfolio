interface WindParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  width: number;
  length: number;
  curl: number;
  seed: number;
  color: string;
}

const KUNAI_SVG = `
<svg class="kunai-svg" viewBox="0 0 72 72" aria-hidden="true">
  <circle class="kunai-ring" cx="36" cy="36" r="25.5" fill="none" stroke-width="1" stroke-dasharray="2.5 6.5"/>
  <circle class="k-pommel" cx="11.4" cy="36" r="4.6"/>
  <circle class="k-core" cx="11.4" cy="36" r="1.3"/>
  <path class="k-handle" d="M16.6 34.4 L29.8 33.4 L32.6 36 L29.8 38.6 L16.6 37.6 Z"/>
  <path class="k-wrap" d="M20 34.5 L21.3 37.8 M23.5 34.2 L24.8 38.1 M27 33.8 L28.2 38.4"/>
  <path class="k-collar" d="M30.4 32.3 L35.6 33.6 L38.6 36 L35.6 38.4 L30.4 39.7 L33.1 36 Z"/>
  <path class="k-blade-lo" d="M35.8 39.4 L41 42.4 L66 36 L39.4 36 Z"/>
  <path class="k-blade-hi" d="M35.8 32.6 L41 29.6 L66 36 L39.4 36 Z"/>
  <path class="k-edge" d="M41 29.6 L66 36"/>
  <path class="k-ridge" d="M39.4 36 L61 36"/>
</svg>`;

const DARK_COLORS = [
  '207,231,234',
  '207,231,234',
  '207,231,234',
  '207,231,234',
  '207,231,234',
  '236,232,225',
  '236,232,225',
  '236,232,225',
  '143,160,168',
  '143,160,168',
  '143,160,168',
  '255,70,85',
];
const LIGHT_COLORS = [
  '10,18,24',
  '10,18,24',
  '10,18,24',
  '10,18,24',
  '10,18,24',
  '38,52,62',
  '38,52,62',
  '38,52,62',
  '70,100,115',
  '70,100,115',
  '70,100,115',
  '155,35,48',
];

const TAU = Math.PI * 2;
const CURSOR_SIZE = 64;
const HALF = CURSOR_SIZE / 2;
const REST_ANGLE = -0.72;
const MAX_PARTICLES = 64;

function lerpAngle(from: number, to: number, t: number): number {
  let diff = ((to - from) % TAU + TAU) % TAU;
  if (diff > Math.PI) diff -= TAU;
  return from + diff * t;
}

export function initCursor(): void {
  const finePointer = window.matchMedia('(pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!finePointer.matches || reducedMotion.matches) {
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.id = 'cursor-wind';
  canvas.setAttribute('aria-hidden', 'true');

  const kunai = document.createElement('div');
  kunai.className = 'kunai';
  kunai.setAttribute('aria-hidden', 'true');
  kunai.innerHTML = KUNAI_SVG;

  document.body.append(canvas, kunai);
  document.body.classList.add('has-custom-cursor');
  canvas.style.opacity = '0';
  kunai.style.opacity = '0';

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    document.body.classList.remove('has-custom-cursor');
    canvas.remove();
    kunai.remove();
    return;
  }

  const dialog = document.getElementById('project-dialog') as HTMLDialogElement | null;
  document.addEventListener('project:open', () => {
    if (dialog?.open) {
      dialog.append(canvas, kunai);
    }
  });
  dialog?.addEventListener('close', () => {
    document.body.append(canvas, kunai);
  });

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  let targetX = width / 2;
  let targetY = height / 2;
  let cursorX = targetX;
  let cursorY = targetY;
  let prevX = cursorX;
  let prevY = cursorY;
  let angle = REST_ANGLE;
  let targetAngle = REST_ANGLE;
  let hasPosition = false;
  let isHover = false;
  let isDown = false;
  let isLight = false;
  let isVisible = false;
  let lastMoveAt = 0;
  let lastFrame = performance.now();
  let lastWindAt = 0;

  const particles: WindParticle[] = [];

  const pickColor = (): string => {
    const colors = isLight ? LIGHT_COLORS : DARK_COLORS;
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const spawnParticle = (
    px: number,
    py: number,
    vx: number,
    vy: number,
    opts: { life?: number; width?: number; length?: number; color?: string } = {},
  ): void => {
    if (particles.length >= MAX_PARTICLES) {
      particles.shift();
    }
    particles.push({
      x: px,
      y: py,
      vx,
      vy,
      life: 0,
      maxLife: opts.life ?? 0.32 + Math.random() * 0.26,
      width: opts.width ?? 0.65 + Math.random() * 0.45,
      length: opts.length ?? 11 + Math.random() * 9,
      curl: (Math.random() - 0.5) * 7,
      seed: Math.random() * TAU,
      color: opts.color ?? pickColor(),
    });
  };

  const updateVisibility = (visible: boolean): void => {
    isVisible = visible;
    kunai.style.opacity = visible ? '' : '0';
    canvas.style.opacity = visible ? '' : '0';
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;

    targetX = event.clientX;
    targetY = event.clientY;
    lastMoveAt = performance.now();

    if (!hasPosition) {
      hasPosition = true;
      cursorX = targetX;
      cursorY = targetY;
      prevX = cursorX;
      prevY = cursorY;
    }

    if (!isVisible) {
      updateVisibility(true);
    }
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    isDown = true;
    kunai.classList.add('is-down');
  };

  const onPointerUp = (): void => {
    if (!isDown) return;
    isDown = false;
    kunai.classList.remove('is-down');
  };

  const onPointerOver = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;

    const hovered = Boolean(
      target.closest('a, button, [role="tab"], .project-card, [data-cursor="hover"]'),
    );
    if (hovered !== isHover) {
      isHover = hovered;
      kunai.classList.toggle('is-hover', isHover);
    }

    const light = Boolean(target.closest('[data-surface="light"]'));
    if (light !== isLight) {
      isLight = light;
      kunai.classList.toggle('is-light', isLight);
      canvas.classList.toggle('is-light', isLight);
    }
  };

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('pointerup', onPointerUp, { passive: true });
  document.addEventListener('pointercancel', onPointerUp, { passive: true });
  document.addEventListener('pointerover', onPointerOver, { passive: true });

  document.documentElement.addEventListener('pointerleave', () => updateVisibility(false));
  window.addEventListener('blur', () => updateVisibility(false));
  window.addEventListener('resize', resize);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      updateVisibility(false);
      lastFrame = performance.now();
    }
  });

  const draw = (now: number): void => {
    const dt = Math.min((now - lastFrame) / 1000, 0.034);
    lastFrame = now;

    if (document.hidden) {
      window.requestAnimationFrame(draw);
      return;
    }

    if (hasPosition) {
      const follow = 1 - Math.exp(-26 * dt);
      prevX = cursorX;
      prevY = cursorY;
      cursorX += (targetX - cursorX) * follow;
      cursorY += (targetY - cursorY) * follow;

      const dx = cursorX - prevX;
      const dy = cursorY - prevY;
      const cursorSpeed = Math.hypot(dx, dy) / Math.max(dt, 0.001);
      const motionAngle = Math.atan2(dy, dx);

      if (cursorSpeed > 30) {
        targetAngle = motionAngle;
      } else if (now - lastMoveAt > 140) {
        targetAngle = REST_ANGLE;
      }

      angle = lerpAngle(angle, targetAngle, 1 - Math.exp(-18 * dt));
      kunai.style.transform = `translate3d(${cursorX - HALF}px, ${cursorY - HALF}px, 0) rotate(${angle}rad)`;

      if (cursorSpeed > 130 && now - lastWindAt > 26) {
        lastWindAt = now;
        const intensity = Math.min(1, cursorSpeed / 1600);
        const streaks = intensity > 0.55 ? 2 : 1;
        const cos = Math.cos(motionAngle);
        const sin = Math.sin(motionAngle);

        for (let i = 0; i < streaks; i += 1) {
          const lateral = (Math.random() - 0.5) * (5 + intensity * 8);
          const back = 9 + Math.random() * (5 + intensity * 7);
          const px = cursorX - cos * back - sin * lateral;
          const py = cursorY - sin * back + cos * lateral;
          const drift = cursorSpeed * (0.09 + Math.random() * 0.08);
          const jitter = (Math.random() - 0.5) * 0.16;

          spawnParticle(
            px,
            py,
            Math.cos(motionAngle + jitter) * drift,
            Math.sin(motionAngle + jitter) * drift,
            {
              life: 0.28 + Math.random() * 0.28,
              width: 0.6 + intensity * 0.7 + Math.random() * 0.2,
              length: 11 + intensity * 12 + Math.random() * 5,
            },
          );
        }
      }
    }

    ctx.clearRect(0, 0, width, height);

    if (isVisible) {
      ctx.lineCap = 'round';
      const baseAlpha = isLight ? 0.36 : 0.34;

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        const damping = Math.exp(-2.4 * dt);
        p.vx *= damping;
        p.vy *= damping;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const speed = Math.hypot(p.vx, p.vy);
        if (speed < 3) continue;

        const directionX = p.vx / speed;
        const directionY = p.vy / speed;
        const progress = p.life / p.maxLife;
        const fade = Math.sin(Math.min(1, progress) * Math.PI);
        const wobble = Math.sin(p.life * 7 + p.seed) * p.curl * (0.35 + progress * 0.65);
        const tailX = p.x - directionX * p.length - directionY * wobble;
        const tailY = p.y - directionY * p.length + directionX * wobble;
        const ctrlX = p.x - directionX * p.length * 0.5 - directionY * wobble * 1.35;
        const ctrlY = p.y - directionY * p.length * 0.5 + directionX * wobble * 1.35;
        const headX = p.x + directionX * 2;
        const headY = p.y + directionY * 2;
        const alpha = fade * baseAlpha;

        ctx.strokeStyle = `rgba(${p.color},${alpha.toFixed(3)})`;
        ctx.lineWidth = p.width * (0.55 + fade * 0.45);
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, headX, headY);
        ctx.stroke();
      }
    }

    window.requestAnimationFrame(draw);
  };

  window.requestAnimationFrame(draw);
}

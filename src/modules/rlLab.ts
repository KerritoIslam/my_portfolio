interface Vec2 {
  x: number;
  y: number;
}

interface TrackSample extends Vec2 {
  tx: number;
  ty: number;
  nx: number;
  ny: number;
}

interface SensorHit {
  x: number;
  y: number;
  hit: boolean;
}

const WORLD_W = 160;
const WORLD_H = 100;
const ROAD_HALF = 5.2;
const MAX_RAY = 32;
const MAX_SPEED = 23;
const SAMPLES_PER_SEGMENT = 26;

const CONTROL_POINTS: [number, number][] = [
  [26, 72],
  [30, 42],
  [56, 26],
  [88, 28],
  [112, 18],
  [138, 34],
  [136, 62],
  [114, 78],
  [84, 76],
  [54, 82],
];

const SENSOR_ANGLES = [-1.18, -0.78, -0.39, 0, 0.39, 0.78, 1.18];

const TAU = Math.PI * 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapAngle(angle: number): number {
  let a = angle % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildTrack(): {
  center: TrackSample[];
  racing: TrackSample[];
  turns: number[];
  centerPath: Path2D;
  racingPath: Path2D;
} {
  const controls: Vec2[] = CONTROL_POINTS.map(([x, y]) => ({ x, y }));
  const m = controls.length;
  const points: Vec2[] = [];

  for (let seg = 0; seg < m; seg += 1) {
    const p0 = controls[(seg - 1 + m) % m];
    const p1 = controls[seg];
    const p2 = controls[(seg + 1) % m];
    const p3 = controls[(seg + 2) % m];
    for (let j = 0; j < SAMPLES_PER_SEGMENT; j += 1) {
      points.push(catmullRom(p0, p1, p2, p3, j / SAMPLES_PER_SEGMENT));
    }
  }

  const n = points.length;
  const center: TrackSample[] = points.map((point, index) => {
    const prev = points[(index - 1 + n) % n];
    const next = points[(index + 1) % n];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    return { x: point.x, y: point.y, tx, ty, nx: -ty, ny: tx };
  });

  const turns: number[] = center.map((_, index) => {
    const before = center[(index - 5 + n) % n];
    const after = center[(index + 5) % n];
    return before.tx * after.ty - before.ty * after.tx;
  });

  const rawOffsets = turns.map((turn) => clamp(turn * 15, -3.1, 3.1));
  let smoothed = rawOffsets.slice();
  for (let pass = 0; pass < 2; pass += 1) {
    const next = smoothed.map((_, index) => {
      let sum = 0;
      for (let k = -4; k <= 4; k += 1) {
        sum += smoothed[((index + k) % n + n) % n];
      }
      return sum / 9;
    });
    smoothed = next;
  }

  const racingRaw: Vec2[] = center.map((sample, index) => ({
    x: sample.x + sample.nx * smoothed[index],
    y: sample.y + sample.ny * smoothed[index],
  }));

  const racing: TrackSample[] = racingRaw.map((point, index) => {
    const prev = racingRaw[(index - 1 + n) % n];
    const next = racingRaw[(index + 1) % n];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    return { x: point.x, y: point.y, tx, ty, nx: -ty, ny: tx };
  });

  const centerPath = new Path2D();
  center.forEach((sample, index) => {
    if (index === 0) centerPath.moveTo(sample.x, sample.y);
    else centerPath.lineTo(sample.x, sample.y);
  });
  centerPath.closePath();

  const racingPath = new Path2D();
  racing.forEach((sample, index) => {
    if (index === 0) racingPath.moveTo(sample.x, sample.y);
    else racingPath.lineTo(sample.x, sample.y);
  });
  racingPath.closePath();

  return { center, racing, turns, centerPath, racingPath };
}

export function initRlLab(): void {
  const lab = document.querySelector<HTMLElement>('[data-rl-lab]');
  const canvas = document.getElementById('rl-canvas') as HTMLCanvasElement | null;
  if (!lab || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const obsEl = document.getElementById('rl-obs-values');
  const speedEl = document.getElementById('rl-speed');
  const lapEl = document.getElementById('rl-lap');

  const playBtn = lab.querySelector<HTMLButtonElement>('[data-rl-play]');
  const sensorsBtn = lab.querySelector<HTMLButtonElement>('[data-rl-sensors]');
  const racingBtn = lab.querySelector<HTMLButtonElement>('[data-rl-racingline]');
  const checkpointsBtn = lab.querySelector<HTMLButtonElement>('[data-rl-checkpoints]');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const track = buildTrack();
  const { center, racing, turns, centerPath, racingPath } = track;
  const n = center.length;

  let showSensors = sensorsBtn?.getAttribute('aria-pressed') === 'true';
  let showRacing = racingBtn?.getAttribute('aria-pressed') === 'true';
  let showCheckpoints = checkpointsBtn?.getAttribute('aria-pressed') === 'true';
  let playing = !reducedMotion;

  const car = {
    x: center[0].x,
    y: center[0].y,
    heading: Math.atan2(center[0].ty, center[0].tx),
    speed: 14,
    lap: 1,
  };

  let lastClosestIndex = 0;
  let obs: number[] = new Array(SENSOR_ANGLES.length).fill(1);
  let sensorHits: SensorHit[] = [];
  let velocityObs = clamp(car.speed / MAX_SPEED, 0, 1);
  const trail: Vec2[] = [];

  let cssWidth = 1;
  let cssHeight = 1;
  let dpr = 1;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  const resizeCanvas = (): void => {
    const rect = canvas.getBoundingClientRect();
    cssWidth = Math.max(1, rect.width);
    cssHeight = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    scale = Math.min(cssWidth / WORLD_W, cssHeight / WORLD_H);
    offsetX = (cssWidth - WORLD_W * scale) / 2;
    offsetY = (cssHeight - WORLD_H * scale) / 2;
  };

  const nearestIndexOn = (path: TrackSample[], x: number, y: number): { index: number; dist: number } => {
    let best = 0;
    let bestDist2 = Infinity;
    for (let i = 0; i < path.length; i += 1) {
      const dx = path[i].x - x;
      const dy = path[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        best = i;
      }
    }
    return { index: best, dist: Math.sqrt(bestDist2) };
  };

  const distanceToCenterline = (x: number, y: number): number => {
    let bestDist2 = Infinity;
    for (let i = 0; i < n; i += 1) {
      const dx = center[i].x - x;
      const dy = center[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist2) bestDist2 = d2;
    }
    return Math.sqrt(bestDist2);
  };

  const computeObservations = (): void => {
    const noseX = car.x + Math.cos(car.heading) * 2.9;
    const noseY = car.y + Math.sin(car.heading) * 2.9;
    sensorHits = [];

    for (let i = 0; i < SENSOR_ANGLES.length; i += 1) {
      const angle = car.heading + SENSOR_ANGLES[i];
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let distance = MAX_RAY;
      let hit = false;

      for (let d = 1.1; d <= MAX_RAY; d += 1.15) {
        if (distanceToCenterline(noseX + dx * d, noseY + dy * d) > ROAD_HALF) {
          distance = d;
          hit = true;
          break;
        }
      }

      obs[i] = clamp(distance / MAX_RAY, 0, 1);
      sensorHits.push({ x: noseX + dx * distance, y: noseY + dy * distance, hit });
    }

    velocityObs = clamp(car.speed / MAX_SPEED, 0, 1);
  };

  const formatObsValue = (value: number): string => value.toFixed(2).replace(/^0\./, '.');

  const renderReadout = (): void => {
    if (obsEl) {
      const parts = obs.map((value, index) => `s${index} ${formatObsValue(value)}`);
      obsEl.textContent = `${parts.join(' ')} · v ${formatObsValue(velocityObs)}`;
    }
    if (speedEl) {
      speedEl.textContent = String(Math.round(car.speed * 4.8));
    }
    if (lapEl) {
      lapEl.textContent = String(car.lap).padStart(2, '0');
    }
  };

  const updatePlayButton = (): void => {
    if (!playBtn) return;
    const label = playBtn.querySelector<HTMLElement>('span');
    playBtn.classList.toggle('is-active', playing);
    playBtn.classList.toggle('is-paused', !playing);
    playBtn.setAttribute('aria-pressed', String(playing));
    if (label) label.textContent = playing ? 'Pause' : 'Play';

    if (reducedMotion) {
      playBtn.disabled = true;
      playBtn.setAttribute('aria-label', 'Animation disabled because reduced motion is enabled');
    } else {
      playBtn.setAttribute('aria-label', playing ? 'Pause the RL visualization' : 'Play the RL visualization');
    }
  };

  const step = (dt: number): void => {
    const path = showRacing ? racing : center;
    const nearest = nearestIndexOn(path, car.x, car.y);

    const lookahead = 7.5 + car.speed * 0.2;
    let travelled = 0;
    let targetIndex = nearest.index;
    while (travelled < lookahead) {
      const a = path[targetIndex];
      const b = path[(targetIndex + 1) % n];
      travelled += Math.hypot(b.x - a.x, b.y - a.y);
      targetIndex = (targetIndex + 1) % n;
    }

    const target = path[targetIndex];
    const desired = Math.atan2(target.y - car.y, target.x - car.x);
    const diff = wrapAngle(desired - car.heading);

    const maxTurn = 2.9;
    car.heading = wrapAngle(car.heading + clamp(diff * 4.8, -maxTurn, maxTurn) * dt);

    const steeringLoad = clamp(Math.abs(diff) / 0.52, 0, 1);
    const targetSpeed = MAX_SPEED * (1 - 0.38 * steeringLoad);
    car.speed = clamp(
      car.speed + clamp(targetSpeed - car.speed, -13 * dt, 7.5 * dt),
      8,
      MAX_SPEED,
    );

    car.x += Math.cos(car.heading) * car.speed * dt;
    car.y += Math.sin(car.heading) * car.speed * dt;

    const after = nearestIndexOn(path, car.x, car.y);

    if (after.dist > 10) {
      const anchor = path[after.index];
      car.x = anchor.x;
      car.y = anchor.y;
      car.heading = Math.atan2(anchor.ty, anchor.tx);
      car.speed *= 0.7;
      trail.length = 0;
      lastClosestIndex = after.index;
    } else {
      if (lastClosestIndex > n * 0.8 && after.index < n * 0.2) {
        car.lap += 1;
      }
      lastClosestIndex = after.index;
    }

    trail.push({ x: car.x, y: car.y });
    if (trail.length > 12) trail.shift();

    computeObservations();
  };

  const lineWidthFor = (cssPixels: number): number => cssPixels / Math.max(scale, 0.001);

  const draw = (): void => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = ctx.createRadialGradient(
      cssWidth * 0.5,
      cssHeight * 0.46,
      8,
      cssWidth * 0.5,
      cssHeight * 0.46,
      Math.max(cssWidth, cssHeight) * 0.72,
    );
    bg.addColorStop(0, '#0d1a23');
    bg.addColorStop(1, '#060b10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

    // Grid
    ctx.strokeStyle = 'rgba(236,232,225,.045)';
    ctx.lineWidth = lineWidthFor(1);
    ctx.beginPath();
    for (let x = 0; x <= WORLD_W; x += 10) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_H);
    }
    for (let y = 0; y <= WORLD_H; y += 10) {
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y);
    }
    ctx.stroke();

    // Corner frame ticks
    ctx.strokeStyle = 'rgba(207,231,234,.22)';
    const tick = 5;
    ctx.beginPath();
    ctx.moveTo(4, 4 + tick);
    ctx.lineTo(4, 4);
    ctx.lineTo(4 + tick, 4);
    ctx.moveTo(WORLD_W - 4 - tick, 4);
    ctx.lineTo(WORLD_W - 4, 4);
    ctx.lineTo(WORLD_W - 4, 4 + tick);
    ctx.moveTo(4, WORLD_H - 4 - tick);
    ctx.lineTo(4, WORLD_H - 4);
    ctx.lineTo(4 + tick, WORLD_H - 4);
    ctx.moveTo(WORLD_W - 4 - tick, WORLD_H - 4);
    ctx.lineTo(WORLD_W - 4, WORLD_H - 4);
    ctx.lineTo(WORLD_W - 4, WORLD_H - 4 - tick);
    ctx.stroke();

    // Track: outer edge, asphalt, dashed centerline
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(207,231,234,.32)';
    ctx.lineWidth = ROAD_HALF * 2 + 1.7;
    ctx.stroke(centerPath);

    ctx.strokeStyle = '#172732';
    ctx.lineWidth = ROAD_HALF * 2;
    ctx.stroke(centerPath);

    ctx.strokeStyle = 'rgba(236,232,225,.15)';
    ctx.lineWidth = lineWidthFor(1);
    ctx.setLineDash([2.4, 2.6]);
    ctx.stroke(centerPath);
    ctx.setLineDash([]);

    // Curbs on corners
    ctx.lineWidth = 1.25;
    for (let i = 0; i < n; i += 2) {
      const turn = turns[i];
      if (Math.abs(turn) < 0.028) continue;
      const c = center[i];
      ctx.strokeStyle = (i / 2) % 2 === 0 ? 'rgba(255,70,85,.72)' : 'rgba(236,232,225,.55)';
      ctx.beginPath();
      ctx.moveTo(c.x + c.nx * ROAD_HALF, c.y + c.ny * ROAD_HALF);
      ctx.lineTo(c.x + c.nx * (ROAD_HALF + 1.0), c.y + c.ny * (ROAD_HALF + 1.0));
      ctx.moveTo(c.x - c.nx * ROAD_HALF, c.y - c.ny * ROAD_HALF);
      ctx.lineTo(c.x - c.nx * (ROAD_HALF + 1.0), c.y - c.ny * (ROAD_HALF + 1.0));
      ctx.stroke();
    }

    // Start / finish checker strip
    const start = center[0];
    const startAngle = Math.atan2(start.ty, start.tx);
    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(startAngle);
    const chequer = 1.55;
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(236,232,225,.85)' : 'rgba(255,70,85,.85)';
      ctx.fillRect(-0.9, -ROAD_HALF + i * chequer, 1.8, ROAD_HALF * 2 / 6.7);
    }
    ctx.restore();

    // Racing line
    if (showRacing) {
      ctx.strokeStyle = 'rgba(207,231,234,.14)';
      ctx.lineWidth = 2.2;
      ctx.stroke(racingPath);
      ctx.strokeStyle = 'rgba(207,231,234,.72)';
      ctx.lineWidth = lineWidthFor(1.4);
      ctx.setLineDash([2.2, 2.2]);
      ctx.stroke(racingPath);
      ctx.setLineDash([]);
    }

    // Checkpoints
    if (showCheckpoints) {
      const checkpointIndices = [0, Math.round(n * 0.25), Math.round(n * 0.5), Math.round(n * 0.75)];
      ctx.font = '600 2.4px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      checkpointIndices.forEach((index, k) => {
        const c = center[index % n];
        const span = ROAD_HALF + (k === 0 ? 1.6 : 2.2);
        ctx.strokeStyle = k === 0 ? 'rgba(255,70,85,.85)' : 'rgba(236,232,225,.45)';
        ctx.lineWidth = lineWidthFor(1.2);
        ctx.setLineDash(k === 0 ? [] : [1.6, 1.6]);
        ctx.beginPath();
        ctx.moveTo(c.x - c.nx * span, c.y - c.ny * span);
        ctx.lineTo(c.x + c.nx * span, c.y + c.ny * span);
        ctx.stroke();
        ctx.setLineDash([]);

        const labelX = c.x + c.nx * (ROAD_HALF + 4.4);
        const labelY = c.y + c.ny * (ROAD_HALF + 4.4);
        ctx.fillStyle = k === 0 ? 'rgba(255,70,85,.9)' : 'rgba(236,232,225,.6)';
        ctx.fillText(k === 0 ? 'START' : `CP${k + 1}`, labelX, labelY);
      });
    }

    // Motion trail
    if (trail.length > 2) {
      for (let i = 1; i < trail.length; i += 1) {
        const a = trail[i - 1];
        const b = trail[i];
        const alpha = (i / trail.length) * 0.34;
        ctx.strokeStyle = `rgba(207,231,234,${alpha})`;
        ctx.lineWidth = lineWidthFor(1 + (i / trail.length) * 1.6);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Sensor rays
    if (showSensors) {
      const noseX = car.x + Math.cos(car.heading) * 2.9;
      const noseY = car.y + Math.sin(car.heading) * 2.9;
      sensorHits.forEach((hitPoint, i) => {
        const value = obs[i];
        const color =
          value < 0.28 ? 'rgba(255,70,85,.62)' : value < 0.6 ? 'rgba(236,232,225,.46)' : 'rgba(207,231,234,.5)';
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidthFor(1);
        ctx.beginPath();
        ctx.moveTo(noseX, noseY);
        ctx.lineTo(hitPoint.x, hitPoint.y);
        ctx.stroke();

        ctx.fillStyle = hitPoint.hit ? 'rgba(255,70,85,.9)' : 'rgba(207,231,234,.75)';
        ctx.beginPath();
        ctx.arc(hitPoint.x, hitPoint.y, hitPoint.hit ? 0.62 : 0.4, 0, TAU);
        ctx.fill();
      });
    }

    // Car
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.heading);

    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath();
    ctx.ellipse(-0.5, 1.8, 4.4, 2.4, 0, 0, TAU);
    ctx.fill();

    ctx.shadowColor = 'rgba(255,70,85,.55)';
    ctx.shadowBlur = 5;

    ctx.fillStyle = '#ece8e1';
    ctx.beginPath();
    ctx.moveTo(4.7, 0);
    ctx.lineTo(-3.4, -2.1);
    ctx.lineTo(-2.2, 0);
    ctx.lineTo(-3.4, 2.1);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ff4655';
    ctx.beginPath();
    ctx.moveTo(3.4, 0);
    ctx.lineTo(-1.8, -0.75);
    ctx.lineTo(-1.8, 0.75);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1a2832';
    ctx.beginPath();
    ctx.moveTo(0.5, -1.25);
    ctx.lineTo(-1.4, -1.5);
    ctx.lineTo(-1.4, 1.5);
    ctx.lineTo(0.5, 1.25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(10,18,24,.9)';
    ctx.fillRect(-3.75, -2.35, 1.5, 0.72);
    ctx.fillRect(-3.75, 1.63, 1.5, 0.72);
    ctx.fillRect(2.0, -1.8, 1.3, 0.55);
    ctx.fillRect(2.0, 1.25, 1.3, 0.55);

    ctx.restore();
  };

  let rafId = 0;
  let lastTs = 0;
  let readoutClock = 0;
  let inView = true;

  const loop = (ts: number): void => {
    rafId = 0;
    if (!playing || !inView || document.hidden || reducedMotion) return;

    const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    draw();

    readoutClock += dt;
    if (readoutClock >= 0.08) {
      readoutClock = 0;
      renderReadout();
    }

    rafId = window.requestAnimationFrame(loop);
  };

  const startLoop = (): void => {
    if (rafId || !playing || !inView || document.hidden || reducedMotion) return;
    lastTs = performance.now();
    rafId = window.requestAnimationFrame(loop);
  };

  const stopLoop = (): void => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const renderStatic = (): void => {
    computeObservations();
    draw();
    renderReadout();
  };

  resizeCanvas();
  renderStatic();
  updatePlayButton();

  const resizeObserver = new ResizeObserver(() => {
    resizeCanvas();
    draw();
  });
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      if (inView) {
        startLoop();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.05 },
  );
  intersectionObserver.observe(canvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
      lastTs = performance.now();
    } else {
      startLoop();
    }
  });

  playBtn?.addEventListener('click', () => {
    if (reducedMotion) return;
    playing = !playing;
    updatePlayButton();
    if (playing) {
      lastTs = performance.now();
      startLoop();
    } else {
      stopLoop();
      renderStatic();
    }
  });

  const bindToggle = (
    button: HTMLButtonElement | null,
    getValue: () => boolean,
    setValue: (next: boolean) => void,
  ): void => {
    if (!button) return;
    button.addEventListener('click', () => {
      const next = !getValue();
      setValue(next);
      button.classList.toggle('is-active', next);
      button.setAttribute('aria-pressed', String(next));
      if (!rafId) {
        renderStatic();
      }
    });
  };

  bindToggle(
    sensorsBtn,
    () => showSensors,
    (next) => {
      showSensors = next;
    },
  );
  bindToggle(
    racingBtn,
    () => showRacing,
    (next) => {
      showRacing = next;
    },
  );
  bindToggle(
    checkpointsBtn,
    () => showCheckpoints,
    (next) => {
      showCheckpoints = next;
    },
  );

  startLoop();
}

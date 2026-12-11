import * as THREE from 'three';

export type MonitorContentMode =
  | 'code'
  | 'math'
  | 'eye_scan'
  | 'video'
  | 'diagram'
  | 'random';

export type ResolvedMonitorMode = Exclude<MonitorContentMode, 'random'>;

export const MONITOR_MODES: ResolvedMonitorMode[] = [
  'code',
  'math',
  'eye_scan',
  'video',
  'diagram',
];

/**
 * 512x512 warm Scandinavian light-oak desktop grain texture.
 */
export function createOakDeskTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const baseGrad = ctx.createLinearGradient(0, 0, size, size);
    baseGrad.addColorStop(0.0, '#e5dbce');
    baseGrad.addColorStop(0.5, '#dfd3c3');
    baseGrad.addColorStop(1.0, '#d8cab8');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    const staveCount = 6;
    const staveH = size / staveCount;
    for (let s = 0; s < staveCount; s++) {
      const shade = ((s % 3) - 1) * 4;
      ctx.fillStyle = `rgba(${180 + shade}, ${160 + shade}, ${138 + shade}, 0.08)`;
      ctx.fillRect(0, s * staveH, size, staveH - 1);
      ctx.fillStyle = 'rgba(130, 108, 86, 0.1)';
      ctx.fillRect(0, s * staveH, size, 1);
    }

    let seed = 31337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 220; i++) {
      const y0 = rand() * size;
      const amp = 1 + rand() * 3.5;
      const freq = 0.008 + rand() * 0.012;
      ctx.strokeStyle =
        rand() > 0.35
          ? `rgba(156, 132, 108, ${0.06 + rand() * 0.09})`
          : `rgba(246, 240, 232, ${0.08 + rand() * 0.09})`;
      ctx.lineWidth = 0.7 + rand() * 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 24; x <= size; x += 24) {
        ctx.lineTo(x, y0 + Math.sin(x * freq + i) * amp);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * Crisp engraved/printed WAVELO hardware nameplate texture for carriage & optical pod.
 */
export function createDeviceWaveloBadgeTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#0e1724';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#5bb0f0';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Mini optical iris emblem on left
    const cx = 66;
    const cy = h / 2;
    ctx.strokeStyle = '#6ec4ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#5bb0f0';
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();

    // Bold WAVELO hardware wordmark
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 54px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('WAVELO', 112, cy - 2);

    ctx.fillStyle = '#8cc9f8';
    ctx.font = '700 18px monospace';
    ctx.fillText('2-DOF', 390, cy + 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1024x512 crisp ceramic wrap texture for the WaveloT / WAVELO studio mug.
 */
export function createWavelotMugTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1d5b8c';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillRect(0, h - 54, w, 54);

    ctx.fillStyle = '#5bb0f0';
    ctx.fillRect(0, 46, w, 7);
    ctx.fillRect(0, h - 61, w, 7);

    ctx.strokeStyle = 'rgba(29, 91, 140, 0.14)';
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = h * 0.56 + Math.sin(x * 0.016 + k * 0.7) * 20 + k * 9;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    [w * 0.25, w * 0.72].forEach((cx) => {
      const cy = h * 0.44;
      ctx.strokeStyle = '#1d5b8c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy - 40, 34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#3c85c4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 40, 21, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#0e2d48';
      ctx.beginPath();
      ctx.arc(cx, cy - 40, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f5f7fa';
      ctx.beginPath();
      ctx.arc(cx + 3.5, cy - 43.5, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f2338';
      ctx.font = '700 42px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WAVELO', cx, cy + 26);

      ctx.fillStyle = '#1d5b8c';
      ctx.font = '600 16px Inter, system-ui, sans-serif';
      ctx.fillText('WAVELOT · OPTICAL LAB', cx, cy + 53);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 512x512 dot-grid research notebook page with WAVELO math & optical calibration sketches.
 */
export function createNotebookPageTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#faf8f3';
    ctx.fillRect(0, 0, size, size);

    const spineG = ctx.createLinearGradient(0, 0, 48, 0);
    spineG.addColorStop(0, 'rgba(30, 40, 52, 0.16)');
    spineG.addColorStop(1, 'rgba(30, 40, 52, 0)');
    ctx.fillStyle = spineG;
    ctx.fillRect(0, 0, 48, size);

    ctx.fillStyle = 'rgba(29, 91, 140, 0.22)';
    for (let y = 36; y < size - 24; y += 20) {
      for (let x = 36; x < size - 24; x += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = 'rgba(29, 91, 140, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(32, 60);
    ctx.lineTo(size - 32, 60);
    ctx.stroke();

    ctx.fillStyle = '#1d5b8c';
    ctx.font = '700 16px Inter, system-ui, sans-serif';
    ctx.fillText('WAVELO · Lab Telemetry Notes', 36, 46);

    ctx.fillStyle = '#1b2d42';
    ctx.font = '600 14px monospace';
    ctx.fillText('1. Pupil-Glint Vector:', 38, 94);
    ctx.fillStyle = '#1d5b8c';
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText('v_pc(t) = u_pupil(t) − u_P1(t)', 52, 118);

    ctx.fillStyle = '#1b2d42';
    ctx.font = '600 14px monospace';
    ctx.fillText('2. Screen Homography:', 38, 154);
    ctx.fillStyle = '#1d5b8c';
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText('p_s = K · H · [ v_pc , 1 ]ᵀ', 52, 178);

    ctx.fillStyle = '#1b2d42';
    ctx.font = '600 14px monospace';
    ctx.fillText('3. Rail & Gimbal Law:', 38, 214);
    ctx.fillStyle = '#1d5b8c';
    ctx.font = '600 14px Georgia, serif';
    ctx.fillText('θ_aim = −atan2(Δy, √(Δx² + Δz²))', 52, 238);

    const diagX = 256;
    const diagY = 365;
    ctx.strokeStyle = '#1d5b8c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(diagX - 88, diagY, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(diagX - 88, diagY, 13, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#2b71a8';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(diagX - 88, diagY);
    ctx.lineTo(diagX + 104, diagY - 38);
    ctx.moveTo(diagX - 88, diagY);
    ctx.lineTo(diagX + 108, diagY + 24);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#162332';
    ctx.strokeRect(diagX + 96, diagY - 54, 52, 36);
    ctx.fillStyle = '#162332';
    ctx.font = '600 11px monospace';
    ctx.fillText('CAM DOF-2', diagX + 94, diagY - 62);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Radial studio floor contact shadow texture.
 */
export function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
    grad.addColorStop(0.0, 'rgba(18, 34, 52, 0.42)');
    grad.addColorStop(0.55, 'rgba(18, 34, 52, 0.16)');
    grad.addColorStop(1.0, 'rgba(18, 34, 52, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface DynamicMonitorHandle {
  texture: THREE.CanvasTexture;
  draw: (
    timeSec: number,
    mode: ResolvedMonitorMode,
    gazeNormU: number,
    gazeNormV: number
  ) => void;
  dispose: () => void;
}

const CODE_LINES = [
  'import { DualAxisRail, PupilEstimator } from "@wavelot/sdk";',
  '',
  'const tracker = new DualAxisRail({',
  '  spanMm: 1080,',
  '  irWavelengthNm: 850,',
  '  sampleRateHz: 240,',
  '});',
  '',
  'export function solveCornealGaze(frame: NirFrame) {',
  '  const pupil = PupilEstimator.fitEllipse(frame.roi);',
  '  const glintP1 = frame.extractPurkinjeCluster(12);',
  '  const v_pc = pupil.center.sub(glintP1.centroid);',
  '',
  '  // Planar multi-monitor homography projection',
  '  const screenPt = H_matrix.project(v_pc, frame.planeId);',
  '  const railX = clamp(screenPt.x, -540, 540);',
  '  const yaw = atan2(eye.x - railX, eye.z);',
  '  const pitch = -atan2(eye.y - camY, hypot(dx, dz));',
  '',
  '  tracker.dispatchServo({ railX, yaw, pitch });',
  '  return { screenPt, confidence: pupil.snrDb };',
  '}',
  '',
  '// Stream packet verified: RMSE 0.14 deg @ 240Hz',
  'tracker.on("fixation", (ev) => telemetry.push(ev));',
];

const MATH_STREAM = [
  { label: '1. Ocular Gaze Rotation', eq: 'g(t) = R_y(ψ) · R_x(θ) · ê₀  ∈ ℝ³' },
  { label: '2. Pupil–Corneal Vector', eq: 'v_pc(t) = u_pupil(t) − (1/N) Σ u_P1,k(t)' },
  { label: '3. Homography Screen Map', eq: 'p̃_s ~ K · H · [ v_pc,x , v_pc,y , 1 ]ᵀ' },
  { label: '4. Linear Rail Servo Law', eq: 'x_rail(t) = clamp(p_s,x , −0.54 , +0.54)' },
  { label: '5. Dual-Axis Gimbal Pitch', eq: 'θ_aim = −atan2(Δy , √(Δx² + Δz²))' },
  { label: '6. Saccadic Velocity Norm', eq: 'ω(t) = ||dg/dt||₂ · (180 / π)  [°/s]' },
];

/**
 * Lightweight 640x360 live-updating procedural monitor renderer.
 * Designed to run smoothly at ~15-18fps staggered across 3 screens with zero UI stutter.
 */
export function createDynamicMonitorDrawer(
  screenLabel: string
): DynamicMonitorHandle {
  const w = 640;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  const drawFrameBase = (
    c: CanvasRenderingContext2D,
    modeTag: string,
    timeSec: number
  ) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#07121e');
    bg.addColorStop(1, '#0d1e30');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Subtle dark coordinate grid
    c.strokeStyle = 'rgba(43, 113, 168, 0.12)';
    c.lineWidth = 1;
    for (let x = 40; x < w; x += 64) {
      c.beginPath();
      c.moveTo(x, 34);
      c.lineTo(x, h);
      c.stroke();
    }
    for (let y = 40; y < h; y += 64) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }

    // Header Bar
    c.fillStyle = 'rgba(11, 29, 48, 0.96)';
    c.fillRect(0, 0, w, 34);
    c.fillStyle = '#1d5b8c';
    c.fillRect(0, 33, w, 1.5);

    // Small WAVELO pill in header corner
    c.fillStyle = '#1d5b8c';
    c.beginPath();
    c.roundRect(12, 7, 74, 20, 4);
    c.fill();
    c.fillStyle = '#f6f7f9';
    c.font = '800 11px Inter, system-ui, sans-serif';
    c.fillText('WAVELO', 24, 21);

    c.fillStyle = '#cbe0f5';
    c.font = '600 11px monospace';
    c.fillText(`${screenLabel} · ${modeTag}`, 98, 21);

    const pulseDot = Math.floor(timeSec * 2) % 2 === 0;
    c.fillStyle = pulseDot ? '#5bb0f0' : '#2b71a8';
    c.beginPath();
    c.arc(w - 22, 17, 4, 0, Math.PI * 2);
    c.fill();

    // Small discrete WAVELO watermark in bottom-right corner
    c.fillStyle = 'rgba(148, 198, 240, 0.55)';
    c.font = '700 10px Inter, system-ui, sans-serif';
    c.fillText('WAVELO OPTICAL · 240Hz', w - 144, h - 10);
  };

  const drawCodeMode = (c: CanvasRenderingContext2D, timeSec: number) => {
    drawFrameBase(c, 'LIVE CODE STREAM', timeSec);

    // Code terminal container
    c.fillStyle = 'rgba(7, 17, 29, 0.92)';
    c.strokeStyle = 'rgba(91, 176, 240, 0.3)';
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(16, 46, w - 32, h - 72, 8);
    c.fill();
    c.stroke();

    c.save();
    c.beginPath();
    c.roundRect(16, 46, w - 32, h - 72, 8);
    c.clip();

    const lineH = 21;
    const totalScrollH = CODE_LINES.length * lineH;
    const scrollPx = (timeSec * 28) % totalScrollH;
    const activeLine = Math.floor(timeSec * 2.4) % CODE_LINES.length;

    for (let repeat = 0; repeat < 2; repeat++) {
      for (let i = 0; i < CODE_LINES.length; i++) {
        const y = 68 + i * lineH + repeat * totalScrollH - scrollPx;
        if (y < 36 || y > h - 20) continue;

        if (i === activeLine) {
          c.fillStyle = 'rgba(29, 91, 140, 0.34)';
          c.fillRect(20, y - 14, w - 40, lineH);
        }

        // Line number
        c.fillStyle = '#4c6d8e';
        c.font = '500 11px monospace';
        c.fillText(String(i + 1).padStart(2, '0'), 28, y);

        const text = CODE_LINES[i];
        if (text.trim().startsWith('//')) {
          c.fillStyle = '#6b94ba';
        } else if (
          text.includes('import') ||
          text.includes('export') ||
          text.includes('return') ||
          text.includes('const')
        ) {
          c.fillStyle = '#6ec4ff';
        } else if (text.includes('tracker') || text.includes('PupilEstimator')) {
          c.fillStyle = '#f59e0b';
        } else {
          c.fillStyle = '#dceaf7';
        }
        c.font = '500 12px monospace';
        c.fillText(text, 54, y);
      }
    }

    // Blinking terminal cursor bar at bottom
    c.fillStyle = 'rgba(13, 33, 54, 0.96)';
    c.fillRect(16, h - 54, w - 32, 28);
    c.fillStyle = '#82ccff';
    c.font = '600 11px monospace';
    const pkt = (Math.floor(timeSec * 240) % 9000) + 1000;
    c.fillText(
      `> WAVELO SDK · pkt #${pkt} · lock=OK ${Math.floor(timeSec * 2) % 2 ? '█' : ''}`,
      28,
      h - 36
    );
    c.restore();
  };

  const drawMathMode = (c: CanvasRenderingContext2D, timeSec: number) => {
    drawFrameBase(c, 'MATH & VECTOR FIELD', timeSec);

    // Left column: scrolling formula blocks
    c.save();
    c.beginPath();
    c.rect(14, 42, 338, h - 54);
    c.clip();

    const blockH = 78;
    const totalH = MATH_STREAM.length * blockH;
    const offset = (timeSec * 20) % totalH;

    for (let rep = 0; rep < 2; rep++) {
      for (let i = 0; i < MATH_STREAM.length; i++) {
        const y = 46 + i * blockH + rep * totalH - offset;
        if (y < -40 || y > h) continue;
        const item = MATH_STREAM[i];

        c.fillStyle = 'rgba(11, 29, 48, 0.9)';
        c.strokeStyle = 'rgba(91, 176, 240, 0.32)';
        c.lineWidth = 1;
        c.beginPath();
        c.roundRect(16, y, 332, 66, 7);
        c.fill();
        c.stroke();

        c.fillStyle = '#9ec3e6';
        c.font = '600 11px Inter, system-ui, sans-serif';
        c.fillText(item.label, 28, y + 22);

        c.fillStyle = '#74c8ff';
        c.font = '700 13.5px Georgia, serif';
        c.fillText(item.eq, 28, y + 48);
      }
    }
    c.restore();

    // Right panel: animated live phase convergence curve & gaze heatmap
    c.fillStyle = 'rgba(11, 29, 48, 0.9)';
    c.strokeStyle = 'rgba(91, 176, 240, 0.32)';
    c.beginPath();
    c.roundRect(366, 46, 258, h - 72, 8);
    c.fill();
    c.stroke();

    c.fillStyle = '#6ec4ff';
    c.font = '700 11px monospace';
    c.fillText('CONVERGENCE FIELD · ψ(t)', 382, 68);

    // Moving Lissajous / ocular trajectory inside plot
    c.strokeStyle = 'rgba(91, 176, 240, 0.25)';
    c.lineWidth = 1;
    c.strokeRect(384, 82, 222, 134);

    c.strokeStyle = '#6ec4ff';
    c.lineWidth = 2;
    c.beginPath();
    for (let t = 0; t <= 48; t++) {
      const p = t / 48;
      const px = 495 + Math.sin(p * Math.PI * 2 + timeSec * 1.4) * 86;
      const py = 149 + Math.sin(p * Math.PI * 4 + timeSec * 2.1) * 46;
      if (t === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();

    // Moving live sample dot
    const dotX = 495 + Math.sin(timeSec * 1.4) * 86;
    const dotY = 149 + Math.sin(timeSec * 2.1) * 46;
    c.fillStyle = '#f59e0b';
    c.beginPath();
    c.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
    c.fill();

    // Moving numeric solver readouts
    c.fillStyle = '#dceaf7';
    c.font = '600 11px monospace';
    const rmse = (0.12 + Math.abs(Math.sin(timeSec * 1.3)) * 0.05).toFixed(2);
    const vel = (14 + Math.abs(Math.cos(timeSec * 1.9)) * 42).toFixed(1);
    c.fillText(`RMSE : ${rmse}°`, 384, 244);
    c.fillText(`VEL  : ${vel} °/s`, 384, 266);
    c.fillText(`SNR  : 38.6 dB`, 384, 288);
  };

  const drawEyeScanMode = (
    c: CanvasRenderingContext2D,
    timeSec: number,
    gazeNormU: number,
    gazeNormV: number
  ) => {
    drawFrameBase(c, '940nm EYE SCANNING', timeSec);

    // Left panel: Animated NIR Iris & Pupil Tracker
    c.fillStyle = 'rgba(11, 29, 48, 0.9)';
    c.strokeStyle = 'rgba(91, 176, 240, 0.34)';
    c.beginPath();
    c.roundRect(16, 46, 290, h - 72, 8);
    c.fill();
    c.stroke();

    const cx = 161 + gazeNormU * 14;
    const cy = 176 - gazeNormV * 10;
    const irisR = 78;

    // Iris radial fill
    const ig = c.createRadialGradient(cx, cy, 16, cx, cy, irisR);
    ig.addColorStop(0, '#071422');
    ig.addColorStop(0.35, '#1d5b8c');
    ig.addColorStop(0.82, '#3b88c8');
    ig.addColorStop(1, '#091826');
    c.fillStyle = ig;
    c.beginPath();
    c.arc(cx, cy, irisR, 0, Math.PI * 2);
    c.fill();

    // Breathing pupil + detection ring
    const pupilR = 26 + Math.sin(timeSec * 2.6) * 2.5;
    c.fillStyle = '#03080f';
    c.beginPath();
    c.arc(cx, cy, pupilR, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = '#6ec4ff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, pupilR + 4, 0, Math.PI * 2);
    c.stroke();

    // Rotating scanner arc around iris
    const scanAng = timeSec * 2.2;
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(cx, cy, irisR + 8, scanAng, scanAng + 1.15);
    c.stroke();

    // 12 IR corneal glint dots
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + timeSec * 0.15;
      c.fillStyle = '#eef7ff';
      c.beginPath();
      c.arc(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    // Sweeping horizontal laser scan line inside eye box
    const scanLineY = 72 + ((timeSec * 90) % 210);
    c.strokeStyle = 'rgba(110, 196, 255, 0.55)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(28, scanLineY);
    c.lineTo(294, scanLineY);
    c.stroke();

    c.fillStyle = '#e2effb';
    c.font = '600 11px monospace';
    c.fillText(
      `PUPIL Ø ${(3.2 + Math.sin(timeSec * 2.6) * 0.25).toFixed(2)}mm · LOCKED`,
      56,
      308
    );

    // Right panel: Scrolling Saccadic Velocity Waveforms
    c.fillStyle = 'rgba(11, 29, 48, 0.9)';
    c.strokeStyle = 'rgba(91, 176, 240, 0.34)';
    c.beginPath();
    c.roundRect(320, 46, 304, h - 72, 8);
    c.fill();
    c.stroke();

    c.fillStyle = '#6ec4ff';
    c.font = '700 11px monospace';
    c.fillText('LIVE OCULOMOTOR TRACE', 336, 68);

    const drawSignal = (yMid: number, amp: number, freq: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = 2;
      c.beginPath();
      for (let x = 336; x <= 608; x += 6) {
        const p = (x - 336) / 272;
        const y =
          yMid +
          Math.sin(p * Math.PI * freq - timeSec * 5.2) * amp +
          Math.cos(p * Math.PI * freq * 2.2 - timeSec * 3.1) * (amp * 0.35);
        if (x === 336) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    };
    drawSignal(124, 24, 5, '#5bb0f0');
    drawSignal(200, 20, 8, '#9fd6ff');
    drawSignal(272, 16, 4, '#f59e0b');
  };

  const drawVideoMode = (c: CanvasRenderingContext2D, timeSec: number) => {
    drawFrameBase(c, 'OPTICAL CALIBRATION REEL', timeSec);

    // Simulated animated video frame viewport
    c.fillStyle = '#050c15';
    c.strokeStyle = 'rgba(91, 176, 240, 0.38)';
    c.beginPath();
    c.roundRect(16, 44, w - 32, h - 88, 8);
    c.fill();
    c.stroke();

    c.save();
    c.beginPath();
    c.roundRect(16, 44, w - 32, h - 88, 8);
    c.clip();

    // Animated perspective horizon grid (camera tracking motion)
    const horizonY = 148;
    const shiftX = Math.sin(timeSec * 0.9) * 48;
    c.strokeStyle = 'rgba(43, 113, 168, 0.35)';
    c.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      c.beginPath();
      c.moveTo(w / 2 + shiftX + i * 16, horizonY);
      c.lineTo(w / 2 + i * 92, h - 40);
      c.stroke();
    }
    for (let r = 0; r < 6; r++) {
      const prog = ((r / 6 + timeSec * 0.35) % 1);
      const y = horizonY + Math.pow(prog, 1.8) * (h - 40 - horizonY);
      c.beginPath();
      c.moveTo(16, y);
      c.lineTo(w - 16, y);
      c.stroke();
    }

    // Moving glowing calibration target orb in the video feed
    const orbX = w / 2 + Math.sin(timeSec * 1.45) * 195;
    const orbY = 152 + Math.cos(timeSec * 2.15) * 58;
    const orbGlow = c.createRadialGradient(orbX, orbY, 4, orbX, orbY, 48);
    orbGlow.addColorStop(0, 'rgba(110, 196, 255, 0.95)');
    orbGlow.addColorStop(0.4, 'rgba(29, 91, 140, 0.48)');
    orbGlow.addColorStop(1, 'rgba(29, 91, 140, 0)');
    c.fillStyle = orbGlow;
    c.beginPath();
    c.arc(orbX, orbY, 48, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = '#f8fafc';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(orbX, orbY, 16, 0, Math.PI * 2);
    c.stroke();

    // REC overlay & frame timecode
    c.fillStyle = '#ef4444';
    c.beginPath();
    c.arc(34, 62, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f8fafc';
    c.font = '700 11px monospace';
    const secs = Math.floor(timeSec % 60)
      .toString()
      .padStart(2, '0');
    const frames = Math.floor((timeSec * 60) % 60)
      .toString()
      .padStart(2, '0');
    c.fillText(`REC · 00:${secs}:${frames} · WAVELO TEST REEL`, 46, 66);
    c.restore();

    // Video player timeline scrubber
    c.fillStyle = 'rgba(13, 33, 54, 0.92)';
    c.fillRect(16, h - 38, w - 32, 18);
    const playProg = (timeSec * 0.08) % 1;
    c.fillStyle = '#2b71a8';
    c.fillRect(24, h - 31, w - 168, 4);
    c.fillStyle = '#6ec4ff';
    c.fillRect(24, h - 31, (w - 168) * playProg, 4);
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.arc(24 + (w - 168) * playProg, h - 29, 5, 0, Math.PI * 2);
    c.fill();
  };

  const drawDiagramMode = (
    c: CanvasRenderingContext2D,
    timeSec: number,
    gazeNormU: number
  ) => {
    drawFrameBase(c, '2-DOF RAIL SCHEMATIC', timeSec);

    c.fillStyle = 'rgba(11, 29, 48, 0.9)';
    c.strokeStyle = 'rgba(91, 176, 240, 0.34)';
    c.beginPath();
    c.roundRect(16, 46, w - 32, h - 72, 8);
    c.fill();
    c.stroke();

    // Overhead linear rail bar
    c.fillStyle = '#475569';
    c.fillRect(58, 92, w - 116, 12);
    c.fillStyle = '#94a3b8';
    c.fillRect(58, 96, w - 116, 4);

    // Moving camera carriage synced with gazeNormU
    const camX = w / 2 + gazeNormU * 200;
    c.fillStyle = '#1d5b8c';
    c.beginPath();
    c.roundRect(camX - 24, 82, 48, 28, 5);
    c.fill();
    c.fillStyle = '#f8fafc';
    c.font = '700 9px monospace';
    c.fillText('WAVELO', camX - 18, 99);

    // Triple-monitor arc schematic below
    const monY = 236;
    [-165, 0, 165].forEach((ox) => {
      c.strokeStyle = '#6ec4ff';
      c.lineWidth = 2;
      c.strokeRect(w / 2 + ox - 58, monY - 34, 116, 68);
    });

    // Animated optical rays from carriage to operator eye & monitor
    const eyeX = w / 2;
    const eyeY = 285;
    c.strokeStyle = '#f59e0b';
    c.setLineDash([6, 4]);
    c.lineDashOffset = -timeSec * 28;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(camX, 110);
    c.lineTo(eyeX, eyeY);
    c.stroke();

    c.strokeStyle = '#6ec4ff';
    c.beginPath();
    c.moveTo(eyeX, eyeY);
    c.lineTo(w / 2 + gazeNormU * 205, monY);
    c.stroke();
    c.setLineDash([]);

    // Eye symbol
    c.fillStyle = '#0f2338';
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(eyeX, eyeY, 13, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#6ec4ff';
    c.beginPath();
    c.arc(eyeX + gazeNormU * 4, eyeY, 5, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#cde2f7';
    c.font = '600 11px monospace';
    c.fillText(
      `DOF-1 CARRIAGE X: ${Math.round(gazeNormU * 540)} mm   |   DOF-2 GIMBAL LOCKED`,
      92,
      316
    );
  };

  const draw = (
    timeSec: number,
    mode: ResolvedMonitorMode,
    gazeNormU: number,
    gazeNormV: number
  ) => {
    if (!ctx) return;
    if (mode === 'code') drawCodeMode(ctx, timeSec);
    else if (mode === 'math') drawMathMode(ctx, timeSec);
    else if (mode === 'eye_scan')
      drawEyeScanMode(ctx, timeSec, gazeNormU, gazeNormV);
    else if (mode === 'video') drawVideoMode(ctx, timeSec);
    else drawDiagramMode(ctx, timeSec, gazeNormU);
    tex.needsUpdate = true;
  };

  // Initial paint on construction
  draw(0, 'code', 0, 0);

  return {
    texture: tex,
    draw,
    dispose: () => tex.dispose(),
  };
}

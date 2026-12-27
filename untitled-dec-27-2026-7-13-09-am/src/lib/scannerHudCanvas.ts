/**
 * High-resolution (2048x1024) vector HUD renderer drawn onto an offscreen canvas
 * for the Three.js `CanvasTexture` mounted physically *underneath* the refractive
 * optical glass pane of the scanner.
 */

import { evalScanBeamState } from './threeScannerMath';

export interface ScannerHudDrawOptions {
  hovered: boolean;
  dragging: boolean;
  elapsedSec: number;
}

export const HUD_CANVAS_W = 2048;
export const HUD_CANVAS_H = 1024;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawTrackedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  trackingPx: number
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * trackingPx;

  let cursorX = centerX - totalWidth * 0.5;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + trackingPx;
  }
}

/**
 * Draws the geometric SECUDEX S-shield emblem scaled sharply in HUD canvas space.
 */
function drawSecudexEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  pulseGlow: number
) {
  ctx.save();
  ctx.translate(cx - 32 * scale, cy - 36 * scale);
  ctx.scale(scale, scale);

  if (pulseGlow > 0.01) {
    ctx.shadowColor = `rgba(125, 211, 252, ${0.45 + pulseGlow * 0.45})`;
    ctx.shadowBlur = 18 + pulseGlow * 20;
  } else {
    ctx.shadowColor = 'rgba(2, 4, 14, 0.85)';
    ctx.shadowBlur = 12;
  }
  ctx.shadowOffsetY = 3;

  const shieldGrad = ctx.createLinearGradient(8, 6, 56, 66);
  shieldGrad.addColorStop(0, '#f8fafc');
  shieldGrad.addColorStop(0.48, '#cbd5e1');
  shieldGrad.addColorStop(1, '#94a3b8');

  const accentGrad = ctx.createLinearGradient(11, 29, 53, 50);
  accentGrad.addColorStop(0, '#e0e7ff');
  accentGrad.addColorStop(0.55, '#a5b4fc');
  accentGrad.addColorStop(1, '#c4b5fd');

  // Upper shield arch
  ctx.beginPath();
  ctx.moveTo(32, 4);
  ctx.lineTo(55, 15.5);
  ctx.lineTo(55, 26.5);
  ctx.lineTo(45.5, 22);
  ctx.lineTo(32, 15.2);
  ctx.lineTo(18.5, 22);
  ctx.lineTo(18.5, 31);
  ctx.lineTo(9.5, 26.5);
  ctx.lineTo(9.5, 15.5);
  ctx.closePath();
  ctx.fillStyle = shieldGrad;
  ctx.fill();

  // Diagonal central S-blade
  ctx.beginPath();
  ctx.moveTo(11, 29.5);
  ctx.lineTo(53, 41.5);
  ctx.lineTo(53, 49.5);
  ctx.lineTo(11, 37.5);
  ctx.closePath();
  ctx.fillStyle = accentGrad;
  ctx.fill();

  // Lower shield bowl
  ctx.beginPath();
  ctx.moveTo(9.5, 44.5);
  ctx.lineTo(18.5, 49);
  ctx.lineTo(18.5, 53.5);
  ctx.lineTo(32, 60.8);
  ctx.lineTo(45.5, 53.5);
  ctx.lineTo(45.5, 47);
  ctx.lineTo(55, 51.5);
  ctx.lineTo(55, 57.5);
  ctx.lineTo(32, 69.5);
  ctx.lineTo(9.5, 57.5);
  ctx.closePath();
  ctx.fillStyle = shieldGrad;
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the Lucide-style upload icon cleanly at (cx, cy).
 */
function drawUploadIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx - size * 0.5, cy - size * 0.5);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tray
  ctx.beginPath();
  ctx.moveTo(21, 15);
  ctx.lineTo(21, 19);
  ctx.quadraticCurveTo(21, 21, 19, 21);
  ctx.lineTo(5, 21);
  ctx.quadraticCurveTo(3, 21, 3, 19);
  ctx.lineTo(3, 15);
  ctx.stroke();

  // Arrow head & stem
  ctx.beginPath();
  ctx.moveTo(17, 8);
  ctx.lineTo(12, 3);
  ctx.lineTo(7, 8);
  ctx.moveTo(12, 3);
  ctx.lineTo(12, 15);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders the complete vector HUD (grid, registration corners, 8s laser beam,
 * SECUDEX shield, interactive upload pad, and PDF · DOC · DOCX subtitle)
 * onto a 2048x1024 HTML5 canvas.
 */
export function drawScannerHudCanvas(
  ctx: CanvasRenderingContext2D,
  { hovered, dragging, elapsedSec }: ScannerHudDrawOptions
) {
  const W = HUD_CANVAS_W;
  const H = HUD_CANVAS_H;
  const cx = W * 0.5;
  const cy = H * 0.5;

  // 1. Deep optical glass substrate with subtle left-cyan & right-violet internal light spill
  ctx.clearRect(0, 0, W, H);
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, dragging ? '#061229' : '#030613');
  baseGrad.addColorStop(0.5, dragging ? '#080e24' : '#040714');
  baseGrad.addColorStop(1, dragging ? '#10092a' : '#070517');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Left cyan emitter spill on dark optical substrate
  const cyanSpill = ctx.createLinearGradient(0, 0, W * 0.36, 0);
  cyanSpill.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
  cyanSpill.addColorStop(0.35, 'rgba(56, 189, 248, 0.08)');
  cyanSpill.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = cyanSpill;
  ctx.fillRect(0, 0, W * 0.36, H);

  // Right violet emitter spill on dark optical substrate
  const violetSpill = ctx.createLinearGradient(W * 0.64, 0, W, 0);
  violetSpill.addColorStop(0, 'rgba(168, 85, 247, 0)');
  violetSpill.addColorStop(0.65, 'rgba(168, 85, 247, 0.09)');
  violetSpill.addColorStop(1, 'rgba(168, 85, 247, 0.24)');
  ctx.fillStyle = violetSpill;
  ctx.fillRect(W * 0.64, 0, W * 0.36, H);

  // 2. Crisp optical alignment grid
  const gridStep = 96;
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.07)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = gridStep; x < W; x += gridStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = gridStep; y < H; y += gridStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  // Center crosshair hairlines
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.11)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, 64);
  ctx.lineTo(cx, H - 64);
  ctx.moveTo(96, cy);
  ctx.lineTo(W - 96, cy);
  ctx.stroke();

  // 3. Platinum-ice corner registration marks
  const mPadX = 68;
  const mPadY = 58;
  const mLen = 44;
  ctx.strokeStyle = hovered || dragging ? 'rgba(226, 232, 240, 0.68)' : 'rgba(226, 232, 240, 0.44)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  // TL
  ctx.moveTo(mPadX, mPadY + mLen);
  ctx.lineTo(mPadX, mPadY);
  ctx.lineTo(mPadX + mLen, mPadY);
  // TR
  ctx.moveTo(W - mPadX - mLen, mPadY);
  ctx.lineTo(W - mPadX, mPadY);
  ctx.lineTo(W - mPadX, mPadY + mLen);
  // BR
  ctx.moveTo(W - mPadX, H - mPadY - mLen);
  ctx.lineTo(W - mPadX, H - mPadY);
  ctx.lineTo(W - mPadX - mLen, H - mPadY);
  // BL
  ctx.moveTo(mPadX + mLen, H - mPadY);
  ctx.lineTo(mPadX, H - mPadY);
  ctx.lineTo(mPadX, H - mPadY - mLen);
  ctx.stroke();

  // 4. 8-second planar optical scanning laser beam
  const { progress, opacity } = evalScanBeamState(elapsedSec);
  const beamX = 72 + progress * (W - 144);
  if (opacity > 0.01) {
    ctx.save();
    ctx.globalAlpha = opacity;
    const trailW = 240;
    const beamGrad = ctx.createLinearGradient(beamX - trailW, 0, beamX + 26, 0);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    beamGrad.addColorStop(0.55, 'rgba(148, 163, 184, 0.10)');
    beamGrad.addColorStop(0.88, 'rgba(186, 230, 253, 0.42)');
    beamGrad.addColorStop(0.97, 'rgba(248, 250, 252, 0.94)');
    beamGrad.addColorStop(1, 'rgba(196, 181, 253, 0.30)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(beamX - trailW, 0, trailW + 26, H);

    // Razor-sharp optical core line
    ctx.shadowColor = 'rgba(224, 242, 254, 0.9)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(beamX - 3, 0, 6, H);
    ctx.restore();
  }

  // Pulse S-shield glow as the scanning beam crosses the center
  const distToCenter = Math.abs(progress - 0.5);
  const centerPulse = Math.max(0, 1 - distToCenter / 0.16) * opacity;

  // 5. Centered SECUDEX S-shield emblem
  const shieldHalo = ctx.createRadialGradient(cx, cy - 210, 12, cx, cy - 210, 150);
  shieldHalo.addColorStop(0, `rgba(226, 232, 240, ${0.22 + centerPulse * 0.18})`);
  shieldHalo.addColorStop(0.55, 'rgba(129, 140, 248, 0.12)');
  shieldHalo.addColorStop(1, 'rgba(129, 140, 248, 0)');
  ctx.fillStyle = shieldHalo;
  ctx.beginPath();
  ctx.arc(cx, cy - 210, 150, 0, Math.PI * 2);
  ctx.fill();

  drawSecudexEmblem(ctx, cx, cy - 210, 3.05, centerPulse);

  // 6. Smoked-obsidian crystal upload pad ("Вставить договор" / "Отпустите файл")
  const label = dragging ? 'Отпустите файл' : 'Вставить договор';
  ctx.font = '700 80px "Manrope", system-ui, -apple-system, sans-serif';
  const textWidth = ctx.measureText(label).width;
  const iconSize = 64;
  const iconGap = 32;
  const padH = 176;
  const padW = Math.max(780, textWidth + iconSize + iconGap + 170);
  const padX = cx - padW * 0.5;
  const padY = cy - 48;

  ctx.save();
  ctx.shadowColor = 'rgba(2, 4, 16, 0.90)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  drawRoundedRectPath(ctx, padX, padY, padW, padH, 32);
  const padBg = ctx.createLinearGradient(padX, padY, padX, padY + padH);
  if (dragging) {
    padBg.addColorStop(0, 'rgba(24, 38, 86, 0.96)');
    padBg.addColorStop(1, 'rgba(10, 18, 48, 0.98)');
  } else if (hovered) {
    padBg.addColorStop(0, 'rgba(18, 28, 68, 0.94)');
    padBg.addColorStop(1, 'rgba(8, 13, 36, 0.96)');
  } else {
    padBg.addColorStop(0, 'rgba(11, 17, 44, 0.90)');
    padBg.addColorStop(1, 'rgba(5, 9, 26, 0.94)');
  }
  ctx.fillStyle = padBg;
  ctx.fill();
  ctx.restore();

  // Crisp crystal pad rim & top bevel highlight
  drawRoundedRectPath(ctx, padX, padY, padW, padH, 32);
  ctx.strokeStyle = dragging
    ? 'rgba(226, 232, 240, 0.80)'
    : hovered
      ? 'rgba(255, 255, 255, 0.48)'
      : 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Top edge specular highlight inside pad
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX + 32, padY + 3.5);
  ctx.lineTo(padX + padW - 32, padY + 3.5);
  ctx.stroke();

  // Centered icon + text inside the upload pad
  const contentW = iconSize + iconGap + textWidth;
  const startX = cx - contentW * 0.5;
  const padCenterY = padY + padH * 0.5;

  drawUploadIcon(
    ctx,
    startX + iconSize * 0.5,
    padCenterY,
    iconSize,
    dragging || hovered ? '#ffffff' : '#e2e8f0'
  );

  ctx.fillStyle = dragging || hovered ? '#ffffff' : '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, startX + iconSize + iconGap, padCenterY + 3);

  // 7. Supported contract formats ("PDF · DOC · DOCX")
  ctx.save();
  ctx.font = '600 48px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.94)';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(2, 4, 14, 0.95)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  drawTrackedCenteredText(ctx, 'PDF · DOC · DOCX', cx, padY + padH + 98, 16);
  ctx.restore();
}

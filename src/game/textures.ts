import * as THREE from 'three';
import { ThemeId, TreatMood } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createTableTexture(theme: ThemeId): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rnd = seededRand(theme.charCodeAt(0) * 137 + theme.charCodeAt(1) * 31);

  const drawPlanks = (colors: string[], seam: string, count: number, grainAlpha: number) => {
    const h = 512 / count;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(0, i * h, 512, h + 1);
      ctx.strokeStyle = `rgba(43,24,16,${grainAlpha})`;
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 10; g++) {
        const y = i * h + rnd() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + (rnd() - 0.5) * 8, 340, y + (rnd() - 0.5) * 8, 512, y);
        ctx.stroke();
      }
      ctx.fillStyle = seam;
      ctx.fillRect(0, i * h, 512, 3);
      // subtle highlight along plank top
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, i * h + 3, 512, 2);
    }
  };

  switch (theme) {
    case 'kitchen': {
      // Warm sunlit butcher block wood
      drawPlanks(['#E9B982', '#E2AE74', '#EEC28E', '#DDA66B'], 'rgba(130,76,34,0.38)', 8, 0.08);
      for (let i = 0; i < 8; i++) {
        const x = Math.floor(rnd() * 380) + 60;
        ctx.fillStyle = 'rgba(130,76,34,0.28)';
        ctx.fillRect(x, i * 64, 2, 64);
      }
      break;
    }
    case 'picnic': {
      // Classic cozy red & cream gingham blanket
      ctx.fillStyle = '#FFF8EE';
      ctx.fillRect(0, 0, 512, 512);
      const step = 64;
      ctx.fillStyle = 'rgba(230, 57, 70, 0.42)';
      for (let x = 0; x < 512; x += step * 2) ctx.fillRect(x, 0, step, 512);
      for (let y = 0; y < 512; y += step * 2) ctx.fillRect(0, y, 512, step);
      // Subtle woven thread lines
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 512; i += 8) ctx.fillRect(i, 0, 1, 512);
      break;
    }
    case 'bakery': {
      // Creamy Parisian veined marble with soft warm blush
      ctx.fillStyle = '#FAF3EE';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(195,172,165,0.32)' : 'rgba(218,195,184,0.22)';
        ctx.lineWidth = 1.5 + rnd() * 4;
        let x = rnd() * 512;
        let y = 0;
        ctx.beginPath();
        ctx.moveTo(x, y);
        while (y < 512) {
          x += (rnd() - 0.45) * 65;
          y += 48 + rnd() * 40;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Subtle subtle gold tile border
      ctx.strokeStyle = 'rgba(212,163,89,0.25)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 508, 508);
      break;
    }
    case 'bbq': {
      // Warm weathered cedar picnic table
      drawPlanks(['#B86F43', '#AC6339', '#C47B4E', '#A35C34'], 'rgba(65,28,12,0.55)', 6, 0.13);
      break;
    }
    case 'birthday': {
      // Pastel cream tablecloth with joyful confetti & polka dots
      ctx.fillStyle = '#FFF9FC';
      ctx.fillRect(0, 0, 512, 512);
      const cols = ['#FF6B9D', '#FFD166', '#4ECDC4', '#A78BFA', '#60A5FA', '#FB923C'];
      for (let i = 0; i < 95; i++) {
        ctx.save();
        ctx.translate(rnd() * 512, rnd() * 512);
        ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
        ctx.globalAlpha = 0.55;
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, 5 + rnd() * 6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-7, -3, 14, 6);
        }
        ctx.restore();
      }
      break;
    }
    case 'beach': {
      // Sun-bleached turquoise-aqua boardwalk wood
      drawPlanks(['#7CD4D8', '#6EC8CE', '#8ADEE0', '#74CDD2'], 'rgba(14,116,144,0.38)', 7, 0.08);
      // Light sand speckles
      ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
      for (let i = 0; i < 120; i++) {
        ctx.fillRect(rnd() * 512, rnd() * 512, 3, 3);
      }
      break;
    }
    case 'campfire': {
      // Warm cozy pine timber (bright enough for crisp bug readability!)
      drawPlanks(['#9E6B43', '#92603A', '#AA764C', '#8B5A36'], 'rgba(42,22,10,0.6)', 6, 0.14);
      break;
    }
    case 'matcha': {
      // Light hinoki bamboo woven mat
      drawPlanks(['#E9D8A6', '#E3D09B', '#EFE0B2', '#DEC991'], 'rgba(141,110,76,0.28)', 16, 0.05);
      // Decorative woven string columns
      ctx.fillStyle = 'rgba(92,128,72,0.38)';
      ctx.fillRect(96, 0, 6, 512);
      ctx.fillRect(410, 0, 6, 512);
      break;
    }
    case 'rooftop': {
      // Chic warm terrazzo stone
      ctx.fillStyle = '#F3E6E2';
      ctx.fillRect(0, 0, 512, 512);
      const chips = ['#E07A5F', '#F2CC8F', '#81B29A', '#B5838D', '#CDB4DB', '#FFFFFF'];
      for (let i = 0; i < 180; i++) {
        ctx.save();
        ctx.translate(rnd() * 512, rnd() * 512);
        ctx.rotate(rnd() * Math.PI * 2);
        ctx.fillStyle = chips[Math.floor(rnd() * chips.length)];
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        const r = 4 + rnd() * 9;
        ctx.moveTo(-r, -r * 0.4);
        ctx.lineTo(r * 0.8, -r * 0.7);
        ctx.lineTo(r, r * 0.6);
        ctx.lineTo(-r * 0.5, r * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'wedding': {
      // Ivory silk damask with delicate golden diamond lattice
      ctx.fillStyle = '#FFFBF2';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
      ctx.lineWidth = 2.5;
      const s = 64;
      for (let y = -s; y < 512 + s; y += s) {
        for (let x = -s; x < 512 + s; x += s) {
          ctx.beginPath();
          ctx.moveTo(x, y - s / 2);
          ctx.lineTo(x + s / 2, y);
          ctx.lineTo(x, y + s / 2);
          ctx.lineTo(x - s / 2, y);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = 'rgba(212, 175, 55, 0.22)';
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (theme === 'picnic') tex.repeat.set(2.8, 2.0);
  else if (theme === 'wedding' || theme === 'rooftop' || theme === 'birthday') tex.repeat.set(2.2, 1.5);
  else tex.repeat.set(1.8, 1.3);
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture(theme: ThemeId, baseHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rnd = seededRand(theme.length * 97 + theme.charCodeAt(0));
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (theme === 'kitchen' || theme === 'bakery' || theme === 'wedding') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.strokeStyle = 'rgba(43,24,16,0.06)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 128, 128);
    ctx.strokeRect(128, 128, 128, 128);
  } else if (theme === 'picnic' || theme === 'bbq' || theme === 'campfire') {
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(rnd() * 256, rnd() * 256, 4, 10);
    }
  } else if (theme === 'beach') {
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(180,120,40,0.12)';
      ctx.beginPath();
      ctx.arc(rnd() * 256, rnd() * 256, 1.5 + rnd() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

export function createShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  g.addColorStop(0, 'rgba(30, 15, 10, 0.5)');
  g.addColorStop(0.6, 'rgba(30, 15, 10, 0.22)');
  g.addColorStop(1, 'rgba(30, 15, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createSplatTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(64, 64, 30, 0, Math.PI * 2);
  ctx.fill();
  const drops = [
    [32, 48, 11],
    [96, 52, 12],
    [52, 28, 9],
    [82, 92, 11],
    [38, 88, 9],
    [104, 78, 6],
    [22, 68, 6],
    [74, 22, 6],
    [62, 104, 7],
  ];
  for (const [x, y, r] of drops) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createPadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(255, 250, 238, 0.42)';
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(43, 24, 16, 0.55)';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 9]);
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cute subtle plus sign
  ctx.strokeStyle = 'rgba(43, 24, 16, 0.45)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 48);
  ctx.lineTo(64, 80);
  ctx.moveTo(48, 64);
  ctx.lineTo(80, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dynamic, ultra-expressive cartoon face texture for living cakes & treats!
 */
export class CakeFacePainter {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private lastKey = '';
  private readonly darkSurface: boolean;

  constructor(darkSurface = false) {
    const [c, ctx] = makeCanvas(256, 160);
    this.canvas = c;
    this.ctx = ctx;
    this.darkSurface = darkSurface;
    this.texture = new THREE.CanvasTexture(c);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.draw('happy', 0, 0, false, 0);
  }

  public draw(mood: TreatMood, lookX: number, lookY: number, blink: boolean, phase: number) {
    const qx = Math.round(lookX * 10) / 10;
    const qy = Math.round(lookY * 10) / 10;
    const qp = mood === 'panic' || mood === 'crying' ? Math.floor(phase * 10) % 4 : 0;
    const key = `${mood}|${qx}|${qy}|${blink ? 1 : 0}|${qp}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, 256, 160);

    const ink = '#24120B';
    const lx = 78;
    const rx = 178;
    const ey = 74;

    // Subtle soft radial warm glow on dark chocolate cakes (no hard edge!)
    if (this.darkSurface) {
      const g = ctx.createRadialGradient(128, 84, 18, 128, 84, 108);
      g.addColorStop(0, 'rgba(255, 243, 224, 0.26)');
      g.addColorStop(1, 'rgba(255, 243, 224, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 160);
    }

    // Rosy cheeks
    if (mood !== 'ko') {
      ctx.fillStyle = mood === 'panic' || mood === 'crying' ? 'rgba(255, 105, 135, 0.42)' : 'rgba(255, 92, 138, 0.58)';
      ctx.beginPath();
      ctx.ellipse(lx - 34, ey + 28, 17, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + 34, ey + 28, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper for big glossy cartoon eye
    const drawOpenEye = (cx: number, cy: number, r: number, pupilR: number, jitter = 0) => {
      const jx = jitter ? (qp % 2 === 0 ? -jitter : jitter) : 0;
      const jy = jitter ? (qp < 2 ? -jitter : jitter) : 0;
      // White sclera
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupil
      const maxShift = Math.max(2, r - pupilR - 4);
      const px = cx + qx * maxShift + jx;
      const py = cy + qy * maxShift + jy;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(px, py, pupilR, 0, Math.PI * 2);
      ctx.fill();

      // Glossy sparkle highlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px - pupilR * 0.34, py - pupilR * 0.34, Math.max(2.5, pupilR * 0.34), 0, Math.PI * 2);
      ctx.fill();
      if (pupilR > 10) {
        ctx.beginPath();
        ctx.arc(px + pupilR * 0.3, py + pupilR * 0.28, pupilR * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const strokeCurve = (color = ink, width = 8) => {
      ctx.strokeStyle = this.darkSurface && color === ink ? '#FFF6E8' : color;
      ctx.lineWidth = this.darkSurface && color === ink ? width + 5 : width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      if (this.darkSurface && color === ink) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    };

    // EYES
    if (mood === 'ko') {
      // Funny X_X eyes
      for (const cx of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(cx - 18, ey - 16);
        ctx.lineTo(cx + 18, ey + 16);
        ctx.moveTo(cx + 18, ey - 16);
        ctx.lineTo(cx - 18, ey + 16);
        strokeCurve(ink, 9);
      }
    } else if (mood === 'cheer') {
      // Happy ^ ^ crescent eyes
      for (const cx of [lx, rx]) {
        ctx.beginPath();
        ctx.arc(cx, ey + 8, 22, Math.PI * 1.12, Math.PI * 1.88);
        strokeCurve(ink, 9);
      }
    } else if (mood === 'ouch') {
      // Wincing > < eyes
      ctx.beginPath();
      ctx.moveTo(lx - 18, ey - 15);
      ctx.lineTo(lx + 16, ey);
      ctx.lineTo(lx - 18, ey + 15);
      strokeCurve(ink, 9);
      ctx.beginPath();
      ctx.moveTo(rx + 18, ey - 15);
      ctx.lineTo(rx - 16, ey);
      ctx.lineTo(rx + 18, ey + 15);
      strokeCurve(ink, 9);
    } else if (blink && (mood === 'happy' || mood === 'nervous' || mood === 'worried')) {
      for (const cx of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(cx - 22, ey + 2);
        ctx.quadraticCurveTo(cx, ey + 10, cx + 22, ey + 2);
        strokeCurve(ink, 8);
      }
    } else if (mood === 'happy') {
      drawOpenEye(lx, ey, 28, 17);
      drawOpenEye(rx, ey, 28, 17);
    } else if (mood === 'nervous') {
      drawOpenEye(lx, ey, 30, 13);
      drawOpenEye(rx, ey, 30, 13);
    } else if (mood === 'worried') {
      drawOpenEye(lx, ey + 2, 29, 14);
      drawOpenEye(rx, ey + 2, 29, 14);
    } else if (mood === 'panic') {
      drawOpenEye(lx, ey, 33, 9, 2.2);
      drawOpenEye(rx, ey, 33, 9, 2.2);
    } else if (mood === 'crying') {
      // Streaming anime tears behind/below trembling eyes
      ctx.fillStyle = '#38BDF8';
      const wave = (qp % 2) * 4;
      ctx.beginPath();
      ctx.roundRect(lx - 20 - wave, ey + 12, 24, 62, 10);
      ctx.roundRect(rx - 4 + wave, ey + 12, 24, 62, 10);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(lx - 13 - wave, ey + 18, 6, 48);
      ctx.fillRect(rx + 3 + wave, ey + 18, 6, 48);

      drawOpenEye(lx, ey, 31, 15, 2.5);
      drawOpenEye(rx, ey, 31, 15, 2.5);
    }

    // EYEBROWS
    if (mood === 'worried' || mood === 'crying' || mood === 'nervous') {
      const lift = mood === 'crying' ? 14 : 9;
      ctx.beginPath();
      ctx.moveTo(lx - 22, ey - 32 + lift * 0.6);
      ctx.lineTo(lx + 18, ey - 36 - lift * 0.6);
      strokeCurve(ink, 7);
      ctx.beginPath();
      ctx.moveTo(rx + 22, ey - 32 + lift * 0.6);
      ctx.lineTo(rx - 18, ey - 36 - lift * 0.6);
      strokeCurve(ink, 7);
    } else if (mood === 'panic') {
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 38);
      ctx.lineTo(lx + 16, ey - 48);
      strokeCurve(ink, 7);
      ctx.beginPath();
      ctx.moveTo(rx + 24, ey - 38);
      ctx.lineTo(rx - 16, ey - 48);
      strokeCurve(ink, 7);
    }

    // MOUTH
    const my = 114;
    if (mood === 'happy') {
      ctx.fillStyle = '#FF5D8F';
      ctx.beginPath();
      ctx.arc(128, my - 6, 19, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      strokeCurve(ink, 6.5);
    } else if (mood === 'cheer') {
      ctx.fillStyle = '#FF4D6D';
      ctx.beginPath();
      ctx.arc(128, my - 8, 25, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      strokeCurve(ink, 7);
      ctx.fillStyle = '#FFB3C6';
      ctx.beginPath();
      ctx.ellipse(128, my + 8, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'nervous') {
      ctx.beginPath();
      ctx.moveTo(106, my + 2);
      ctx.quadraticCurveTo(117, my - 7, 128, my + 2);
      ctx.quadraticCurveTo(139, my + 10, 150, my + 2);
      strokeCurve(ink, 6.5);
    } else if (mood === 'worried') {
      ctx.beginPath();
      ctx.arc(128, my + 18, 18, Math.PI * 1.15, Math.PI * 1.85);
      strokeCurve(ink, 7);
    } else if (mood === 'panic') {
      // Hilarious screaming 'O' mouth
      ctx.fillStyle = '#9D174D';
      ctx.beginPath();
      ctx.ellipse(128, my + 4, 18, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      strokeCurve(ink, 7);
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(128, my + 14, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'crying') {
      // Wailing open D: mouth
      ctx.fillStyle = '#9D174D';
      ctx.beginPath();
      ctx.moveTo(102, my + 18);
      ctx.quadraticCurveTo(128, my - 18, 154, my + 18);
      ctx.quadraticCurveTo(128, my + 26, 102, my + 18);
      ctx.fill();
      strokeCurve(ink, 7);
    } else if (mood === 'ouch') {
      ctx.fillStyle = '#BE123C';
      ctx.beginPath();
      ctx.ellipse(128, my + 4, 14, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      strokeCurve(ink, 6.5);
    } else if (mood === 'ko') {
      ctx.beginPath();
      ctx.moveTo(106, my + 8);
      ctx.lineTo(150, my + 8);
      strokeCurve(ink, 7);
      // Cute silly tongue sticking out
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(140, my + 12, 8, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Little blue sweat drop on nervous/worried/panic
    if (mood === 'nervous' || mood === 'worried' || mood === 'panic') {
      const sx = 224;
      const sy = 38 + (mood === 'panic' ? (qp % 2) * 5 : 0);
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 16);
      ctx.quadraticCurveTo(sx + 13, sy + 2, sx, sy + 12);
      ctx.quadraticCurveTo(sx - 13, sy + 2, sx, sy - 16);
      ctx.fill();
      ctx.stroke();
    }

    this.texture.needsUpdate = true;
  }

  public dispose() {
    this.texture.dispose();
  }
}

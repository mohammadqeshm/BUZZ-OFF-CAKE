import { ThemeId } from './types';

type Ctx = CanvasRenderingContext2D;
type Rnd = () => number;
type Planks = (colors: string[], seam: string, count: number, grainAlpha: number) => void;

/** Table-top textures (512×512) for stages 16-25. Returns true when handled. */
export function drawExtraTable(theme: ThemeId, ctx: Ctx, rnd: Rnd, drawPlanks: Planks): boolean {
  switch (theme) {
    case 'icecream': {
      // Retro diner gingham in strawberry & mint with sprinkles
      ctx.fillStyle = '#FFF4F8';
      ctx.fillRect(0, 0, 512, 512);
      const cs = 64;
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = 'rgba(249,168,212,0.55)';
            ctx.fillRect(x * cs, y * cs, cs, cs);
          } else if (x % 2 === 0) {
            ctx.fillStyle = 'rgba(153,246,228,0.45)';
            ctx.fillRect(x * cs, y * cs, cs, cs);
          }
        }
      }
      const sp = ['#EC4899', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
      for (let i = 0; i < 70; i++) {
        ctx.save();
        ctx.translate(rnd() * 512, rnd() * 512);
        ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = sp[i % sp.length];
        ctx.fillRect(-7, -2, 14, 4);
        ctx.restore();
      }
      return true;
    }
    case 'pirate': {
      drawPlanks(['#9A6B3E', '#8B5E34', '#A87444', '#865A30'], 'rgba(40,20,8,0.55)', 7, 0.16);
      ctx.fillStyle = 'rgba(30,18,8,0.6)';
      for (let i = 0; i < 7; i++) {
        const y = i * (512 / 7) + 10;
        for (const x of [24, 488]) {
          ctx.beginPath();
          ctx.arc(x, y + 14, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // faded treasure-map X
      ctx.strokeStyle = 'rgba(185,28,28,0.5)';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(370, 130);
      ctx.lineTo(450, 210);
      ctx.moveTo(450, 130);
      ctx.lineTo(370, 210);
      ctx.stroke();
      ctx.setLineDash([10, 14]);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(40, 420);
      ctx.bezierCurveTo(140, 300, 240, 420, 360, 240);
      ctx.stroke();
      ctx.setLineDash([]);
      return true;
    }
    case 'jungle': {
      // Woven bamboo mat with leaf prints
      const w = 64;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#C9D86A' : '#B8CC52';
        ctx.fillRect(i * w, 0, w, 512);
        ctx.fillStyle = 'rgba(70,90,20,0.45)';
        ctx.fillRect(i * w, 0, 3, 512);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(i * w + 6, 0, 5, 512);
        for (let n = 0; n < 4; n++) {
          ctx.fillStyle = 'rgba(70,90,20,0.55)';
          ctx.fillRect(i * w, 70 + n * 128 + (i % 2) * 40, w, 6);
        }
      }
      ctx.fillStyle = 'rgba(21,128,61,0.35)';
      for (let i = 0; i < 9; i++) {
        ctx.save();
        ctx.translate(rnd() * 512, rnd() * 512);
        ctx.rotate(rnd() * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return true;
    }
    case 'desert': {
      // Persian-style rug in terracotta & gold
      ctx.fillStyle = '#B4412A';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, 484, 484);
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 6;
      ctx.strokeRect(34, 34, 444, 444);
      const d = 85;
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 5; x++) {
          const cx = 85 + x * d;
          const cy = 85 + y * d;
          ctx.fillStyle = (x + y) % 2 ? '#FBBF24' : '#F8E3A1';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 32);
          ctx.lineTo(cx + 32, cy);
          ctx.lineTo(cx, cy + 32);
          ctx.lineTo(cx - 32, cy);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1E3A8A';
          ctx.beginPath();
          ctx.arc(cx, cy, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return true;
    }
    case 'medieval': {
      drawPlanks(['#6B4423', '#5E3A1D', '#74492A', '#5A361A'], 'rgba(20,10,4,0.6)', 6, 0.18);
      // Royal runner
      ctx.fillStyle = 'rgba(153,27,27,0.92)';
      ctx.fillRect(0, 150, 512, 212);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, 150, 512, 8);
      ctx.fillRect(0, 354, 512, 8);
      for (let x = 32; x < 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 224);
        ctx.lineTo(x + 20, 256);
        ctx.lineTo(x, 288);
        ctx.lineTo(x - 20, 256);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7F1D1D';
        ctx.beginPath();
        ctx.arc(x, 256, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
      }
      return true;
    }
    case 'autumn': {
      // Cozy flannel plaid with fallen leaves
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = 'rgba(127,29,29,0.55)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(i * 128 + 20, 0, 52, 512);
        ctx.fillRect(0, i * 128 + 20, 512, 52);
      }
      ctx.fillStyle = 'rgba(41,24,10,0.5)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(i * 128 + 94, 0, 8, 512);
        ctx.fillRect(0, i * 128 + 94, 512, 8);
      }
      const lc = ['#DC2626', '#EA580C', '#CA8A04', '#92400E'];
      for (let i = 0; i < 14; i++) {
        ctx.save();
        ctx.translate(rnd() * 512, rnd() * 512);
        ctx.rotate(rnd() * Math.PI * 2);
        ctx.fillStyle = lc[i % 4];
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(12, -2, 0, 16);
        ctx.quadraticCurveTo(-12, -2, 0, -14);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return true;
    }
    case 'reef': {
      // Turquoise tiles lit by wavy caustics
      ctx.fillStyle = '#5EC9D6';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(12,74,110,0.25)';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 4;
      for (let k = 0; k < 9; k++) {
        ctx.beginPath();
        const y0 = k * 60 + rnd() * 20;
        ctx.moveTo(0, y0);
        for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y0 + Math.sin(x * 0.03 + k) * 14);
        ctx.stroke();
      }
      const sh = ['#FDA4AF', '#FDE68A', '#FFFFFF'];
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = sh[i % 3];
        ctx.beginPath();
        ctx.arc(rnd() * 512, rnd() * 512, 5 + rnd() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'arcade': {
      ctx.fillStyle = '#1A103D';
      ctx.fillRect(0, 0, 512, 512);
      ctx.lineWidth = 3;
      for (let i = 0; i <= 512; i += 64) {
        ctx.strokeStyle = i % 128 === 0 ? 'rgba(34,211,238,0.85)' : 'rgba(217,70,239,0.7)';
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      const pc = ['#22D3EE', '#F472B6', '#FACC15', '#4ADE80'];
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = pc[i % 4];
        const px = Math.floor(rnd() * 16) * 32 + 12;
        const py = Math.floor(rnd() * 16) * 32 + 12;
        ctx.fillRect(px, py, 10, 10);
      }
      return true;
    }
    case 'volcano': {
      ctx.fillStyle = '#2B2523';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(${60 + rnd() * 30},${52 + rnd() * 20},${48 + rnd() * 20},0.55)`;
        ctx.beginPath();
        ctx.arc(rnd() * 512, rnd() * 512, 20 + rnd() * 40, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'round';
      for (let k = 0; k < 7; k++) {
        let x = rnd() * 512;
        let y = rnd() * 512;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 8; s++) {
          x += (rnd() - 0.5) * 80;
          y += (rnd() - 0.3) * 70;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(249,115,22,0.35)';
        ctx.lineWidth = 12;
        ctx.stroke();
        ctx.strokeStyle = '#FDBA74';
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      return true;
    }
    case 'cloud': {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#E6F3FF');
      g.addColorStop(1, '#FFE9F6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) {
        const cx = rnd() * 512;
        const cy = rnd() * 512;
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        for (let b = 0; b < 4; b++) {
          ctx.beginPath();
          ctx.arc(cx + b * 22 - 33, cy + (b % 2) * -8, 18 + (b % 2) * 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(250,204,21,0.8)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 492, 492);
      ctx.fillStyle = '#FDE68A';
      for (let i = 0; i < 14; i++) {
        const sx = rnd() * 512;
        const sy = rnd() * 512;
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const r = p % 2 ? 3 : 9;
          const a = (p / 8) * Math.PI * 2;
          ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
      return true;
    }
    default:
      return false;
  }
}

/** Ground textures (256×256) for stages 16-25. Returns true when handled. */
export function drawExtraFloor(theme: ThemeId, ctx: Ctx, rnd: Rnd): boolean {
  switch (theme) {
    case 'icecream': {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillRect(128, 128, 128, 128);
      ctx.fillStyle = 'rgba(244,114,182,0.18)';
      ctx.fillRect(128, 0, 128, 128);
      ctx.fillRect(0, 128, 128, 128);
      return true;
    }
    case 'pirate': {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        const y0 = k * 44 + 10;
        ctx.moveTo(0, y0);
        for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y0 + Math.sin(x * 0.07 + k) * 6);
        ctx.stroke();
      }
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(150,100,40,0.14)' : 'rgba(255,255,255,0.2)';
        ctx.fillRect(rnd() * 256, rnd() * 256, 2, 2);
      }
      return true;
    }
    case 'jungle': {
      for (let i = 0; i < 150; i++) {
        ctx.strokeStyle = i % 3 ? 'rgba(34,120,40,0.4)' : 'rgba(190,230,90,0.4)';
        ctx.lineWidth = 2;
        const x = rnd() * 256;
        const y = rnd() * 256;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 8, y - 6 - rnd() * 8);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(253,224,71,0.7)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 256, rnd() * 256, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'desert': {
      ctx.strokeStyle = 'rgba(150,100,40,0.2)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 7; k++) {
        ctx.beginPath();
        const y0 = k * 38 + 10;
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(70, y0 - 18, 150, y0 + 18, 256, y0);
        ctx.stroke();
      }
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(rnd() * 256, rnd() * 256, 2, 2);
      }
      return true;
    }
    case 'medieval': {
      ctx.strokeStyle = 'rgba(30,25,20,0.35)';
      ctx.lineWidth = 3;
      const rows = [0, 64, 128, 192];
      rows.forEach((y, ri) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
        const off = ri % 2 ? 32 : 0;
        for (let x = off; x < 256 + 64; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 64);
          ctx.stroke();
        }
      });
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(rnd() * 256, rnd() * 256, 6, 3);
      }
      return true;
    }
    case 'autumn': {
      for (let i = 0; i < 170; i++) {
        ctx.strokeStyle = i % 2 ? 'rgba(250,204,21,0.45)' : 'rgba(120,70,20,0.35)';
        ctx.lineWidth = 2;
        const x = rnd() * 256;
        const y = rnd() * 256;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 10 + rnd() * 8, y + (rnd() - 0.5) * 6);
        ctx.stroke();
      }
      const lc = ['#DC2626', '#EA580C', '#CA8A04'];
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = lc[i % 3];
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.ellipse(rnd() * 256, rnd() * 256, 6, 3, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return true;
    }
    case 'reef': {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 7; k++) {
        ctx.beginPath();
        const y0 = k * 38 + 6;
        ctx.moveTo(0, y0);
        for (let x = 0; x <= 256; x += 12) ctx.lineTo(x, y0 + Math.sin(x * 0.09 + k * 2) * 5);
        ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(rnd() * 256, rnd() * 256, 2 + rnd() * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      return true;
    }
    case 'arcade': {
      ctx.strokeStyle = 'rgba(34,211,238,0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
      const pc = ['#F472B6', '#22D3EE', '#FACC15'];
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = pc[i % 3];
        ctx.globalAlpha = 0.6;
        ctx.fillRect(Math.floor(rnd() * 16) * 16 + 4, Math.floor(rnd() * 16) * 16 + 4, 6, 6);
      }
      ctx.globalAlpha = 1;
      return true;
    }
    case 'volcano': {
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = 'rgba(15,10,8,0.3)';
        ctx.beginPath();
        ctx.arc(rnd() * 256, rnd() * 256, 6 + rnd() * 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        let x = rnd() * 256;
        let y = rnd() * 256;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 5; s++) {
          x += (rnd() - 0.5) * 50;
          y += (rnd() - 0.3) * 40;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(249,115,22,0.8)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      return true;
    }
    case 'cloud': {
      for (let i = 0; i < 18; i++) {
        const cx = rnd() * 256;
        const cy = rnd() * 256;
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        for (let b = 0; b < 3; b++) {
          ctx.beginPath();
          ctx.arc(cx + b * 14 - 14, cy + (b % 2) * -4, 12 + (b % 2) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = 'rgba(180,200,240,0.2)';
        ctx.beginPath();
        ctx.ellipse(rnd() * 256, rnd() * 256, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    default:
      return false;
  }
}

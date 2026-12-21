import { ThemeId } from './types';

type Ctx = CanvasRenderingContext2D;
type Rnd = () => number;
type Planks = (colors: string[], seam: string, count: number, grainAlpha: number) => void;

const hex = (ctx: Ctx, cx: number, cy: number, r: number) => {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
};

/** Table-top textures (512×512) for stages 26-30. Returns true when handled. */
export function drawNewTable(theme: ThemeId, ctx: Ctx, rnd: Rnd, drawPlanks: Planks): boolean {
  switch (theme) {
    case 'fairy': {
      // Mossy stump-wood with clover patches, tiny blossoms & glowing pollen
      drawPlanks(['#8A5A33', '#7A4D2B', '#946238', '#6F4626'], 'rgba(30,15,5,0.5)', 6, 0.14);
      for (let i = 0; i < 16; i++) {
        const x = rnd() * 512;
        const y = rnd() * 512;
        ctx.fillStyle = i % 2 ? 'rgba(101,163,13,0.55)' : 'rgba(74,222,128,0.4)';
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          ctx.arc(x + (rnd() - 0.5) * 44, y + (rnd() - 0.5) * 22, 8 + rnd() * 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const pet = ['#F9A8D4', '#FFFFFF', '#C4B5FD', '#FDE68A'];
      for (let i = 0; i < 30; i++) {
        const x = rnd() * 512;
        const y = rnd() * 512;
        ctx.fillStyle = pet[i % 4];
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(253,230,138,0.8)';
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 512, rnd() * 512, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'toyshop': {
      // Alphabet play-mat tiles
      const cols = ['#FCA5A5', '#FDE68A', '#93C5FD', '#86EFAC'];
      const cs = 128;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = cols[(x + y * 2) % 4];
          ctx.fillRect(x * cs, y * cs, cs, cs);
          ctx.strokeStyle = 'rgba(43,24,16,0.35)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x * cs + 3, y * cs + 3, cs - 6, cs - 6);
          ctx.font = 'bold 74px "Fredoka", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 7;
          ctx.strokeStyle = 'rgba(43,24,16,0.4)';
          const ch = String.fromCharCode(65 + ((x + y * 4 + 3) % 26));
          ctx.strokeText(ch, x * cs + cs / 2, y * cs + cs / 2 + 4);
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.fillText(ch, x * cs + cs / 2, y * cs + cs / 2 + 4);
        }
      }
      return true;
    }
    case 'lantern': {
      // Red lacquer with golden wave (seigaiha) pattern
      ctx.fillStyle = '#7F1D1D';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(250,204,21,0.55)';
      ctx.lineWidth = 2.2;
      const R = 32;
      for (let row = 0; row < 18; row++) {
        for (let col = -1; col < 9; col++) {
          const cx = col * R * 2 + (row % 2 ? R : 0);
          const cy = row * R * 0.5 + R;
          for (let k = 3; k >= 1; k--) {
            ctx.beginPath();
            ctx.arc(cx, cy, (R * k) / 3, Math.PI, 0);
            ctx.stroke();
          }
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let i = 0; i < 6; i++) ctx.fillRect(0, i * 86, 512, 3);
      ctx.fillStyle = 'rgba(253,224,71,0.7)';
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 512, rnd() * 512, 2 + rnd() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'crystal': {
      // Dark slate slab with glowing mineral veins
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 700; i++) {
        ctx.fillStyle = `rgba(${100 + rnd() * 60},${116 + rnd() * 60},${139 + rnd() * 60},0.12)`;
        ctx.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 2 + rnd() * 5);
      }
      for (let v = 0; v < 7; v++) {
        let x = rnd() * 512;
        let y = rnd() * 512;
        ctx.strokeStyle = v % 2 ? 'rgba(103,232,249,0.6)' : 'rgba(192,132,252,0.55)';
        ctx.lineWidth = 2 + rnd() * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
          x += (rnd() - 0.3) * 90;
          y += (rnd() - 0.5) * 90;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      const gem = ['#67E8F9', '#C4B5FD', '#F0ABFC', '#5EEAD4'];
      for (let i = 0; i < 22; i++) {
        const x = rnd() * 512;
        const y = rnd() * 512;
        const s = 5 + rnd() * 9;
        ctx.fillStyle = gem[i % 4];
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(x, y - s * 1.4);
        ctx.lineTo(x + s, y);
        ctx.lineTo(x, y + s * 0.8);
        ctx.lineTo(x - s, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return true;
    }
    case 'hive': {
      // Golden honeycomb
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 0, 512, 512);
      const r = 44;
      const w = Math.sqrt(3) * r;
      const fills = ['#FBBF24', '#FCD34D', '#F59E0B', '#FDE68A'];
      for (let row = -1; row < 9; row++) {
        for (let col = -1; col < 8; col++) {
          const cx = col * w + (row % 2 ? w / 2 : 0);
          const cy = row * r * 1.5;
          hex(ctx, cx, cy, r - 2);
          ctx.fillStyle = fills[Math.floor(rnd() * 4)];
          ctx.fill();
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 4;
          ctx.stroke();
          hex(ctx, cx - 5, cy - 6, r - 18);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fill();
        }
      }
      return true;
    }
    default:
      return false;
  }
}

/** Ground textures (256×256, base colour already filled) for stages 26-30. */
export function drawNewFloor(theme: ThemeId, ctx: Ctx, rnd: Rnd): boolean {
  switch (theme) {
    case 'fairy': {
      for (let i = 0; i < 160; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        ctx.strokeStyle = i % 3 ? 'rgba(134,239,172,0.35)' : 'rgba(21,128,61,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 8, y - 8 - rnd() * 8);
        ctx.stroke();
      }
      const pet = ['#F9A8D4', '#FFFFFF', '#C4B5FD', '#FDE68A'];
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = pet[i % 4];
        ctx.beginPath();
        ctx.arc(rnd() * 256, rnd() * 256, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'toyshop': {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillRect(128, 128, 128, 128);
      ctx.fillStyle = 'rgba(250,204,21,0.5)';
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 256, rnd() * 256, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'lantern': {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 64) {
        for (let x = 0; x < 256; x += 64) {
          ctx.strokeRect(x + (y % 128 ? 32 : 0) - 32, y, 64, 64);
        }
      }
      ctx.fillStyle = 'rgba(251,113,133,0.1)';
      for (let i = 0; i < 6; i++) ctx.fillRect(rnd() * 256, rnd() * 256, 40, 40);
      return true;
    }
    case 'crystal': {
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = `rgba(${90 + rnd() * 80},${110 + rnd() * 80},${140 + rnd() * 80},0.14)`;
        ctx.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 6, 3 + rnd() * 6);
      }
      ctx.fillStyle = 'rgba(103,232,249,0.8)';
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 256, rnd() * 256, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'hive': {
      ctx.strokeStyle = 'rgba(120,53,15,0.45)';
      ctx.lineWidth = 3;
      const r = 28;
      const w = Math.sqrt(3) * r;
      for (let row = -1; row < 7; row++) {
        for (let col = -1; col < 6; col++) {
          hex(ctx, col * w + (row % 2 ? w / 2 : 0), row * r * 1.5, r - 2);
          ctx.stroke();
        }
      }
      return true;
    }
    default:
      return false;
  }
}

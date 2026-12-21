import * as THREE from 'three';
import { BugKind } from './types';
import { CreatureCtx, CreatureResult, headAnchor, makeKit, V3 } from './creatureKit';

/** Signature creatures for stages 14-25 (each one a completely different body plan). */
export function buildCreaturesB(kind: BugKind, ctx: CreatureCtx): CreatureResult | null {
  const k = makeKit(ctx);
  const { ball, cone, box, tor, grp, limb, glow, ghost, eyeBall } = k;
  const { reg, mat, addEyes, addWings, addLegs } = ctx;
  const body = ctx.body;

  switch (kind) {
    // ───────────────────────── 14. ALIEN SAUCER-BUG ─────────────────────────
    case 'alien': {
      const skin = reg('#84CC16', 0.2, 0.1);
      ball(0.34, skin, [0, 0.52, 0.04], [1, 0.9, 1.08]);
      // metallic saucer ring with blinking lights
      tor(0.4, 0.07, mat('#94A3B8', 0.25, 0.7), [0, 0.34, 0.04], [Math.PI / 2, 0, 0]);
      const lights: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        lights.push(ball(0.04, glow(i % 2 ? '#F472B6' : '#22D3EE', 1.3), [Math.cos(a) * 0.4, 0.34, 0.04 + Math.sin(a) * 0.4], [1, 1, 1], body, false));
      }
      // three big black eyes
      const eyeM = mat('#0F172A', 0.1, 0.4);
      ball(0.1, eyeM, [0, 0.58, 0.34], [1.1, 1.2, 0.6]);
      for (const s of [-1, 1]) {
        ball(0.075, eyeM, [s * 0.18, 0.54, 0.3], [1, 1.2, 0.6]);
        ball(0.022, mat('#FFFFFF', 0.1), [s * 0.2, 0.58, 0.34]);
        limb(0.014, [s * 0.1, 0.8, 0.0], [s * 0.2, 1.02, 0.1], mat('#65A30D', 0.4));
        ball(0.045, glow('#F472B6', 1.4), [s * 0.2, 1.04, 0.1]);
      }
      ball(0.022, mat('#FFFFFF', 0.1), [0.03, 0.62, 0.38]);
      // dangling tentacles
      const tents: THREE.Group[] = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const g = grp([Math.cos(a) * 0.15, 0.3, 0.04 + Math.sin(a) * 0.15]);
        limb(0.04, [0, 0, 0], [0, -0.16, 0.02], skin, g);
        limb(0.03, [0, -0.16, 0.02], [0, -0.3, -0.02], skin, g);
        ball(0.04, glow('#A3E635', 0.9), [0, -0.31, -0.02], [1, 1, 1], g);
        tents.push(g);
      }
      return {
        ...headAnchor(0.6, 0.12),
        anim: (t) => {
          tents.forEach((g, i) => {
            g.rotation.x = Math.sin(t * 5 + i * 1.3) * 0.35;
            g.rotation.z = Math.cos(t * 4 + i) * 0.3;
          });
          lights.forEach((l, i) => {
            (l.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + (Math.sin(t * 8 + i * 0.8) > 0 ? 1.4 : 0);
          });
        },
      };
    }

    // ───────────────────────── 15. GUMMY CATERPILLAR ─────────────────────────
    case 'caterpillar': {
      const cols = ['#F472B6', '#FB923C', '#FACC15', '#4ADE80', '#38BDF8', '#A78BFA'];
      const segs: THREE.Group[] = [];
      cols.forEach((c, i) => {
        const g = grp([0, 0.22, -0.62 + i * 0.2]);
        ball(0.2 - (i === 0 ? 0.03 : 0), reg(c, 0.12, 0.1), [0, 0, 0], [1.05, 1, 1.05], g);
        ball(0.04, mat('#FFFFFF', 0.2), [-0.1, 0.12, 0.08], [1, 1, 1], g, false);
        for (const s of [-1, 1]) ball(0.07, mat(c, 0.3), [s * 0.14, -0.14, 0], [1, 0.8, 1], g);
        segs.push(g);
      });
      const head = grp([0, 0.26, 0.62]);
      ball(0.23, reg('#F43F5E', 0.12, 0.1), [0, 0, 0], [1.05, 1, 1], head);
      body.add(head);
      for (const s of [-1, 1]) {
        eyeBall(0.095, [s * 0.1, 0.07, 0.17], head);
        limb(0.014, [s * 0.07, 0.18, 0.05], [s * 0.15, 0.36, 0.1], mat('#BE123C', 0.4), head);
        ball(0.045, glow('#FDE047', 0.8), [s * 0.15, 0.37, 0.1], [1, 1, 1], head);
      }
      box(0.14, 0.03, 0.03, mat('#881337', 0.5), [0, -0.08, 0.22], [0, 0, 0], head);
      return {
        ...headAnchor(0.26, 0.62),
        anim: (t) => {
          segs.forEach((g, i) => {
            const w = Math.sin(t * 8 - i * 0.9);
            g.position.y = 0.22 + Math.max(0, w) * 0.1;
            g.scale.y = 1 + w * 0.06;
          });
          head.position.y = 0.26 + Math.max(0, Math.sin(t * 8 - 6 * 0.9)) * 0.08;
        },
      };
    }

    // ───────────────────────── 16. PILLBUG (ROLY-POLY) ─────────────────────────
    case 'pillbug': {
      const plates: THREE.Mesh[] = [];
      const N = 7;
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const prof = Math.sin(0.2 + t * (Math.PI - 0.4));
        const z = -0.5 + t * 0.88;
        const m = reg(i % 2 ? '#64748B' : '#7C8DA6', 0.25, 0.4);
        plates.push(ball(0.26 + prof * 0.1, m, [0, 0.1 + prof * 0.1, z], [1.15, 0.78 + prof * 0.2, 0.5]));
      }
      ball(0.15, reg('#475569', 0.3, 0.4), [0, 0.2, 0.5]);
      addEyes(0.58, 0.27, 0.08, 0.055, '#FFFFFF', '#0F172A');
      for (const s of [-1, 1]) limb(0.012, [s * 0.06, 0.25, 0.58], [s * 0.16, 0.3, 0.8], mat('#475569', 0.4));
      // tiny tail plate
      ball(0.1, reg('#475569', 0.3, 0.4), [0, 0.12, -0.58], [1, 0.6, 0.8]);
      addLegs(4, 0.3, 0.06, '#94A3B8', 0.2);
      return {
        ...headAnchor(0.22, 0.5),
        anim: (t) => {
          plates.forEach((p, i) => {
            p.rotation.x = Math.sin(t * 6 - i * 0.6) * 0.06;
          });
        },
      };
    }

    // ───────────────────────── 17. OCTOPUS ─────────────────────────
    case 'octopus': {
      const skin = reg('#A855F7', 0.25, 0.05);
      ball(0.36, skin, [0, 0.62, -0.02], [1, 1.1, 1.05]);
      for (const [x, y, z] of [[0.18, 0.88, -0.1], [-0.2, 0.84, -0.05], [0.0, 0.94, -0.18], [0.24, 0.72, -0.2]] as V3[]) {
        ball(0.05, mat('#F0ABFC', 0.3), [x, y, z], [1, 0.6, 1], body, false);
      }
      addEyes(0.28, 0.6, 0.15, 0.115, '#FFFFFF', '#111827');
      box(0.14, 0.025, 0.03, mat('#581C87', 0.5), [0, 0.42, 0.34]);
      // eight curly tentacles lying on the table
      const tents: { g: THREE.Group; i: number }[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const g = grp([Math.sin(a) * 0.2, 0.18, Math.cos(a) * 0.2], body, [0, a, 0]);
        for (let j = 0; j < 5; j++) {
          ball(0.11 - j * 0.017, j % 2 ? skin : reg('#C084FC', 0.25), [Math.sin(j * 0.5) * 0.07 * (i % 2 ? 1 : -1), 0.02 - j * 0.008, 0.1 + j * 0.13], [1, 0.8, 1], g);
        }
        ball(0.03, mat('#F0ABFC', 0.3), [0, 0.07, 0.4], [1, 0.6, 1], g, false);
        tents.push({ g, i });
      }
      return {
        ...headAnchor(0.82, 0.0),
        anim: (t) => {
          tents.forEach(({ g, i }) => {
            g.children.forEach((c, j) => {
              c.position.x = Math.sin(t * 6 - j * 0.9 + i) * 0.05 * (j + 1) * 0.5;
            });
          });
        },
      };
    }

    // ───────────────────────── 18. DRAGONFLY ─────────────────────────
    case 'dragonfly': {
      const teal = reg('#0EA5E9', 0.15, 0.55);
      const dk = reg('#0C4A6E', 0.2, 0.4);
      const abd: THREE.Mesh[] = [];
      for (let i = 0; i < 7; i++) {
        abd.push(ball(0.075 - i * 0.004, i % 2 ? dk : teal, [0, 0.34, -0.14 - i * 0.13], [1, 1, 1.5]));
      }
      cone(0.03, 0.1, dk, [0, 0.34, -1.1], [-Math.PI / 2, 0, 0]);
      ball(0.17, teal, [0, 0.36, 0.02], [1.1, 1, 1.25]);
      ball(0.14, reg('#0369A1', 0.2, 0.4), [0, 0.36, 0.26], [1, 0.9, 0.8]);
      for (const s of [-1, 1]) {
        ball(0.15, reg('#22C55E', 0.12, 0.2), [s * 0.14, 0.4, 0.32]);
        ball(0.05, mat('#FFFFFF', 0.2), [s * 0.17, 0.46, 0.42]);
      }
      // two pairs of long wings
      addWings(0.46, 0.08, 1.45, 0.38, '#BAE6FD', 0.62);
      const rear: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const pivot = grp([s * 0.12, 0.44, -0.08]);
        const w = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14), ghost('#E0F2FE', 0.55));
        w.rotation.x = -Math.PI / 2;
        w.scale.set(1.3, 0.42, 1);
        w.position.set(s * 0.52, 0, -0.04);
        pivot.add(w);
        rear.push(pivot);
      }
      addLegs(1, 0.13, 0.16, '#0C4A6E', 0.2);
      return {
        ...headAnchor(0.36, 0.26),
        anim: (t) => {
          rear.forEach((p, i) => {
            p.rotation.z = (i ? -1 : 1) * -Math.sin(t * 36) * 0.55;
          });
          abd.forEach((a, i) => {
            a.position.y = 0.34 + Math.sin(t * 5 - i * 0.6) * 0.02;
          });
        },
      };
    }

    // ───────────────────────── 19. COBRA ─────────────────────────
    case 'cobra': {
      const sand = reg('#CA8A04', 0.35);
      const belly = reg('#FDE68A', 0.4);
      const segs: THREE.Mesh[] = [];
      const N = 11;
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1); // 0 = tail … 1 = neck
        const z = -0.65 + t * 0.85;
        const y = 0.1 + Math.pow(t, 2.4) * 0.52;
        segs.push(ball(0.07 + t * 0.075, i % 3 === 0 ? belly : sand, [Math.sin(t * 6) * 0.08, y, z], [1, 1, 1.15]));
      }
      // flared hood
      const hood = ball(0.3, reg('#B45309', 0.35), [0, 0.7, 0.2], [1.05, 1.15, 0.32]);
      for (const s of [-1, 1]) ball(0.075, glow('#FDE047', 0.6), [s * 0.1, 0.74, 0.31], [1, 1, 0.3]);
      // head + tongue
      ball(0.12, reg('#CA8A04', 0.3), [0, 0.6, 0.38], [1.05, 0.85, 1.35]);
      addEyes(0.45, 0.65, 0.075, 0.05, '#FEF3C7', '#111827', true);
      const tongue = grp([0, 0.57, 0.52]);
      limb(0.01, [0, 0, 0], [0, 0, 0.14], mat('#EF4444', 0.4), tongue);
      limb(0.01, [0, 0, 0.14], [-0.04, 0, 0.22], mat('#EF4444', 0.4), tongue);
      limb(0.01, [0, 0, 0.14], [0.04, 0, 0.22], mat('#EF4444', 0.4), tongue);
      for (const s of [-1, 1]) cone(0.018, 0.08, mat('#FFFFFF', 0.3), [s * 0.04, 0.5, 0.47], [Math.PI, 0, 0]);
      return {
        ...headAnchor(0.6, 0.38),
        anim: (t) => {
          segs.forEach((s, i) => {
            const tt = i / (N - 1);
            s.position.x = Math.sin(t * 7 - i * 0.7) * (0.09 - tt * 0.05);
          });
          hood.scale.set(1.05 + Math.sin(t * 4) * 0.05, 1.15, 0.32);
          tongue.scale.z = 0.6 + Math.max(0, Math.sin(t * 9)) * 0.8;
        },
      };
    }

    // ───────────────────────── 20. RAT ─────────────────────────
    case 'rat': {
      const fur = reg('#78716C', 0.8);
      const pink = mat('#FDA4AF', 0.5);
      ball(0.27, fur, [0, 0.27, -0.12], [0.95, 0.88, 1.55]);
      ball(0.2, reg('#A8A29E', 0.8), [0, 0.2, -0.1], [0.8, 0.7, 1.4]);
      ball(0.2, fur, [0, 0.3, 0.34], [0.95, 0.95, 1.1]);
      cone(0.115, 0.3, fur, [0, 0.28, 0.58], [Math.PI / 2, 0, 0]);
      ball(0.045, mat('#FB7185', 0.3), [0, 0.28, 0.73]);
      for (const s of [-1, 1]) {
        ball(0.13, fur, [s * 0.17, 0.5, 0.26], [1, 1, 0.3]);
        ball(0.09, pink, [s * 0.17, 0.5, 0.29], [1, 1, 0.3]);
      }
      addEyes(0.45, 0.4, 0.1, 0.05, '#111827', '#111827');
      for (const s of [-1, 1]) cone(0.025, 0.055, mat('#FFFFFF', 0.3), [s * 0.025, 0.2, 0.7], [Math.PI, 0, 0]);
      for (const s of [-1, 1]) for (const dz of [-0.04, 0.05]) {
        limb(0.006, [s * 0.04, 0.26, 0.66], [s * 0.24, 0.26 + dz, 0.72], mat('#E7E5E4', 0.4));
      }
      // long wiggly tail
      const tail = grp([0, 0.18, -0.42]);
      const tp: V3[] = [[0, 0, 0], [0.04, 0.02, -0.18], [-0.05, 0.04, -0.36], [0.06, 0.05, -0.54], [-0.04, 0.08, -0.72]];
      for (let i = 0; i < tp.length - 1; i++) limb(0.03 - i * 0.004, tp[i], tp[i + 1], pink, tail);
      addLegs(2, 0.2, 0.1, '#A8A29E', 0.18);
      return {
        ...headAnchor(0.32, 0.36),
        anim: (t) => {
          tail.rotation.y = Math.sin(t * 6) * 0.35;
        },
      };
    }

    // ───────────────────────── 21. TOAD ─────────────────────────
    case 'toad': {
      const skin = reg('#6B7A3A', 0.65);
      ball(0.38, skin, [0, 0.3, -0.04], [1.15, 0.8, 1.1]);
      ball(0.3, reg('#D9D18A', 0.6), [0, 0.2, 0.04], [0.95, 0.6, 1]);
      for (const [x, y, z] of [[0.25, 0.5, -0.1], [-0.28, 0.46, -0.05], [0.0, 0.58, -0.2], [0.16, 0.54, -0.3], [-0.14, 0.55, 0.0]] as V3[]) {
        ball(0.055, mat('#4D5A28', 0.8), [x, y, z], [1, 0.8, 1], body, false);
      }
      // wide goofy mouth + throat sac
      box(0.52, 0.03, 0.06, mat('#2A2F12', 0.6), [0, 0.28, 0.46], [0, 0, 0]);
      const throat = ball(0.12, mat('#FCA5A5', 0.5), [0, 0.2, 0.4], [1.2, 0.8, 0.8]);
      for (const s of [-1, 1]) {
        ball(0.11, skin, [s * 0.2, 0.56, 0.3]);
        ball(0.075, mat('#FACC15', 0.2), [s * 0.2, 0.58, 0.37], [1, 1, 0.6]);
        ball(0.04, mat('#111827', 0.2), [s * 0.2, 0.58, 0.41], [1.6, 0.8, 0.5]);
        ball(0.09, skin, [s * 0.44, 0.1, 0.16], [1, 0.7, 1.2]);
      }
      // folded hind legs
      for (const s of [-1, 1]) {
        const hl = grp([s * 0.3, 0.22, -0.2]);
        limb(0.1, [0, 0, 0], [s * 0.18, 0.04, -0.14], skin, hl);
        limb(0.07, [s * 0.18, 0.04, -0.14], [s * 0.2, -0.08, 0.14], skin, hl);
        ball(0.07, skin, [s * 0.2, -0.1, 0.2], [1.3, 0.5, 1.4], hl);
        ctx.legs.push(hl);
      }
      return {
        ...headAnchor(0.56, 0.3),
        anim: (t) => {
          const p = 1 + Math.max(0, Math.sin(t * 3)) * 0.45;
          throat.scale.set(1.2 * p, 0.8 * p, 0.8 * p);
        },
      };
    }

    // ───────────────────────── 22. JELLYFISH ─────────────────────────
    case 'jellyfish': {
      const bellM = reg('#F9A8D4', 0.1);
      bellM.transparent = true;
      bellM.opacity = 0.72;
      bellM.depthWrite = false;
      const bell = ball(0.42, bellM, [0, 0.6, 0], [1, 0.82, 1]);
      const innerM = glow('#F472B6', 0.7);
      innerM.transparent = true;
      innerM.opacity = 0.7;
      ball(0.2, innerM, [0, 0.62, -0.02], [1, 0.8, 1], body, false);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ball(0.035, mat('#FFFFFF', 0.2), [Math.cos(a) * 0.4, 0.5, Math.sin(a) * 0.36], [1, 0.8, 1], body, false);
      }
      addEyes(0.37, 0.66, 0.14, 0.075, '#FFFFFF', '#1E1B4B');
      box(0.1, 0.02, 0.02, mat('#9D174D', 0.5), [0, 0.52, 0.4]);
      const tents: THREE.Group[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const g = grp([Math.cos(a) * 0.3, 0.42, Math.sin(a) * 0.28]);
        const tm = reg(i % 2 ? '#F472B6' : '#C084FC', 0.2);
        for (let j = 0; j < 4; j++) ball(0.04 - j * 0.004, tm, [0, -j * 0.12, 0], [1, 1.5, 1], g);
        tents.push(g);
      }
      for (let i = 0; i < 4; i++) {
        const g = grp([Math.cos(i * 1.57) * 0.1, 0.4, Math.sin(i * 1.57) * 0.1]);
        for (let j = 0; j < 3; j++) ball(0.06 - j * 0.012, reg('#E9D5FF', 0.25), [0, -j * 0.1, 0], [1, 1.3, 1], g);
        tents.push(g);
      }
      return {
        ...headAnchor(0.7, 0.0),
        anim: (t) => {
          const p = Math.sin(t * 4);
          bell.scale.set(1 - p * 0.06, 0.82 + p * 0.08, 1 - p * 0.06);
          tents.forEach((g, i) => {
            g.rotation.x = Math.sin(t * 4 - i) * 0.25;
            g.rotation.z = Math.cos(t * 3.4 + i * 1.3) * 0.25;
          });
        },
      };
    }

    // ───────────────────────── 23. PIXEL SPACE-INVADER ─────────────────────────
    case 'invader': {
      const rows = [
        '..#.....#..',
        '...#...#...',
        '..#######..',
        '.##.###.##.',
        '###########',
        '#.#######.#',
        '#.#.....#.#',
        '...##.##...',
      ];
      const cell = 0.095;
      const px = reg('#4ADE80', 0.25, 0.1);
      px.emissive.set('#16A34A');
      px.emissiveIntensity = 0.55;
      const px2 = reg('#22D3EE', 0.25, 0.1);
      px2.emissive.set('#0891B2');
      px2.emissiveIntensity = 0.6;
      const geo = new THREE.BoxGeometry(cell * 0.94, 0.16, cell * 0.94);
      const root = grp([0, 0.36, 0]);
      const frameA: THREE.Mesh[] = [];
      const frameB: THREE.Mesh[] = [];
      rows.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] !== '#') continue;
          const m = new THREE.Mesh(geo, r >= 6 ? px2 : px);
          m.position.set((c - 5) * cell, 0, (3.5 - r) * cell);
          m.castShadow = true;
          if (r === 7) {
            root.add(m);
            frameA.push(m);
          } else root.add(m);
        }
      });
      // alternate leg frame
      for (const c of [2, 8, 0, 10]) {
        const m = new THREE.Mesh(geo, px2);
        m.position.set((c - 5) * cell, 0, (3.5 - 7) * cell);
        m.visible = false;
        root.add(m);
        frameB.push(m);
      }
      // eyes sit in the pixel holes
      for (const c of [3, 7]) {
        const e = new THREE.Mesh(new THREE.BoxGeometry(cell * 0.8, 0.12, cell * 0.8), glow('#FFFFFF', 1.2));
        e.position.set((c - 5) * cell, 0.0, (3.5 - 3) * cell);
        root.add(e);
      }
      return {
        headY: 0.62,
        headZ: 0.14,
        anim: (t) => {
          const f = Math.floor(t * 3.2) % 2 === 0;
          frameA.forEach((m) => (m.visible = f));
          frameB.forEach((m) => (m.visible = !f));
          root.position.y = 0.36 + Math.sin(t * 2.4) * 0.02;
          root.rotation.z = Math.sin(t * 1.6) * 0.05;
        },
      };
    }

    // ───────────────────────── 24. LAVA SALAMANDER ─────────────────────────
    case 'salamander': {
      const skin = reg('#44403C', 0.55);
      const lava = glow('#FB923C', 1.1);
      ball(0.22, skin, [0, 0.2, 0.0], [1, 0.8, 1.7]);
      ball(0.19, skin, [0, 0.21, 0.4], [1.2, 0.75, 1.1]);
      for (const [x, z] of [[0.09, 0.12], [-0.1, -0.02], [0.08, -0.16], [-0.07, 0.28]] as [number, number][]) {
        ball(0.05, lava, [x, 0.33, z], [1, 0.4, 1], body, false);
      }
      box(0.03, 0.02, 0.6, glow('#F97316', 0.9), [0, 0.355, 0.05]);
      addEyes(0.5, 0.3, 0.12, 0.06, '#FEF08A', '#111827');
      box(0.2, 0.02, 0.03, mat('#1C1917', 0.5), [0, 0.18, 0.56]);
      // axolotl-like frills (glowing)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          limb(0.014, [s * 0.18, 0.28, 0.38], [s * (0.38 + i * 0.04), 0.4 + i * 0.1, 0.34 - i * 0.04], glow('#F87171', 0.8));
          ball(0.03, glow('#FDBA74', 1), [s * (0.38 + i * 0.04), 0.4 + i * 0.1, 0.34 - i * 0.04]);
        }
      }
      // legs with toes
      for (const s of [-1, 1]) {
        for (const z of [0.3, -0.2]) {
          const lg = grp([s * 0.24, 0.12, z]);
          limb(0.05, [0, 0, 0], [s * 0.12, 0.02, z > 0 ? 0.08 : -0.06], skin, lg);
          for (let i = -1; i <= 1; i++) ball(0.03, skin, [s * 0.18, 0.0, (z > 0 ? 0.1 : -0.04) + i * 0.05], [1, 0.6, 1], lg);
          ctx.legs.push(lg);
        }
      }
      // tail with ember tip
      const tail = grp([0, 0.18, -0.34]);
      for (let i = 0; i < 6; i++) {
        ball(0.15 - i * 0.02, i === 5 ? glow('#FDE047', 1.6) : skin, [0, 0, -0.08 - i * 0.12], [0.8, 0.7, 1.2], tail);
      }
      return {
        ...headAnchor(0.22, 0.42),
        anim: (t) => {
          tail.children.forEach((c, i) => {
            c.position.x = Math.sin(t * 6 - i * 0.8) * 0.04 * (i + 1) * 0.6;
          });
          lava.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.4;
        },
      };
    }

    // ───────────────────────── 25. CLOUD DRAGON ─────────────────────────
    case 'dragon': {
      const skin = reg('#E0E7FF', 0.3, 0.05);
      const belly = reg('#FDE68A', 0.4);
      const gold = mat('#FACC15', 0.2, 0.7);
      ball(0.27, skin, [0, 0.45, -0.1], [0.95, 0.9, 1.5]);
      ball(0.2, belly, [0, 0.38, -0.08], [0.8, 0.7, 1.4]);
      // neck + head
      limb(0.11, [0, 0.5, 0.15], [0, 0.65, 0.4], skin);
      ball(0.19, skin, [0, 0.66, 0.46], [1, 0.9, 1.1]);
      ball(0.11, skin, [0, 0.6, 0.64], [1, 0.75, 1.2]);
      for (const s of [-1, 1]) {
        ball(0.022, mat('#4C1D95', 0.3), [s * 0.04, 0.64, 0.74]);
        ball(0.06, mat('#FBCFE8', 0.4), [s * 0.17, 0.6, 0.5], [1, 0.8, 0.5]);
        cone(0.04, 0.26, gold, [s * 0.1, 0.86, 0.38], [-0.5, 0, s * 0.35]);
      }
      addEyes(0.56, 0.72, 0.1, 0.06, '#FFFFFF', '#4C1D95');
      // back spikes
      for (let i = 0; i < 6; i++) cone(0.05 - i * 0.004, 0.16, mat('#A78BFA', 0.3), [0, 0.71 - i * 0.02, 0.05 - i * 0.14], [0.0, 0, 0]);
      // pastel membrane wings (scalloped)
      const wingShape = new THREE.Shape();
      const wp: [number, number][] = [[0, -0.1], [0.55, -0.28], [1.2, -0.02], [1.0, 0.22], [0.78, 0.1], [0.62, 0.42], [0.4, 0.24], [0.2, 0.5], [0.05, 0.3]];
      wingShape.moveTo(wp[0][0], wp[0][1]);
      wp.slice(1).forEach(([x, y]) => wingShape.lineTo(x, y));
      wingShape.closePath();
      const wGeo = new THREE.ShapeGeometry(wingShape);
      const wMat = new THREE.MeshStandardMaterial({ color: '#C4B5FD', roughness: 0.5, side: THREE.DoubleSide });
      for (const s of [-1, 1]) {
        const pivot = grp([s * 0.14, 0.62, -0.02]);
        const w = new THREE.Mesh(wGeo, wMat);
        w.rotation.x = -Math.PI / 2;
        w.scale.set(s * 0.72, 0.72, 0.72);
        pivot.add(w);
        limb(0.018, [0, 0, 0], [s * 0.85, 0.0, -0.05], mat('#A78BFA', 0.4), pivot);
        ctx.wings.push(pivot);
      }
      // tail with spade tip
      const tail = grp([0, 0.4, -0.38]);
      const tp: V3[] = [[0, 0, 0], [0, 0.02, -0.2], [0.04, 0.08, -0.4], [-0.03, 0.14, -0.58]];
      for (let i = 0; i < tp.length - 1; i++) limb(0.09 - i * 0.025, tp[i], tp[i + 1], skin, tail);
      cone(0.1, 0.2, mat('#A78BFA', 0.3), [-0.03, 0.14, -0.7], [-Math.PI / 2, 0, 0], tail, 4);
      for (const s of [-1, 1]) limb(0.04, [s * 0.14, 0.4, 0.14], [s * 0.2, 0.3, 0.3], skin);
      addLegs(1, 0.17, 0.12, '#C7D2FE', 0.2);
      return {
        ...headAnchor(0.66, 0.46),
        anim: (t) => {
          tail.rotation.y = Math.sin(t * 3.4) * 0.28;
        },
      };
    }
  }
  return null;
}

import * as THREE from 'three';
import { BugKind } from './types';
import { CreatureCtx, CreatureResult, headAnchor, makeKit, V3 } from './creatureKit';

/** Signature creatures for stages 1-13 (each one a completely different body plan). */
export function buildCreaturesA(kind: BugKind, ctx: CreatureCtx): CreatureResult | null {
  const k = makeKit(ctx);
  const { ball, cone, box, tor, grp, limb, glow, ghost, eyeBall } = k;
  const { reg, mat, addEyes, addWings, addLegs } = ctx;
  const body = ctx.body;

  switch (kind) {
    // ───────────────────────── 1. EARTHWORM ─────────────────────────
    case 'worm': {
      const N = 8;
      const skin = reg('#F6A9A9', 0.5);
      const bandM = reg('#E0788A', 0.45);
      const segs: THREE.Mesh[] = [];
      for (let i = 0; i < N; i++) {
        const z = -0.58 + i * 0.165;
        const isHead = i === N - 1;
        const r = isHead ? 0.2 : 0.17 + Math.sin((i / N) * Math.PI) * 0.025;
        const s = ball(r, i === 4 || i === 5 ? bandM : skin, [0, 0.2, z], [1, 0.95, 1.12]);
        segs.push(s);
      }
      // fine ridges between segments
      for (let i = 0; i < N - 1; i++) {
        tor(0.16, 0.014, mat('#D86B7C', 0.6), [0, 0.2, -0.5 + i * 0.165], [0, 0, 0]);
      }
      const hz = -0.58 + (N - 1) * 0.165;
      addEyes(hz + 0.12, 0.3, 0.095, 0.075);
      box(0.1, 0.025, 0.03, mat('#7A2E3A', 0.6), [0, 0.15, hz + 0.19]);
      return {
        ...headAnchor(0.2, hz),
        anim: (t) => {
          segs.forEach((s, i) => {
            const w = Math.sin(t * 7 - i * 0.75);
            s.position.x = w * 0.06;
            s.position.y = 0.2 + Math.max(0, w) * 0.045;
          });
        },
      };
    }

    // ───────────────────────── 2. SNAIL ─────────────────────────
    case 'snail': {
      const skin = reg('#E7C9A0', 0.6);
      ball(0.3, skin, [0, 0.13, -0.02], [0.8, 0.42, 1.75]);
      ball(0.2, skin, [0, 0.25, 0.36], [0.85, 0.95, 1.1]);
      ball(0.17, skin, [0, 0.33, 0.52]);
      const shellM = reg('#B45309', 0.3);
      const ringM = mat('#7C2D12', 0.4);
      ball(0.36, shellM, [0, 0.54, -0.14], [0.88, 1, 1]);
      for (const s of [-1, 1]) {
        tor(0.24, 0.04, ringM, [s * 0.31, 0.54, -0.14], [0, Math.PI / 2, 0]);
        tor(0.13, 0.035, ringM, [s * 0.33, 0.54, -0.14], [0, Math.PI / 2, 0]);
      }
      tor(0.3, 0.03, ringM, [0, 0.54, -0.14], [Math.PI / 2, 0, 0]);
      // eye stalks (wobble!)
      const stalks: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const g = grp([s * 0.09, 0.42, 0.55]);
        limb(0.028, [0, 0, 0], [s * 0.05, 0.34, 0.05], skin, g);
        eyeBall(0.075, [s * 0.05, 0.38, 0.06], g);
        stalks.push(g);
      }
      box(0.12, 0.025, 0.03, mat('#7A4B2A', 0.6), [0, 0.27, 0.62]);
      return {
        ...headAnchor(0.4, 0.45),
        anim: (t) => {
          stalks.forEach((g, i) => {
            g.rotation.z = Math.sin(t * 3 + i * 1.7) * 0.18;
            g.rotation.x = Math.sin(t * 2.4 + i) * 0.12;
          });
        },
      };
    }

    // ───────────────────────── 3. SILVERFISH ─────────────────────────
    case 'silverfish': {
      const N = 9;
      const a = reg('#CBD5E1', 0.15, 0.6);
      const b = reg('#94A3B8', 0.2, 0.55);
      const segs: THREE.Mesh[] = [];
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const r = 0.2 - t * 0.12 + (i === 0 ? 0.03 : 0);
        const s = ball(r, i % 2 ? b : a, [0, 0.15, 0.42 - i * 0.13], [1.1, 0.72, 1.15]);
        segs.push(s);
      }
      ball(0.14, reg('#E2E8F0', 0.15, 0.5), [0, 0.17, 0.58]);
      addEyes(0.66, 0.24, 0.085, 0.055, '#FFFFFF', '#0F172A', true);
      const antennae: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const g = grp([s * 0.07, 0.2, 0.66]);
        limb(0.012, [0, 0, 0], [s * 0.18, 0.08, 0.38], mat('#64748B', 0.4), g);
        limb(0.01, [s * 0.18, 0.08, 0.38], [s * 0.34, 0.04, 0.58], mat('#64748B', 0.4), g);
        antennae.push(g);
      }
      // three tail bristles
      const tailZ = 0.42 - (N - 1) * 0.13;
      for (const [dx, dy] of [[0, 0], [-0.2, 0.02], [0.2, 0.02]]) {
        limb(0.014, [0, 0.14, tailZ], [dx, 0.14 + dy, tailZ - 0.5], mat('#94A3B8', 0.4));
      }
      addLegs(3, 0.17, 0.06, '#64748B', 0.18);
      return {
        ...headAnchor(0.17, 0.58),
        anim: (t) => {
          segs.forEach((s, i) => {
            s.position.x = Math.sin(t * 14 - i * 0.8) * 0.03;
          });
          antennae.forEach((g, i) => {
            g.rotation.y = Math.sin(t * 6 + i * 2) * 0.22;
          });
        },
      };
    }

    // ───────────────────────── 4. SCORPION ─────────────────────────
    case 'scorpion': {
      const shell = reg('#C2410C', 0.3, 0.12);
      const dark = reg('#7C2D12', 0.35, 0.1);
      ball(0.3, shell, [0, 0.22, -0.02], [1, 0.55, 1.35]);
      ball(0.19, shell, [0, 0.25, 0.3], [1.05, 0.8, 0.9]);
      for (const z of [-0.22, -0.06, 0.1]) box(0.36, 0.05, 0.1, dark, [0, 0.36 - Math.abs(z) * 0.1, z]);
      addEyes(0.42, 0.33, 0.07, 0.05, '#FFFFFF', '#111827', true);
      // curled tail
      const tail = grp([0, 0, 0]);
      const pts: V3[] = [
        [0, 0.28, -0.36],
        [0, 0.4, -0.55],
        [0, 0.6, -0.62],
        [0, 0.78, -0.5],
        [0, 0.86, -0.3],
      ];
      pts.forEach((p, i) => ball(0.115 - i * 0.012, i % 2 ? dark : shell, p, [1, 1, 1], tail));
      ball(0.1, glow('#FDE047', 0.9), [0, 0.84, -0.14], [1, 1, 1], tail);
      cone(0.05, 0.22, mat('#FDE047', 0.25, 0.3), [0, 0.76, -0.04], [Math.PI / 2 + 1.0, 0, 0], tail);
      // pincers
      const claws: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        limb(0.06, [s * 0.2, 0.2, 0.22], [s * 0.38, 0.2, 0.46], dark);
        const c = grp([s * 0.4, 0.2, 0.5]);
        ball(0.13, shell, [0, 0, 0.05], [1.05, 0.7, 1.25], c);
        for (const f of [-1, 1]) {
          cone(0.055, 0.26, mat('#FDBA74', 0.3, 0.1), [f * 0.06, 0, 0.26], [Math.PI / 2, 0, f * -0.18], c);
        }
        claws.push(c);
      }
      addLegs(4, 0.3, 0.1, '#7C2D12', 0.26);
      return {
        ...headAnchor(0.25, 0.3),
        anim: (t) => {
          tail.rotation.y = Math.sin(t * 3) * 0.2;
          tail.rotation.x = Math.sin(t * 4.2) * 0.05;
          claws.forEach((c, i) => {
            c.rotation.y = (i === 0 ? -1 : 1) * (0.1 + Math.sin(t * 5) * 0.16);
          });
        },
      };
    }

    // ───────────────────────── 5. CENTIPEDE ─────────────────────────
    case 'centipede': {
      const N = 9;
      const cols = ['#F59E0B', '#DC2626'];
      const segs: THREE.Mesh[] = [];
      const lm = mat('#FDE68A', 0.5);
      for (let i = 0; i < N; i++) {
        const z = -0.62 + i * 0.15;
        const s = ball(0.15, reg(cols[i % 2], 0.35), [0, 0.18, z], [1.1, 0.9, 1.05]);
        segs.push(s);
        for (const sd of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.2, 4, 5), lm);
          leg.position.set(sd * 0.17, 0.1, z);
          leg.rotation.z = sd * 1.0;
          body.add(leg);
          ctx.legs.push(leg);
        }
      }
      const hz = -0.62 + N * 0.15;
      ball(0.19, reg('#7F1D1D', 0.3), [0, 0.2, hz], [1.15, 0.95, 1]);
      addEyes(hz + 0.1, 0.28, 0.09, 0.06, '#FFFFFF', '#111827', true);
      for (const s of [-1, 1]) {
        cone(0.04, 0.18, mat('#FEF3C7', 0.3), [s * 0.07, 0.12, hz + 0.2], [Math.PI / 2 + 0.2, 0, s * 0.35]);
        limb(0.012, [s * 0.08, 0.3, hz + 0.1], [s * 0.2, 0.36, hz + 0.45], mat('#92400E', 0.5));
      }
      return {
        ...headAnchor(0.2, hz),
        anim: (t) => {
          segs.forEach((s, i) => {
            s.position.x = Math.sin(t * 9 - i * 0.7) * 0.05;
          });
        },
      };
    }

    // ───────────────────────── 6. CRAB ─────────────────────────
    case 'crab': {
      const shell = reg('#EF4444', 0.3, 0.05);
      ball(0.4, shell, [0, 0.22, 0], [1.3, 0.55, 1]);
      for (const [x, z] of [[-0.25, -0.05], [0.2, 0.0], [0, -0.22], [0.32, -0.15], [-0.1, 0.12]] as [number, number][]) {
        ball(0.055, mat('#FCA5A5', 0.35), [x, 0.4, z], [1, 0.5, 1]);
      }
      box(0.24, 0.035, 0.04, mat('#7F1D1D', 0.5), [0, 0.2, 0.37]);
      const stalks: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const g = grp([s * 0.15, 0.36, 0.28]);
        limb(0.022, [0, 0, 0], [0, 0.2, 0.03], mat('#B91C1C', 0.4), g);
        eyeBall(0.075, [0, 0.24, 0.04], g);
        stalks.push(g);
      }
      const claws: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        limb(0.065, [s * 0.4, 0.2, 0.15], [s * 0.55, 0.22, 0.44], mat('#DC2626', 0.35));
        const c = grp([s * 0.56, 0.22, 0.5]);
        ball(0.16, shell, [0, 0, 0.04], [1.1, 0.75, 1.1], c);
        const up = cone(0.075, 0.3, shell, [s * 0.03, 0.03, 0.26], [Math.PI / 2, 0, s * -0.12], c);
        const lo = cone(0.07, 0.26, mat('#FCA5A5', 0.35), [s * -0.05, -0.04, 0.24], [Math.PI / 2, 0, s * 0.12], c);
        up.castShadow = true;
        lo.castShadow = true;
        claws.push(c);
      }
      addLegs(3, 0.46, 0.12, '#B91C1C', 0.3);
      return {
        ...headAnchor(0.42, 0.18),
        anim: (t) => {
          claws.forEach((c, i) => {
            c.rotation.y = (i === 0 ? -1 : 1) * (0.05 + Math.max(0, Math.sin(t * 6 + i * 2)) * 0.28);
          });
          stalks.forEach((g, i) => {
            g.rotation.z = Math.sin(t * 3 + i) * 0.1;
          });
        },
      };
    }

    // ───────────────────────── 7. FIREFLY ─────────────────────────
    case 'firefly': {
      const dark = reg('#3F2A1D', 0.4);
      ball(0.21, dark, [0, 0.3, -0.22], [0.85, 0.8, 1.45]);
      const tipMat = glow('#D9F99D', 1.6);
      const tip = ball(0.18, tipMat, [0, 0.27, -0.54], [1, 0.9, 1.1]);
      const halo = ball(0.34, ghost('#D9F99D', 0.28), [0, 0.27, -0.54], [1, 1, 1], body, false);
      ball(0.2, reg('#EF4444', 0.3), [0, 0.33, 0.1], [1.1, 0.7, 1]);
      box(0.06, 0.05, 0.3, mat('#18181B', 0.5), [0, 0.45, 0.1]);
      ball(0.14, reg('#1F1612', 0.3), [0, 0.3, 0.34]);
      addEyes(0.43, 0.36, 0.1, 0.07);
      for (const s of [-1, 1]) {
        limb(0.012, [s * 0.05, 0.4, 0.4], [s * 0.16, 0.55, 0.62], mat('#1F1612', 0.4));
        ball(0.026, glow('#D9F99D', 1.2), [s * 0.16, 0.55, 0.62]);
      }
      addWings(0.46, -0.04, 0.95, 0.48, '#FEF9C3', 0.62);
      addLegs(3, 0.2, 0.1, '#1F1612', 0.2);
      return {
        ...headAnchor(0.3, 0.34),
        anim: (t) => {
          const p = 0.5 + 0.5 * Math.sin(t * 3.2);
          halo.scale.setScalar(0.85 + p * 0.55);
          (tipMat as THREE.MeshStandardMaterial).emissiveIntensity = 0.7 + p * 1.5;
          tip.scale.set(1, 0.9, 1.1);
        },
      };
    }

    // ───────────────────────── 8. PRAYING MANTIS ─────────────────────────
    case 'mantis': {
      const g = reg('#65A30D', 0.35);
      const gd = reg('#3F6212', 0.4);
      ball(0.15, g, [0, 0.3, -0.3], [0.9, 0.8, 2.6]); // long abdomen
      ball(0.17, gd, [0, 0.34, -0.5], [0.85, 0.75, 1.6]); // wing cover
      limb(0.1, [0, 0.32, -0.02], [0, 0.66, 0.2], g); // raised thorax
      // triangular head
      const head = ball(0.17, reg('#84CC16', 0.3), [0, 0.76, 0.28], [1.3, 0.85, 0.95]);
      head.rotation.x = 0.1;
      for (const s of [-1, 1]) {
        ball(0.095, mat('#FEF9C3', 0.2), [s * 0.17, 0.8, 0.32], [1, 1.1, 1]);
        ball(0.05, mat('#1A2E05', 0.2), [s * 0.17, 0.8, 0.39]);
        limb(0.01, [s * 0.05, 0.9, 0.3], [s * 0.22, 1.1, 0.46], mat('#3F6212', 0.4));
      }
      box(0.1, 0.025, 0.03, mat('#14532D', 0.5), [0, 0.68, 0.37]);
      // scythe arms
      const arms: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const a = grp([s * 0.12, 0.62, 0.2]);
        limb(0.045, [0, 0, 0], [s * 0.05, -0.02, 0.32], g, a);
        limb(0.04, [s * 0.05, -0.02, 0.32], [s * 0.04, 0.2, 0.34], gd, a);
        for (let i = 0; i < 3; i++) {
          cone(0.02, 0.07, mat('#ECFCCB', 0.3), [s * 0.065, 0.02 + i * 0.07, 0.31], [0, 0, s * -Math.PI / 2], a);
        }
        cone(0.035, 0.14, mat('#ECFCCB', 0.3), [s * 0.04, 0.3, 0.33], [0, 0, 0], a);
        arms.push(a);
      }
      addLegs(2, 0.2, 0.14, '#3F6212', 0.34);
      return {
        ...headAnchor(0.76, 0.28),
        anim: (t) => {
          arms.forEach((a, i) => {
            a.rotation.x = Math.sin(t * 2.6 + i * 1.5) * 0.15;
            a.rotation.y = (i === 0 ? -1 : 1) * (0.08 + Math.sin(t * 2.6 + i * 1.5) * 0.08);
          });
        },
      };
    }

    // ───────────────────────── 9. CICADA ─────────────────────────
    case 'cicada': {
      ball(0.24, reg('#1F2937', 0.3), [0, 0.32, 0.02], [1.2, 0.9, 1.2]);
      ball(0.2, reg('#14532D', 0.35), [0, 0.34, 0.3], [1.5, 0.9, 0.8]);
      for (const s of [-1, 1]) {
        ball(0.11, reg('#DC2626', 0.2), [s * 0.23, 0.38, 0.33]);
        ball(0.04, mat('#FFFFFF', 0.2), [s * 0.25, 0.42, 0.41]);
      }
      for (const s of [-1, 1]) ball(0.03, glow('#FDE047', 1), [s * 0.06, 0.45, 0.4]);
      ball(0.22, reg('#14532D', 0.35), [0, 0.28, -0.32], [0.9, 0.85, 1.6]);
      for (const z of [-0.18, -0.3, -0.42]) tor(0.17, 0.028, mat('#F59E0B', 0.4), [0, 0.28, z]);
      // big see-through wings with veins
      addWings(0.5, -0.12, 1.4, 0.8, '#BBF7D0', 0.5);
      addWings(0.46, -0.2, 1.1, 0.6, '#86EFAC', 0.4);
      addLegs(3, 0.24, 0.1, '#14532D', 0.22);
      return {
        ...headAnchor(0.34, 0.3),
        anim: (t) => {
          ctx.wings.forEach((w, i) => {
            if (i >= 2) w.rotation.z = (i % 2 ? -1 : 1) * Math.sin(t * 30 + 0.8) * 0.5;
          });
        },
      };
    }

    // ───────────────────────── 10. LADYBUG ─────────────────────────
    case 'ladybug': {
      const red = reg('#DC2626', 0.15, 0.2);
      ball(0.4, red, [0, 0.16, -0.04], [1, 0.82, 1.12]);
      const blk = mat('#111827', 0.3);
      box(0.025, 0.02, 0.8, blk, [0, 0.49, -0.04]);
      const spotXZ: [number, number][] = [
        [0.17, 0.22], [-0.17, 0.22], [0.26, -0.08], [-0.26, -0.08], [0.15, -0.3], [-0.15, -0.3], [0.0, 0.0],
      ];
      for (const [x, z] of spotXZ) {
        const q = 1 - (x / 0.4) ** 2 - ((z + 0.04) / 0.448) ** 2;
        const y = 0.16 + 0.328 * Math.sqrt(Math.max(0.02, q));
        ball(0.075, blk, [x, y - 0.012, z], [1, 0.4, 1], body, false);
      }
      const head = reg('#111827', 0.3);
      ball(0.17, head, [0, 0.2, 0.46], [1.15, 0.9, 0.9]);
      for (const s of [-1, 1]) {
        ball(0.07, mat('#FFFFFF', 0.2), [s * 0.1, 0.27, 0.56], [1, 1.1, 0.7]);
        ball(0.03, blk, [s * 0.1, 0.27, 0.6]);
        limb(0.012, [s * 0.05, 0.3, 0.55], [s * 0.14, 0.42, 0.74], blk);
        ball(0.025, blk, [s * 0.14, 0.42, 0.74]);
      }
      addLegs(3, 0.34, 0.08, '#111827', 0.22);
      return headAnchor(0.22, 0.44);
    }

    // ───────────────────────── 11. EARWIG ─────────────────────────
    case 'earwig': {
      const a = reg('#9A3412', 0.3, 0.15);
      const b = reg('#C2410C', 0.3, 0.1);
      const segs: THREE.Mesh[] = [];
      for (let i = 0; i < 5; i++) {
        segs.push(ball(0.19 - i * 0.012, i % 2 ? a : b, [0, 0.17, 0.2 - i * 0.18], [1, 0.72, 1.1]));
      }
      ball(0.17, reg('#7C2D12', 0.3), [0, 0.19, 0.5], [1.05, 0.85, 1]);
      addEyes(0.6, 0.27, 0.08, 0.055, '#FFFFFF', '#111827', true);
      for (const s of [-1, 1]) limb(0.012, [s * 0.05, 0.28, 0.58], [s * 0.2, 0.36, 0.95], mat('#431407', 0.4));
      // big curved rear forceps
      const forceps: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const f = grp([s * 0.07, 0.15, -0.66]);
        const m = mat('#451A03', 0.3, 0.2);
        limb(0.04, [0, 0, 0], [s * 0.12, 0, -0.18], m, f);
        limb(0.035, [s * 0.12, 0, -0.18], [s * 0.06, 0, -0.4], m, f);
        limb(0.03, [s * 0.06, 0, -0.4], [s * -0.04, 0, -0.55], m, f);
        forceps.push(f);
      }
      addLegs(3, 0.2, 0.08, '#FDBA74', 0.22);
      return {
        ...headAnchor(0.19, 0.5),
        anim: (t) => {
          forceps.forEach((f, i) => {
            f.rotation.y = (i === 0 ? 1 : -1) * Math.max(0, Math.sin(t * 5)) * 0.25;
          });
          segs.forEach((s, i) => {
            s.position.x = Math.sin(t * 10 - i) * 0.02;
          });
        },
      };
    }

    // ───────────────────────── 12. BLACK WIDOW SPIDER ─────────────────────────
    case 'spider': {
      const blk = reg('#1F2937', 0.2, 0.3);
      ball(0.3, blk, [0, 0.4, -0.3], [1, 0.95, 1.1]);
      // red hourglass
      const red = mat('#EF4444', 0.3);
      cone(0.07, 0.14, red, [0, 0.69, -0.3], [0, 0, 0]);
      cone(0.07, 0.14, red, [0, 0.55, -0.3], [Math.PI, 0, 0]);
      ball(0.2, reg('#111827', 0.25, 0.3), [0, 0.36, 0.14], [1, 0.85, 1]);
      // 4 big + 4 tiny eyes
      for (const s of [-1, 1]) {
        eyeBall(0.07, [s * 0.09, 0.44, 0.3], body, '#FFFFFF', '#111827');
        ball(0.03, glow('#EF4444', 0.8), [s * 0.17, 0.42, 0.27]);
        ball(0.03, glow('#EF4444', 0.8), [s * 0.05, 0.5, 0.29]);
        cone(0.03, 0.14, mat('#F8FAFC', 0.3), [s * 0.06, 0.27, 0.33], [Math.PI, 0, s * 0.2]);
      }
      // eight jointed legs
      const lm = mat('#111827', 0.4);
      const yaws = [0.95, 0.35, -0.3, -0.95];
      for (const s of [-1, 1]) {
        yaws.forEach((yw, i) => {
          const pivot = grp([s * 0.14, 0.38, 0.16 - i * 0.14]);
          pivot.rotation.y = s * (Math.PI / 2 - yw * 0.55);
          limb(0.03, [0, 0, 0], [0.0, 0.26, 0.2], lm, pivot);
          limb(0.026, [0, 0.26, 0.2], [0, -0.1, 0.56], lm, pivot);
          ctx.legs.push(pivot);
        });
      }
      return headAnchor(0.36, 0.14);
    }

    // ───────────────────────── 13. FLEA ─────────────────────────
    case 'flea': {
      const sh = reg('#7B341E', 0.15, 0.3);
      ball(0.3, sh, [0, 0.36, -0.02], [0.62, 1, 1.25]);
      for (let i = 0; i < 4; i++) tor(0.24 - i * 0.02, 0.018, mat('#C2762B', 0.3), [0, 0.36, -0.2 + i * 0.12], [0, 0, 0]);
      ball(0.16, reg('#92400E', 0.2, 0.2), [0, 0.4, 0.38], [0.8, 0.9, 1]);
      // comb spikes on the cheek
      for (let i = 0; i < 4; i++) cone(0.015, 0.07, mat('#1C0A04', 0.3), [0, 0.28 + i * 0.03, 0.5 - i * 0.05], [Math.PI, 0, 0]);
      addEyes(0.47, 0.47, 0.07, 0.055, '#FFFFFF', '#111827', true);
      cone(0.025, 0.2, mat('#1C0A04', 0.3), [0, 0.36, 0.58], [Math.PI / 2, 0, 0]);
      // huge springy hind legs
      for (const s of [-1, 1]) {
        const hl = grp([s * 0.16, 0.34, -0.18]);
        limb(0.07, [0, 0, 0], [s * 0.06, 0.18, -0.22], sh, hl);
        limb(0.04, [s * 0.06, 0.18, -0.22], [s * 0.1, -0.3, -0.2], mat('#451A03', 0.35), hl);
        for (let i = 0; i < 3; i++) cone(0.015, 0.06, mat('#1C0A04', 0.3), [s * 0.12, -0.1 - i * 0.08, -0.2], [0, 0, s * -1.4], hl);
        ctx.legs.push(hl);
      }
      for (const s of [-1, 1]) {
        limb(0.025, [s * 0.1, 0.25, 0.15], [s * 0.2, 0.05, 0.3], mat('#451A03', 0.4));
        limb(0.012, [s * 0.04, 0.5, 0.45], [s * 0.1, 0.62, 0.62], mat('#451A03', 0.4));
      }
      return headAnchor(0.4, 0.38);
    }
  }
  return null;
}

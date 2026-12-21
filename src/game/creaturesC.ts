import * as THREE from 'three';
import { BugKind } from './types';
import { CreatureCtx, CreatureResult, headAnchor, makeKit, V3 } from './creatureKit';

/** Signature creatures for stages 26-30 (each one a completely different body plan). */
export function buildCreaturesC(kind: BugKind, ctx: CreatureCtx): CreatureResult | null {
  const k = makeKit(ctx);
  const { ball, cone, box, tor, cyl, grp, limb, glow } = k;
  const { reg, mat, addEyes, addWings, addLegs } = ctx;
  const body = ctx.body;

  switch (kind) {
    // ───────────────────────── 26. RHINOCEROS BEETLE ─────────────────────────
    case 'rhino': {
      const shell = reg('#7C4A1D', 0.25, 0.15);
      const dark = reg('#3F2410', 0.3, 0.1);
      ball(0.36, shell, [0, 0.34, -0.14], [1.0, 0.8, 1.4]);
      box(0.025, 0.02, 0.74, mat('#2B1A0B', 0.4), [0, 0.6, -0.14]);
      // moss spots from the mushroom grove
      for (const [x, z] of [[0.17, -0.32], [-0.2, -0.1], [0.12, 0.02], [-0.1, -0.42]] as [number, number][]) {
        ball(0.055, mat('#84CC16', 0.5), [x, 0.58, z], [1, 0.35, 1], body, false);
      }
      ball(0.27, dark, [0, 0.36, 0.34], [1.05, 0.85, 1.0]);
      ball(0.18, dark, [0, 0.3, 0.55], [1, 0.85, 1]);
      addEyes(0.64, 0.38, 0.12, 0.05, '#FEF08A', '#111827', true);
      // the mighty horn
      const horn = grp([0, 0.34, 0.58]);
      limb(0.075, [0, 0, 0], [0, 0.1, 0.22], mat('#1C1109', 0.3), horn);
      limb(0.06, [0, 0.1, 0.22], [0, 0.34, 0.3], mat('#1C1109', 0.3), horn);
      cone(0.05, 0.16, mat('#1C1109', 0.3), [0, 0.42, 0.3], [0, 0, 0], horn, 8);
      for (const s of [-1, 1]) limb(0.03, [s * 0.04, 0.34, 0.3], [s * 0.1, 0.46, 0.3], mat('#1C1109', 0.3), horn);
      // small thorax horn
      cone(0.06, 0.2, mat('#1C1109', 0.3), [0, 0.6, 0.42], [-0.9, 0, 0], body, 8);
      addLegs(3, 0.4, 0.1, '#3F2410', 0.3);
      return {
        ...headAnchor(0.36, 0.5),
        anim: (t) => {
          horn.rotation.x = Math.sin(t * 3.2) * 0.12;
        },
      };
    }

    // ───────────────────────── 27. WIND-UP ROBOT BUG ─────────────────────────
    case 'robot': {
      const metal = reg('#60A5FA', 0.3, 0.55);
      const steel = reg('#CBD5E1', 0.25, 0.7);
      box(0.56, 0.44, 0.66, metal, [0, 0.42, -0.02]);
      box(0.6, 0.07, 0.7, mat('#1E40AF', 0.35, 0.5), [0, 0.22, -0.02]);
      for (const [x, y, z] of [[0.24, 0.6, 0.26], [-0.24, 0.6, 0.26], [0.24, 0.6, -0.3], [-0.24, 0.6, -0.3]] as V3[]) {
        ball(0.025, mat('#E2E8F0', 0.2, 0.8), [x, y, z], [1, 1, 1], body, false);
      }
      // chest panel with blinking lights
      const lights: THREE.Mesh[] = [];
      box(0.3, 0.2, 0.03, mat('#0F172A', 0.4, 0.3), [0, 0.45, 0.32]);
      ['#F43F5E', '#FACC15', '#4ADE80'].forEach((c, i) => {
        lights.push(ball(0.04, glow(c, 1.2), [-0.09 + i * 0.09, 0.45, 0.345], [1, 1, 0.5], body, false));
      });
      // head
      box(0.42, 0.32, 0.36, steel, [0, 0.82, 0.14]);
      ball(0.07, glow('#F43F5E', 1.6), [-0.11, 0.85, 0.33], [1, 1, 0.6], body, false);
      ball(0.07, glow('#F43F5E', 1.6), [0.11, 0.85, 0.33], [1, 1, 0.6], body, false);
      for (let i = 0; i < 4; i++) box(0.2, 0.014, 0.02, mat('#1E293B', 0.4), [0, 0.74 - i * 0.025, 0.325]);
      limb(0.014, [0, 0.98, 0.14], [0.06, 1.14, 0.14], mat('#94A3B8', 0.3, 0.6));
      ball(0.04, glow('#FACC15', 1.2), [0.06, 1.15, 0.14], [1, 1, 1], body, false);
      // pincer arms
      for (const s of [-1, 1]) {
        limb(0.045, [s * 0.3, 0.5, 0.15], [s * 0.38, 0.38, 0.48], steel);
        box(0.05, 0.05, 0.14, steel, [s * 0.34, 0.36, 0.56], [0, s * 0.35, 0]);
        box(0.05, 0.05, 0.14, steel, [s * 0.42, 0.36, 0.56], [0, -s * 0.35, 0]);
      }
      // giant wind-up key
      const key = grp([0, 0.66, -0.36]);
      cyl(0.03, 0.03, 0.24, mat('#F59E0B', 0.3, 0.6), [0, 0, -0.12], [Math.PI / 2, 0, 0], key);
      tor(0.17, 0.035, mat('#F59E0B', 0.3, 0.6), [-0.17, 0, -0.26], [0, 0, 0], key);
      tor(0.17, 0.035, mat('#F59E0B', 0.3, 0.6), [0.17, 0, -0.26], [0, 0, 0], key);
      // spring-piston legs
      for (const s of [-1, 1]) {
        for (const z of [0.2, -0.24]) {
          const lg = grp([s * 0.3, 0.2, z]);
          cyl(0.05, 0.05, 0.22, mat('#94A3B8', 0.3, 0.7), [0, -0.1, 0], [0, 0, 0], lg);
          ball(0.08, mat('#334155', 0.5, 0.4), [0, -0.2, 0.02], [1.1, 0.6, 1.4], lg);
          ctx.legs.push(lg);
        }
      }
      return {
        ...headAnchor(0.74, 0.14),
        anim: (t) => {
          key.rotation.z = t * 4.2;
          lights.forEach((l, i) => {
            (l.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + (Math.sin(t * 6 + i * 2.1) > 0 ? 1.2 : 0);
          });
        },
      };
    }

    // ───────────────────────── 28. LANTERN BAT ─────────────────────────
    case 'bat': {
      const fur = reg('#4C1D95', 0.7);
      ball(0.27, fur, [0, 0.52, -0.02], [1, 1.05, 1]);
      ball(0.17, mat('#7C3AED', 0.7), [0, 0.46, 0.15], [1, 1, 0.7]);
      ball(0.21, fur, [0, 0.66, 0.24]);
      for (const s of [-1, 1]) {
        cone(0.09, 0.3, fur, [s * 0.13, 0.9, 0.2], [0, 0, -s * 0.2], body, 6);
        cone(0.05, 0.2, mat('#F0ABFC', 0.5), [s * 0.13, 0.9, 0.225], [0, 0, -s * 0.2], body, 6);
      }
      addEyes(0.42, 0.7, 0.09, 0.06, '#FDE047', '#111827', true);
      ball(0.05, mat('#F0ABFC', 0.4), [0, 0.6, 0.44], [1.3, 0.8, 0.8]);
      for (const s of [-1, 1]) cone(0.018, 0.07, mat('#FFFFFF', 0.3), [s * 0.04, 0.54, 0.42], [Math.PI, 0, 0], body, 5);
      // scalloped leathery wings
      const shape = new THREE.Shape();
      const wp: [number, number][] = [[0, 0.1], [0.45, 0.32], [1.0, 0.2], [0.92, 0.02], [0.78, 0.08], [0.7, -0.14], [0.52, -0.02], [0.4, -0.26], [0.22, -0.06], [0.05, -0.18]];
      shape.moveTo(wp[0][0], wp[0][1]);
      wp.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
      shape.closePath();
      const wGeo = new THREE.ShapeGeometry(shape);
      const wMat = new THREE.MeshStandardMaterial({ color: '#6D28D9', roughness: 0.6, side: THREE.DoubleSide });
      for (const s of [-1, 1]) {
        const pivot = grp([s * 0.18, 0.56, -0.02]);
        const w = new THREE.Mesh(wGeo, wMat);
        w.rotation.x = -Math.PI / 2;
        w.scale.set(s * 0.8, 0.8, 0.8);
        pivot.add(w);
        limb(0.02, [0, 0, 0.0], [s * 0.82, 0.01, 0.16], mat('#3B0764', 0.5), pivot);
        ctx.wings.push(pivot);
      }
      // little hanging feet
      for (const s of [-1, 1]) limb(0.025, [s * 0.08, 0.3, -0.04], [s * 0.1, 0.18, -0.02], fur);
      return {
        ...headAnchor(0.66, 0.24),
      };
    }

    // ───────────────────────── 29. CAVE MOLE ─────────────────────────
    case 'mole': {
      const fur = reg('#57534E', 0.9);
      const pink = reg('#FBCFE8', 0.5);
      ball(0.4, fur, [0, 0.36, -0.06], [1, 0.9, 1.25]);
      ball(0.26, mat('#78716C', 0.9), [0, 0.28, 0.0], [1, 0.8, 1.2]);
      ball(0.25, fur, [0, 0.36, 0.44], [1, 0.95, 1.05]);
      ball(0.13, pink, [0, 0.3, 0.64], [1, 0.9, 1]);
      // star-nosed snout
      const star = grp([0, 0.3, 0.74]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        cone(0.016, 0.1, mat('#F472B6', 0.5), [Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.03], [Math.PI / 2 + Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], star, 5);
      }
      ball(0.04, mat('#EC4899', 0.4), [0, 0, 0], [1, 1, 1], star, false);
      for (const s of [-1, 1]) ball(0.028, mat('#0F0F0F', 0.2), [s * 0.12, 0.44, 0.6]);
      // huge digging paws
      for (const s of [-1, 1]) {
        const arm = grp([s * 0.3, 0.2, 0.3]);
        ball(0.17, pink, [s * 0.08, 0, 0.1], [1.15, 0.45, 1.1], arm);
        for (let i = -1; i <= 2; i++) cone(0.025, 0.15, mat('#F5F5F4', 0.3), [s * 0.08 + (i - 0.5) * 0.065, 0, 0.26], [Math.PI / 2, 0, 0], arm, 5);
        ctx.legs.push(arm);
      }
      for (const s of [-1, 1]) ball(0.07, pink, [s * 0.22, 0.07, -0.38], [1, 0.5, 1.4]);
      limb(0.022, [0, 0.3, -0.6], [0, 0.34, -0.76], mat('#FBCFE8', 0.5));
      return {
        ...headAnchor(0.36, 0.44),
        anim: (t) => {
          star.rotation.z = Math.sin(t * 7) * 0.3;
          star.scale.setScalar(1 + Math.sin(t * 9) * 0.08);
        },
      };
    }

    // ───────────────────────── 30. QUEEN BEE ─────────────────────────
    case 'queenbee': {
      const gold = reg('#FACC15', 0.4);
      const dark = reg('#2B1A07', 0.6);
      const abd = grp([0, 0.46, -0.34]);
      ball(0.3, gold, [0, 0, 0], [0.9, 0.85, 1.35], abd);
      for (let i = 0; i < 3; i++) {
        const z = -0.12 - i * 0.18;
        const prof = 1 - Math.abs(z + 0.25) * 0.8;
        tor(0.26 * prof, 0.045, dark, [0, 0, z + 0.2], [0, 0, 0], abd);
      }
      cone(0.06, 0.24, mat('#1C1109', 0.3), [0, -0.05, -0.55], [-Math.PI / 2 - 0.2, 0, 0], abd, 6);
      // fuzzy thorax + royal ruff
      ball(0.25, reg('#F59E0B', 0.9), [0, 0.5, 0.06], [1, 0.95, 1]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ball(0.075, mat('#FFF7D6', 0.9), [Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2, 0.26], [1, 1, 0.8], body, false);
      }
      ball(0.2, dark, [0, 0.52, 0.38]);
      addEyes(0.52, 0.56, 0.1, 0.075, '#FFFFFF', '#111827');
      for (const s of [-1, 1]) {
        limb(0.014, [s * 0.05, 0.68, 0.46], [s * 0.14, 0.9, 0.52], mat('#1C1109', 0.4));
        ball(0.03, glow('#FDE047', 1.2), [s * 0.14, 0.91, 0.52], [1, 1, 1], body, false);
      }
      box(0.1, 0.02, 0.03, mat('#92400E', 0.5), [0, 0.43, 0.56]);
      addWings(0.72, 0.04, 0.78, 0.36, '#E0F2FE', 0.72);
      addLegs(3, 0.22, 0.3, '#3F2A0F', 0.22);
      return {
        ...headAnchor(0.52, 0.38),
        anim: (t) => {
          abd.rotation.x = Math.sin(t * 3.4) * 0.07;
          abd.position.y = 0.46 + Math.sin(t * 3.4) * 0.02;
        },
      };
    }
  }
  return null;
}

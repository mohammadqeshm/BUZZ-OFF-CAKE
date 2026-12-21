import * as THREE from 'three';
import { TreatKind } from './types';

export interface TreatCtx {
  body: THREE.Group;
  garnishes: THREE.Object3D[];
  flames: THREE.Object3D[];
  mat: (
    color: string | number,
    roughness?: number,
    metalness?: number,
    extra?: THREE.MeshStandardMaterialParameters
  ) => THREE.MeshStandardMaterial;
  addCreamPuffs: (count: number, r: number, y: number, color?: string, size?: number) => void;
  addSprinkles: (count: number, rMin: number, rMax: number, y: number) => void;
}

export interface TreatResult {
  crumbColor: string;
  faceY: number;
  faceZ: number;
  faceW: number;
  faceTilt?: number;
  darkSurface?: boolean;
}

/** Cakes & treats for stages 16-25. Returns null for kinds handled elsewhere. */
export function buildExtraTreat(kind: TreatKind, c: TreatCtx): TreatResult | null {
  const { body, garnishes, flames, mat } = c;

  const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, garnish = false): T => {
    o.position.set(x, y, z);
    if (o instanceof THREE.Mesh) o.castShadow = true;
    body.add(o);
    if (garnish) garnishes.push(o);
    return o;
  };
  const cyl = (rt: number, rb: number, h: number, color: string, y: number, rough = 0.4, seg = 28, garnish = false) =>
    put(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, rough)), 0, y, 0, garnish);
  const sph = (
    r: number,
    color: string,
    x: number,
    y: number,
    z: number,
    s: [number, number, number] = [1, 1, 1],
    garnish = false,
    rough = 0.35
  ) => {
    const m = put(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat(color, rough)), x, y, z, garnish);
    m.scale.set(s[0], s[1], s[2]);
    return m;
  };
  const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, garnish = false, rough = 0.5) =>
    put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough)), x, y, z, garnish);
  const cone = (r: number, h: number, color: string, x: number, y: number, z: number, garnish = false, seg = 12, rough = 0.45) =>
    put(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color, rough)), x, y, z, garnish);
  const tor = (R: number, r: number, color: string, y: number, garnish = false, rough = 0.3) => {
    const t = put(new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 30), mat(color, rough)), 0, y, 0, garnish);
    t.rotation.x = Math.PI / 2;
    return t;
  };
  const glowMesh = (geo: THREE.BufferGeometry, color: string) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
  const cherry = (x: number, y: number, z: number, s = 1) => {
    sph(0.15 * s, '#E11D48', x, y, z, [1, 1, 1], true, 0.18);
    const st = put(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22 * s, 5), mat('#166534', 0.5)), x + 0.04, y + 0.18 * s, z);
    st.rotation.z = -0.4;
    garnishes.push(st);
  };

  switch (kind) {
    // ───────── 16: Ice Cream Parlor ─────────
    case 'ice_cream_cake': {
      cyl(0.89, 0.9, 0.34, '#7C4A2D', 0.17, 0.35);
      cyl(0.87, 0.88, 0.34, '#F9A8D4', 0.51, 0.3);
      cyl(0.85, 0.86, 0.34, '#FEF3C7', 0.85, 0.35);
      tor(0.85, 0.07, '#FFFFFF', 1.03, true);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.28) continue;
        const d = put(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1 + (i % 3) * 0.06, 4, 6), mat('#FFFFFF', 0.3)), Math.cos(a) * 0.86, 0.94, Math.sin(a) * 0.86, true);
        d.scale.set(1, 1, 1);
      }
      sph(0.27, '#F472B6', -0.3, 1.2, 0.05, [1, 0.9, 1], true);
      sph(0.27, '#99F6E4', 0.3, 1.2, 0.05, [1, 0.9, 1], true);
      sph(0.27, '#FDE68A', 0, 1.22, -0.3, [1, 0.9, 1], true);
      sph(0.28, '#FEF3C7', 0, 1.5, -0.04, [1, 0.9, 1], true);
      cherry(0, 1.78, -0.04, 0.9);
      const w = box(0.1, 0.6, 0.035, '#D97706', 0.5, 1.5, -0.2, true);
      w.rotation.z = -0.3;
      c.addSprinkles(14, 0.35, 0.78, 1.04);
      return { crumbColor: '#FBCFE8', faceY: 0.5, faceZ: 0.9, faceW: 1.2, faceTilt: -0.2 };
    }
    case 'milkshake': {
      cyl(0.6, 0.46, 1.1, '#FFC2DA', 0.55, 0.22, 24);
      tor(0.6, 0.04, '#FFFFFF', 1.1, false, 0.2);
      cyl(0.52, 0.5, 0.08, '#FFFFFF', 1.12, 0.3);
      sph(0.46, '#FFFFFF', 0, 1.3, 0, [1, 0.6, 1], true);
      sph(0.34, '#FFFFFF', 0.02, 1.55, 0, [1, 0.65, 1], true);
      sph(0.2, '#FFFFFF', 0, 1.76, 0, [1, 0.7, 1], true);
      cherry(0.0, 1.95, 0, 0.9);
      for (let i = 0; i < 5; i++) {
        const st = box(0.18, 0.07, 0.07, i % 2 ? '#FFFFFF' : '#EF4444', 0.1 + i * 0.0, 1.5 + i * 0.12, -0.1, true);
        st.rotation.z = -0.55;
        st.position.x = 0.08 + i * 0.09;
        st.position.y = 1.55 + i * 0.1;
      }
      const wafer = box(0.18, 0.7, 0.04, '#D97706', -0.32, 1.65, 0.05, true);
      wafer.rotation.z = 0.35;
      c.addSprinkles(8, 0.05, 0.4, 1.5);
      return { crumbColor: '#FBCFE8', faceY: 0.56, faceZ: 0.56, faceW: 0.96, faceTilt: -0.12 };
    }

    // ───────── 17: Pirate Cove ─────────
    case 'treasure_cake': {
      box(1.6, 0.62, 1.1, '#92400E', 0, 0.31, 0, false, 0.6);
      for (const x of [-0.55, 0.55]) box(0.13, 0.66, 1.14, '#FACC15', x, 0.31, 0, false, 0.25).material = mat('#FACC15', 0.2, 0.75);
      const lid = put(
        new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 22, 1, false, 0, Math.PI), mat('#A24E12', 0.55)),
        0,
        0.62,
        0
      );
      lid.rotation.z = Math.PI / 2;
      for (const x of [-0.55, 0.55]) {
        const band = put(new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.13, 22, 1, false, 0, Math.PI), mat('#FACC15', 0.2, 0.75)), x, 0.62, 0);
        band.rotation.z = Math.PI / 2;
      }
      box(0.2, 0.22, 0.06, '#FACC15', 0, 0.62, 0.57, false, 0.2).material = mat('#FACC15', 0.2, 0.8);
      sph(0.035, '#1C1917', 0, 0.62, 0.61);
      // spilling gold coins & gems on the lid
      for (let i = 0; i < 9; i++) {
        const a = i * 2.1;
        const coin = put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 14), mat('#FACC15', 0.2, 0.8)), Math.cos(a) * 0.45, 1.08 + (i % 3) * 0.02, Math.sin(a) * 0.12 - 0.05, true);
        coin.rotation.set(Math.cos(a) * 0.5, a, Math.sin(a) * 0.4);
      }
      sph(0.09, '#38BDF8', -0.25, 1.15, 0.0, [1, 1, 1], true, 0.1);
      sph(0.09, '#F43F5E', 0.22, 1.16, -0.05, [1, 1, 1], true, 0.1);
      sph(0.09, '#4ADE80', 0.0, 1.17, 0.1, [1, 1, 1], true, 0.1);
      return { crumbColor: '#C68B59', faceY: 0.33, faceZ: 0.54, faceW: 1.0, faceTilt: -0.05 };
    }
    case 'skull_cupcake': {
      const liner = put(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.54, 0.62, 18), mat('#1F2937', 0.55)), 0, 0.31, 0);
      void liner;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const st = box(0.06, 0.6, 0.04, '#E5E7EB', Math.cos(a) * 0.63, 0.31, Math.sin(a) * 0.63);
        st.rotation.y = -a + Math.PI / 2;
        st.rotation.z = 0.0;
      }
      sph(0.78, '#7C3AED', 0, 0.78, 0, [1, 0.56, 1]);
      sph(0.54, '#A78BFA', 0, 1.12, 0, [1, 0.62, 1], true);
      // tiny skull topper
      sph(0.2, '#F8FAFC', 0, 1.5, -0.02, [1, 0.95, 1], true, 0.4);
      box(0.18, 0.1, 0.16, '#F8FAFC', 0, 1.34, 0.0, true, 0.4);
      sph(0.055, '#111827', -0.075, 1.52, 0.15, [1, 1.2, 0.5], true);
      sph(0.055, '#111827', 0.075, 1.52, 0.15, [1, 1.2, 0.5], true);
      for (const s of [-1, 1]) {
        const bone = box(0.45, 0.06, 0.06, '#F8FAFC', 0, 1.3, -0.25, true, 0.4);
        bone.rotation.z = s * 0.4;
      }
      c.addSprinkles(12, 0.2, 0.66, 1.08);
      return { crumbColor: '#C4B5FD', faceY: 0.88, faceZ: 0.78, faceW: 1.12, faceTilt: -0.34 };
    }

    // ───────── 18: Jungle Brunch ─────────
    case 'pineapple_cake': {
      cyl(0.86, 0.88, 0.95, '#FACC15', 0.48, 0.45);
      cyl(0.88, 0.88, 0.1, '#F59E0B', 0.06, 0.45);
      tor(0.86, 0.06, '#FDE68A', 0.97, true);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const ring = put(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 8, 16), mat('#FDBA74', 0.3)), Math.cos(a) * 0.52, 1.03, Math.sin(a) * 0.52, true);
        ring.rotation.x = Math.PI / 2;
        sph(0.07, '#E11D48', Math.cos(a) * 0.52, 1.08, Math.sin(a) * 0.52, [1, 1, 1], true, 0.2);
      }
      // leafy crown
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const leaf = cone(0.09, 0.6 - (i % 2) * 0.12, i % 2 ? '#16A34A' : '#22C55E', Math.cos(a) * 0.14, 1.28, Math.sin(a) * 0.14, true, 6);
        leaf.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38);
      }
      return { crumbColor: '#FDE68A', faceY: 0.52, faceZ: 0.9, faceW: 1.2, faceTilt: -0.15 };
    }
    case 'fruit_tart': {
      cyl(0.92, 0.8, 0.62, '#E8B66B', 0.31, 0.55);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        sph(0.075, '#D99A4E', Math.cos(a) * 0.92, 0.62, Math.sin(a) * 0.92, [1, 0.8, 1], true, 0.5);
      }
      cyl(0.84, 0.84, 0.08, '#FDE68A', 0.64, 0.2);
      const berryCols = ['#E11D48', '#4338CA', '#F97316', '#84CC16'];
      for (let ring = 0; ring < 3; ring++) {
        const n = 6 + ring * 5;
        const rr = 0.18 + ring * 0.27;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring;
          const col = berryCols[(i + ring) % 4];
          if (col === '#84CC16') {
            const kiwi = put(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12), mat('#84CC16', 0.25)), Math.cos(a) * rr, 0.72, Math.sin(a) * rr, true);
            kiwi.rotation.z = 0.1;
          } else sph(0.1, col, Math.cos(a) * rr, 0.72, Math.sin(a) * rr, [1, 0.9, 1], true, 0.15);
        }
      }
      sph(0.17, '#E11D48', 0, 0.82, 0, [1, 1, 1], true, 0.15);
      cone(0.05, 0.1, '#16A34A', 0, 0.98, 0, true, 6);
      return { crumbColor: '#F3C178', faceY: 0.34, faceZ: 0.88, faceW: 1.05, faceTilt: -0.12 };
    }

    // ───────── 19: Desert Oasis ─────────
    case 'pyramid_cake': {
      box(1.7, 0.78, 1.7, '#F3D08A', 0, 0.39, 0, false, 0.6);
      box(1.36, 0.3, 1.36, '#E3B96C', 0, 0.93, 0, true, 0.6);
      box(1.02, 0.3, 1.02, '#F3D08A', 0, 1.23, 0, true, 0.6);
      box(0.68, 0.3, 0.68, '#E3B96C', 0, 1.53, 0, true, 0.6);
      const cap = cone(0.28, 0.34, '#FACC15', 0, 1.85, 0, true, 4);
      cap.rotation.y = Math.PI / 4;
      cap.material = mat('#FACC15', 0.2, 0.8);
      sph(0.06, '#38BDF8', 0, 1.7, 0.2, [1, 1, 1], true, 0.1);
      for (const y of [0.93, 1.23, 1.53]) {
        const trim = box(y === 0.93 ? 1.4 : y === 1.23 ? 1.06 : 0.72, 0.04, y === 0.93 ? 1.4 : y === 1.23 ? 1.06 : 0.72, '#FACC15', 0, y + 0.15, 0, true, 0.3);
        trim.material = mat('#FACC15', 0.25, 0.7);
      }
      // hieroglyph dots
      for (let i = 0; i < 5; i++) box(0.07, 0.07, 0.02, '#92400E', -0.45 + i * 0.22, 0.12, 0.855, false, 0.6);
      return { crumbColor: '#F3D08A', faceY: 0.4, faceZ: 0.86, faceW: 1.1, faceTilt: -0.08 };
    }
    case 'baklava': {
      const layers = ['#E9B84C', '#C98A22', '#E9B84C', '#C98A22'];
      layers.forEach((col, i) => box(1.5, 0.15, 1.5, col, 0, 0.075 + i * 0.15, 0, false, 0.5));
      box(1.56, 0.06, 1.56, '#F59E0B', 0, 0.63, 0, true, 0.15).material = mat('#F59E0B', 0.12, 0.2);
      for (let i = -2; i <= 2; i++) {
        const len = Math.SQRT2 * (1.5 - Math.abs(i * 0.26 * 1)) - 0.1;
        const d1 = box(len, 0.02, 0.03, '#8A5A12', i * 0.26 * 0.5, 0.665, i * 0.26 * 0.5, true, 0.6);
        d1.rotation.y = Math.PI / 4;
        const d2 = box(len, 0.02, 0.03, '#8A5A12', i * 0.26 * 0.5, 0.665, -i * 0.26 * 0.5, true, 0.6);
        d2.rotation.y = -Math.PI / 4;
      }
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        const r = 0.2 + (i % 5) * 0.12;
        sph(0.05, '#84CC16', Math.cos(a) * r, 0.7, Math.sin(a) * r, [1, 0.7, 1], true, 0.5);
      }
      sph(0.1, '#84CC16', 0, 0.74, 0, [1, 0.7, 1], true, 0.5);
      return { crumbColor: '#E9B84C', faceY: 0.32, faceZ: 0.76, faceW: 1.0, faceTilt: -0.08 };
    }

    // ───────── 20: Medieval Banquet ─────────
    case 'trifle': {
      cyl(0.56, 0.56, 0.08, '#CBD5E1', 0.04, 0.2, 24).material = mat('#CBD5E1', 0.15, 0.6);
      cyl(0.1, 0.14, 0.36, '#CBD5E1', 0.26, 0.15, 12).material = mat('#CBD5E1', 0.15, 0.6);
      // layered bands (jam, cake, custard, berries)
      const bandDefs: [string, number, number][] = [
        ['#DC2626', 0.38, 0.62],
        ['#FCD34D', 0.62, 0.86],
        ['#FEF3C7', 0.86, 1.1],
        ['#F472B6', 1.1, 1.3],
      ];
      const rAt = (y: number) => 0.5 + ((y - 0.38) / 0.92) * 0.3;
      bandDefs.forEach(([col, y0, y1]) => cyl(rAt(y1) - 0.005, rAt(y0) - 0.005, y1 - y0, col, (y0 + y1) / 2, 0.3, 24));
      const glass = put(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.81, 0.51, 0.94, 24, 1, true),
          mat('#E0F2FE', 0.08, 0.1, { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })
        ),
        0,
        0.85,
        0
      );
      void glass;
      tor(0.81, 0.035, '#BAE6FD', 1.32, false, 0.1);
      sph(0.5, '#FFFFFF', 0, 1.42, 0, [1, 0.55, 1], true);
      for (const [x, z] of [[-0.25, 0.1], [0.25, 0.0], [0, -0.25]] as [number, number][]) {
        sph(0.13, '#E11D48', x, 1.62, z, [1, 1.1, 1], true, 0.2);
      }
      cone(0.06, 0.16, '#16A34A', 0, 1.75, 0, true, 6);
      return { crumbColor: '#FDE68A', faceY: 0.82, faceZ: 0.67, faceW: 1.0, faceTilt: -0.2 };
    }
    case 'honey_cake': {
      for (let i = 0; i < 7; i++) cyl(0.85, 0.85, 0.17, i % 2 ? '#FFF1D0' : '#D49A4A', 0.085 + i * 0.17, 0.5);
      cyl(0.82, 0.82, 0.07, '#F59E0B', 1.22, 0.12).material = mat('#F59E0B', 0.1, 0.15);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.3) continue;
        put(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12 + (i % 3) * 0.08, 4, 6), mat('#F59E0B', 0.12, 0.15)), Math.cos(a) * 0.82, 1.1, Math.sin(a) * 0.82, true);
      }
      for (const [x, z] of [[-0.3, -0.1], [0.0, 0.1], [0.3, -0.15], [0.1, -0.35], [-0.2, 0.25]] as [number, number][]) {
        put(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 6), mat('#FACC15', 0.25, 0.3)), x, 1.33, z, true);
      }
      // little bee
      sph(0.09, '#FACC15', 0.35, 1.52, 0.2, [1, 0.9, 1.3], true);
      box(0.1, 0.03, 0.04, '#111827', 0.35, 1.53, 0.2, true);
      sph(0.06, '#E0F2FE', 0.35, 1.6, 0.2, [1.4, 0.3, 1], true);
      return { crumbColor: '#E8B96A', faceY: 0.62, faceZ: 0.88, faceW: 1.2, faceTilt: -0.2 };
    }

    // ───────── 21: Harvest Farm ─────────
    case 'harvest_cake': {
      cyl(0.88, 0.9, 0.5, '#B45F2A', 0.25, 0.5);
      cyl(0.9, 0.9, 0.12, '#FDECC8', 0.56, 0.35);
      cyl(0.86, 0.88, 0.4, '#C77C3A', 0.82, 0.5);
      cyl(0.84, 0.84, 0.06, '#8A4B14', 1.04, 0.15).material = mat('#8A4B14', 0.15, 0.1);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const lf = cone(0.15, 0.3, ['#DC2626', '#F97316', '#EAB308'][i % 3], Math.cos(a) * 0.62, 1.1, Math.sin(a) * 0.62, true, 3);
        lf.scale.set(1, 1, 0.3);
        lf.rotation.set(Math.PI / 2 - 0.3, a * 2, 0);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const ap = sph(0.15, '#EF4444', Math.cos(a) * 0.28, 1.14, Math.sin(a) * 0.28, [1, 0.55, 0.45], true, 0.25);
        ap.rotation.y = -a;
      }
      for (const s of [-1, 1]) {
        const cs = put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), mat('#6B3E1B', 0.6)), s * 0.12, 1.22, -0.02, true);
        cs.rotation.z = Math.PI / 2 - s * 0.3;
      }
      sph(0.12, '#F59E0B', 0, 1.22, 0.0, [1, 0.8, 1], true, 0.15);
      return { crumbColor: '#D49A63', faceY: 0.55, faceZ: 0.92, faceW: 1.2, faceTilt: -0.18 };
    }
    case 'acorn_muffin': {
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.54, 0.62, 18), mat('#9A3412', 0.55)), 0, 0.31, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.26;
        const st = box(0.05, 0.6, 0.03, '#FDBA74', Math.cos(a) * 0.63, 0.31, Math.sin(a) * 0.63);
        st.rotation.y = -a + Math.PI / 2;
      }
      sph(0.8, '#D6A25B', 0, 0.8, 0, [1, 0.62, 1]);
      // acorn cap on top
      const cap = put(
        new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat('#6B3E1B', 0.5)),
        0,
        1.1,
        0,
        true
      );
      cap.scale.set(1, 0.85, 1);
      for (let i = 0; i < 4; i++) tor(0.38 - i * 0.07, 0.015, '#4A2A10', 1.16 + i * 0.07, true, 0.6);
      cyl(0.03, 0.045, 0.18, '#4A2A10', 1.56, 0.6, 8, true);
      sph(0.16, '#E5B567', 0, 1.0, 0.36, [1, 0.8, 0.6], true);
      c.addSprinkles(10, 0.45, 0.75, 1.0);
      return { crumbColor: '#E5B567', faceY: 0.88, faceZ: 0.78, faceW: 1.12, faceTilt: -0.34 };
    }

    // ───────── 22: Coral Reef Café ─────────
    case 'pearl_cake': {
      cyl(0.88, 0.9, 0.62, '#FBCFE8', 0.31, 0.35);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.34) continue;
        const rib = box(0.1, 0.5, 0.07, '#F9A8D4', Math.cos(a) * 0.89, 0.3, Math.sin(a) * 0.89, false, 0.4);
        rib.rotation.y = -a + Math.PI / 2;
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        sph(0.09, '#F9A8D4', Math.cos(a) * 0.88, 0.64, Math.sin(a) * 0.88, [1, 0.7, 1], true);
      }
      cyl(0.78, 0.78, 0.05, '#FFF1F7', 0.64, 0.3);
      // open clam lid
      const lid = put(
        new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat('#F9A8D4', 0.35, 0.05, { side: THREE.DoubleSide })),
        0,
        0.7,
        -0.7,
        true
      );
      lid.scale.set(1, 0.8, 0.9);
      lid.rotation.x = -1.2;
      const pearl = sph(0.3, '#FFFFFF', 0, 0.95, 0.0, [1, 1, 1], true, 0.08);
      pearl.material = mat('#FFFFFF', 0.08, 0.05);
      sph(0.06, '#FFFFFF', -0.1, 1.07, 0.1, [1, 1, 1], true, 0.1);
      return { crumbColor: '#FBCFE8', faceY: 0.34, faceZ: 0.92, faceW: 1.15, faceTilt: -0.1 };
    }
    case 'jelly_cake': {
      cyl(0.9, 0.92, 0.35, '#FDF2F8', 0.18, 0.35);
      const dome = put(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.88, 26, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          mat('#38BDF8', 0.06, 0.05, { transparent: true, opacity: 0.88 })
        ),
        0,
        0.35,
        0,
        true
      );
      dome.scale.y = 1.05;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const r = 0.15 + (i % 4) * 0.17;
        sph(0.045, '#FDE047', Math.cos(a) * r, 0.62 + (1 - r) * 0.35, Math.sin(a) * r, [1, 1, 1], true, 0.15);
      }
      c.addCreamPuffs(10, 0.82, 0.45, '#FFFFFF', 0.12);
      cherry(0, 1.3, -0.05, 1.0);
      return { crumbColor: '#BAE6FD', faceY: 0.62, faceZ: 0.8, faceW: 1.05, faceTilt: -0.3 };
    }

    // ───────── 23: Neon Arcade ─────────
    case 'pixel_cake': {
      box(1.55, 0.85, 1.3, '#312E81', 0, 0.425, 0, false, 0.35);
      box(1.6, 0.2, 1.35, '#F0ABFC', 0, 0.95, 0, true, 0.3);
      for (const [w, d, x, z] of [[1.64, 0.05, 0, 0.66], [1.64, 0.05, 0, -0.66], [0.05, 1.34, 0.8, 0], [0.05, 1.34, -0.8, 0]] as [number, number, number, number][]) {
        const e = glowMesh(new THREE.BoxGeometry(w, 0.05, d), '#22D3EE');
        put(e, x, 1.06, z, true);
      }
      for (const [w, d, x, z] of [[1.6, 0.05, 0, 0.66], [1.6, 0.05, 0, -0.66]] as [number, number, number, number][]) {
        put(glowMesh(new THREE.BoxGeometry(w, 0.05, d), '#F472B6'), x, 0.04, z);
      }
      // pixel heart
      const heart = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
      heart.forEach((row, r) => {
        for (let ci = 0; ci < row.length; ci++) {
          if (row[ci] !== '#') continue;
          put(
            glowMesh(new THREE.BoxGeometry(0.15, 0.12, 0.15), ci % 2 ? '#FB7185' : '#F43F5E'),
            (ci - 3) * 0.16,
            1.18,
            (r - 2.5) * 0.16 - 0.05,
            true
          );
        }
      });
      return { crumbColor: '#C4B5FD', faceY: 0.45, faceZ: 0.66, faceW: 1.12, faceTilt: -0.05, darkSurface: true };
    }
    case 'soda_float': {
      cyl(0.6, 0.5, 1.0, '#22D3EE', 0.5, 0.15, 24);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2;
        sph(0.04, '#CFFAFE', Math.cos(a) * 0.3, 0.25 + (i % 5) * 0.14, Math.sin(a) * 0.3 - 0.1, [1, 1, 1], false, 0.1);
      }
      tor(0.6, 0.04, '#E0F2FE', 1.0, false, 0.1);
      cyl(0.58, 0.58, 0.08, '#CFFAFE', 1.02, 0.4);
      sph(0.44, '#FFFFFF', 0, 1.28, 0, [1, 0.9, 1], true);
      sph(0.3, '#FBCFE8', -0.12, 1.52, 0.04, [1, 0.9, 1], true);
      cherry(0.0, 1.8, 0.0, 0.9);
      for (let i = 0; i < 6; i++) {
        const st = box(0.16, 0.07, 0.07, i % 2 ? '#FFFFFF' : '#EF4444', 0.0, 0.0, 0.0, true);
        st.rotation.z = -0.45;
        st.position.set(0.15 + i * 0.07, 1.4 + i * 0.1, -0.12);
      }
      return { crumbColor: '#A5F3FC', faceY: 0.5, faceZ: 0.58, faceW: 0.95, faceTilt: -0.08 };
    }

    // ───────── 24: Volcano Forge ─────────
    case 'volcano_cake': {
      cyl(0.36, 0.92, 1.3, '#5C2E18', 0.65, 0.45, 28);
      cyl(0.5, 0.5, 0.06, '#3B1D10', 1.33, 0.5, 20);
      put(glowMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20), '#FB923C'), 0, 1.38, 0, true);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.55) continue;
        const r = 0.75;
        const fl = put(
          glowMesh(new THREE.CapsuleGeometry(0.06, 0.5 + (i % 3) * 0.15, 4, 6), i % 2 ? '#FDBA74' : '#F97316'),
          Math.cos(a) * 0.62,
          0.72,
          Math.sin(a) * 0.62,
          true
        );
        fl.rotation.set(Math.sin(a) * 0.36, 0, -Math.cos(a) * 0.36);
        void r;
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3;
        const rock = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.09 + (i % 3) * 0.03, 0), mat('#27272A', 0.8)), Math.cos(a) * 0.85, 0.1, Math.sin(a) * 0.85, true);
        rock.scale.set(1, 0.7, 1);
      }
      const f1 = put(glowMesh(new THREE.ConeGeometry(0.1, 0.38, 8), '#FDE047'), 0.05, 1.62, 0.0);
      const f2 = put(glowMesh(new THREE.ConeGeometry(0.08, 0.3, 8), '#F97316'), -0.12, 1.56, 0.06);
      flames.push(f1, f2);
      garnishes.push(f1, f2);
      for (const [x, y, z, r] of [[0.12, 1.95, -0.05, 0.12], [-0.05, 2.15, 0.0, 0.09]] as [number, number, number, number][]) {
        sph(r, '#A8A29E', x, y, z, [1, 0.8, 1], true, 0.9);
      }
      return { crumbColor: '#6B3E1B', faceY: 0.42, faceZ: 0.74, faceW: 1.08, faceTilt: -0.4, darkSurface: true };
    }
    case 'lava_cake': {
      cyl(0.82, 0.84, 0.8, '#4A2418', 0.4, 0.35);
      put(glowMesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 26), '#FB923C'), 0, 0.82, 0, true);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.25;
        const cr = put(glowMesh(new THREE.BoxGeometry(0.62, 0.03, 0.05), '#FDE047'), Math.cos(a) * 0.1, 0.86, Math.sin(a) * 0.1, true);
        cr.rotation.y = a;
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.4) continue;
        put(glowMesh(new THREE.CapsuleGeometry(0.06, 0.18 + (i % 2) * 0.1, 4, 6), '#F97316'), Math.cos(a) * 0.82, 0.62, Math.sin(a) * 0.82, true);
      }
      sph(0.14, '#BE123C', 0.1, 1.0, 0.0, [1, 1, 1], true, 0.2);
      sph(0.14, '#BE123C', -0.12, 0.98, -0.1, [1, 1, 1], true, 0.2);
      sph(0.22, '#FEF3C7', 0.0, 1.05, -0.3, [1, 0.85, 1], true);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.3;
        sph(0.025, '#FFFFFF', Math.cos(a) * 0.5, 0.88, Math.sin(a) * 0.5, [1, 0.5, 1], true, 0.6);
      }
      return { crumbColor: '#7C2D12', faceY: 0.42, faceZ: 0.86, faceW: 1.15, faceTilt: -0.12, darkSurface: true };
    }

    // ───────── 25: Cloud Palace ─────────
    case 'cloud_cake': {
      cyl(0.88, 0.9, 0.8, '#FFFFFF', 0.4, 0.5);
      cyl(0.9, 0.9, 0.06, '#BAE6FD', 0.06, 0.4);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.75) continue;
        sph(0.27 + (i % 3) * 0.03, '#FFFFFF', Math.cos(a) * 0.74, 0.74, Math.sin(a) * 0.74, [1, 0.8, 1], true, 0.6);
      }
      sph(0.42, '#FFFFFF', 0, 1.08, -0.05, [1, 0.8, 1], true, 0.6);
      sph(0.3, '#FFFFFF', -0.3, 1.0, 0.15, [1, 0.8, 1], true, 0.6);
      sph(0.3, '#FFFFFF', 0.32, 1.0, 0.12, [1, 0.8, 1], true, 0.6);
      [['#EF4444', 0.34], ['#FACC15', 0.26], ['#38BDF8', 0.18]].forEach(([col, r]) => {
        const arc = put(new THREE.Mesh(new THREE.TorusGeometry(r as number, 0.04, 8, 20, Math.PI), mat(col as string, 0.35)), 0, 1.3, -0.05, true);
        arc.rotation.y = 0;
      });
      c.addSprinkles(12, 0.2, 0.75, 1.1);
      return { crumbColor: '#E0F2FE', faceY: 0.42, faceZ: 0.9, faceW: 1.18, faceTilt: -0.15 };
    }
    case 'angel_cake': {
      cyl(0.9, 0.92, 0.8, '#FFF7ED', 0.4, 0.45);
      cyl(0.68, 0.7, 0.5, '#FFFFFF', 1.05, 0.45);
      cyl(0.48, 0.5, 0.4, '#FFF7ED', 1.5, 0.45);
      tor(0.9, 0.05, '#FDE68A', 0.82, true);
      tor(0.68, 0.045, '#FDE68A', 1.31, true);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.1;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.35) continue;
        put(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12 + (i % 3) * 0.06, 4, 6), mat('#FFFFFF', 0.3)), Math.cos(a) * 0.68, 1.22, Math.sin(a) * 0.68, true);
      }
      const halo = put(glowMesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24), '#FDE047'), 0, 2.0, 0, true);
      halo.rotation.x = Math.PI / 2;
      sph(0.11, '#FDE047', 0, 1.78, 0, [1, 1, 1], true, 0.2).material = mat('#FACC15', 0.2, 0.7);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const f = sph(0.16 - i * 0.02, '#FFFFFF', s * (0.62 + i * 0.12), 1.35 + i * 0.1, -0.5, [0.55, 1.6, 0.3], true, 0.5);
          f.rotation.z = s * (0.6 + i * 0.18);
        }
      }
      for (const [x, y, z] of [[-0.85, 1.7, 0.2], [0.8, 1.9, 0.1], [0.5, 2.15, -0.3]] as [number, number, number][]) {
        put(glowMesh(new THREE.OctahedronGeometry(0.07, 0), '#FDE68A'), x, y, z, true);
      }
      return { crumbColor: '#FEF3C7', faceY: 0.42, faceZ: 0.93, faceW: 1.15, faceTilt: -0.12 };
    }
  }
  return null;
}

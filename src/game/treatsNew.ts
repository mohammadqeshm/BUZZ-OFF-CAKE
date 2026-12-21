import * as THREE from 'three';
import { TreatKind } from './types';
import { TreatCtx, TreatResult } from './treatsExtra';

/** Cakes & treats for stages 26-30. Returns null for kinds handled elsewhere. */
export function buildNewTreat(kind: TreatKind, c: TreatCtx): TreatResult | null {
  const { body, garnishes, mat } = c;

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

  switch (kind) {
    // ───────── 26: Fairy Mushroom Grove ─────────
    case 'mushroom_cake': {
      cyl(0.8, 0.84, 0.62, '#FDE7C8', 0.31, 0.5);
      tor(0.8, 0.06, '#65A30D', 0.62, true, 0.6);
      sph(0.98, '#EF4444', 0, 0.98, -0.02, [1, 0.6, 1], false, 0.28);
      for (const [x, y, z, r] of [
        [0.0, 1.5, 0.0, 0.14],
        [0.5, 1.36, 0.25, 0.12],
        [-0.5, 1.36, 0.2, 0.13],
        [0.3, 1.26, -0.5, 0.12],
        [-0.34, 1.3, -0.46, 0.11],
        [0.78, 1.0, -0.18, 0.1],
        [-0.8, 1.0, -0.1, 0.1],
      ] as [number, number, number, number][]) {
        sph(r, '#FFFFFF', x, y, z, [1, 0.45, 1], true, 0.5);
      }
      // tiny glowing toadstools & fairy lights
      for (const [x, z, s] of [[-0.95, 0.5, 1], [0.98, 0.45, 0.8]] as [number, number, number][]) {
        cyl(0.04 * s, 0.05 * s, 0.2 * s, '#FEF3C7', 0.1 * s + 0.05, 0.5, 8, true).position.set(x, 0.1 * s + 0.1, z);
        sph(0.14 * s, '#A855F7', x, 0.24 * s + 0.12, z, [1, 0.6, 1], true);
      }
      for (const [x, y, z] of [[-0.6, 1.8, 0.3], [0.7, 1.9, -0.1], [0.1, 2.1, 0.2]] as [number, number, number][]) {
        put(glowMesh(new THREE.OctahedronGeometry(0.07, 0), '#FDE68A'), x, y, z, true);
      }
      return { crumbColor: '#FDE7C8', faceY: 0.34, faceZ: 0.84, faceW: 1.1, faceTilt: -0.12 };
    }
    case 'fairy_cupcake': {
      cyl(0.6, 0.46, 0.7, '#C4B5FD', 0.35, 0.4, 22);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.5) continue;
        const st = box(0.05, 0.68, 0.03, '#A78BFA', Math.cos(a) * 0.53, 0.35, Math.sin(a) * 0.53);
        st.rotation.y = -a + Math.PI / 2;
      }
      sph(0.55, '#F9A8D4', 0, 0.8, 0, [1, 0.7, 1], false, 0.3);
      sph(0.4, '#FBCFE8', 0, 1.1, 0, [1, 0.75, 1], false, 0.3);
      sph(0.22, '#FDE7F3', 0, 1.34, 0, [1, 0.8, 1], false, 0.3);
      put(glowMesh(new THREE.OctahedronGeometry(0.15, 0), '#FDE047'), 0, 1.68, 0, true);
      for (const s of [-1, 1]) {
        const w = sph(0.3, '#BAE6FD', s * 0.5, 1.42, -0.18, [0.22, 1.1, 0.55], true, 0.15);
        w.rotation.z = -s * 0.7;
        const w2 = sph(0.2, '#E0F2FE', s * 0.42, 1.18, -0.2, [0.2, 0.8, 0.45], true, 0.15);
        w2.rotation.z = s * 0.9;
      }
      c.addSprinkles(10, 0.1, 0.45, 1.0);
      return { crumbColor: '#F9A8D4', faceY: 0.36, faceZ: 0.55, faceW: 0.9, faceTilt: -0.12 };
    }

    // ───────── 27: Toy Workshop ─────────
    case 'block_cake': {
      box(1.6, 0.64, 1.2, '#EF4444', 0, 0.32, 0, false, 0.35);
      box(1.2, 0.5, 0.96, '#3B82F6', 0, 0.89, -0.02, false, 0.35);
      box(0.76, 0.46, 0.7, '#FACC15', 0, 1.37, -0.04, false, 0.35);
      const studs: [number, number, number, string][] = [
        [-0.45, 1.17, 0.0, '#3B82F6'], [0.45, 1.17, 0.0, '#3B82F6'], [0.0, 0.57, 0.0, '#EF4444'],
      ];
      void studs;
      for (const [x, z] of [[-0.5, 0.25], [0.5, 0.25], [-0.5, -0.25], [0.5, -0.25], [0, 0.25], [0, -0.25]] as [number, number][]) {
        cyl(0.13, 0.13, 0.1, '#EF4444', 0.69, 0.35, 14, true).position.set(x, 0.69, z);
      }
      for (const [x, z] of [[-0.3, 0.2], [0.3, 0.2], [-0.3, -0.22], [0.3, -0.22]] as [number, number][]) {
        cyl(0.12, 0.12, 0.1, '#3B82F6', 1.19, 0.35, 14, true).position.set(x, 1.19, z);
      }
      for (const [x, z] of [[-0.18, 0.12], [0.18, 0.12], [-0.18, -0.2], [0.18, -0.2]] as [number, number][]) {
        cyl(0.1, 0.1, 0.1, '#FACC15', 1.65, 0.35, 14, true).position.set(x, 1.65, z);
      }
      // rubber duck topper
      sph(0.17, '#FDE047', 0.0, 1.88, -0.04, [1, 0.85, 1.1], true, 0.3);
      sph(0.11, '#FDE047', 0.0, 2.04, 0.06, [1, 1, 1], true, 0.3);
      cone(0.05, 0.1, '#FB923C', 0.0, 2.02, 0.17, true, 8).rotation.x = Math.PI / 2;
      box(0.45, 0.1, 0.03, '#FFFFFF', 0, 0.12, 0.61, true, 0.4);
      return { crumbColor: '#FCA5A5', faceY: 0.36, faceZ: 0.62, faceW: 1.2, faceTilt: -0.08 };
    }
    case 'teddy_cake': {
      cyl(0.82, 0.86, 0.8, '#C68642', 0.4, 0.55);
      cyl(0.84, 0.84, 0.1, '#F5DEB3', 0.84, 0.4);
      for (const s of [-1, 1]) {
        sph(0.27, '#C68642', s * 0.66, 1.0, -0.05, [1, 1, 0.7], false, 0.6);
        sph(0.15, '#F9C6A8', s * 0.66, 1.0, 0.04, [1, 1, 0.5], false, 0.6);
        sph(0.16, '#C68642', s * 0.62, 0.1, 0.78, [1.2, 0.8, 1.2], true, 0.6);
      }
      sph(0.3, '#F5DEB3', 0, 1.05, 0.1, [1.2, 0.7, 1], true, 0.5);
      sph(0.07, '#3B2412', 0, 1.1, 0.34, [1.2, 0.8, 0.8], true, 0.3);
      // bow tie
      cone(0.13, 0.22, '#EF4444', -0.14, 0.62, 0.8, true, 10).rotation.z = Math.PI / 2;
      cone(0.13, 0.22, '#EF4444', 0.14, 0.62, 0.8, true, 10).rotation.z = -Math.PI / 2;
      sph(0.06, '#B91C1C', 0, 0.62, 0.82, [1, 1, 1], true);
      c.addSprinkles(8, 0.2, 0.7, 0.9);
      return { crumbColor: '#D9A066', faceY: 0.36, faceZ: 0.86, faceW: 1.1, faceTilt: -0.12 };
    }

    // ───────── 28: Lantern Night Market ─────────
    case 'mooncake': {
      cyl(0.92, 0.94, 0.56, '#C2751F', 0.28, 0.45);
      tor(0.93, 0.045, '#8B4A12', 0.54, true);
      cyl(0.72, 0.74, 0.5, '#D68A2D', 0.8, 0.45);
      tor(0.74, 0.04, '#8B4A12', 1.05, true);
      cyl(0.5, 0.52, 0.12, '#E9A84B', 1.1, 0.4);
      // embossed flower on top
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        sph(0.1, '#B8691B', Math.cos(a) * 0.27, 1.19, Math.sin(a) * 0.27, [1, 0.4, 1.7], true, 0.5).rotation.y = -a;
      }
      sph(0.1, '#FACC15', 0, 1.2, 0, [1, 0.5, 1], true, 0.3);
      // red ribbon & lucky charm
      tor(0.93, 0.05, '#DC2626', 0.3, true, 0.4);
      for (const s of [-1, 1]) cone(0.1, 0.34, '#DC2626', s * 0.1, 0.12, 0.98, true, 8).rotation.z = Math.PI + s * 0.25;
      sph(0.09, '#FACC15', 0, 0.3, 0.97, [1, 1, 0.5], true, 0.2);
      for (const [x, y, z] of [[-0.6, 1.45, 0.1], [0.6, 1.55, -0.1], [0.0, 1.75, 0.2]] as [number, number, number][]) {
        put(glowMesh(new THREE.OctahedronGeometry(0.07, 0), '#FDE68A'), x, y, z, true);
      }
      return { crumbColor: '#D68A2D', faceY: 0.3, faceZ: 0.93, faceW: 1.2, faceTilt: -0.1 };
    }
    case 'lantern_cake': {
      cyl(0.32, 0.38, 0.14, '#FACC15', 1.58, 0.3, 20).material = mat('#FACC15', 0.25, 0.7);
      sph(0.78, '#F97316', 0, 0.86, 0, [1, 0.88, 1], false, 0.4);
      for (let i = 0; i < 6; i++) {
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.028, 6, 28), mat('#FACC15', 0.25, 0.7));
        t.scale.set(1, 0.88, 1);
        t.position.set(0, 0.86, 0);
        t.rotation.y = (i / 6) * Math.PI;
        put(t, 0, 0.86, 0, true);
      }
      cyl(0.36, 0.3, 0.14, '#FACC15', 0.14, 0.3, 20).material = mat('#FACC15', 0.25, 0.7);
      // swinging tassel
      cyl(0.012, 0.012, 0.3, '#DC2626', 1.92, 0.5, 6, true);
      sph(0.07, '#DC2626', 0, 2.1, 0, [1, 1.3, 1], true);
      tor(0.12, 0.03, '#FACC15', 1.74, true);
      put(glowMesh(new THREE.OctahedronGeometry(0.08, 0), '#FDE68A'), 0.5, 1.9, 0.1, true);
      return { crumbColor: '#FDBA74', faceY: 0.86, faceZ: 0.74, faceW: 1.1, faceTilt: -0.05 };
    }

    // ───────── 29: Crystal Cave ─────────
    case 'geode_cake': {
      cyl(0.92, 0.96, 0.84, '#475569', 0.42, 0.9);
      cyl(0.94, 0.94, 0.05, '#94A3B8', 0.15, 0.6);
      cyl(0.82, 0.82, 0.06, '#7C3AED', 0.86, 0.3);
      cyl(0.66, 0.66, 0.06, '#C4B5FD', 0.9, 0.25);
      // glittering crystal cluster
      const cols = ['#A78BFA', '#67E8F9', '#F0ABFC', '#C4B5FD', '#5EEAD4'];
      for (let i = 0; i < 11; i++) {
        const a = i * 2.3;
        const r = (i % 4) * 0.13;
        const h = 0.35 + ((i * 7) % 5) * 0.09;
        const m = put(
          glowMesh(new THREE.CylinderGeometry(0.0, 0.1 + (i % 3) * 0.02, h, 6), cols[i % cols.length]),
          Math.cos(a) * r,
          0.92 + h / 2,
          Math.sin(a) * r - 0.02,
          true
        );
        m.rotation.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
      }
      for (const [x, y, z] of [[-0.55, 0.3, 0.78], [0.62, 0.25, 0.7]] as [number, number, number][]) {
        put(glowMesh(new THREE.OctahedronGeometry(0.1, 0), '#67E8F9'), x, y, z, true);
      }
      c.addSprinkles(8, 0.2, 0.7, 0.9);
      return { crumbColor: '#64748B', faceY: 0.42, faceZ: 0.94, faceW: 1.2, faceTilt: -0.1, darkSurface: true };
    }
    case 'gem_tart': {
      cyl(0.78, 0.7, 0.62, '#D9A066', 0.31, 0.55, 26);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const f = box(0.06, 0.58, 0.05, '#C98B4C', Math.cos(a) * 0.76, 0.31, Math.sin(a) * 0.76);
        f.rotation.y = -a + Math.PI / 2;
      }
      tor(0.74, 0.06, '#E8B57A', 0.62, true, 0.5);
      cyl(0.7, 0.7, 0.06, '#22D3EE', 0.62, 0.15);
      const cols = ['#F43F5E', '#FACC15', '#4ADE80', '#A78BFA', '#38BDF8', '#FB923C'];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const r = i === 0 ? 0 : 0.2 + (i % 3) * 0.17;
        const g = put(
          new THREE.Mesh(new THREE.OctahedronGeometry(0.13 + (i % 2) * 0.03, 0), mat(cols[i % cols.length], 0.1, 0.3)),
          Math.cos(a) * r,
          0.76,
          Math.sin(a) * r - 0.04,
          true
        );
        g.scale.y = 1.2;
        g.rotation.y = a;
      }
      return { crumbColor: '#D9A066', faceY: 0.3, faceZ: 0.78, faceW: 1.05, faceTilt: -0.1 };
    }

    // ───────── 30: Golden Honeycomb Hive ─────────
    case 'hive_cake': {
      cyl(0.9, 0.94, 0.46, '#F59E0B', 0.23, 0.4);
      cyl(0.78, 0.9, 0.38, '#FBBF24', 0.65, 0.4);
      cyl(0.62, 0.78, 0.34, '#F59E0B', 1.01, 0.4);
      cyl(0.44, 0.62, 0.3, '#FBBF24', 1.33, 0.4);
      cyl(0.2, 0.44, 0.24, '#F59E0B', 1.6, 0.4);
      sph(0.1, '#92400E', 0, 1.78, 0, [1, 1, 1], true);
      for (const [r, y] of [[0.94, 0.44], [0.9, 0.82], [0.78, 1.16], [0.62, 1.48]] as [number, number][]) tor(r, 0.04, '#B45309', y, true, 0.5);
      // dripping honey
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.2;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.35) continue;
        const len = 0.14 + (i % 3) * 0.1;
        put(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, len, 4, 6), mat('#FDE047', 0.15)), Math.cos(a) * 0.82, 0.78 - len / 2, Math.sin(a) * 0.82, true);
      }
      // little bees
      for (const [x, y, z] of [[-0.62, 1.5, 0.35], [0.58, 1.1, 0.5], [0.2, 1.95, 0.1]] as [number, number, number][]) {
        sph(0.07, '#FACC15', x, y, z, [1, 0.9, 1.3], true, 0.4);
        box(0.02, 0.075, 0.1, '#1C1109', x, y, z, true);
        sph(0.06, '#E0F2FE', x - 0.04, y + 0.06, z, [0.4, 0.2, 1.1], true, 0.2);
        sph(0.06, '#E0F2FE', x + 0.04, y + 0.06, z, [0.4, 0.2, 1.1], true, 0.2);
      }
      return { crumbColor: '#FBBF24', faceY: 0.26, faceZ: 0.94, faceW: 1.25, faceTilt: -0.12 };
    }
    case 'honey_pot': {
      cyl(0.64, 0.72, 1.0, '#F59E0B', 0.5, 0.15, 26);
      cyl(0.5, 0.58, 0.12, '#FDE68A', 0.98, 0.3);
      tor(0.64, 0.07, '#92400E', 1.02, false, 0.4);
      sph(0.58, '#FDE047', 0, 1.1, 0, [1, 0.28, 1], true, 0.1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.55) continue;
        const len = 0.18 + (i % 3) * 0.1;
        put(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, len, 4, 6), mat('#FACC15', 0.12)), Math.cos(a) * 0.64, 0.98 - len / 2, Math.sin(a) * 0.64, true);
      }
      // wooden dipper
      cyl(0.03, 0.03, 0.8, '#B45309', 1.5, 0.6, 8, true).position.set(0.2, 1.5, -0.05);
      const dip = sph(0.14, '#D97706', 0.2, 1.12, -0.05, [1, 0.9, 1], true, 0.6);
      void dip;
      for (let i = 0; i < 4; i++) tor(0.12, 0.018, '#92400E', 1.08 + i * 0.05, true).position.set(0.2, 1.08 + i * 0.05, -0.05);
      box(0.5, 0.26, 0.03, '#FEF3C7', 0, 0.28, 0.66, true, 0.6);
      return { crumbColor: '#FBBF24', faceY: 0.6, faceZ: 0.68, faceW: 0.95, faceTilt: -0.1 };
    }
  }
  return null;
}

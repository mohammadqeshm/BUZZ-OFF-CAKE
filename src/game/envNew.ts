import * as THREE from 'three';
import { ThemeId } from './types';
import { EnvCtx } from './envExtra';

const FLOOR = -1.85;

/** Scenery for stages 26-30: table-corner props, floor-standing set pieces & floating decorations. */
export function buildNewEnvironment(themeId: ThemeId, e: EnvCtx): void {
  const { group, floaters, mat } = e;

  const add = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    group.add(o);
    return o;
  };
  const mesh = (geo: THREE.BufferGeometry, color: string, rough = 0.5, metal = 0.05) => {
    const m = new THREE.Mesh(geo, mat(color, rough, metal));
    m.castShadow = true;
    return m;
  };
  const basic = (geo: THREE.BufferGeometry, color: string, opacity = 1) =>
    new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  const sphere = (r: number, color: string, rough = 0.4) => mesh(new THREE.SphereGeometry(r, 14, 12), color, rough);
  const cyl = (rt: number, rb: number, h: number, color: string, rough = 0.5, seg = 14) =>
    mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, rough);
  const cone = (r: number, h: number, color: string, rough = 0.5, seg = 12) => mesh(new THREE.ConeGeometry(r, h, seg), color, rough);
  const boxg = (w: number, h: number, d: number, color: string, rough = 0.5) => mesh(new THREE.BoxGeometry(w, h, d), color, rough);
  const rng = (seed: number) => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };
  const sub = <T extends THREE.Object3D>(parent: THREE.Group, child: T, x: number, y: number, z: number): T => {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  };
  /** Little stars/orbs drifting around the diorama */
  const sparkle = (seed: number, n: number, colors: string[], size = 0.09, shape: 'orb' | 'gem' = 'orb') => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const geo = shape === 'gem' ? new THREE.OctahedronGeometry(size + r() * 0.06, 0) : new THREE.SphereGeometry(size * (0.6 + r() * 0.7), 6, 6);
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
      add(o, (r() < 0.5 ? -1 : 1) * (6.8 + r() * 4), 0.4 + r() * 6, -8 + r() * 10);
      floaters.push(o);
    }
  };

  switch (themeId) {
    // ───────────────────────── 26 · FAIRY MUSHROOM GROVE ─────────────────────────
    case 'fairy': {
      const shroom = (h: number, capR: number, capCol: string, stemCol: string) => {
        const g = new THREE.Group();
        sub(g, cyl(capR * 0.2, capR * 0.28, h, stemCol, 0.6, 12), 0, h / 2, 0);
        const cap = sphere(capR, capCol, 0.35);
        cap.scale.y = 0.62;
        sub(g, cap, 0, h, 0);
        const rs = rng(Math.round(h * 100));
        for (let i = 0; i < 6; i++) {
          const a = rs() * 6.28;
          const rr = capR * (0.3 + rs() * 0.55);
          const sp = sphere(capR * 0.13, '#FFFFFF', 0.5);
          sp.scale.y = 0.4;
          sub(g, sp, Math.cos(a) * rr, h + Math.sqrt(Math.max(0, 1 - (rr / capR) ** 2)) * capR * 0.62 - 0.02, Math.sin(a) * rr);
        }
        return g;
      };
      add(shroom(4.6, 2.4, '#EF4444', '#FEF3C7'), -9.4, FLOOR, -4.4);
      add(shroom(5.6, 2.9, '#A855F7', '#FDF2F8'), 9.6, FLOOR, -5.4);
      add(shroom(3.2, 1.7, '#F97316', '#FEF3C7'), -7.0, FLOOR, -8.4);
      add(shroom(3.8, 2.0, '#EC4899', '#FFF1F2'), 7.0, FLOOR, -9.2);
      add(shroom(1.9, 1.1, '#38BDF8', '#F0F9FF'), -10.8, FLOOR, 1.8);
      add(shroom(2.2, 1.2, '#EF4444', '#FEF3C7'), 10.8, FLOOR, 2.6);
      // little fairy house on the table corner
      const house = new THREE.Group();
      sub(house, cyl(0.42, 0.46, 0.62, '#FDE7C8', 0.6, 12), 0, 0.31, 0);
      const roof = sphere(0.62, '#DC2626', 0.4);
      roof.scale.y = 0.7;
      sub(house, roof, 0, 0.78, 0);
      sub(house, boxg(0.16, 0.28, 0.04, '#7C2D12'), 0, 0.17, 0.44);
      sub(house, basic(new THREE.CircleGeometry(0.06, 8), '#FDE047'), 0.2, 0.42, 0.45);
      add(house, -5.95, 0, -3.75, 0.4);
      // glowing blue-bell flowers
      for (const [x, z, s] of [[5.95, -3.7, 1], [6.1, 3.5, 0.8], [-6.1, 3.6, 0.85]] as [number, number, number][]) {
        const fl = new THREE.Group();
        sub(fl, cyl(0.025, 0.03, 0.9 * s, '#4ADE80', 0.6, 6), 0, 0.45 * s, 0);
        const bell = cone(0.22 * s, 0.34 * s, '#C084FC', 0.35, 10);
        bell.rotation.x = Math.PI;
        sub(fl, bell, 0, 0.98 * s, 0);
        sub(fl, basic(new THREE.SphereGeometry(0.06 * s, 8, 8), '#FDE68A'), 0, 0.78 * s, 0);
        add(fl, x, 0, z);
      }
      // grass tufts
      const rg = rng(44);
      for (let i = 0; i < 26; i++) {
        const t = cone(0.1, 0.5 + rg() * 0.5, i % 3 ? '#4ADE80' : '#22C55E', 0.7, 5);
        add(t, (rg() < 0.5 ? -1 : 1) * (6.6 + rg() * 5.2), FLOOR + 0.3, -9 + rg() * 12);
      }
      sparkle(3, 26, ['#FDE68A', '#BEF264', '#F0ABFC', '#A5F3FC']);
      break;
    }

    // ───────────────────────── 27 · TOY WORKSHOP ─────────────────────────
    case 'toyshop': {
      const block = (s: number, col: string, ry: number) => {
        const g = new THREE.Group();
        sub(g, boxg(s, s, s, col, 0.45), 0, s / 2, 0);
        for (const [dx, dz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as [number, number][]) {
          sub(g, cyl(s * 0.1, s * 0.1, s * 0.07, col, 0.45, 10), dx * s, s + s * 0.035, dz * s);
        }
        g.rotation.y = ry;
        return g;
      };
      add(block(2.2, '#EF4444', 0.3), -9.2, FLOOR, -3.2);
      add(block(1.8, '#3B82F6', -0.2), -9.4, FLOOR + 2.2, -3.0);
      add(block(1.4, '#FACC15', 0.5), -9.3, FLOOR + 4.0, -3.1);
      add(block(2.4, '#22C55E', -0.3), 9.4, FLOOR, -4.4);
      add(block(1.7, '#A855F7', 0.2), 9.2, FLOOR + 2.4, -4.2);
      add(block(1.6, '#F97316', 0.6), -6.6, FLOOR, -8.2);
      add(block(2.0, '#38BDF8', 0.1), 6.8, FLOOR, -8.6);
      // stacking-ring tower
      const rings = new THREE.Group();
      sub(rings, cyl(0.1, 0.1, 3.6, '#92400E', 0.5, 10), 0, 1.8, 0);
      ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6'].forEach((c, i) => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.1 - i * 0.16, 0.26 - i * 0.02, 10, 20), mat(c, 0.4));
        r.rotation.x = Math.PI / 2;
        sub(rings, r, 0, 0.3 + i * 0.42, 0);
      });
      sub(rings, sphere(0.2, '#EF4444', 0.4), 0, 3.7, 0);
      add(rings, 6.6, FLOOR, 2.8);
      // teddy bear friend
      const bear = new THREE.Group();
      sub(bear, sphere(1.1, '#C68642', 0.8), 0, 1.0, 0);
      sub(bear, sphere(0.8, '#C68642', 0.8), 0, 2.3, 0.1);
      for (const s of [-1, 1]) {
        sub(bear, sphere(0.3, '#C68642', 0.8), s * 0.62, 2.95, 0);
        sub(bear, sphere(0.2, '#F9C6A8', 0.8), s * 0.62, 2.95, 0.12);
        sub(bear, sphere(0.1, '#111827', 0.3), s * 0.3, 2.45, 0.78);
        sub(bear, sphere(0.34, '#C68642', 0.8), s * 1.0, 0.7, 0.4);
      }
      sub(bear, sphere(0.34, '#F5DEB3', 0.8), 0, 2.15, 0.7).scale.set(1.1, 0.8, 0.8);
      sub(bear, sphere(0.1, '#111827', 0.3), 0, 2.28, 0.98);
      add(bear, 0, FLOOR, -12.2);
      // balloons
      const rb = rng(8);
      ['#EF4444', '#FACC15', '#3B82F6', '#22C55E', '#EC4899', '#A855F7'].forEach((c, i) => {
        const b = new THREE.Group();
        const ball = sphere(0.5, c, 0.2);
        ball.scale.y = 1.2;
        sub(b, ball, 0, 0, 0);
        sub(b, basic(new THREE.CylinderGeometry(0.01, 0.01, 1.6, 4), '#FFFFFF', 0.8), 0, -1.1, 0);
        add(b, (i % 2 ? 1 : -1) * (7.4 + rb() * 3), 2.4 + rb() * 3.2, -6 + rb() * 6);
        floaters.push(b);
      });
      // toy rocket on the table corner
      const rocket = new THREE.Group();
      sub(rocket, cyl(0.2, 0.2, 0.8, '#F8FAFC', 0.3, 12), 0, 0.5, 0);
      sub(rocket, cone(0.2, 0.36, '#EF4444', 0.3, 12), 0, 1.08, 0);
      for (const a of [0, 2.1, 4.2]) {
        const fin = cone(0.12, 0.34, '#3B82F6', 0.4, 4);
        fin.position.set(Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22);
        rocket.add(fin);
      }
      add(rocket, 5.95, 0, -3.7);
      sparkle(7, 14, ['#FDE047', '#F472B6', '#60A5FA', '#4ADE80'], 0.1, 'gem');
      break;
    }

    // ───────────────────────── 28 · LANTERN NIGHT MARKET ─────────────────────────
    case 'lantern': {
      const lantern = (s: number, col: string) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 14, 12), new THREE.MeshBasicMaterial({ color: col }));
        body.scale.y = 0.85;
        g.add(body);
        for (const y of [0.52, -0.52]) sub(g, cyl(0.26 * s, 0.26 * s, 0.14 * s, '#FACC15', 0.3, 12), 0, y * s, 0);
        for (let i = 0; i < 3; i++) {
          const t = new THREE.Mesh(new THREE.TorusGeometry(0.6 * s, 0.018 * s, 5, 22), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
          t.scale.y = 0.85;
          t.rotation.y = (i / 3) * Math.PI;
          g.add(t);
        }
        sub(g, basic(new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.7 * s, 4), '#DC2626'), 0, -0.9 * s, 0);
        sub(g, basic(new THREE.SphereGeometry(0.07 * s, 8, 8), '#DC2626'), 0, -1.28 * s, 0);
        return g;
      };
      const rl = rng(21);
      const cols = ['#EF4444', '#F97316', '#DC2626', '#FB7185'];
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1;
        const l = lantern(0.8 + rl() * 0.7, cols[i % 4]);
        add(l, side * (6.9 + rl() * 4.2), 1.5 + rl() * 5, -10 + rl() * 12);
        floaters.push(l);
      }
      // market stall with striped awning
      const stall = new THREE.Group();
      sub(stall, boxg(5.2, 2.6, 0.5, '#7F1D1D', 0.6), 0, 1.3, 0);
      for (let i = 0; i < 8; i++) {
        sub(stall, boxg(0.65, 0.12, 2.2, i % 2 ? '#FFF7ED' : '#DC2626', 0.5), -2.3 + i * 0.65, 3.0, 0.9).rotation.x = 0.35;
      }
      for (const sx of [-2.5, 2.5]) sub(stall, cyl(0.11, 0.11, 3.0, '#92400E', 0.6, 8), sx, 1.5, 1.8);
      add(stall, -7.6, FLOOR, -9.4, 0.25);
      const stall2 = stall.clone();
      add(stall2, 7.8, FLOOR, -9.6, -0.25);
      // moon
      const moon = basic(new THREE.CircleGeometry(2.6, 32), '#FEF3C7');
      add(moon, 0, 5.4, -14);
      add(basic(new THREE.CircleGeometry(3.2, 32), '#FDE68A', 0.25), 0, 5.4, -14.1);
      // bamboo steamers on the table corners
      for (const [x, z] of [[-5.95, -3.7], [5.95, -3.7]] as [number, number][]) {
        const st = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          sub(st, cyl(0.55, 0.55, 0.26, '#D6A25A', 0.7, 18), 0, 0.14 + i * 0.28, 0);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 6, 18), mat('#B7813A', 0.7));
          rim.rotation.x = Math.PI / 2;
          sub(st, rim, 0, 0.27 + i * 0.28, 0);
        }
        sub(st, cyl(0.5, 0.58, 0.14, '#C99449', 0.7, 18), 0, 1.04, 0);
        sub(st, sphere(0.09, '#92400E', 0.6), 0, 1.16, 0);
        add(st, x, 0, z);
      }
      // distant fireworks bursts
      const rf = rng(60);
      for (let i = 0; i < 4; i++) {
        const fw = new THREE.Group();
        const col = ['#FDE047', '#F472B6', '#38BDF8', '#4ADE80'][i];
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          sub(fw, basic(new THREE.SphereGeometry(0.1, 6, 6), col), Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0);
        }
        add(fw, -8 + i * 5.2 + rf(), 6 + rf() * 2.5, -13);
        floaters.push(fw);
      }
      break;
    }

    // ───────────────────────── 29 · CRYSTAL CAVE ─────────────────────────
    case 'crystal': {
      const cluster = (h: number, col: string, n: number, seed: number) => {
        const g = new THREE.Group();
        const r = rng(seed);
        for (let i = 0; i < n; i++) {
          const hh = h * (0.5 + r() * 0.6);
          const c = new THREE.Mesh(
            new THREE.CylinderGeometry(0, 0.34 + r() * 0.2, hh, 6),
            new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.88 })
          );
          c.position.set((r() - 0.5) * 1.2, hh / 2, (r() - 0.5) * 1.2);
          c.rotation.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5);
          g.add(c);
        }
        return g;
      };
      add(cluster(4.4, '#A78BFA', 6, 1), -9.2, FLOOR, -4.0);
      add(cluster(5.2, '#22D3EE', 7, 2), 9.6, FLOOR, -5.0);
      add(cluster(3.4, '#F0ABFC', 5, 3), -7.0, FLOOR, -8.4);
      add(cluster(4.0, '#5EEAD4', 6, 4), 7.0, FLOOR, -9.0);
      add(cluster(2.2, '#C4B5FD', 4, 5), -10.6, FLOOR, 2.0);
      add(cluster(2.4, '#67E8F9', 4, 6), 10.8, FLOOR, 2.4);
      // rock spires & stalactites
      for (const [x, z, h] of [[-8.0, -2.0, 3.0], [8.4, -1.4, 2.6], [-3.5, -11.4, 4.6], [4.0, -11.8, 4.0]] as [number, number, number][]) {
        add(cone(0.9, h, '#475569', 0.9, 7), x, FLOOR + h / 2, z, x);
      }
      for (const [x, z, h] of [[-4.5, -10.0, 3.0], [1.5, -11.0, 3.6], [6.0, -10.5, 2.6], [-8.5, -9.0, 3.2]] as [number, number, number][]) {
        const st = cone(0.6, h, '#64748B', 0.9, 7);
        st.rotation.x = Math.PI;
        add(st, x, 6.4 - h / 2 + 1.2, z);
      }
      // mine cart on the table corner
      const cart = new THREE.Group();
      sub(cart, boxg(1.0, 0.5, 0.7, '#92400E', 0.7), 0, 0.5, 0);
      for (const [dx, dz] of [[-0.34, 0.38], [0.34, 0.38], [-0.34, -0.38], [0.34, -0.38]] as [number, number][]) {
        const w = cyl(0.14, 0.14, 0.08, '#1F2937', 0.5, 12);
        w.rotation.x = Math.PI / 2;
        sub(cart, w, dx, 0.18, dz);
      }
      for (const [dx, dy, dz, col] of [[-0.2, 0.84, 0, '#67E8F9'], [0.15, 0.88, 0.1, '#F0ABFC'], [0.05, 0.9, -0.12, '#A78BFA']] as [number, number, number, string][]) {
        sub(cart, basic(new THREE.OctahedronGeometry(0.17, 0), col), dx, dy, dz);
      }
      add(cart, -5.9, 0, -3.7, 0.3);
      // pickaxe
      const pick = new THREE.Group();
      sub(pick, cyl(0.04, 0.04, 1.2, '#92400E', 0.6, 6), 0, 0.6, 0);
      const head = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 14, Math.PI), mat('#94A3B8', 0.3, 0.7));
      sub(pick, head, 0, 1.15, 0);
      pick.rotation.z = 1.3;
      add(pick, 5.9, 0.05, -3.5, 0.5);
      sparkle(9, 28, ['#67E8F9', '#C4B5FD', '#F0ABFC', '#5EEAD4'], 0.1, 'gem');
      break;
    }

    // ───────────────────────── 30 · GOLDEN HONEYCOMB HIVE ─────────────────────────
    case 'hive': {
      // wall of hexagonal honey pillars
      const rh = rng(77);
      for (let i = 0; i < 17; i++) {
        const x = -12 + i * 1.5;
        const h = 3.2 + rh() * 3.4;
        const col = ['#FBBF24', '#F59E0B', '#FCD34D', '#D97706'][i % 4];
        add(cyl(0.85, 0.85, h, col, 0.4, 6), x, FLOOR + h / 2, -12 + (i % 2) * 0.8);
        if (i % 3 === 0) add(basic(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 6), '#FDE047'), x, FLOOR + h + 0.05, -12 + (i % 2) * 0.8);
      }
      // honey puddle drips on the floor
      for (const [x, z, r] of [[-8.6, -2.4, 1.6], [8.8, -3.4, 1.9], [-6.4, -7.0, 1.4], [6.6, -7.6, 1.5]] as [number, number, number][]) {
        const p = basic(new THREE.CircleGeometry(r, 20), '#FBBF24', 0.9);
        p.rotation.x = -Math.PI / 2;
        add(p, x, FLOOR + 0.03, z);
      }
      // giant skep hives
      const skep = (s: number) => {
        const g = new THREE.Group();
        [[1.1, 0.0], [1.0, 0.55], [0.84, 1.05], [0.62, 1.5], [0.34, 1.85]].forEach(([r, y], i) => {
          const t = new THREE.Mesh(new THREE.SphereGeometry(r as number, 14, 10), mat(i % 2 ? '#F59E0B' : '#FBBF24', 0.7));
          t.scale.y = 0.55;
          sub(g, t, 0, (y as number) + 0.3, 0);
        });
        sub(g, boxg(0.42, 0.56, 0.1, '#451A03', 0.6), 0, 0.36, 0.95);
        g.scale.setScalar(s);
        return g;
      };
      add(skep(1.8), -9.0, FLOOR, -5.6, 0.5);
      add(skep(1.5), 9.2, FLOOR, -6.2, -0.5);
      // giant sunflower-like blooms
      const bloom = (h: number, petal: string) => {
        const g = new THREE.Group();
        sub(g, cyl(0.1, 0.14, h, '#4ADE80', 0.6, 8), 0, h / 2, 0);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const p = sphere(0.5, petal, 0.5);
          p.scale.set(0.32, 0.9, 0.14);
          p.position.set(Math.cos(a) * 0.82, h + Math.sin(a) * 0.82, 0);
          p.rotation.z = a - Math.PI / 2;
          g.add(p);
        }
        sub(g, sphere(0.55, '#78350F', 0.8), 0, h, 0.06).scale.z = 0.4;
        return g;
      };
      add(bloom(4.0, '#FDE047'), -7.2, FLOOR, -8.4, 0.3);
      add(bloom(4.8, '#FB923C'), 7.4, FLOOR, -9.0, -0.3);
      add(bloom(2.4, '#FDE047'), -10.8, FLOOR, 1.6, 0.9);
      add(bloom(2.8, '#F472B6'), 10.9, FLOOR, 2.0, -0.9);
      // honey pots on the table corners
      for (const [x, z] of [[-5.95, -3.7], [5.95, -3.7]] as [number, number][]) {
        const pot = new THREE.Group();
        sub(pot, cyl(0.46, 0.54, 0.74, '#F59E0B', 0.2, 16), 0, 0.37, 0);
        sub(pot, sphere(0.44, '#FDE047', 0.15), 0, 0.78, 0).scale.y = 0.3;
        sub(pot, boxg(0.4, 0.2, 0.03, '#FEF3C7', 0.6), 0, 0.3, 0.52);
        add(pot, x, 0, z);
      }
      // buzzing bees circling the hive
      const rb = rng(31);
      for (let i = 0; i < 10; i++) {
        const bee = new THREE.Group();
        sub(bee, sphere(0.2, '#FACC15', 0.4), 0, 0, 0).scale.set(1, 0.85, 1.3);
        sub(bee, boxg(0.06, 0.34, 0.3, '#1C1109', 0.6), 0.0, 0, 0.02);
        for (const s of [-1, 1]) {
          const w = sphere(0.16, '#E0F2FE', 0.2);
          w.scale.set(0.3, 0.12, 0.9);
          sub(bee, w, s * 0.14, 0.2, 0);
        }
        add(bee, (rb() < 0.5 ? -1 : 1) * (6.8 + rb() * 4.5), 0.8 + rb() * 5.5, -9 + rb() * 10);
        floaters.push(bee);
      }
      sparkle(12, 14, ['#FDE68A', '#FFFFFF', '#FDBA74']);
      break;
    }
    default:
      break;
  }
}

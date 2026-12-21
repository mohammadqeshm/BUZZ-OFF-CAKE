import * as THREE from 'three';
import { ThemeId } from './types';

export interface EnvCtx {
  group: THREE.Group;
  floaters: THREE.Object3D[];
  mat: (
    color: string | number,
    roughness?: number,
    metalness?: number,
    extra?: THREE.MeshStandardMaterialParameters
  ) => THREE.MeshStandardMaterial;
}

const FLOOR = -1.85;

/** Scenery for stages 16-25: table-corner props, floor-standing set pieces & floating decorations. */
export function buildExtraEnvironment(themeId: ThemeId, e: EnvCtx): void {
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

  /** Place `child` inside `parent` at an offset */
  const sub = <T extends THREE.Object3D>(parent: THREE.Group, child: T, x: number, y: number, z: number): T => {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  };

  switch (themeId) {
    // ───────────────────────── 16 · ICE CREAM PARLOR ─────────────────────────
    case 'icecream': {
      const makeCone = (scoop: string, scoop2: string) => {
        const g = new THREE.Group();
        const c = cone(0.34, 1.0, '#E8A957', 0.7);
        c.rotation.x = Math.PI;
        sub(g, c, 0, 0.5, 0);
        sub(g, sphere(0.4, scoop, 0.3), 0, 1.15, 0);
        sub(g, sphere(0.3, scoop2, 0.3), 0, 1.55, 0);
        sub(g, sphere(0.1, '#E11D48', 0.2), 0, 1.86, 0);
        return g;
      };
      add(makeCone('#F9A8D4', '#FFFFFF'), -5.95, 0, -3.7).scale.setScalar(0.85);
      add(makeCone('#99F6E4', '#FDE68A'), 5.95, 0, -3.7, 0.4).scale.setScalar(0.85);
      // Sundae dish + spoon on front corner
      const dish = new THREE.Group();
      sub(dish, cyl(0.5, 0.18, 0.4, '#E0F2FE', 0.12), 0, 0.3, 0);
      sub(dish, sphere(0.38, '#FDE68A', 0.35), 0, 0.68, 0);
      sub(dish, sphere(0.12, '#E11D48', 0.2), 0, 1.05, 0);
      add(dish, -6.1, 0, 3.3);
      // Candy-striped pillars + giant popsicles on the floor
      for (const sx of [-1, 1]) {
        const p = new THREE.Group();
        sub(p, cyl(0.55, 0.6, 5.4, '#FFFFFF', 0.4, 20), 0, 2.7, 0);
        for (let i = 0; i < 8; i++) {
          const t = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.07, 6, 20), mat('#F472B6', 0.4));
          t.rotation.x = Math.PI / 2;
          t.position.y = 0.4 + i * 0.68;
          p.add(t);
        }
        sub(p, sphere(0.62, '#F472B6', 0.3), 0, 5.5, 0);
        add(p, sx * 10.2, FLOOR, -7.2);
      }
      const pops: [number, number, string, string, number][] = [
        [-9.0, -2.4, '#F472B6', '#FFFFFF', 0.1],
        [9.2, -1.8, '#38BDF8', '#FDE047', -0.12],
        [-7.2, -6.4, '#A3E635', '#FACC15', 0.08],
        [7.6, -6.6, '#FB923C', '#F472B6', -0.1],
      ];
      for (const [x, z, a, b, tilt] of pops) {
        const g = new THREE.Group();
        sub(g, boxg(0.12, 2.0, 0.1, '#E7C99A', 0.8), 0, 1.0, 0);
        const body = boxg(1.0, 1.5, 0.3, a, 0.3);
        sub(g, body, 0, 2.5, 0);
        sub(g, boxg(1.02, 0.5, 0.32, b, 0.3), 0, 2.05, 0);
        sub(g, sphere(0.5, a, 0.3), 0, 3.25, 0).scale.set(1, 0.8, 0.6);
        g.rotation.z = tilt;
        add(g, x, FLOOR, z);
      }
      for (let i = 0; i < 14; i++) {
        const cols = ['#F472B6', '#FDE047', '#4ADE80', '#60A5FA', '#C084FC'];
        const spr = basic(new THREE.CapsuleGeometry(0.04, 0.16, 4, 6), cols[i % 5]);
        const side = i % 2 ? 1 : -1;
        add(spr, side * (7.4 + (i % 4) * 0.6), 1.0 + (i % 5) * 0.8, -4.6 + (i % 3) * 2.6).rotation.z = i;
        floaters.push(spr);
      }
      break;
    }

    // ───────────────────────── 17 · PIRATE COVE ─────────────────────────
    case 'pirate': {
      const sea = basic(new THREE.PlaneGeometry(60, 12), '#38BDF8');
      sea.rotation.x = -Math.PI / 2;
      add(sea, 0, FLOOR + 0.03, -17);
      const foam = basic(new THREE.PlaneGeometry(60, 0.8), '#FFFFFF', 0.7);
      foam.rotation.x = -Math.PI / 2;
      add(foam, 0, FLOOR + 0.04, -11);
      // barrel on the table corner
      const barrel = new THREE.Group();
      const bb = sphere(0.55, '#8B5A2B', 0.7);
      bb.scale.set(1, 1.2, 1);
      sub(barrel, bb, 0, 0.66, 0);
      for (const y of [0.3, 0.66, 1.02]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52 + (y === 0.66 ? 0.04 : 0), 0.035, 6, 20), mat('#374151', 0.4, 0.6));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        barrel.add(ring);
      }
      add(barrel, -5.95, 0, -3.7);
      // cannon + cannonball pile
      const cannon = new THREE.Group();
      const tube = cyl(0.26, 0.34, 1.3, '#1F2937', 0.3, 14);
      tube.rotation.x = Math.PI / 2 - 0.2;
      sub(cannon, tube, 0, 0.55, 0);
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 14), mat('#7C4A21', 0.7));
        w.rotation.z = Math.PI / 2;
        w.position.set(sx * 0.36, 0.34, 0);
        cannon.add(w);
      }
      add(cannon, 5.8, 0, -3.8, -0.5);
      for (const [x, y, z] of [[6.5, 0.14, -3.0], [6.8, 0.14, -3.3], [6.65, 0.4, -3.15]] as [number, number, number][]) add(sphere(0.18, '#111827', 0.3), x, y, z);
      // ship wheel
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.09, 8, 24), mat('#7C4A21', 0.6)));
      for (let i = 0; i < 8; i++) {
        const sp = cyl(0.05, 0.05, 2.1, '#7C4A21', 0.6, 6);
        sp.rotation.z = (i / 8) * Math.PI;
        wheel.add(sp);
        const h = sphere(0.09, '#FACC15', 0.3);
        h.position.set(Math.cos((i / 8) * Math.PI * 2) * 1.05, Math.sin((i / 8) * Math.PI * 2) * 1.05, 0);
        wheel.add(h);
      }
      add(wheel, -9.2, 1.6, -3.8, 0.3);
      // mast with sail & jolly roger
      const mast = new THREE.Group();
      sub(mast, cyl(0.2, 0.26, 7.2, '#6B3E1B', 0.7), 0, 3.6, 0);
      const sail = boxg(3.0, 2.6, 0.06, '#F8FAFC', 0.8);
      sub(mast, sail, 0.2, 4.4, 0.3);
      sub(mast, cyl(0.07, 0.07, 3.4, '#6B3E1B', 0.7, 8), 0.2, 5.8, 0.3).rotation.z = Math.PI / 2;
      const flag = boxg(1.2, 0.8, 0.04, '#111827', 0.7);
      sub(mast, flag, 0.7, 7.2, 0);
      sub(mast, sphere(0.14, '#FFFFFF', 0.4), 0.7, 7.25, 0.04);
      add(mast, 10.4, FLOOR, -6.8, -0.3);
      // palm tree
      const palm = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const seg = cyl(0.17 - i * 0.012, 0.2 - i * 0.012, 0.7, '#9A6B3E', 0.8, 8);
        seg.position.set(Math.sin(i * 0.2) * 0.35 * i * 0.3, 0.35 + i * 0.66, 0);
        seg.rotation.z = -0.12;
        palm.add(seg);
      }
      for (let i = 0; i < 7; i++) {
        const lf = cone(0.28, 2.0, '#22C55E', 0.6, 4);
        lf.scale.set(1, 1, 0.22);
        const a = (i / 7) * Math.PI * 2;
        lf.position.set(0.5 + Math.cos(a) * 0.9, 4.1, Math.sin(a) * 0.9);
        lf.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
        palm.add(lf);
      }
      add(palm, -10.2, FLOOR, -5.0);
      for (const [x, z] of [[-8.0, -2.6], [8.4, -1.6]] as [number, number][]) {
        add(boxg(1.0, 1.0, 1.0, '#8B5A2B', 0.8), x, FLOOR + 0.5, z, 0.3);
      }
      const gull = new THREE.Group();
      for (const s of [-1, 1]) {
        const w = boxg(0.5, 0.03, 0.18, '#F8FAFC', 0.6);
        w.position.x = s * 0.25;
        w.rotation.z = s * 0.3;
        gull.add(w);
      }
      add(gull, -4, 4.6, -8);
      floaters.push(gull);
      break;
    }

    // ───────────────────────── 18 · JUNGLE BRUNCH ─────────────────────────
    case 'jungle': {
      // tiki mug with tiny umbrella + fruit bowl
      const mug = new THREE.Group();
      sub(mug, cyl(0.45, 0.4, 0.95, '#92400E', 0.6), 0, 0.48, 0);
      sub(mug, sphere(0.12, '#FACC15', 0.4), -0.15, 0.62, 0.4).scale.set(1.2, 0.5, 0.4);
      sub(mug, sphere(0.12, '#FACC15', 0.4), 0.15, 0.62, 0.4).scale.set(1.2, 0.5, 0.4);
      sub(mug, cyl(0.02, 0.02, 0.9, '#E5E7EB', 0.4, 6), 0.1, 1.3, 0);
      const um = cone(0.38, 0.22, '#F43F5E', 0.5, 10);
      sub(mug, um, 0.1, 1.72, 0);
      add(mug, -5.95, 0, -3.7);
      const bowl = new THREE.Group();
      sub(bowl, cyl(0.6, 0.35, 0.3, '#B45309', 0.6), 0, 0.15, 0);
      sub(bowl, sphere(0.2, '#F97316'), -0.2, 0.42, 0);
      sub(bowl, sphere(0.2, '#EF4444'), 0.2, 0.42, 0.05);
      sub(bowl, sphere(0.2, '#FACC15'), 0, 0.5, -0.15);
      add(bowl, 5.95, 0, -3.7);
      // lush leaves
      const leaf = (len: number, color: string) => {
        const l = sphere(0.5, color, 0.6);
        l.scale.set(0.8, 0.07, len);
        return l;
      };
      const plant = (x: number, z: number, h: number, scale = 1) => {
        const p = new THREE.Group();
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const lf = leaf(2.0, i % 2 ? '#16A34A' : '#22C55E');
          lf.position.set(Math.cos(a) * 1.0, h + (i % 3) * 0.2, Math.sin(a) * 1.0);
          lf.rotation.set(0, -a + Math.PI / 2, -0.45);
          lf.rotation.x = Math.sin(a) * 0.3;
          p.add(lf);
        }
        sub(p, cyl(0.12, 0.2, h, '#4D7C0F', 0.7, 8), 0, h / 2, 0);
        p.scale.setScalar(scale);
        add(p, x, FLOOR, z);
        return p;
      };
      plant(-9.0, -3.4, 2.4, 1.15);
      plant(9.2, -2.2, 3.0, 1.2);
      plant(-7.0, -7.2, 3.4, 1.4);
      plant(7.0, -7.6, 3.0, 1.3);
      plant(-10.6, 0.4, 1.8, 1.0);
      // banana bunch + hibiscus flowers
      for (const [x, z] of [[-8.3, -5.4], [8.2, -5.0], [10.3, 1.0]] as [number, number][]) {
        const f = new THREE.Group();
        for (let i = 0; i < 5; i++) {
          const pt = cone(0.18, 0.4, '#EF4444', 0.4, 5);
          pt.position.set(Math.cos((i / 5) * 6.28) * 0.18, 0.2, Math.sin((i / 5) * 6.28) * 0.18);
          pt.rotation.set(Math.sin((i / 5) * 6.28) * 0.9, 0, -Math.cos((i / 5) * 6.28) * 0.9);
          pt.scale.y = 0.7;
          f.add(pt);
        }
        sub(f, sphere(0.06, '#FACC15'), 0, 0.3, 0);
        add(f, x, FLOOR + 0.1, z);
      }
      // tiki torch
      const torch = new THREE.Group();
      sub(torch, cyl(0.09, 0.12, 3.0, '#7C4A21', 0.7, 8), 0, 1.5, 0);
      sub(torch, cyl(0.2, 0.12, 0.3, '#44260F', 0.7, 8), 0, 3.1, 0);
      const fl = basic(new THREE.ConeGeometry(0.15, 0.5, 8), '#FB923C');
      sub(torch, fl, 0, 3.5, 0);
      floaters.push(fl);
      add(torch, 7.6, FLOOR, 2.6);
      // butterflies
      for (let i = 0; i < 4; i++) {
        const bf = new THREE.Group();
        for (const s of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), new THREE.MeshBasicMaterial({ color: ['#F472B6', '#FACC15', '#38BDF8', '#FB923C'][i], side: THREE.DoubleSide }));
          w.position.x = s * 0.18;
          w.rotation.x = -1.0;
          w.rotation.y = s * 0.5;
          bf.add(w);
        }
        add(bf, (i % 2 ? 1 : -1) * (7.2 + i * 0.4), 1.3 + i * 0.5, -3.5 + i * 0.8);
        floaters.push(bf);
      }
      break;
    }

    // ───────────────────────── 19 · DESERT OASIS ─────────────────────────
    case 'desert': {
      const jug = new THREE.Group();
      const jb = sphere(0.46, '#C2693A', 0.6);
      jb.scale.y = 1.15;
      sub(jug, jb, 0, 0.55, 0);
      sub(jug, cyl(0.18, 0.28, 0.4, '#C2693A', 0.6), 0, 1.15, 0);
      const jh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 14, Math.PI), mat('#A8512A', 0.6));
      jh.position.set(0.28, 1.1, 0);
      jh.rotation.z = -Math.PI / 2;
      jug.add(jh);
      const jt = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 20), mat('#FACC15', 0.3, 0.6));
      jt.rotation.x = Math.PI / 2;
      jt.position.y = 0.6;
      jug.add(jt);
      add(jug, -5.95, 0, -3.7);
      // golden ankh
      const ankh = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 18), mat('#FACC15', 0.25, 0.8));
      ring.position.y = 1.0;
      ankh.add(ring);
      sub(ankh, boxg(0.1, 0.8, 0.08, '#FACC15', 0.25), 0, 0.45, 0).material = mat('#FACC15', 0.25, 0.8);
      sub(ankh, boxg(0.55, 0.1, 0.08, '#FACC15', 0.25), 0, 0.62, 0).material = mat('#FACC15', 0.25, 0.8);
      add(ankh, 5.95, 0, -3.7);
      // pyramids on the horizon
      for (const [x, z, s] of [[-9.5, -9.0, 3.2], [-4.5, -11.5, 2.2], [8.8, -10.0, 3.6]] as [number, number, number][]) {
        const py = cone(s, s * 1.3, '#E9C27B', 0.9, 4);
        py.rotation.y = Math.PI / 4;
        add(py, x, FLOOR + (s * 1.3) / 2, z);
        const tip = cone(s * 0.18, s * 0.25, '#FACC15', 0.3, 4);
        tip.rotation.y = Math.PI / 4;
        add(tip, x, FLOOR + s * 1.3 + s * 0.1, z);
      }
      // obelisks
      for (const sx of [-1, 1]) {
        const ob = new THREE.Group();
        sub(ob, boxg(0.8, 3.6, 0.8, '#D8B070', 0.8), 0, 1.8, 0);
        sub(ob, cone(0.56, 0.7, '#FACC15', 0.3, 4), 0, 3.95, 0).rotation.y = Math.PI / 4;
        for (let i = 0; i < 4; i++) sub(ob, boxg(0.3, 0.12, 0.02, '#8A5A12', 0.8), 0, 0.8 + i * 0.7, 0.41);
        add(ob, sx * 10.4, FLOOR, -3.4);
      }
      // cactus + palm
      const cactus = (x: number, z: number, h: number) => {
        const c = new THREE.Group();
        sub(c, cyl(0.28, 0.3, h, '#4C9A4A', 0.7, 12), 0, h / 2, 0);
        sub(c, sphere(0.28, '#4C9A4A', 0.7), 0, h, 0);
        for (const s of [-1, 1]) {
          sub(c, cyl(0.15, 0.15, 0.7, '#4C9A4A', 0.7, 10), s * 0.5, h * 0.55, 0);
          sub(c, cyl(0.12, 0.12, 0.5, '#4C9A4A', 0.7, 10), s * 0.7, h * 0.55 + 0.4, 0);
          sub(c, cyl(0.1, 0.1, 0.4, '#4C9A4A', 0.7, 8), s * 0.35, h * 0.55, 0).rotation.z = Math.PI / 2;
        }
        add(c, x, FLOOR, z);
      };
      cactus(-8.6, -2.0, 2.4);
      cactus(9.2, -5.2, 3.0);
      cactus(-7.0, -6.2, 1.8);
      const oasis = basic(new THREE.CircleGeometry(1.8, 24), '#38BDF8', 0.85);
      oasis.rotation.x = -Math.PI / 2;
      oasis.scale.y = 0.6;
      add(oasis, 8.6, FLOOR + 0.03, 1.8);
      for (let i = 0; i < 3; i++) {
        const lf = cone(0.25, 1.6, '#16A34A', 0.6, 4);
        lf.scale.z = 0.2;
        lf.position.set(8.6 + Math.cos(i * 2.1) * 0.7, FLOOR + 3.0, 1.8 + Math.sin(i * 2.1) * 0.7);
        lf.rotation.set(Math.sin(i * 2.1) * 1.2, 0, -Math.cos(i * 2.1) * 1.2);
        group.add(lf);
      }
      add(cyl(0.16, 0.22, 3.0, '#9A6B3E', 0.8, 8), 8.6, FLOOR + 1.5, 1.8);
      const sun = basic(new THREE.CircleGeometry(1.5, 24), '#FDE047');
      add(sun, 0, 5.2, -13);
      floaters.push(sun);
      break;
    }

    // ───────────────────────── 20 · MEDIEVAL BANQUET ─────────────────────────
    case 'medieval': {
      const candelabra = new THREE.Group();
      sub(candelabra, cyl(0.3, 0.4, 0.14, '#FACC15', 0.25, 12), 0, 0.07, 0).material = mat('#FACC15', 0.25, 0.8);
      sub(candelabra, cyl(0.06, 0.06, 0.8, '#FACC15', 0.25, 8), 0, 0.5, 0).material = mat('#FACC15', 0.25, 0.8);
      for (const x of [-0.35, 0, 0.35]) {
        sub(candelabra, cyl(0.07, 0.07, 0.4, '#FFF7E0', 0.6, 8), x, 1.05, 0);
        const fl = basic(new THREE.ConeGeometry(0.07, 0.2, 8), '#FDE047');
        sub(candelabra, fl, x, 1.35, 0);
        floaters.push(fl);
      }
      sub(candelabra, boxg(0.8, 0.06, 0.08, '#FACC15', 0.25), 0, 0.85, 0).material = mat('#FACC15', 0.25, 0.8);
      add(candelabra, -5.95, 0, -3.7);
      const goblet = new THREE.Group();
      sub(goblet, cyl(0.28, 0.1, 0.4, '#FACC15', 0.2, 12), 0, 0.85, 0).material = mat('#FACC15', 0.2, 0.85);
      sub(goblet, cyl(0.06, 0.06, 0.5, '#FACC15', 0.2, 8), 0, 0.45, 0).material = mat('#FACC15', 0.2, 0.85);
      sub(goblet, cyl(0.28, 0.3, 0.08, '#FACC15', 0.2, 12), 0, 0.04, 0).material = mat('#FACC15', 0.2, 0.85);
      sub(goblet, sphere(0.09, '#DC2626', 0.1), 0, 0.95, 0.2);
      add(goblet, 5.95, 0, -3.7);
      // roast chicken on the front corner
      const roast = new THREE.Group();
      const rb = sphere(0.45, '#B45309', 0.5);
      rb.scale.set(1, 0.7, 1.3);
      sub(roast, rb, 0, 0.32, 0);
      for (const s of [-1, 1]) {
        sub(roast, sphere(0.12, '#B45309', 0.5), s * 0.28, 0.2, 0.55).scale.set(1, 1, 1.6);
        sub(roast, sphere(0.04, '#FEF3C7', 0.4), s * 0.28, 0.2, 0.78);
      }
      add(roast, -6.1, 0, 3.3, 0.4);
      // stone pillars with torches and banners
      for (const sx of [-1, 1]) {
        const col = new THREE.Group();
        sub(col, cyl(0.75, 0.85, 0.5, '#9CA3AF', 0.9, 14), 0, 0.25, 0);
        sub(col, cyl(0.6, 0.65, 6.0, '#B7BDC7', 0.9, 14), 0, 3.4, 0);
        sub(col, cyl(0.85, 0.65, 0.5, '#9CA3AF', 0.9, 14), 0, 6.65, 0);
        add(col, sx * 10.0, FLOOR, -5.0);
        const banner = new THREE.Group();
        sub(banner, boxg(1.4, 2.4, 0.06, '#B91C1C', 0.7), 0, 0, 0);
        sub(banner, boxg(0.3, 1.6, 0.08, '#FACC15', 0.4), 0, -0.1, 0.01);
        sub(banner, boxg(1.0, 0.3, 0.08, '#FACC15', 0.4), 0, 0.3, 0.01);
        add(banner, sx * 8.4, 2.2, -5.4);
        const tc = new THREE.Group();
        sub(tc, cyl(0.06, 0.08, 0.9, '#6B3E1B', 0.7, 6), 0, 0.45, 0);
        const fl = basic(new THREE.ConeGeometry(0.2, 0.6, 8), '#FB923C');
        sub(tc, fl, 0, 1.2, 0);
        floaters.push(fl);
        add(tc, sx * 9.0, 0.8, -3.0);
      }
      // shield & crossed swords on a stand
      const stand = new THREE.Group();
      const shield = sphere(0.7, '#1D4ED8', 0.4);
      shield.scale.set(1, 1.2, 0.18);
      sub(stand, shield, 0, 1.6, 0);
      sub(stand, boxg(0.16, 1.5, 0.06, '#FACC15', 0.3), 0, 1.6, 0.14);
      sub(stand, boxg(0.9, 0.16, 0.06, '#FACC15', 0.3), 0, 1.7, 0.14);
      for (const s of [-1, 1]) {
        const sw = boxg(0.1, 2.0, 0.04, '#E2E8F0', 0.2);
        sw.material = mat('#E2E8F0', 0.2, 0.8);
        sub(stand, sw, 0, 1.7, -0.1).rotation.z = s * 0.6;
      }
      add(stand, 8.2, FLOOR, 2.4, -0.4);
      // knight statue
      const kn = new THREE.Group();
      sub(kn, cyl(0.38, 0.42, 1.4, '#94A3B8', 0.3, 12), 0, 0.9, 0).material = mat('#94A3B8', 0.3, 0.7);
      sub(kn, sphere(0.32, '#94A3B8', 0.3), 0, 1.85, 0).material = mat('#94A3B8', 0.3, 0.7);
      sub(kn, boxg(0.35, 0.05, 0.1, '#0F172A', 0.5), 0, 1.88, 0.28);
      sub(kn, cone(0.07, 0.5, '#DC2626', 0.5, 8), 0, 2.3, -0.05);
      add(kn, -8.6, FLOOR, 1.8, 0.5);
      break;
    }

    // ───────────────────────── 21 · HARVEST FARM ─────────────────────────
    case 'autumn': {
      const pumpkin = (r: number, col = '#F97316') => {
        const g = new THREE.Group();
        for (let i = -1; i <= 1; i++) {
          const lobe = sphere(r * (i === 0 ? 1 : 0.85), col, 0.5);
          lobe.scale.set(i === 0 ? 0.85 : 0.6, 0.85, 0.85);
          lobe.position.x = i * r * 0.42;
          g.add(lobe);
        }
        sub(g, cyl(0.05 * r * 3, 0.07 * r * 3, 0.2 * r * 2, '#4D7C0F', 0.7, 6), 0, r * 0.9, 0);
        return g;
      };
      add(pumpkin(0.5), -5.95, 0.4, -3.7);
      const jug = new THREE.Group();
      sub(jug, cyl(0.32, 0.32, 0.9, '#FEF3C7', 0.4), 0, 0.45, 0);
      sub(jug, cyl(0.14, 0.3, 0.3, '#FEF3C7', 0.4), 0, 1.0, 0);
      sub(jug, cyl(0.15, 0.15, 0.1, '#DC2626', 0.4, 10), 0, 1.2, 0);
      add(jug, 5.95, 0, -3.7);
      // apple crate on front corner
      const crate = new THREE.Group();
      sub(crate, boxg(1.1, 0.5, 0.8, '#A16207', 0.8), 0, 0.25, 0);
      for (const [x, z] of [[-0.3, -0.1], [0.1, 0.1], [0.35, -0.15], [-0.1, 0.2], [0.0, -0.2]] as [number, number][]) sub(crate, sphere(0.17, '#DC2626', 0.25), x, 0.55, z);
      add(crate, 6.1, 0, 3.3, -0.3);
      // hay bales
      const hay = (x: number, z: number, ry: number) => {
        const h = cyl(0.8, 0.8, 1.3, '#E8C25A', 0.9, 16);
        h.rotation.z = Math.PI / 2;
        add(h, x, FLOOR + 0.8, z, ry);
      };
      hay(-8.8, -2.4, 0.3);
      hay(-8.4, -3.9, -0.2);
      hay(9.0, -1.2, -0.3);
      // scarecrow
      const sc = new THREE.Group();
      sub(sc, cyl(0.07, 0.07, 3.0, '#7C4A21', 0.8, 6), 0, 1.5, 0);
      sub(sc, cyl(0.06, 0.06, 2.0, '#7C4A21', 0.8, 6), 0, 2.3, 0).rotation.z = Math.PI / 2;
      sub(sc, boxg(0.7, 0.9, 0.3, '#2563EB', 0.8), 0, 2.0, 0);
      sub(sc, sphere(0.32, '#FDE68A', 0.8), 0, 3.0, 0);
      sub(sc, cyl(0.5, 0.5, 0.05, '#92400E', 0.8, 14), 0, 3.25, 0);
      sub(sc, cyl(0.26, 0.28, 0.35, '#92400E', 0.8, 14), 0, 3.45, 0);
      for (const s of [-1, 1]) sub(sc, sphere(0.04, '#111827'), s * 0.1, 3.05, 0.28);
      add(sc, -9.6, FLOOR, -5.2, 0.3);
      // maple trees
      const tree = (x: number, z: number, s: number, cols: string[]) => {
        const t = new THREE.Group();
        sub(t, cyl(0.28, 0.4, 3.0, '#6B3E1B', 0.9, 8), 0, 1.5, 0);
        [[0, 4.0, 0, 1.5], [-0.9, 3.5, 0.3, 1.0], [0.9, 3.6, -0.2, 1.1], [0.1, 4.8, 0.2, 0.9]].forEach(([cx, cy, cz, r], i) => {
          const c = sphere(r, cols[i % cols.length], 0.8);
          c.scale.y = 0.85;
          sub(t, c, cx, cy, cz);
        });
        t.scale.setScalar(s);
        add(t, x, FLOOR, z);
      };
      tree(8.6, -6.6, 1.1, ['#DC2626', '#EA580C', '#F59E0B']);
      tree(-6.4, -7.4, 1.25, ['#F59E0B', '#EA580C', '#B91C1C']);
      tree(10.8, -2.2, 0.9, ['#EA580C', '#CA8A04']);
      // falling leaves
      const r = rng(7);
      for (let i = 0; i < 16; i++) {
        const lf = basic(new THREE.ConeGeometry(0.14, 0.28, 3), ['#DC2626', '#EA580C', '#F59E0B'][i % 3]);
        lf.scale.z = 0.2;
        add(lf, (r() < 0.5 ? -1 : 1) * (7 + r() * 3.2), 0.8 + r() * 3.5, -6 + r() * 7).rotation.z = r() * 6;
        floaters.push(lf);
      }
      break;
    }

    // ───────────────────────── 22 · CORAL REEF CAFÉ ─────────────────────────
    case 'reef': {
      const star = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const arm = cone(0.14, 0.6, '#FB923C', 0.5, 6);
        arm.rotation.z = Math.PI / 2;
        const holder = new THREE.Group();
        holder.add(arm);
        arm.position.x = 0.3;
        holder.rotation.y = (i / 5) * Math.PI * 2;
        star.add(holder);
      }
      sub(star, sphere(0.16, '#FDBA74', 0.5), 0, 0.03, 0).scale.y = 0.4;
      add(star, -5.9, 0.08, -3.7, 0.4).scale.y = 0.4;
      const shell = new THREE.Group();
      const sh = sphere(0.45, '#FBCFE8', 0.3);
      sh.scale.set(1, 0.5, 0.8);
      sub(shell, sh, 0, 0.2, 0);
      for (let i = -3; i <= 3; i++) sub(shell, boxg(0.04, 0.2, 0.5, '#F9A8D4', 0.4), i * 0.12, 0.34 - Math.abs(i) * 0.03, 0);
      add(shell, 5.95, 0, -3.7, 0.5);
      // coral
      const coral = (x: number, z: number, col: string, s: number) => {
        const c = new THREE.Group();
        sub(c, cyl(0.2, 0.3, 1.2, col, 0.5, 8), 0, 0.6, 0);
        for (const [dx, dy, tilt] of [[-0.5, 1.3, 0.7], [0.5, 1.5, -0.7], [0, 1.9, 0], [-0.2, 1.0, 0.3]] as [number, number, number][]) {
          const br = cyl(0.12, 0.17, 1.0, col, 0.5, 8);
          br.position.set(dx, dy, 0);
          br.rotation.z = tilt;
          c.add(br);
          sub(c, sphere(0.16, col, 0.4), dx - Math.sin(tilt) * 0.5, dy + Math.cos(tilt) * 0.52, 0);
        }
        c.scale.setScalar(s);
        add(c, x, FLOOR, z);
      };
      coral(-8.8, -3.0, '#F472B6', 1.2);
      coral(9.0, -2.4, '#FB923C', 1.3);
      coral(-7.0, -6.6, '#C084FC', 1.5);
      coral(7.2, -7.0, '#F87171', 1.4);
      coral(-10.4, 1.0, '#FB923C', 1.0);
      // seaweed (sways)
      for (let i = 0; i < 8; i++) {
        const sw = new THREE.Group();
        for (let j = 0; j < 5; j++) {
          const seg = sphere(0.13 - j * 0.012, '#16A34A', 0.5);
          seg.scale.set(1, 1.6, 0.5);
          seg.position.set(Math.sin(j * 0.8 + i) * 0.14, 0.2 + j * 0.42, 0);
          sw.add(seg);
        }
        add(sw, (i % 2 ? 1 : -1) * (8.0 + (i % 4) * 0.8), FLOOR, -4.5 + (i % 3) * 2.4);
        floaters.push(sw);
      }
      // giant clam & bubbles
      const clam = new THREE.Group();
      const cb = sphere(1.0, '#E9D5FF', 0.4);
      cb.scale.set(1, 0.55, 0.85);
      sub(clam, cb, 0, 0.5, 0);
      const cl = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#C084FC', 0.4, 0.05, { side: THREE.DoubleSide }));
      cl.scale.set(1, 0.7, 0.85);
      cl.position.set(0, 0.8, -0.35);
      cl.rotation.x = -0.8;
      clam.add(cl);
      sub(clam, sphere(0.28, '#FFFFFF', 0.1), 0, 0.9, 0.05);
      add(clam, -9.2, FLOOR, 3.8, 0.5);
      const rr = rng(3);
      for (let i = 0; i < 22; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.08 + rr() * 0.14, 10, 8), new THREE.MeshBasicMaterial({ color: '#E0F7FF', transparent: true, opacity: 0.55, depthWrite: false }));
        add(b, (rr() < 0.5 ? -1 : 1) * (7.2 + rr() * 3.5), -1 + rr() * 5, -7 + rr() * 9);
        floaters.push(b);
      }
      // tiny fish
      for (let i = 0; i < 4; i++) {
        const fish = new THREE.Group();
        const fb = sphere(0.22, ['#FB923C', '#FACC15', '#F472B6', '#38BDF8'][i], 0.4);
        fb.scale.set(0.7, 0.8, 1.3);
        fish.add(fb);
        sub(fish, cone(0.16, 0.3, '#FDE68A', 0.5, 4), 0, 0, -0.35).rotation.x = -Math.PI / 2;
        add(fish, (i % 2 ? 1 : -1) * (8 + i), 1.4 + i * 0.5, -3 - i * 0.8, i % 2 ? Math.PI / 2 : -Math.PI / 2);
        floaters.push(fish);
      }
      break;
    }

    // ───────────────────────── 23 · NEON ARCADE ─────────────────────────
    case 'arcade': {
      const stick = new THREE.Group();
      sub(stick, boxg(0.9, 0.3, 0.9, '#1F2937', 0.4), 0, 0.15, 0);
      sub(stick, cyl(0.05, 0.05, 0.6, '#9CA3AF', 0.3, 8), 0, 0.6, 0);
      sub(stick, sphere(0.22, '#EF4444', 0.2), 0, 1.0, 0);
      for (const [x, c] of [[-0.25, '#22D3EE'], [0.25, '#FACC15']] as [number, string][]) sub(stick, cyl(0.07, 0.07, 0.05, c, 0.3, 10), x, 0.32, 0.3);
      add(stick, -5.95, 0, -3.7);
      for (let i = 0; i < 4; i++) {
        const coin = cyl(0.28, 0.28, 0.06, '#FACC15', 0.2, 16);
        coin.material = mat('#FACC15', 0.2, 0.8);
        coin.rotation.z = i * 0.2;
        add(coin, 5.6 + (i % 2) * 0.4, 0.06 + Math.floor(i / 2) * 0.07, -3.6 + (i % 2) * 0.3);
      }
      // arcade cabinets
      const cabinet = (x: number, z: number, ry: number, neon: string, screen: string) => {
        const c = new THREE.Group();
        sub(c, boxg(1.9, 4.0, 1.5, '#1E1B4B', 0.4), 0, 2.0, 0);
        sub(c, boxg(1.7, 1.2, 0.2, '#312E81', 0.4), 0, 3.5, 0.78);
        sub(c, basic(new THREE.PlaneGeometry(1.5, 1.3), screen), 0, 2.7, 0.76);
        sub(c, boxg(1.8, 0.3, 1.0, '#4C1D95', 0.4), 0, 1.7, 0.7);
        sub(c, sphere(0.15, '#EF4444', 0.2), -0.3, 1.95, 0.8);
        for (const bx of [0.1, 0.4, 0.7]) sub(c, cyl(0.09, 0.09, 0.06, bx > 0.5 ? '#22D3EE' : '#FACC15', 0.3, 10), bx, 1.9, 0.8);
        for (const s of [-1, 1]) sub(c, basic(new THREE.BoxGeometry(0.06, 3.9, 0.06), neon), s * 0.96, 2.0, 0.75);
        sub(c, basic(new THREE.BoxGeometry(1.7, 0.2, 0.05), neon), 0, 3.95, 0.4);
        add(c, x, FLOOR, z, ry);
        return c;
      };
      cabinet(-9.2, -2.4, 0.5, '#F472B6', '#0EA5E9');
      cabinet(9.4, -2.0, -0.5, '#22D3EE', '#A3E635');
      cabinet(-7.4, -6.6, 0.25, '#FACC15', '#F43F5E');
      cabinet(7.4, -6.8, -0.25, '#4ADE80', '#C084FC');
      // neon sign rings + stars
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: '#F472B6' }));
      add(ringA, -3.4, 4.6, -9.5);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: '#22D3EE' }));
      add(ringB, 3.4, 5.0, -9.5);
      floaters.push(ringA, ringB);
      const ra = rng(11);
      for (let i = 0; i < 18; i++) {
        const cols = ['#22D3EE', '#F472B6', '#FACC15', '#4ADE80', '#A78BFA'];
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: cols[i % 5] }));
        add(b, (ra() < 0.5 ? -1 : 1) * (7 + ra() * 4), 0.6 + ra() * 5, -8 + ra() * 9).rotation.set(ra() * 3, ra() * 3, 0);
        floaters.push(b);
      }
      break;
    }

    // ───────────────────────── 24 · VOLCANO FORGE ─────────────────────────
    case 'volcano': {
      const anvil = new THREE.Group();
      sub(anvil, boxg(1.0, 0.45, 0.6, '#374151', 0.3), 0, 0.5, 0).material = mat('#374151', 0.3, 0.8);
      sub(anvil, boxg(0.5, 0.3, 0.4, '#374151', 0.3), 0, 0.2, 0).material = mat('#374151', 0.3, 0.8);
      const horn = cone(0.2, 0.5, '#374151', 0.3, 8);
      horn.rotation.z = -Math.PI / 2;
      horn.material = mat('#374151', 0.3, 0.8);
      sub(anvil, horn, 0.75, 0.55, 0);
      sub(anvil, basic(new THREE.BoxGeometry(0.8, 0.04, 0.4), '#FB923C'), 0, 0.74, 0);
      add(anvil, -5.9, 0, -3.7, 0.3);
      const hammer = new THREE.Group();
      sub(hammer, cyl(0.05, 0.05, 1.1, '#7C4A21', 0.7, 6), 0, 0.55, 0);
      sub(hammer, boxg(0.5, 0.3, 0.3, '#52525B', 0.3), 0, 1.1, 0).material = mat('#52525B', 0.3, 0.8);
      hammer.rotation.z = 1.3;
      add(hammer, 5.8, 0.15, -3.5, 0.3);
      // lava rivers
      for (const [x, z, w, d, ry] of [[-10.0, -4.0, 2.2, 14, 0.15], [10.2, -4.0, 2.0, 14, -0.15], [0, -12, 30, 3.0, 0]] as [number, number, number, number, number][]) {
        const lava = basic(new THREE.PlaneGeometry(w, d), '#F97316');
        lava.rotation.x = -Math.PI / 2;
        add(lava, x, FLOOR + 0.03, z, ry);
        const core = basic(new THREE.PlaneGeometry(w * 0.45, d), '#FDE047', 0.8);
        core.rotation.x = -Math.PI / 2;
        add(core, x, FLOOR + 0.04, z, ry);
      }
      // big volcano on the horizon
      const vol = new THREE.Group();
      sub(vol, cyl(1.6, 5.0, 6.0, '#3F3F46', 0.9, 20), 0, 3.0, 0);
      sub(vol, basic(new THREE.CylinderGeometry(1.7, 1.7, 0.1, 20), '#FB923C'), 0, 6.0, 0);
      for (const a of [-0.6, 0.5, 1.4]) {
        const stream = basic(new THREE.CapsuleGeometry(0.2, 2.6, 4, 6), '#F97316');
        stream.position.set(Math.sin(a) * 2.6, 3.8, Math.cos(a) * 2.6 + 0.3);
        stream.rotation.z = -Math.sin(a) * 0.4;
        vol.add(stream);
      }
      add(vol, 0, FLOOR, -12.5);
      // rock spires
      for (const [x, z, h] of [[-8.6, -2.2, 3.2], [8.8, -1.4, 2.6], [-6.6, -7.0, 4.2], [6.8, -7.4, 3.6], [-10.6, 2.0, 2.2]] as [number, number, number][]) {
        const rock = cone(0.9, h, '#2F2A28', 0.9, 6);
        add(rock, x, FLOOR + h / 2, z, x);
        add(basic(new THREE.ConeGeometry(0.18, h * 0.5, 5), '#F97316'), x + 0.4, FLOOR + h * 0.3, z + 0.7);
      }
      // embers
      const re = rng(5);
      for (let i = 0; i < 26; i++) {
        const em = new THREE.Mesh(new THREE.SphereGeometry(0.06 + re() * 0.06, 6, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? '#FB923C' : '#FDE047' }));
        add(em, (re() < 0.5 ? -1 : 1) * (6.8 + re() * 4), -0.5 + re() * 6, -8 + re() * 10);
        floaters.push(em);
      }
      for (let i = 0; i < 5; i++) {
        const sm = new THREE.Mesh(new THREE.SphereGeometry(0.5 + i * 0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#6B7280', transparent: true, opacity: 0.35, depthWrite: false }));
        add(sm, -1.2 + i * 0.6, 7.2 + i * 0.7, -12.5);
        floaters.push(sm);
      }
      break;
    }

    // ───────────────────────── 25 · CLOUD PALACE ─────────────────────────
    case 'cloud': {
      const harp = new THREE.Group();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 20, Math.PI * 1.2), mat('#FACC15', 0.25, 0.8));
      arc.rotation.z = 0.3;
      arc.position.y = 0.9;
      harp.add(arc);
      sub(harp, cyl(0.05, 0.05, 1.3, '#FACC15', 0.25, 6), 0.52, 0.75, 0).material = mat('#FACC15', 0.25, 0.8);
      for (let i = 0; i < 6; i++) sub(harp, cyl(0.008, 0.008, 0.6 + i * 0.07, '#FFFFFF', 0.3, 4), -0.35 + i * 0.16, 0.7, 0);
      add(harp, -5.95, 0, -3.7, 0.5);
      const lamp = new THREE.Group();
      sub(lamp, cyl(0.04, 0.04, 1.1, '#FACC15', 0.25, 6), 0, 0.55, 0).material = mat('#FACC15', 0.25, 0.8);
      const starMesh = basic(new THREE.OctahedronGeometry(0.28, 0), '#FDE68A');
      sub(lamp, starMesh, 0, 1.3, 0);
      floaters.push(starMesh);
      add(lamp, 5.95, 0, -3.7);
      // fluffy cloud islands around the table
      const cloud = (x: number, y: number, z: number, s: number) => {
        const c = new THREE.Group();
        for (const [dx, dy, dz, r] of [[0, 0, 0, 1.3], [1.2, -0.2, 0.2, 1.0], [-1.2, -0.2, 0, 1.0], [0.5, 0.5, -0.3, 0.9], [-0.5, 0.4, 0.2, 0.8]] as [number, number, number, number][]) {
          const p = sphere(r, '#FFFFFF', 0.9);
          p.scale.y = 0.75;
          sub(c, p, dx, dy, dz);
        }
        c.scale.setScalar(s);
        add(c, x, y, z);
        return c;
      };
      cloud(-9.2, -1.7, -2.4, 1.3);
      cloud(9.4, -1.7, -1.6, 1.4);
      cloud(-7.0, -2.0, -7.0, 1.8);
      cloud(7.2, -2.0, -7.4, 1.7);
      cloud(-10.0, -1.9, 3.0, 1.0);
      cloud(10.2, -1.9, 3.4, 1.1);
      floaters.push(cloud(-6.0, 3.2, -9.0, 0.9), cloud(6.4, 4.0, -9.6, 1.0));
      // marble pillars
      for (const sx of [-1, 1]) {
        const pil = new THREE.Group();
        sub(pil, cyl(0.7, 0.8, 0.4, '#F8FAFC', 0.3, 16), 0, 0.2, 0);
        sub(pil, cyl(0.5, 0.55, 5.4, '#F1F5F9', 0.3, 16), 0, 3.1, 0);
        sub(pil, cyl(0.8, 0.55, 0.4, '#FDE68A', 0.25, 16), 0, 6.0, 0);
        for (let i = 0; i < 6; i++) {
          const fl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 5.2, 0.05), mat('#E2E8F0', 0.4));
          fl.position.set(Math.cos((i / 6) * 6.28) * 0.52, 3.1, Math.sin((i / 6) * 6.28) * 0.52);
          pil.add(fl);
        }
        add(pil, sx * 8.0, FLOOR - 0.6, -8.0);
      }
      // rainbow
      [['#EF4444', 5.6], ['#FB923C', 5.2], ['#FACC15', 4.8], ['#4ADE80', 4.4], ['#38BDF8', 4.0], ['#A78BFA', 3.6]].forEach(([col, r]) => {
        const rb = new THREE.Mesh(new THREE.TorusGeometry(r as number, 0.18, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: col as string, transparent: true, opacity: 0.85 }));
        add(rb, 0, FLOOR - 0.4, -13);
      });
      const rs = rng(9);
      for (let i = 0; i < 18; i++) {
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.1 + rs() * 0.08, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? '#FDE68A' : '#FFFFFF' }));
        add(st, (rs() < 0.5 ? -1 : 1) * (6.8 + rs() * 4), 0.5 + rs() * 6, -8 + rs() * 10);
        floaters.push(st);
      }
      break;
    }
    default:
      break;
  }
}

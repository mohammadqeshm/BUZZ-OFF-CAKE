import * as THREE from 'three';
import type { TrapVisual } from './meshes';
import { NewTrapId, NewWeaponId } from './types';

function mat(color: string | number, roughness = 0.45, metalness = 0.05, extra?: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function glowMat(color: string | number, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
}

function cyl(rt: number, rb: number, h: number, m: THREE.Material, y = 0, seg = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.y = y;
  mesh.castShadow = true;
  return mesh;
}

function ball(r: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

/** Visuals for the 10 brand-new traps unlocked on stages 12, 14 ... 30. */
export function buildNewTrapVisual(id: NewTrapId, tier: number): TrapVisual {
  const root = new THREE.Group();
  const head = new THREE.Group();
  root.add(head);
  let spinner: THREE.Object3D | undefined;
  let glow: THREE.Mesh | undefined;
  let decoyBody: THREE.Group | undefined;
  const ts = 1 + (tier - 1) * 0.1;
  const gold = tier === 3 ? '#FACC15' : tier === 2 ? '#38BDF8' : '#E5E7EB';

  switch (id) {
    case 'poisoncake': {
      const plate = cyl(0.72, 0.64, 0.1, mat('#F1F5F9', 0.3), 0.05, 20);
      root.add(plate);
      decoyBody = new THREE.Group();
      decoyBody.add(cyl(0.5 * ts, 0.54 * ts, 0.34, mat('#FDE68A', 0.5), 0.27));
      decoyBody.add(cyl(0.44 * ts, 0.48 * ts, 0.3, mat('#A3E635', 0.35), 0.59));
      const drip = new THREE.Mesh(new THREE.TorusGeometry(0.44 * ts, 0.07, 8, 22), mat('#65A30D', 0.25));
      drip.rotation.x = Math.PI / 2;
      drip.position.y = 0.72;
      decoyBody.add(drip);
      decoyBody.add(ball(0.13, mat('#7E22CE', 0.2), 0, 0.88, 0));
      // skull-ish warning candle
      const skull = ball(0.12, mat('#F8FAFC', 0.4), 0.2, 0.86, 0.1);
      decoyBody.add(skull);
      for (const s of [-1, 1]) decoyBody.add(ball(0.025, mat('#111827'), 0.2 + s * 0.04, 0.88, 0.2));
      // bubbling poison drops
      for (let i = 0; i < 3; i++) {
        decoyBody.add(ball(0.06, glowMat('#BEF264', 0.9), Math.cos(i * 2.1) * 0.3, 0.98 + i * 0.07, Math.sin(i * 2.1) * 0.3));
      }
      head.add(decoyBody);
      break;
    }
    case 'tesla': {
      head.add(cyl(0.58, 0.66, 0.2, mat('#1E293B', 0.35, 0.4), 0.1, 18));
      const rings = 4 + tier;
      for (let i = 0; i < rings; i++) {
        const r = 0.46 - i * 0.05;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * ts, 0.07, 8, 20), mat(i % 2 ? '#B45309' : '#F59E0B', 0.3, 0.7));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.32 + i * 0.2;
        ring.castShadow = true;
        head.add(ring);
      }
      head.add(cyl(0.12, 0.12, 0.28 + rings * 0.2, mat('#64748B', 0.3, 0.6), 0.14 + (rings * 0.2) / 2 + 0.1));
      glow = new THREE.Mesh(new THREE.SphereGeometry(0.28 * ts, 14, 12), glowMat(tier === 3 ? '#F0ABFC' : '#67E8F9'));
      glow.position.y = 0.58 + rings * 0.2;
      head.add(glow);
      spinner = head.children[1];
      break;
    }
    case 'syrup': {
      const lake = cyl(1.0 * ts, 1.08 * ts, 0.06, mat('#92400E', 0.08, 0.1), 0.03, 28);
      lake.castShadow = false;
      lake.receiveShadow = true;
      head.add(lake);
      const top = cyl(0.9 * ts, 0.9 * ts, 0.05, mat('#D97706', 0.04, 0.15, { transparent: true, opacity: 0.92 }), 0.075, 28);
      head.add(top);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const b = ball(0.1 + (i % 3) * 0.04, mat('#FBBF24', 0.05), Math.cos(a) * 0.5 * ts, 0.1, Math.sin(a) * 0.5 * ts);
        b.scale.y = 0.45;
        head.add(b);
      }
      spinner = head;
      break;
    }
    case 'flame': {
      root.add(cyl(0.58, 0.66, 0.16, mat('#27272A', 0.35, 0.5), 0.08, 18));
      const pot = cyl(0.42, 0.34, 0.34, mat('#B91C1C', 0.35, 0.3), 0.33, 16);
      head.add(pot);
      const tank = cyl(0.14, 0.14, 0.5, mat(gold, 0.3, 0.6), 0.38, 10);
      tank.position.x = -0.44;
      head.add(tank);
      glow = new THREE.Mesh(new THREE.ConeGeometry(0.34 * ts, 0.9 * ts, 14), glowMat('#FB923C', 0.9));
      glow.position.y = 0.95;
      head.add(glow);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.18 * ts, 0.6 * ts, 12), glowMat('#FDE047', 0.95));
      inner.position.y = 0.82;
      head.add(inner);
      break;
    }
    case 'toxic': {
      root.add(cyl(0.6, 0.66, 0.14, mat('#365314', 0.4, 0.2), 0.07, 18));
      head.add(cyl(0.46, 0.46, 0.72, mat('#65A30D', 0.3, 0.3), 0.5, 18));
      const stripe = cyl(0.475, 0.475, 0.16, mat('#FACC15', 0.4), 0.56, 18);
      head.add(stripe);
      head.add(cyl(0.2, 0.3, 0.16, mat('#1F2937', 0.3, 0.5), 0.94, 14));
      const nozzle = cyl(0.07, 0.07, 0.5, mat('#4B5563', 0.3, 0.6), 1.12, 10);
      nozzle.rotation.z = Math.PI / 2.6;
      head.add(nozzle);
      glow = new THREE.Mesh(new THREE.SphereGeometry(0.2 * ts, 12, 10), glowMat('#BEF264', 0.55));
      glow.position.set(0.36, 1.26, 0);
      head.add(glow);
      spinner = head;
      break;
    }
    case 'vortex': {
      root.add(cyl(0.58, 0.66, 0.2, mat('#581C87', 0.35, 0.3), 0.1, 18));
      const sw = new THREE.Group();
      const cols = ['#E9D5FF', '#C084FC', '#A855F7', '#F0ABFC'];
      for (let i = 0; i < 4; i++) {
        const t = new THREE.Mesh(new THREE.TorusGeometry((0.2 + i * 0.12) * ts, 0.06, 8, 20), glowMat(cols[i % 4], 0.9));
        t.rotation.x = Math.PI / 2;
        t.position.y = 0.55 + (3 - i) * 0.2;
        sw.add(t);
      }
      head.add(cyl(0.07, 0.07, 1.0, mat('#F5F3FF', 0.3), 0.7, 8));
      head.add(sw);
      spinner = sw;
      break;
    }
    case 'mine': {
      const base = cyl(0.62, 0.7, 0.1, mat('#475569', 0.4, 0.3), 0.05, 20);
      root.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5 * ts, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#F43F5E', 0.25));
      dome.position.y = 0.1;
      dome.castShadow = true;
      head.add(dome);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 8), mat('#FDE68A', 0.35));
        spike.position.set(Math.cos(a) * 0.36 * ts, 0.34, Math.sin(a) * 0.36 * ts);
        spike.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
        head.add(spike);
      }
      glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), glowMat('#FDE047'));
      glow.position.y = 0.62 * ts;
      head.add(glow);
      break;
    }
    case 'fountain': {
      root.add(cyl(0.82, 0.9, 0.2, mat('#F8FAFC', 0.3), 0.1, 22));
      head.add(cyl(0.72, 0.72, 0.1, mat('#6EE7B7', 0.1, 0.1), 0.24, 22));
      head.add(cyl(0.12, 0.2, 0.5, mat('#FFFFFF', 0.3), 0.5, 12));
      head.add(cyl(0.46 * ts, 0.4, 0.08, mat('#F9A8D4', 0.3), 0.78, 18));
      const jets = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const jet = ball(0.09, glowMat('#FDF2F8', 0.95), Math.cos(a) * 0.38, 0.9 + (i % 2) * 0.18, Math.sin(a) * 0.38);
        jets.add(jet);
      }
      jets.add(ball(0.14, glowMat('#FFFFFF', 0.95), 0, 1.05, 0));
      head.add(jets);
      spinner = jets;
      glow = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 6, 24), glowMat('#34D399', 0.8));
      glow.rotation.x = Math.PI / 2;
      glow.position.y = 0.3;
      head.add(glow);
      break;
    }
    case 'turret': {
      root.add(cyl(0.6, 0.68, 0.22, mat('#334155', 0.35, 0.5), 0.11, 18));
      root.add(cyl(0.2, 0.28, 0.4, mat('#475569', 0.3, 0.6), 0.4, 12));
      head.position.y = 0.82;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62 * ts, 0.4, 0.7), mat(tier === 3 ? '#FACC15' : '#E11D48', 0.3, 0.3));
      body.castShadow = true;
      head.add(body);
      const barrel = cyl(0.08, 0.1, 0.8, mat('#0F172A', 0.3, 0.6), 0, 8);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = 0.6;
      head.add(barrel);
      glow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), glowMat('#FB7185'));
      glow.position.set(0, 0, 1.02);
      head.add(glow);
      const eye = ball(0.12, glowMat('#FECDD3'), 0, 0.12, 0.34);
      head.add(eye);
      break;
    }
    case 'phoenix': {
      root.add(cyl(0.62, 0.7, 0.12, mat('#92400E', 0.3, 0.5), 0.06, 20));
      head.add(cyl(0.26, 0.28, 0.78 * ts, mat('#FEF3C7', 0.55), 0.5, 16));
      const drip = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.045, 6, 16), mat('#FDE68A', 0.4));
      drip.rotation.x = Math.PI / 2;
      drip.position.y = 0.86 * ts;
      head.add(drip);
      glow = new THREE.Mesh(new THREE.ConeGeometry(0.2 * ts, 0.55 * ts, 12), glowMat('#FB923C', 0.95));
      glow.position.y = 1.18 * ts;
      head.add(glow);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 10), glowMat('#FEF08A'));
      core.position.y = 1.1 * ts;
      head.add(core);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.3), glowMat(tier === 3 ? '#FACC15' : '#FB923C', 0.9));
        wing.position.set(s * 0.5, 0.92 * ts, 0);
        wing.rotation.z = s * 0.7;
        head.add(wing);
      }
      break;
    }
  }

  const tierPips: THREE.Mesh[] = [];
  for (let i = 0; i < tier; i++) {
    const pip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: '#FACC15' }));
    pip.position.set((i - (tier - 1) / 2) * 0.22, 0.16, 0.78);
    root.add(pip);
    tierPips.push(pip);
  }
  void gold;
  return { root, head, spinner, glow, decoyBody, tierPips };
}

/** Props that swing/flash over the table when one of the new weapons is used. */
export function buildNewWeaponProp(id: NewWeaponId): THREE.Group {
  const g = new THREE.Group();
  const handle = (color: string, len = 2.0, r = 0.09) => {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.2, len, 10), mat(color, 0.4));
    h.rotation.x = Math.PI / 2;
    h.position.set(0, 0.08, 0.6 + len / 2);
    h.castShadow = true;
    g.add(h);
  };
  switch (id) {
    case 'frostgun': {
      const body = cyl(0.3, 0.38, 1.1, mat('#38BDF8', 0.25, 0.3), 0.2);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      g.add(ball(0.34, glowMat('#E0F2FE', 0.9), 0, 0.2, -0.62));
      for (let i = 0; i < 3; i++) {
        const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), glowMat('#BAE6FD', 0.9));
        sh.position.set((i - 1) * 0.3, 0.46, -0.9 - i * 0.05);
        g.add(sh);
      }
      handle('#0C4A6E', 1.5);
      break;
    }
    case 'bomb': {
      g.add(ball(0.62, mat('#111827', 0.25, 0.4), 0, 0.5, 0));
      g.add(cyl(0.12, 0.14, 0.18, mat('#6B7280', 0.3, 0.6), 1.15, 10));
      const fuse = cyl(0.025, 0.025, 0.45, mat('#FBBF24', 0.5), 1.4, 6);
      fuse.rotation.z = 0.5;
      g.add(fuse);
      g.add(ball(0.12, glowMat('#FDE047'), 0.12, 1.66, 0));
      g.add(ball(0.2, glowMat('#EF4444', 0.9), 0.0, 0.5, 0.58));
      break;
    }
    case 'laser': {
      const wand = cyl(0.1, 0.12, 1.5, mat('#BE185D', 0.25, 0.4), 0.15);
      wand.rotation.x = Math.PI / 2;
      wand.position.z = 0.3;
      g.add(wand);
      g.add(ball(0.2, glowMat('#FB7185'), 0, 0.15, -0.5));
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 8), glowMat('#F9A8D4', 0.8));
      beam.position.set(0, 3.1, 0);
      g.add(beam);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20), glowMat('#EC4899', 0.9));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.1;
      g.add(ring);
      handle('#1F2937', 1.2);
      break;
    }
    case 'shrink': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.2), mat('#06B6D4', 0.25, 0.3));
      body.position.set(0, 0.25, 0);
      body.castShadow = true;
      g.add(body);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 14), glowMat('#67E8F9', 0.85));
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(0, 0.25, -0.95);
      g.add(cone);
      const dish = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 16), mat('#F0FDFA', 0.3, 0.5));
      dish.position.set(0, 0.25, -0.55);
      g.add(dish);
      handle('#164E63', 1.4);
      break;
    }
    case 'sniper': {
      const barrel = cyl(0.07, 0.09, 2.4, mat('#334155', 0.3, 0.7), 0.2, 8);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = 0.1;
      g.add(barrel);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1.0), mat('#78350F', 0.5));
      stock.position.set(0, 0.15, 1.7);
      g.add(stock);
      const scope = cyl(0.12, 0.12, 0.8, mat('#0F172A', 0.3, 0.6), 0.48, 10);
      scope.rotation.x = Math.PI / 2;
      scope.position.z = 0.5;
      g.add(scope);
      g.add(ball(0.1, glowMat('#F87171'), 0, 0.48, -0.1));
      break;
    }
    case 'storm': {
      g.add(ball(0.52, mat('#6366F1', 0.7), 0, 1.4, 0));
      g.add(ball(0.4, mat('#818CF8', 0.7), 0.4, 1.28, 0.1));
      g.add(ball(0.36, mat('#4F46E5', 0.7), -0.4, 1.28, -0.05));
      const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 4), glowMat('#FDE047'));
      bolt.rotation.x = Math.PI;
      bolt.position.set(0, 0.55, 0);
      g.add(bolt);
      handle('#312E81', 1.4);
      break;
    }
    case 'horn': {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 16, 1, true), mat('#FB7185', 0.4, 0.05, { side: THREE.DoubleSide }));
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(0, 0.5, -0.3);
      cone.castShadow = true;
      g.add(cone);
      for (let i = 0; i < 4; i++) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.1 + i * 0.13, 0.03, 6, 16), mat(i % 2 ? '#FACC15' : '#38BDF8', 0.4));
        stripe.position.set(0, 0.5, -1.0 + i * 0.3);
        g.add(stripe);
      }
      const mouth = cyl(0.1, 0.12, 0.35, mat('#FDE68A', 0.4), 0.5, 10);
      mouth.rotation.x = Math.PI / 2;
      mouth.position.z = 0.65;
      g.add(mouth);
      break;
    }
    case 'timewarp': {
      const clock = cyl(0.78, 0.78, 0.16, mat('#EDE9FE', 0.3, 0.2), 0.3, 28);
      g.add(clock);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 8, 28), mat('#7C3AED', 0.3, 0.5));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.3;
      g.add(rim);
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.52), mat('#1E1B4B'));
      h1.position.set(0, 0.42, -0.22);
      g.add(h1);
      const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.07), mat('#1E1B4B'));
      h2.position.set(0.18, 0.42, 0);
      g.add(h2);
      g.add(ball(0.08, glowMat('#F472B6'), 0, 0.44, 0));
      handle('#4C1D95', 1.2);
      break;
    }
    case 'rollpin': {
      const pin = cyl(0.3, 0.3, 2.4, mat('#D6A15E', 0.55), 0.3);
      pin.rotation.z = Math.PI / 2;
      g.add(pin);
      for (const s of [-1, 1]) {
        const knob = cyl(0.11, 0.11, 0.5, mat('#92400E', 0.5), 0.3, 10);
        knob.rotation.z = Math.PI / 2;
        knob.position.x = s * 1.4;
        g.add(knob);
        g.add(ball(0.17, mat('#78350F', 0.5), s * 1.7, 0.3, 0));
      }
      break;
    }
    case 'scepter': {
      const shaft = cyl(0.08, 0.1, 2.4, mat('#FACC15', 0.2, 0.8), 0.15, 10);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = 0.8;
      g.add(shaft);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), mat('#C026D3', 0.1, 0.2, { emissive: '#A21CAF', emissiveIntensity: 0.6 }));
      gem.position.set(0, 0.45, -0.5);
      gem.castShadow = true;
      g.add(gem);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 6), mat('#FACC15', 0.2, 0.8));
        spike.position.set(Math.cos(a) * 0.38, 0.4, -0.5 + Math.sin(a) * 0.38);
        g.add(spike);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), glowMat('#F0ABFC', 0.8));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.1, -0.5);
      g.add(ring);
      break;
    }
  }
  g.visible = false;
  return g;
}

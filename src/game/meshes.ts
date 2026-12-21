import * as THREE from 'three';
import { TABLE_D, TABLE_W } from './config';
import { CakeFacePainter, createFloorTexture, createTableTexture } from './textures';
import { BossDef, BugKind, LevelTheme, TrapId, TreatKind, WeaponId } from './types';
import { CreatureResult } from './creatureKit';
import { buildCreaturesA } from './creaturesA';
import { buildCreaturesB } from './creaturesB';
import { buildCreaturesC } from './creaturesC';
import { buildNewTreat } from './treatsNew';
import { buildNewEnvironment } from './envNew';
import { buildExtraTreat } from './treatsExtra';
import { buildExtraEnvironment } from './envExtra';
import { buildNewTrapVisual, buildNewWeaponProp } from './gearMeshes';
import { NEW_TRAP_ORDER, NEW_WEAPON_ORDER } from './gear';
import type { NewTrapId, NewWeaponId } from './types';

function mat(color: string | number, roughness = 0.45, metalness = 0.05, extra?: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export interface TreatVisual {
  root: THREE.Group;
  body: THREE.Group;
  faceMesh: THREE.Mesh;
  facePainter: CakeFacePainter;
  hpRingMesh: THREE.Mesh;
  hpRingCanvas: HTMLCanvasElement;
  hpRingCtx: CanvasRenderingContext2D;
  hpRingTex: THREE.CanvasTexture;
  lastRingPct: number;
  dome: THREE.Group;
  garnishes: THREE.Object3D[]; // disappear progressively as HP drops
  crumbs: THREE.Object3D[]; // appear progressively as HP drops
  flames: THREE.Object3D[];
  crumbColor: string;
  radius: number;
  faceBaseY: number;
  koGroup: THREE.Group;
  updateHpRing: (pct: number, shielded: boolean) => void;
}

export function buildTreatVisual(kind: TreatKind, scale = 1): TreatVisual {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Diegetic HP ring on the table around the plate
  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = 192;
  ringCanvas.height = 192;
  const ringCtx = ringCanvas.getContext('2d')!;
  const ringTex = new THREE.CanvasTexture(ringCanvas);
  ringTex.colorSpace = THREE.SRGBColorSpace;
  const ringMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.95, 2.95),
    new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.025;
  root.add(ringMesh);

  // Glossy ceramic plate
  const plateMat = mat('#FFFDF9', 0.22, 0.04);
  const plateRimMat = mat('#E8DCCB', 0.3, 0.08);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.92, 0.14, 28), plateMat);
  plate.position.y = 0.07;
  plate.receiveShadow = true;
  plate.castShadow = true;
  root.add(plate);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.065, 10, 32), plateRimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.14;
  root.add(rim);

  const body = new THREE.Group();
  body.position.y = 0.14;
  root.add(body);

  const garnishes: THREE.Object3D[] = [];
  const crumbs: THREE.Object3D[] = [];
  const flames: THREE.Object3D[] = [];
  let crumbColor = '#FFE3B3';
  let darkSurface = false;
  let faceY = 0.62;
  let faceZ = 0.88;
  let faceW = 1.18;
  let faceTilt = -0.28;

  const addStrawberry = (x: number, y: number, z: number, s = 1) => {
    const g = new THREE.Group();
    const berryMat = mat('#FF244C', 0.22, 0.04);
    const plump = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 14, 12), berryMat);
    plump.scale.set(1, 1.18, 1);
    plump.position.y = 0.15 * s;
    plump.castShadow = true;
    g.add(plump);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.145 * s, 0.22 * s, 12), berryMat);
    tip.position.y = 0.28 * s;
    g.add(tip);
    const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.18 * s, 0.05 * s, 5), mat('#22C55E', 0.45));
    leaf.position.y = 0.04 * s;
    g.add(leaf);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 10, 8), mat('#FFFFFF', 0.32));
    puff.scale.set(1.2, 0.5, 1.2);
    puff.position.y = 0.01 * s;
    g.add(puff);
    g.position.set(x, y, z);
    g.rotation.set(0.18, x * 1.4, -x * 0.35);
    body.add(g);
    garnishes.push(g);
  };

  const addCreamPuffs = (count: number, r: number, y: number, color = '#FFFFFF', size = 0.15) => {
    const cm = mat(color, 0.35);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 10), cm);
      p.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      p.scale.set(1, 0.82, 1);
      p.castShadow = true;
      body.add(p);
      garnishes.push(p);
    }
  };

  const addSprinkles = (count: number, rMin: number, rMax: number, y: number) => {
    const cols = ['#FF4D6D', '#FFD166', '#06D6A0', '#38BDF8', '#A855F7'];
    for (let i = 0; i < count; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = rMin + ((i * 0.37) % 1) * (rMax - rMin);
      const sp = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.032, 0.08, 4, 6),
        mat(cols[i % cols.length], 0.25)
      );
      sp.rotation.set(Math.PI / 2, 0, a + i);
      sp.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      body.add(sp);
    }
  };

  const addCandle = (x: number, y: number, z: number, color: string) => {
    const cg = new THREE.Group();
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.44, 10), mat(color, 0.35));
    wax.position.y = 0.22;
    wax.castShadow = true;
    cg.add(wax);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.22, 8),
      new THREE.MeshBasicMaterial({ color: '#FFD166' })
    );
    flame.position.y = 0.54;
    cg.add(flame);
    flames.push(flame);
    cg.position.set(x, y, z);
    body.add(cg);
    garnishes.push(cg);
  };

  switch (kind) {
    case 'shortcake': {
      crumbColor = '#FFF0D6';
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.88, 0.44, 24), mat('#FFF5E4', 0.42));
      bot.position.y = 0.22;
      bot.castShadow = true;
      body.add(bot);
      const jam = new THREE.Mesh(new THREE.CylinderGeometry(0.875, 0.875, 0.14, 24), mat('#FF4D6D', 0.28));
      jam.position.y = 0.48;
      body.add(jam);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.87, 0.48, 24), mat('#FFFBF2', 0.36));
      top.position.y = 0.78;
      top.castShadow = true;
      body.add(top);
      // Pink icing glaze cap
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.86, 0.12, 24), mat('#FF8FAB', 0.25));
      cap.position.y = 1.03;
      body.add(cap);
      addCreamPuffs(8, 0.66, 1.12, '#FFFFFF', 0.14);
      addStrawberry(0, 1.12, 0, 1.35);
      addStrawberry(-0.42, 1.1, -0.25, 0.82);
      addStrawberry(0.42, 1.1, -0.25, 0.82);
      faceY = 0.64;
      faceZ = 0.9;
      faceW = 1.24;
      break;
    }
    case 'cupcake_pink':
    case 'cupcake_mint': {
      const isPink = kind === 'cupcake_pink';
      crumbColor = isPink ? '#FFB3C6' : '#99F6E4';
      const liner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.54, 0.62, 16),
        mat(isPink ? '#FFD166' : '#FF8FAB', 0.55)
      );
      liner.position.y = 0.31;
      liner.castShadow = true;
      body.add(liner);
      const frostCol = isPink ? '#FF6B9D' : '#34D399';
      const swirl1 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 14), mat(frostCol, 0.28));
      swirl1.scale.set(1, 0.56, 1);
      swirl1.position.y = 0.78;
      swirl1.castShadow = true;
      body.add(swirl1);
      const swirl2 = new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 12), mat(frostCol, 0.28));
      swirl2.scale.set(1, 0.62, 1);
      swirl2.position.y = 1.12;
      swirl2.castShadow = true;
      body.add(swirl2);
      garnishes.push(swirl2);
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), mat('#E11D48', 0.18));
      cherry.position.y = 1.48;
      cherry.castShadow = true;
      body.add(cherry);
      garnishes.push(cherry);
      addSprinkles(14, 0.2, 0.66, 1.08);
      faceY = 0.88;
      faceZ = 0.78;
      faceW = 1.12;
      faceTilt = -0.34;
      break;
    }
    case 'donut_choco':
    case 'donut_berry': {
      const isChoco = kind === 'donut_choco';
      crumbColor = '#F3C178';
      darkSurface = isChoco;
      // Stacked plump twin-height tilted donut for crisp 3/4 face visibility!
      const dough = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.36, 16, 28), mat('#E8A85C', 0.5));
      dough.rotation.x = Math.PI / 2;
      dough.position.y = 0.36;
      dough.castShadow = true;
      body.add(dough);
      const glaze = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.31, 14, 28),
        mat(isChoco ? '#5C2E18' : '#FF5D8F', 0.22)
      );
      glaze.rotation.x = Math.PI / 2;
      glaze.position.y = 0.48;
      glaze.scale.set(1, 1, 0.82);
      body.add(glaze);
      addSprinkles(16, 0.36, 0.78, 0.74);
      // Cute cream puff in center hole
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), mat('#FFF9EE', 0.3));
      puff.position.y = 0.55;
      body.add(puff);
      garnishes.push(puff);
      faceY = 0.58;
      faceZ = 0.88;
      faceW = 1.18;
      faceTilt = -0.45;
      break;
    }
    case 'berry_pie': {
      crumbColor = '#E6A45C';
      const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.78, 0.58, 24), mat('#D99148', 0.52));
      crust.position.y = 0.29;
      crust.castShadow = true;
      body.add(crust);
      const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 24), mat('#9D174D', 0.2));
      fill.position.y = 0.58;
      body.add(fill);
      // Lattice strips
      for (const off of [-0.36, 0, 0.36]) {
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.14), mat('#E9A962', 0.48));
        s1.position.set(0, 0.66, off);
        body.add(s1);
        const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.52), mat('#E9A962', 0.48));
        s2.position.set(off, 0.67, 0);
        body.add(s2);
        garnishes.push(s1);
      }
      addCreamPuffs(10, 0.88, 0.6, '#E9A962', 0.13);
      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), mat('#FFFDF5', 0.35));
      scoop.position.set(0, 0.88, -0.1);
      scoop.castShadow = true;
      body.add(scoop);
      garnishes.push(scoop);
      faceY = 0.52;
      faceZ = 0.96;
      faceW = 1.24;
      faceTilt = -0.4;
      break;
    }
    case 'birthday_cake': {
      crumbColor = '#FDE68A';
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.84, 0.82, 24), mat('#FDE2E4', 0.35));
      base.position.y = 0.41;
      base.castShadow = true;
      body.add(base);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 24), mat('#A78BFA', 0.32));
      stripe.position.y = 0.22;
      body.add(stripe);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 24), mat('#38BDF8', 0.28));
      top.position.y = 0.85;
      body.add(top);
      addSprinkles(14, 0.15, 0.72, 0.94);
      addCreamPuffs(7, 0.66, 0.95, '#FFD166', 0.12);
      addCandle(-0.24, 0.9, -0.1, '#FF4D6D');
      addCandle(0.24, 0.9, -0.1, '#06D6A0');
      addCandle(0, 0.9, 0.12, '#FFB703');
      faceY = 0.56;
      faceZ = 0.86;
      faceW = 1.14;
      break;
    }
    case 'sundae': {
      crumbColor = '#FDE68A';
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.42, 0.68, 18), mat('#E0F2FE', 0.15, 0.1, { transparent: true, opacity: 0.88 }));
      cup.position.y = 0.34;
      cup.castShadow = true;
      body.add(cup);
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), mat('#FFF5D6', 0.35));
      s1.position.set(-0.24, 0.82, 0.08);
      s1.castShadow = true;
      body.add(s1);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), mat('#FF8FAB', 0.35));
      s2.position.set(0.26, 0.82, 0.05);
      s2.castShadow = true;
      body.add(s2);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), mat('#FBBF24', 0.35));
      s3.position.set(0, 1.22, -0.05);
      s3.castShadow = true;
      body.add(s3);
      garnishes.push(s3);
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), mat('#E11D48', 0.18));
      cherry.position.set(0, 1.66, -0.05);
      body.add(cherry);
      garnishes.push(cherry);
      // Wafer stick
      const wafer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), mat('#D97706', 0.5));
      wafer.position.set(0.42, 1.32, -0.15);
      wafer.rotation.z = -0.35;
      body.add(wafer);
      garnishes.push(wafer);
      faceY = 0.78;
      faceZ = 0.68;
      faceW = 1.1;
      break;
    }
    case 'smores_cake': {
      crumbColor = '#C68B59';
      darkSurface = true;
      const graham = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.94, 0.26, 22), mat('#D49A63', 0.55));
      graham.position.y = 0.13;
      body.add(graham);
      const choco = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.9, 0.72, 24), mat('#6E3B23', 0.32));
      choco.position.y = 0.62;
      choco.castShadow = true;
      body.add(choco);
      const mallowBand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.14, 24), mat('#FFF5E4', 0.38));
      mallowBand.position.y = 0.32;
      body.add(mallowBand);
      // Toasted marshmallows on top
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12), mat('#FFF6E5', 0.45));
        m.position.set(Math.cos(a) * 0.52, 1.08, Math.sin(a) * 0.52);
        m.castShadow = true;
        body.add(m);
        garnishes.push(m);
      }
      const centerM = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 12), mat('#F3D5B5', 0.4));
      centerM.position.y = 1.14;
      body.add(centerM);
      garnishes.push(centerM);
      faceY = 0.62;
      faceZ = 0.92;
      faceW = 1.24;
      break;
    }
    case 'matcha_roll': {
      crumbColor = '#86EFAC';
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.48, 22), mat('#65A30D', 0.48));
      roll.rotation.z = Math.PI / 2;
      roll.position.y = 0.6;
      roll.castShadow = true;
      body.add(roll);
      const creamL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 18), mat('#FFFDF5', 0.38));
      creamL.rotation.z = Math.PI / 2;
      creamL.position.y = 0.6;
      body.add(creamL);
      addCreamPuffs(4, 0.42, 1.2, '#FFFFFF', 0.14);
      addStrawberry(0, 1.22, 0, 1.05);
      faceY = 0.64;
      faceZ = 0.66;
      faceW = 1.18;
      break;
    }
    case 'mochi_trio': {
      crumbColor = '#FBCFE8';
      const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.66, 20, 16), mat('#FBCFE8', 0.32));
      m1.scale.set(1.08, 0.78, 1.05);
      m1.position.set(0, 0.48, 0.08);
      m1.castShadow = true;
      body.add(m1);
      const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), mat('#BBF7D0', 0.32));
      m2.scale.set(1, 0.8, 1);
      m2.position.set(-0.46, 0.92, -0.18);
      body.add(m2);
      garnishes.push(m2);
      const m3 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), mat('#FEF08A', 0.32));
      m3.scale.set(1, 0.8, 1);
      m3.position.set(0.46, 0.92, -0.18);
      body.add(m3);
      garnishes.push(m3);
      faceY = 0.56;
      faceZ = 0.76;
      faceW = 1.12;
      break;
    }
    case 'tiramisu': {
      crumbColor = '#A47148';
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 1.22), mat('#6F4518', 0.55));
      b1.position.y = 0.17;
      b1.castShadow = true;
      body.add(b1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 1.2), mat('#FFF5E1', 0.38));
      b2.position.y = 0.52;
      b2.castShadow = true;
      body.add(b2);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.22), mat('#582F0E', 0.65));
      b3.position.y = 0.82;
      b3.castShadow = true;
      body.add(b3);
      addCreamPuffs(6, 0.45, 0.98, '#FFF5E1', 0.15);
      faceY = 0.52;
      faceZ = 0.66;
      faceW = 1.18;
      faceTilt = -0.2;
      break;
    }
    case 'cheesecake': {
      crumbColor = '#FDE68A';
      const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.2, 24), mat('#C68B59', 0.6));
      crust.position.y = 0.1;
      body.add(crust);
      const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.87, 0.76, 24), mat('#FEF08A', 0.32));
      cheese.position.y = 0.58;
      cheese.castShadow = true;
      body.add(cheese);
      const glaze = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.84, 0.1, 24), mat('#F59E0B', 0.2));
      glaze.position.y = 0.99;
      body.add(glaze);
      addStrawberry(0, 1.05, 0, 1.2);
      addCreamPuffs(6, 0.6, 1.06, '#FFFFFF', 0.13);
      faceY = 0.58;
      faceZ = 0.89;
      faceW = 1.18;
      break;
    }
    case 'wedding_cake': {
      crumbColor = '#FFFBEB';
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.94, 0.68, 28), mat('#FFFDF8', 0.3));
      t1.position.y = 0.34;
      t1.castShadow = true;
      body.add(t1);
      const g1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 8, 28), mat('#EAB308', 0.25, 0.65));
      g1.rotation.x = Math.PI / 2;
      g1.position.y = 0.66;
      body.add(g1);
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.56, 24), mat('#FFF5F7', 0.3));
      t2.position.y = 0.95;
      t2.castShadow = true;
      body.add(t2);
      const g2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 8, 24), mat('#EAB308', 0.25, 0.65));
      g2.rotation.x = Math.PI / 2;
      g2.position.y = 1.22;
      body.add(g2);
      const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.44, 20), mat('#FFFDF8', 0.3));
      t3.position.y = 1.44;
      t3.castShadow = true;
      body.add(t3);
      garnishes.push(t3);
      // Golden heart/crown topper
      const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mat('#FACC15', 0.2, 0.75));
      topper.position.y = 1.84;
      body.add(topper);
      garnishes.push(topper);
      addCreamPuffs(8, 0.78, 0.74, '#FDA4AF', 0.11);
      faceY = 0.56;
      faceZ = 0.95;
      faceW = 1.26;
      break;
    }
    case 'macaron_tower': {
      crumbColor = '#FBCFE8';
      const cols = ['#F472B6', '#FDE047', '#6EE7B7', '#93C5FD', '#C4B5FD'];
      const tiers = [
        { y: 0.22, r: 0.72, c: cols[0] },
        { y: 0.56, r: 0.58, c: cols[1] },
        { y: 0.88, r: 0.44, c: cols[2] },
        { y: 1.18, r: 0.3, c: cols[4] },
      ];
      tiers.forEach((t, idx) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, 0.28, 20), mat(t.c, 0.3));
        m.position.y = t.y;
        m.castShadow = true;
        body.add(m);
        const fill = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.03, t.r * 1.03, 0.08, 20), mat('#FFFDF5', 0.35));
        fill.position.y = t.y;
        body.add(fill);
        if (idx >= 2) garnishes.push(m, fill);
      });
      faceY = 0.56;
      faceZ = 0.76;
      faceW = 1.08;
      break;
    }
    // ───────── Stage 11-15 treats ─────────
    case 'yule_log': {
      crumbColor = '#8B5A3C';
      darkSurface = true;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.75, 24), mat('#6B3E26', 0.5));
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.55;
      log.castShadow = true;
      body.add(log);
      // Bark-like frosting ridges
      for (let i = 0; i < 5; i++) {
        const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.035, 6, 24), mat('#4A2814', 0.7));
        ridge.rotation.y = Math.PI / 2;
        ridge.position.set(-0.7 + i * 0.35, 0.55, 0);
        body.add(ridge);
      }
      // Sponge-spiral cut end
      const endCap = new THREE.Mesh(new THREE.CircleGeometry(0.47, 24), mat('#F5DEB3', 0.4));
      endCap.rotation.y = Math.PI / 2;
      endCap.position.set(0.882, 0.55, 0);
      body.add(endCap);
      for (const r of [0.14, 0.27, 0.39]) {
        const sp = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 24), mat('#6B3E26', 0.6));
        sp.rotation.y = Math.PI / 2;
        sp.position.set(0.886, 0.55, 0);
        body.add(sp);
      }
      // Little branch stub
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.34, 12), mat('#7B4A2D', 0.55));
      stub.position.set(-0.32, 1.05, -0.12);
      stub.castShadow = true;
      body.add(stub);
      const stubTop = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), mat('#F5DEB3', 0.4));
      stubTop.rotation.x = -Math.PI / 2;
      stubTop.position.set(-0.32, 1.222, -0.12);
      body.add(stubTop);
      garnishes.push(stub, stubTop);
      // Powdered-sugar snow
      for (const [sx, sz] of [[-0.6, 0.12], [-0.1, 0.18], [0.35, 0.1], [0.65, -0.05], [0.1, -0.12]] as const) {
        const snow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat('#FFFFFF', 0.6));
        snow.scale.set(1.2, 0.4, 1);
        snow.position.set(sx, 1.03, sz);
        body.add(snow);
        garnishes.push(snow);
      }
      // Holly leaves & berries
      for (const [lx, lr] of [[0.28, 0.7], [0.5, -0.6]] as const) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat('#15803D', 0.45));
        leaf.scale.set(1.7, 0.25, 0.8);
        leaf.position.set(lx, 1.1, 0.18);
        leaf.rotation.y = lr;
        body.add(leaf);
        garnishes.push(leaf);
      }
      for (const bx of [0.34, 0.44, 0.39]) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mat('#DC2626', 0.2));
        berry.position.set(bx, 1.14, 0.16 + (bx === 0.39 ? 0.07 : 0));
        body.add(berry);
        garnishes.push(berry);
      }
      // Meringue mushroom
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 10), mat('#FFF7ED', 0.5));
      stem.position.set(-0.62, 1.12, 0.2);
      body.add(stem);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#E8C9A8', 0.5));
      cap.position.set(-0.62, 1.2, 0.2);
      body.add(cap);
      garnishes.push(stem, cap);
      faceY = 0.64;
      faceZ = 0.5;
      faceW = 1.1;
      faceTilt = -0.2;
      break;
    }
    case 'gingerbread_house': {
      crumbColor = '#B5651D';
      const walls = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.82, 1.2), mat('#B8691F', 0.62));
      walls.position.y = 0.41;
      walls.castShadow = true;
      body.add(walls);
      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 1.26), mat('#FFFDF8', 0.4));
      baseTrim.position.y = 0.04;
      body.add(baseTrim);
      // Gumdrops lining the eaves
      const dropCols = ['#EF4444', '#22C55E', '#FACC15', '#3B82F6'];
      let di = 0;
      for (const ez of [-0.72, 0.72]) {
        for (let k = 0; k < 5; k++) {
          const gd = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat(dropCols[di++ % dropCols.length], 0.25));
          gd.position.set(-0.7 + k * 0.35, 0.83, ez);
          body.add(gd);
          garnishes.push(gd);
        }
      }
      // Chimney with snow cap
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), mat('#8B4A1A', 0.6));
      chimney.position.set(0.45, 1.35, -0.25);
      chimney.castShadow = true;
      body.add(chimney);
      const chimCap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat('#FFFFFF', 0.5));
      chimCap.scale.set(1, 0.42, 1);
      chimCap.position.set(0.45, 1.62, -0.25);
      body.add(chimCap);
      garnishes.push(chimney, chimCap);
      // Icing roof (triangular prism, flattened)
      // Ridge runs left-to-right so the bright front slope faces the camera
      const roof = new THREE.Group();
      const roofMat = mat('#FFFDF8', 0.4, 0.05, { emissive: '#4A4A4A', side: THREE.DoubleSide });
      const slopeAng = Math.atan2(0.5, 0.72);
      for (const sgn of [1, -1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.07, 0.9), roofMat);
        panel.rotation.x = sgn * slopeAng;
        panel.position.set(0, 1.07, sgn * 0.36);
        panel.castShadow = true;
        roof.add(panel);
      }
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-0.7, 0);
      gableShape.lineTo(0.7, 0);
      gableShape.lineTo(0, 0.48);
      gableShape.closePath();
      for (const gx of [-0.84, 0.84]) {
        const gable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), roofMat);
        gable.rotation.y = Math.PI / 2;
        gable.position.set(gx, 0.84, 0);
        roof.add(gable);
      }
      body.add(roof);
      // Candy ridge on roof peak
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 8), mat('#EF4444', 0.35));
      ridge.rotation.z = Math.PI / 2;
      ridge.position.y = 1.34;
      body.add(ridge);
      garnishes.push(ridge, roof);
      faceY = 0.44;
      faceZ = 0.6;
      faceW = 1.1;
      faceTilt = -0.15;
      break;
    }
    case 'pumpkin_pie': {
      crumbColor = '#F4A640';
      const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.8, 0.56, 28), mat('#D9A25F', 0.55));
      crust.position.y = 0.28;
      crust.castShadow = true;
      body.add(crust);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mat('#D9A25F', 0.55));
        fl.position.set(Math.cos(a) * 0.93, 0.56, Math.sin(a) * 0.93);
        body.add(fl);
      }
      const filling = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 28), mat('#F08A24', 0.3));
      filling.position.y = 0.58;
      body.add(filling);
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 6, 24), mat('#9A4B14', 0.6));
      swirl.rotation.x = Math.PI / 2;
      swirl.position.y = 0.64;
      body.add(swirl);
      addCreamPuffs(10, 0.7, 0.68, '#FFFFFF', 0.15);
      // Mini pumpkin topper
      const pk = new THREE.Group();
      const pkBody = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), mat('#F97316', 0.38));
      pkBody.scale.set(1.18, 0.84, 1.18);
      pkBody.castShadow = true;
      pk.add(pkBody);
      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 16), mat('#C2410C', 0.5));
        rib.rotation.y = (i / 4) * Math.PI;
        rib.scale.set(0.7, 0.9, 1);
        pk.add(rib);
      }
      const pkStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.15, 8), mat('#4D7C0F', 0.6));
      pkStem.position.y = 0.22;
      pk.add(pkStem);
      pk.position.set(0, 0.86, 0);
      body.add(pk);
      garnishes.push(pk);
      const pkLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#22C55E', 0.45));
      pkLeaf.scale.set(1.7, 0.22, 0.8);
      pkLeaf.position.set(0.16, 1.08, 0);
      pkLeaf.rotation.z = 0.5;
      body.add(pkLeaf);
      garnishes.push(pkLeaf);
      faceY = 0.5;
      faceZ = 0.93;
      faceW = 1.2;
      faceTilt = -0.4;
      break;
    }
    case 'candy_apple': {
      crumbColor = '#F7C6A0';
      const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.06, 24), mat('#C2762B', 0.2));
      puddle.position.y = 0.03;
      body.add(puddle);
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.66, 24, 18), mat('#E11D48', 0.12, 0.12));
      apple.scale.set(1, 0.92, 1);
      apple.position.y = 0.74;
      apple.castShadow = true;
      body.add(apple);
      // Crushed-peanut coating on the bottom half
      for (const [ring, ry, rr] of [[12, 0.36, 0.5], [8, 0.22, 0.34]] as const) {
        for (let i = 0; i < ring; i++) {
          const a = (i / ring) * Math.PI * 2 + ry * 3;
          const nut = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), mat('#A16207', 0.7));
          nut.position.set(Math.cos(a) * rr, ry, Math.sin(a) * rr);
          body.add(nut);
          garnishes.push(nut);
        }
      }
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 }));
      shine.scale.set(1, 0.55, 0.5);
      shine.position.set(-0.29, 1.2, 0.33);
      shine.rotation.set(0, 0.6, 0.5);
      body.add(shine);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mat('#D6A66B', 0.7));
      stick.position.y = 1.2;
      body.add(stick);
      garnishes.push(stick);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat('#22C55E', 0.45));
      leaf.scale.set(1.7, 0.25, 0.8);
      leaf.position.set(0.16, 1.4, 0);
      leaf.rotation.z = 0.5;
      body.add(leaf);
      garnishes.push(leaf);
      faceY = 0.78;
      faceZ = 0.62;
      faceW = 1.0;
      break;
    }
    case 'cotton_candy': {
      crumbColor = '#FBCFE8';
      const holder = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 18), mat('#FFFFFF', 0.5));
      holder.rotation.x = Math.PI;
      holder.position.y = 0.45;
      holder.castShadow = true;
      body.add(holder);
      for (const hy of [0.3, 0.5, 0.7]) {
        const rr = (0.36 * (hy - 0.025)) / 0.85;
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 6, 18), mat('#EF4444', 0.4));
        stripe.rotation.x = Math.PI / 2;
        stripe.position.y = hy;
        body.add(stripe);
      }
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 16), mat('#FDE68A', 0.4));
      foot.position.y = 0.04;
      body.add(foot);
      const fluffMain = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), mat('#F9A8D4', 0.95));
      fluffMain.scale.set(1, 0.92, 1);
      fluffMain.position.y = 1.2;
      fluffMain.castShadow = true;
      body.add(fluffMain);
      // Fuzzy tufts (skipping the face side)
      const tuftCols = ['#F9A8D4', '#93C5FD', '#F472B6', '#C4B5FD'];
      for (let i = 0; i < 22; i++) {
        const t = (i + 0.5) / 22;
        const phi = Math.acos(1 - 2 * t);
        const th = i * 2.39996;
        const tx = Math.sin(phi) * Math.cos(th);
        const ty = Math.cos(phi);
        const tz = Math.sin(phi) * Math.sin(th);
        if (tz > 0.28 && Math.abs(ty) < 0.7) continue;
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat(tuftCols[i % tuftCols.length], 0.95));
        tuft.position.set(tx * 0.6, 1.2 + ty * 0.55, tz * 0.6);
        body.add(tuft);
        garnishes.push(tuft);
      }
      faceY = 1.24;
      faceZ = 0.6;
      faceW = 0.98;
      faceTilt = -0.2;
      break;
    }
    case 'popcorn_bucket': {
      crumbColor = '#FDE68A';
      for (let i = 0; i < 8; i++) {
        const slice = new THREE.Mesh(
          new THREE.CylinderGeometry(0.78, 0.58, 1.0, 4, 1, true, (i * Math.PI * 2) / 8, (Math.PI * 2) / 8),
          mat(i % 2 === 0 ? '#EF4444' : '#FFFFFF', 0.45, 0.05, { side: THREE.DoubleSide })
        );
        slice.position.y = 0.5;
        slice.castShadow = true;
        body.add(slice);
      }
      const bucketBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 20), mat('#EF4444', 0.5));
      bucketBottom.position.y = 0.02;
      body.add(bucketBottom);
      const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 8, 24), mat('#FFFFFF', 0.4));
      bucketRim.rotation.x = Math.PI / 2;
      bucketRim.position.y = 1.0;
      body.add(bucketRim);
      const kernelCols = ['#FFF7D6', '#FDE68A', '#FFFBEA'];
      for (let i = 0; i < 28; i++) {
        const a = i * 2.39996;
        const rr = 0.66 * Math.sqrt(i / 28);
        const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12 + (i % 3) * 0.035, 0), mat(kernelCols[i % 3], 0.7));
        k.position.set(Math.cos(a) * rr, 1.04 + (1 - rr / 0.7) * 0.34 + (i % 4) * 0.03, Math.sin(a) * rr);
        k.rotation.set(i, i * 2, i * 3);
        k.castShadow = true;
        body.add(k);
        garnishes.push(k);
      }
      faceY = 0.55;
      faceZ = 0.7;
      faceW = 1.0;
      faceTilt = -0.2;
      break;
    }
    case 'galaxy_cake': {
      crumbColor = '#6D28D9';
      darkSurface = true;
      const gt1 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.92, 0.72, 30), mat('#3B1478', 0.1, 0.35));
      gt1.position.y = 0.36;
      gt1.castShadow = true;
      body.add(gt1);
      for (const [gy, gc] of [[0.18, '#22D3EE'], [0.58, '#F472B6']] as const) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.03, 6, 30), mat(gc, 0.25, 0.2));
        band.rotation.x = Math.PI / 2;
        band.position.y = gy;
        body.add(band);
      }
      const gt2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.5, 26), mat('#1E1B6B', 0.1, 0.4));
      gt2.position.y = 0.97;
      gt2.castShadow = true;
      body.add(gt2);
      const gTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 26), mat('#4C1D95', 0.1, 0.45));
      gTop.position.y = 1.23;
      body.add(gTop);
      // Twinkling gold star sprinkles
      const starMat = new THREE.MeshBasicMaterial({ color: '#FDE047' });
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996;
        const onUpper = i % 2 === 0;
        const rr = onUpper ? 0.1 + ((i * 0.37) % 1) * 0.4 : 0.66 + ((i * 0.29) % 1) * 0.2;
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), starMat);
        st.position.set(Math.cos(a) * rr, onUpper ? 1.27 : 0.76, Math.sin(a) * rr);
        st.rotation.set(i, i * 2, 0);
        body.add(st);
        garnishes.push(st);
      }
      // Ringed planet & moon topper
      const planet = new THREE.Group();
      const pBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), mat('#F9A8D4', 0.3));
      pBall.castShadow = true;
      planet.add(pBall);
      const pRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 24), mat('#FDE68A', 0.3, 0.3));
      pRing.rotation.x = 1.2;
      pRing.rotation.y = 0.3;
      planet.add(pRing);
      planet.position.set(0.22, 1.5, -0.05);
      body.add(planet);
      garnishes.push(planet);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mat('#E5E7EB', 0.6));
      moon.position.set(-0.3, 1.42, 0.08);
      body.add(moon);
      garnishes.push(moon);
      faceY = 0.46;
      faceZ = 0.9;
      faceW = 1.22;
      break;
    }
    case 'rainbow_cake': {
      crumbColor = '#FDE68A';
      const layerCols = ['#EF4444', '#FB923C', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
      layerCols.forEach((c, i) => {
        const layer = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.85, 0.17, 28), mat(c, 0.4));
        layer.position.y = 0.085 + i * 0.17;
        layer.castShadow = true;
        body.add(layer);
        if (i < layerCols.length - 1) {
          const cream = new THREE.Mesh(new THREE.CylinderGeometry(0.855, 0.855, 0.03, 28), mat('#FFFDF8', 0.35));
          cream.position.y = (i + 1) * 0.17;
          body.add(cream);
        }
      });
      const topFrost = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 28), mat('#FFFFFF', 0.3));
      topFrost.position.y = 1.06;
      body.add(topFrost);
      addCreamPuffs(9, 0.68, 1.15, '#FFFFFF', 0.14);
      addSprinkles(12, 0.1, 0.5, 1.12);
      // Mini rainbow arc topper
      [['#EF4444', 0.3], ['#FACC15', 0.22], ['#3B82F6', 0.14]].forEach(([c, r]) => {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(r as number, 0.05, 8, 20, Math.PI), mat(c as string, 0.35));
        arc.position.set(0, 1.1, -0.05);
        body.add(arc);
        garnishes.push(arc);
      });
      for (const cx of [-0.3, 0.3]) {
        const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#FFFFFF', 0.4));
        cloud.scale.set(1.3, 0.8, 1);
        cloud.position.set(cx, 1.12, -0.05);
        body.add(cloud);
        garnishes.push(cloud);
      }
      faceY = 0.52;
      faceZ = 0.84;
      faceW = 1.18;
      break;
    }
    case 'candy_castle': {
      crumbColor = '#FBCFE8';
      const keepBase = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.9, 0.9, 26), mat('#FBCFE8', 0.4));
      keepBase.position.y = 0.45;
      keepBase.castShadow = true;
      body.add(keepBase);
      const waferBand = new THREE.Mesh(new THREE.CylinderGeometry(0.905, 0.905, 0.1, 26), mat('#E5B67A', 0.6));
      waferBand.position.y = 0.12;
      body.add(waferBand);
      const mintBand = new THREE.Mesh(new THREE.CylinderGeometry(0.905, 0.905, 0.1, 26), mat('#BBF7D0', 0.4));
      mintBand.position.y = 0.8;
      body.add(mintBand);
      // Inner tall keep + waffle-cone roof + flag
      const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 1.2, 20), mat('#F9A8D4', 0.4));
      keep.position.set(0, 0.6, -0.1);
      keep.castShadow = true;
      body.add(keep);
      const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.5, 18), mat('#C084FC', 0.35));
      keepRoof.position.set(0, 1.45, -0.1);
      keepRoof.castShadow = true;
      body.add(keepRoof);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 6), mat('#FFFFFF', 0.4));
      pole.position.set(0, 1.85, -0.1);
      body.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.02), mat('#EF4444', 0.4));
      flag.position.set(0.14, 1.93, -0.1);
      body.add(flag);
      garnishes.push(keepRoof, pole, flag);
      // Four candy towers with waffle-cone roofs & gumdrop finials
      const towerCols = ['#BAE6FD', '#FDE68A', '#BBF7D0', '#DDD6FE'];
      const dropCols2 = ['#EF4444', '#22C55E', '#3B82F6', '#FACC15'];
      ([[-0.7, 0.5], [0.7, 0.5], [-0.7, -0.5], [0.7, -0.5]] as const).forEach(([tx, tz], i) => {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.1, 16), mat(towerCols[i], 0.4));
        tw.position.set(tx, 0.55, tz);
        tw.castShadow = true;
        body.add(tw);
        const tr = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.42, 14), mat('#E8A957', 0.55));
        tr.position.set(tx, 1.31, tz);
        tr.castShadow = true;
        body.add(tr);
        const gd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(dropCols2[i], 0.25));
        gd.position.set(tx, 1.56, tz);
        body.add(gd);
        garnishes.push(tr, gd);
      });
      // Sugar battlements along the wall
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.26;
        const bt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.12), mat('#FFFFFF', 0.4));
        bt.position.set(Math.cos(a) * 0.85, 0.97, Math.sin(a) * 0.85);
        bt.rotation.y = -a + Math.PI / 2;
        body.add(bt);
        garnishes.push(bt);
      }
      faceY = 0.5;
      faceZ = 0.88;
      faceW = 1.2;
      break;
    }
    default: {
      // Stages 16-25 cakes live in treatsExtra.ts
      const treatCtx = { body, garnishes, flames, mat, addCreamPuffs, addSprinkles };
      const extra = buildExtraTreat(kind, treatCtx) || buildNewTreat(kind, treatCtx);
      if (extra) {
        crumbColor = extra.crumbColor;
        faceY = extra.faceY;
        faceZ = extra.faceZ;
        faceW = extra.faceW;
        if (extra.faceTilt !== undefined) faceTilt = extra.faceTilt;
        if (extra.darkSurface) darkSurface = true;
      }
      break;
    }
  }

  // Scattered damage crumbs on the plate (hidden until bitten)
  const crumbMat = mat(crumbColor, 0.7);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const r = 0.78 + (i % 3) * 0.1;
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + (i % 2) * 0.04, 0), crumbMat);
    cr.position.set(Math.cos(a) * r, 0.18, Math.sin(a) * r);
    cr.visible = false;
    root.add(cr);
    crumbs.push(cr);
  }

  // KO sad crumb pile (shown when 0% HP)
  const koGroup = new THREE.Group();
  koGroup.visible = false;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const d = i === 0 ? 0 : 0.35 + (i % 2) * 0.2;
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(i === 0 ? 0.34 : 0.16, 0), crumbMat);
    c.scale.set(1.2, 0.5, 1.2);
    c.position.set(Math.cos(a) * d, 0.22, Math.sin(a) * d);
    koGroup.add(c);
  }
  root.add(koGroup);

  // Expressive animated face plane (pushed slightly clear of curved cylinder & gently angled toward camera)
  const facePainter = new CakeFacePainter(darkSurface);
  const finalFaceW = faceW * 1.08;
  const finalFaceY = faceY + 0.04;
  const faceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(finalFaceW, finalFaceW * 0.625),
    new THREE.MeshBasicMaterial({ map: facePainter.texture, transparent: true, depthWrite: false })
  );
  faceMesh.position.set(0, finalFaceY, faceZ + 0.11);
  faceMesh.rotation.x = Math.max(-0.22, faceTilt * 0.62);
  faceMesh.renderOrder = 4;
  body.add(faceMesh);

  // 3D Glass Dome Cloche (for Dome gadget)
  const dome = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.04,
      depthWrite: false,
    })
  );
  glass.scale.set(1, 1.5, 1);
  glass.position.y = 0.12;
  dome.add(glass);
  const domeRim = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.055, 8, 32), mat('#38BDF8', 0.2, 0.35));
  domeRim.rotation.x = Math.PI / 2;
  domeRim.position.y = 0.16;
  dome.add(domeRim);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), mat('#FACC15', 0.2, 0.6));
  knob.position.y = 2.1;
  dome.add(knob);
  dome.visible = false;
  root.add(dome);

  const visual: TreatVisual = {
    root,
    body,
    faceMesh,
    facePainter,
    hpRingMesh: ringMesh,
    hpRingCanvas: ringCanvas,
    hpRingCtx: ringCtx,
    hpRingTex: ringTex,
    lastRingPct: -1,
    dome,
    garnishes,
    crumbs,
    flames,
    crumbColor,
    radius: 1.05 * scale,
    faceBaseY: finalFaceY,
    koGroup,
    updateHpRing(pct: number, shielded: boolean) {
      const clamped = Math.max(0, Math.min(1, pct));
      const key = Math.round(clamped * 100) + (shielded ? 1000 : 0);
      if (key === visual.lastRingPct) return;
      visual.lastRingPct = key;
      const ctx = ringCtx;
      ctx.clearRect(0, 0, 192, 192);
      // Track
      ctx.strokeStyle = 'rgba(43, 24, 16, 0.28)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(96, 96, 80, 0, Math.PI * 2);
      ctx.stroke();

      if (clamped > 0.001) {
        const col = shielded
          ? '#38BDF8'
          : clamped > 0.65
          ? '#22C55E'
          : clamped > 0.35
          ? '#F59E0B'
          : '#EF4444';
        ctx.strokeStyle = col;
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(96, 96, 80, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamped);
        ctx.stroke();
      }
      ringTex.needsUpdate = true;
    },
  };
  visual.updateHpRing(1, false);
  return visual;
}

export interface BugVisual {
  root: THREE.Group;
  body: THREE.Group;
  shadow: THREE.Mesh;
  wings: THREE.Object3D[];
  legs: THREE.Object3D[];
  flashMats: { m: THREE.MeshStandardMaterial; orig: number }[];
  hpBarGroup: THREE.Group;
  hpFill: THREE.Mesh;
  stunRing: THREE.Mesh;
  bossRing?: THREE.Mesh;
  /** Optional procedural animation for signature creatures (wiggle, snap, glow…) */
  anim?: (t: number) => void;
}

export function buildBugVisual(
  kind: BugKind,
  scale: number,
  shadowTex: THREE.Texture,
  boss?: BossDef
): BugVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(scale);
  root.add(body);

  const wings: THREE.Object3D[] = [];
  const legs: THREE.Object3D[] = [];
  const flashMats: { m: THREE.MeshStandardMaterial; orig: number }[] = [];

  const reg = (color: string | number, rough = 0.38, metal = 0.08) => {
    const m = mat(color, rough, metal);
    flashMats.push({ m, orig: m.color.getHex() });
    return m;
  };

  // Contact shadow on tabletop
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05 * scale, 1.05 * scale),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.85 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const addEyes = (z: number, y: number, spread: number, r: number, color = '#FFFFFF', pupil = '#1A0F0A', angry = false) => {
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat(color, 0.2));
      e.position.set(s * spread, y, z);
      body.add(e);
      if (color === '#FFFFFF') {
        const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 8, 8), mat(pupil, 0.2));
        p.position.set(s * spread, y, z + r * 0.65);
        body.add(p);
      }
      if (angry) {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, r * 0.45, r * 0.45), mat('#1A0F0A', 0.5));
        brow.position.set(s * spread, y + r * 0.9, z + r * 0.35);
        brow.rotation.z = s * 0.38;
        body.add(brow);
      }
    }
  };

  const addWings = (y: number, z: number, rx: number, rz: number, color = '#E0F2FE', opacity = 0.72) => {
    const wm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.12, y, z);
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), wm);
      w.rotation.x = -Math.PI / 2;
      w.scale.set(rx, rz, 1);
      w.position.set(s * rx * 0.42, 0, -0.05);
      pivot.add(w);
      body.add(pivot);
      wings.push(pivot);
    }
  };

  const addLegs = (countPairs: number, spread: number, y: number, color = '#2B1810', len = 0.3) => {
    const lm = mat(color, 0.6);
    for (let i = 0; i < countPairs; i++) {
      const z = (i - (countPairs - 1) / 2) * 0.2;
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len, 4, 5), lm);
        leg.position.set(s * spread, y, z);
        leg.rotation.z = s * 0.75;
        body.add(leg);
        legs.push(leg);
      }
    }
  };

  switch (kind) {
    case 'mosquito': {
      const abd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), reg('#4A3B47'));
      abd.scale.set(0.85, 0.85, 1.55);
      abd.position.set(0, 0.28, -0.2);
      abd.castShadow = true;
      body.add(abd);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 6, 12), reg('#FF4D6D'));
      stripe.position.set(0, 0.28, -0.22);
      body.add(stripe);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), reg('#332630'));
      head.position.set(0, 0.32, 0.2);
      body.add(head);
      // Long cheeky needle proboscis
      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.52, 8), mat('#E2E8F0', 0.3, 0.6));
      needle.rotation.x = Math.PI / 2 + 0.18;
      needle.position.set(0, 0.26, 0.58);
      body.add(needle);
      addEyes(0.32, 0.4, 0.12, 0.09, '#FFFFFF', '#E11D48', true);
      addWings(0.45, -0.02, 0.9, 0.42);
      addLegs(3, 0.22, 0.1, '#2B1810', 0.28);
      break;
    }
    case 'fly': {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), reg('#1E3A4C', 0.22, 0.45));
      torso.scale.set(1, 0.9, 1.25);
      torso.position.set(0, 0.28, -0.1);
      torso.castShadow = true;
      body.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), reg('#0F2937', 0.25, 0.3));
      head.position.set(0, 0.3, 0.24);
      body.add(head);
      // Huge comical red compound eyes
      addEyes(0.34, 0.38, 0.16, 0.13, '#FF2E4C');
      addWings(0.48, -0.06, 0.85, 0.5, '#DBEAFE', 0.78);
      addLegs(3, 0.25, 0.12, '#111827', 0.2);
      break;
    }
    case 'ant': {
      const m = reg('#7F2B16', 0.28, 0.12);
      const abd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), m);
      abd.scale.set(0.95, 0.9, 1.25);
      abd.position.set(0, 0.24, -0.3);
      abd.castShadow = true;
      body.add(abd);
      const mid = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), m);
      mid.position.set(0, 0.2, 0);
      body.add(mid);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m);
      head.position.set(0, 0.26, 0.28);
      head.castShadow = true;
      body.add(head);
      addEyes(0.42, 0.33, 0.11, 0.075);
      addLegs(3, 0.26, 0.12, '#3B1208', 0.26);
      break;
    }
    case 'fruitfly': {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), reg('#F59E0B', 0.3));
      b.scale.set(0.95, 0.9, 1.2);
      b.position.set(0, 0.25, 0);
      body.add(b);
      addEyes(0.22, 0.32, 0.13, 0.1, '#EF4444');
      addWings(0.42, -0.02, 0.78, 0.44, '#FEF3C7', 0.8);
      break;
    }
    case 'wasp': {
      const abd = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), reg('#FACC15', 0.28));
      abd.scale.set(0.9, 0.9, 1.5);
      abd.position.set(0, 0.3, -0.26);
      abd.castShadow = true;
      body.add(abd);
      for (const z of [-0.14, -0.34]) {
        const st = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 6, 14), reg('#18181B'));
        st.position.set(0, 0.3, z);
        body.add(st);
      }
      const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), mat('#18181B', 0.3));
      stinger.rotation.x = -Math.PI / 2;
      stinger.position.set(0, 0.28, -0.68);
      body.add(stinger);
      const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), reg('#18181B'));
      thorax.position.set(0, 0.32, 0.12);
      body.add(thorax);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), reg('#FACC15'));
      head.position.set(0, 0.34, 0.36);
      body.add(head);
      addEyes(0.48, 0.4, 0.12, 0.09, '#FFFFFF', '#18181B', true);
      addWings(0.5, 0.06, 1.0, 0.45, '#FEF9C3', 0.72);
      break;
    }
    case 'beetle': {
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        reg('#4338CA', 0.18, 0.55)
      );
      shell.scale.set(0.96, 0.95, 1.25);
      shell.position.set(0, 0.14, -0.06);
      shell.castShadow = true;
      body.add(shell);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.92), mat('#1E1B4B', 0.3));
      seam.position.set(0, 0.46, -0.06);
      body.add(seam);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), reg('#312E81', 0.25, 0.4));
      head.position.set(0, 0.22, 0.42);
      body.add(head);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 8), mat('#A5B4FC', 0.25, 0.5));
      horn.rotation.x = 0.7;
      horn.position.set(0, 0.38, 0.62);
      body.add(horn);
      addEyes(0.56, 0.28, 0.14, 0.075, '#FFFFFF', '#111827', true);
      addLegs(3, 0.42, 0.12, '#1E1B4B', 0.24);
      break;
    }
    case 'roach': {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), reg('#78350F', 0.2, 0.2));
      shell.scale.set(0.88, 0.48, 1.65);
      shell.position.set(0, 0.2, -0.04);
      shell.castShadow = true;
      body.add(shell);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), reg('#451A03', 0.25));
      head.position.set(0, 0.2, 0.44);
      body.add(head);
      // Long silly antennae
      for (const s of [-1, 1]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 5), mat('#451A03'));
        ant.rotation.set(1.15, 0, -s * 0.42);
        ant.position.set(s * 0.18, 0.34, 0.72);
        body.add(ant);
      }
      addEyes(0.56, 0.27, 0.11, 0.075);
      addLegs(3, 0.34, 0.1, '#451A03', 0.28);
      break;
    }
    case 'moth': {
      const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), reg('#F5EFE6', 0.75));
      fluff.scale.set(0.95, 0.9, 1.35);
      fluff.position.set(0, 0.3, 0);
      fluff.castShadow = true;
      body.add(fluff);
      addEyes(0.3, 0.36, 0.13, 0.1, '#1E1B4B');
      addWings(0.38, -0.02, 1.28, 0.85, '#C4B5FD', 0.92);
      break;
    }
    case 'hopper': {
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.52, 6, 12), reg('#22C55E', 0.35));
      torso.rotation.x = Math.PI / 2;
      torso.position.set(0, 0.28, 0);
      torso.castShadow = true;
      body.add(torso);
      // Ninja red headband!
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 6, 12), mat('#EF4444', 0.5));
      band.position.set(0, 0.32, 0.26);
      body.add(band);
      // Big springy hind legs
      for (const s of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.48, 4, 6), reg('#16A34A'));
        hl.position.set(s * 0.28, 0.34, -0.18);
        hl.rotation.x = 0.65;
        body.add(hl);
        legs.push(hl);
      }
      addEyes(0.4, 0.36, 0.12, 0.085, '#FFFFFF', '#111827', true);
      break;
    }
    case 'stinkbug': {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.28, 5), reg('#65A30D', 0.42));
      shield.scale.set(1, 1, 1.2);
      shield.position.set(0, 0.24, -0.04);
      shield.castShadow = true;
      body.add(shield);
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 6), reg('#BEF264', 0.35));
      spot.position.set(0, 0.25, -0.08);
      body.add(spot);
      addEyes(0.42, 0.32, 0.14, 0.09, '#FFFFFF', '#1A2E05', true);
      addLegs(3, 0.4, 0.1, '#365314', 0.24);
      break;
    }
    case 'golden': {
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 16, 14),
        reg('#FACC15', 0.12, 0.85)
      );
      gem.scale.set(0.95, 0.82, 1.25);
      gem.position.set(0, 0.32, 0);
      gem.castShadow = true;
      body.add(gem);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 5), mat('#FFFBEB', 0.15, 0.8));
      crown.position.set(0, 0.62, 0);
      body.add(crown);
      addEyes(0.36, 0.36, 0.13, 0.085, '#FFFFFF', '#111827');
      addWings(0.48, 0, 0.95, 0.5, '#FEF08A', 0.88);
      break;
    }
  }

  // Signature creatures (one unique body plan per stage – boss AND mini version share it)
  let creature: CreatureResult | null = null;
  {
    const ctx = { body, mat, reg, addEyes, addWings, addLegs, wings, legs };
    creature = buildCreaturesA(kind, ctx) || buildCreaturesB(kind, ctx) || buildCreaturesC(kind, ctx);
  }

  // Hilarious Boss accessories!
  let bossRing: THREE.Mesh | undefined;
  if (boss) {
    const acc = new THREE.Group();
    acc.position.set(0, creature ? creature.headY : 0.56, creature ? creature.headZ : 0.12);
    if (boss.accessory === 'crown' || boss.accessory === 'royal' || boss.accessory === 'stinkcrown') {
      const col = boss.accessory === 'stinkcrown' ? '#A3E635' : '#FACC15';
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.18, 6), mat(col, 0.2, 0.75));
      acc.add(band);
      if (boss.accessory === 'royal') {
        const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mat('#FF2E55', 0.15, 0.4));
        ruby.position.set(0, 0.16, 0);
        acc.add(ruby);
      }
    } else if (boss.accessory === 'helmet') {
      const h = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mat('#3F6212', 0.5)
      );
      h.position.set(0, -0.18, 0.16);
      acc.add(h);
    } else if (boss.accessory === 'monocle') {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 16), mat('#FACC15', 0.2, 0.8));
      m.position.set(0.16, -0.18, 0.34);
      acc.add(m);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 12), mat('#18181B', 0.4));
      hat.position.set(0, 0.02, 0.06);
      acc.add(hat);
    } else if (boss.accessory === 'sunglasses' || boss.accessory === 'visor') {
      const sg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.1), mat('#09090B', 0.1, 0.8));
      sg.position.set(0, creature ? -0.16 : -0.22, creature ? 0.3 : 0.42);
      if (creature) sg.scale.set(0.8, 0.9, 0.8);
      acc.add(sg);
    } else if (boss.accessory === 'horn') {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 8), mat('#FDE047', 0.2, 0.6));
      h.rotation.x = 0.6;
      h.position.set(0, 0.02, 0.42);
      acc.add(h);
    } else if (boss.accessory === 'halo') {
      const hl = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
      hl.rotation.x = Math.PI / 2;
      hl.position.set(0, 0.12, -0.05);
      acc.add(hl);
    } else if (boss.accessory === 'headband') {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), mat('#EF4444', 0.4));
      tail.position.set(0, -0.12, 0.1);
      acc.add(tail);
    } else if (boss.accessory === 'santa') {
      const hat = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 12), mat('#DC2626', 0.5));
      cone.position.y = 0.2;
      hat.add(cone);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 16), mat('#FFFFFF', 0.7));
      brim.rotation.x = Math.PI / 2;
      hat.add(brim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat('#FFFFFF', 0.7));
      pom.position.set(0.1, 0.4, 0);
      hat.add(pom);
      hat.rotation.z = -0.28;
      hat.position.set(0, -0.02, 0.08);
      acc.add(hat);
    } else if (boss.accessory === 'witch') {
      const hat = new THREE.Group();
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 18), mat('#2E1065', 0.5));
      hat.add(brim);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 14), mat('#4C1D95', 0.5));
      cone.position.y = 0.29;
      cone.rotation.z = 0.12;
      hat.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.2, 0.06, 14), mat('#FACC15', 0.3, 0.6));
      band.position.y = 0.06;
      hat.add(band);
      hat.position.set(0, -0.02, 0.08);
      acc.add(hat);
    } else if (boss.accessory === 'ringmaster') {
      const hat = new THREE.Group();
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 18), mat('#7F1D1D', 0.45));
      hat.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.34, 18), mat('#B91C1C', 0.45));
      crown.position.y = 0.18;
      hat.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.06, 18), mat('#FACC15', 0.3, 0.6));
      band.position.y = 0.06;
      hat.add(band);
      hat.position.set(0, -0.02, 0.08);
      acc.add(hat);
      const bow = new THREE.Group();
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), mat('#FACC15', 0.4));
        wing.rotation.z = (s * Math.PI) / 2;
        wing.position.x = s * 0.07;
        bow.add(wing);
      }
      bow.position.set(0, -0.36, 0.34);
      acc.add(bow);
    } else if (boss.accessory === 'astro') {
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 18, 14),
        new THREE.MeshPhysicalMaterial({
          color: '#A5F3FC',
          transparent: true,
          opacity: 0.3,
          roughness: 0.05,
          metalness: 0.1,
          depthWrite: false,
        })
      );
      bubble.position.set(0, -0.2, 0.1);
      acc.add(bubble);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 18), mat('#E2E8F0', 0.3, 0.5));
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, -0.42, 0.1);
      acc.add(collar);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), mat('#94A3B8', 0.3, 0.6));
      ant.position.set(0.12, 0.24, 0.1);
      acc.add(ant);
      const antBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: '#F43F5E' }));
      antBall.position.set(0.12, 0.36, 0.1);
      acc.add(antBall);
    } else if (boss.accessory === 'candycrown') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.18, 8), mat('#F472B6', 0.25, 0.2));
      acc.add(band);
      const gumCols = ['#EF4444', '#FACC15', '#22C55E', '#3B82F6', '#A855F7', '#FB923C'];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const gum = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), mat(gumCols[i], 0.2));
        gum.position.set(Math.cos(a) * 0.22, 0.13, Math.sin(a) * 0.22);
        acc.add(gum);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mat('#67E8F9', 0.15, 0.4));
      gem.position.set(0, 0.2, 0);
      acc.add(gem);
    } else if (boss.accessory === 'pirate') {
      const hat = new THREE.Group();
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 3), mat('#111827', 0.5));
      brim.rotation.y = Math.PI / 6;
      hat.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.2, 3), mat('#1F2937', 0.5));
      crown.rotation.y = Math.PI / 6;
      crown.position.y = 0.11;
      hat.add(crown);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat('#FFFFFF', 0.4));
      skull.position.set(0, 0.1, 0.2);
      hat.add(skull);
      const bone = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), mat('#FFFFFF', 0.4));
      bone.position.set(0, 0.03, 0.21);
      hat.add(bone);
      hat.position.set(0, -0.02, 0.08);
      acc.add(hat);
      const patch = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), mat('#09090B', 0.4));
      patch.position.set(0.1, -0.2, 0.3);
      acc.add(patch);
    } else if (boss.accessory === 'chef') {
      const hat = new THREE.Group();
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), mat('#FFFFFF', 0.6));
      hat.add(band);
      for (const [x, y, z, r] of [[0, 0.16, 0, 0.2], [-0.13, 0.12, 0.02, 0.14], [0.13, 0.12, 0.02, 0.14], [0, 0.14, -0.12, 0.13]] as [number, number, number, number][]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat('#FFFFFF', 0.6));
        puff.position.set(x, y, z);
        hat.add(puff);
      }
      hat.position.set(0, 0.0, 0.08);
      acc.add(hat);
    } else if (boss.accessory === 'pharaoh') {
      const hat = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.34, 4), mat('#FACC15', 0.25, 0.7));
      cap.rotation.y = Math.PI / 4;
      cap.position.y = 0.1;
      hat.add(cap);
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.15 + i * 0.03, 0.17 + i * 0.03, 0.04, 4), mat('#1D4ED8', 0.35));
        st.rotation.y = Math.PI / 4;
        st.position.y = -0.02 + i * 0.1;
        hat.add(st);
      }
      const cobra = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), mat('#EF4444', 0.3));
      cobra.position.set(0, 0.0, 0.22);
      hat.add(cobra);
      hat.position.set(0, 0, 0.04);
      acc.add(hat);
    } else if (boss.accessory === 'knight') {
      const hat = new THREE.Group();
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat('#CBD5E1', 0.25, 0.75));
      dome.position.y = -0.02;
      hat.add(dome);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.05), mat('#0F172A', 0.4));
      slit.position.set(0, -0.06, 0.24);
      hat.add(slit);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 8), mat('#EF4444', 0.5));
      plume.rotation.x = -0.6;
      plume.position.set(0, 0.28, -0.08);
      hat.add(plume);
      hat.position.set(0, 0, 0.06);
      acc.add(hat);
    } else if (boss.accessory === 'strawhat') {
      const hat = new THREE.Group();
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 20), mat('#FDE68A', 0.8));
      hat.add(brim);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FCD34D', 0.8));
      crown.position.y = 0.01;
      hat.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.21, 0.06, 16), mat('#B91C1C', 0.5));
      band.position.y = 0.04;
      hat.add(band);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), mat('#F97316', 0.5));
      leaf.position.set(0.14, 0.08, 0.1);
      leaf.rotation.z = -0.9;
      hat.add(leaf);
      hat.position.set(0, -0.02, 0.06);
      acc.add(hat);
    } else if (boss.accessory === 'neon') {
      const glowM = new THREE.MeshBasicMaterial({ color: '#22D3EE' });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 20, Math.PI), glowM);
      arc.position.set(0, -0.08, 0.04);
      acc.add(arc);
      for (const s of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14), new THREE.MeshBasicMaterial({ color: '#F472B6' }));
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.27, -0.08, 0.04);
        acc.add(cup);
      }
    } else if (boss.accessory === 'magma') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.1, 10), mat('#1C1917', 0.5));
      acc.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fl = new THREE.Mesh(
          new THREE.ConeGeometry(0.06, 0.18 + (i % 2) * 0.1, 6),
          new THREE.MeshBasicMaterial({ color: i % 2 ? '#FDE047' : '#FB923C' })
        );
        fl.position.set(Math.cos(a) * 0.17, 0.14 + (i % 2) * 0.05, Math.sin(a) * 0.17);
        acc.add(fl);
      }
    } else if (boss.accessory === 'cloudcrown') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 22), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.2, 0);
      acc.add(halo);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.12, 8), mat('#FACC15', 0.2, 0.75));
      acc.add(band);
      for (const [x, y, r] of [[-0.12, 0.1, 0.09], [0, 0.14, 0.12], [0.12, 0.1, 0.09]] as [number, number, number][]) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat('#FFFFFF', 0.6));
        c.position.set(x, y, 0);
        acc.add(c);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), mat('#F0ABFC', 0.15, 0.4));
      gem.position.set(0, 0.3, 0);
      acc.add(gem);
    } else if (boss.accessory === 'party') {
      const hat = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 14), mat('#F472B6', 0.4));
      cone.position.y = 0.2;
      hat.add(cone);
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(new THREE.TorusGeometry(0.13 - i * 0.04, 0.015, 6, 14), mat('#FACC15', 0.4));
        st.rotation.x = Math.PI / 2;
        st.position.y = 0.08 + i * 0.1;
        hat.add(st);
      }
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mat('#38BDF8', 0.4));
      pom.position.y = 0.43;
      hat.add(pom);
      hat.position.set(0, -0.02, 0.06);
      acc.add(hat);
    } else if (boss.accessory === 'tiara') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 18, Math.PI), mat('#FACC15', 0.2, 0.8));
      band.position.set(0, -0.02, 0.0);
      acc.add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 4) * Math.PI;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045 + (i === 2 ? 0.03 : 0), 0), mat(i % 2 ? '#F472B6' : '#67E8F9', 0.15, 0.4));
        gem.position.set(Math.cos(a) * 0.2, -0.02 + Math.sin(a) * 0.2 + 0.05, 0);
        acc.add(gem);
      }
    } else if (boss.accessory === 'goggles') {
      for (const s of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16), mat('#B45309', 0.3, 0.6));
        ring.position.set(s * 0.14, -0.14, 0.32);
        acc.add(ring);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 14), new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.55 }));
        lens.position.set(s * 0.14, -0.14, 0.32);
        acc.add(lens);
      }
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 6, 20), mat('#78350F', 0.6));
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, -0.14, 0.12);
      acc.add(strap);
    } else if (boss.accessory === 'leafcrown') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.08, 10), mat('#3F6212', 0.6));
      acc.add(band);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 5), mat(i % 2 ? '#65A30D' : '#84CC16', 0.5));
        leaf.position.set(Math.cos(a) * 0.2, 0.15, Math.sin(a) * 0.2);
        leaf.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        acc.add(leaf);
      }
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#EF4444', 0.4));
      cap.scale.y = 0.65;
      cap.position.set(0, 0.1, 0);
      acc.add(cap);
      for (const [x, z] of [[0.04, 0.03], [-0.04, -0.02]]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), mat('#FFFFFF', 0.5));
        dot.position.set(x, 0.17, z);
        acc.add(dot);
      }
    } else if (boss.accessory === 'gearcap') {
      const gear = new THREE.Group();
      gear.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 14), mat('#94A3B8', 0.3, 0.7)));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.06), mat('#94A3B8', 0.3, 0.7));
        tooth.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19);
        tooth.rotation.y = -a;
        gear.add(tooth);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), mat('#F59E0B', 0.3, 0.6));
      gear.add(hub);
      gear.position.set(0, 0.06, 0);
      acc.add(gear);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), mat('#94A3B8', 0.3, 0.7));
      ant.position.set(0.08, 0.2, 0);
      acc.add(ant);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: '#F43F5E' }));
      bulb.position.set(0.08, 0.33, 0);
      acc.add(bulb);
    } else if (boss.accessory === 'lanternhat') {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: '#EF4444' }));
      lan.scale.y = 0.85;
      lan.position.set(0, 0.17, 0);
      acc.add(lan);
      for (const y of [0.03, 0.31]) {
        const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), mat('#FACC15', 0.3, 0.7));
        capL.position.set(0, y, 0);
        acc.add(capL);
      }
      const tas = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
      tas.position.set(0, -0.05, 0);
      acc.add(tas);
    } else if (boss.accessory === 'minerhelmet') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FACC15', 0.35, 0.3));
      dome.position.set(0, 0.0, 0);
      acc.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), mat('#EAB308', 0.35, 0.3));
      brim.position.set(0, 0.0, 0.02);
      acc.add(brim);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#FEF9C3' }));
      lamp.position.set(0, 0.1, 0.24);
      acc.add(lamp);
      const glowBeam = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.22, depthWrite: false }));
      glowBeam.rotation.x = Math.PI / 2;
      glowBeam.position.set(0, 0.1, 0.5);
      acc.add(glowBeam);
    } else if (boss.accessory === 'queencrown') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.12, 10), mat('#FACC15', 0.2, 0.8));
      acc.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22 + (i % 2) * 0.08, 5), mat('#FACC15', 0.2, 0.8));
        sp.position.set(Math.cos(a) * 0.19, 0.16, Math.sin(a) * 0.19);
        acc.add(sp);
        const jw = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mat(i % 2 ? '#F43F5E' : '#38BDF8', 0.15, 0.4));
        jw.position.set(Math.cos(a) * 0.19, 0.3 + (i % 2) * 0.08, Math.sin(a) * 0.19);
        acc.add(jw);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mat('#F43F5E', 0.15, 0.4));
      gem.position.set(0, 0.0, 0.21);
      acc.add(gem);
    }
    body.add(acc);

    bossRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58 * scale, 0.72 * scale, 28),
      new THREE.MeshBasicMaterial({ color: '#FF2E55', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    bossRing.rotation.x = -Math.PI / 2;
    bossRing.position.y = 0.04;
    root.add(bossRing);
  }

  // Tiny crisp floating HP bar (hidden at full HP & for bosses who have top HUD bar)
  const hpBarGroup = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.14),
    new THREE.MeshBasicMaterial({ color: '#2B1810', depthTest: false })
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.085),
    new THREE.MeshBasicMaterial({ color: '#22C55E', depthTest: false })
  );
  hpFill.position.z = 0.005;
  hpBarGroup.add(bg, hpFill);
  hpBarGroup.position.y = 0.92 * scale;
  hpBarGroup.rotation.x = -0.75;
  hpBarGroup.renderOrder = 10;
  hpBarGroup.visible = false;
  root.add(hpBarGroup);

  // Stun stars ring
  const stunRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32 * scale, 0.04, 6, 12),
    new THREE.MeshBasicMaterial({ color: '#FDE047' })
  );
  stunRing.rotation.x = Math.PI / 2;
  stunRing.position.y = 0.75 * scale;
  stunRing.visible = false;
  root.add(stunRing);

  return { root, body, shadow, wings, legs, flashMats, hpBarGroup, hpFill, stunRing, bossRing, anim: creature?.anim };
}

export interface TrapVisual {
  root: THREE.Group;
  head: THREE.Group;
  spinner?: THREE.Object3D;
  glow?: THREE.Mesh;
  decoyBody?: THREE.Group;
  tierPips: THREE.Mesh[];
}

export function buildTrapVisual(trapId: TrapId, tier: number): TrapVisual {
  if (NEW_TRAP_ORDER.includes(trapId as NewTrapId)) return buildNewTrapVisual(trapId as NewTrapId, tier);
  const root = new THREE.Group();
  const head = new THREE.Group();
  root.add(head);
  let spinner: THREE.Object3D | undefined;
  let glow: THREE.Mesh | undefined;
  let decoyBody: THREE.Group | undefined;

  const tierAccent = tier === 3 ? '#FACC15' : tier === 2 ? '#38BDF8' : '#E5E7EB';
  const tierScale = 1 + (tier - 1) * 0.1;

  switch (trapId) {
    case 'glue': {
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(1.3 * tierScale, 0.07, 1.3 * tierScale),
        mat(tier === 3 ? '#FEF08A' : '#FFFBEB', 0.45)
      );
      card.position.y = 0.035;
      card.receiveShadow = true;
      head.add(card);
      const goo = new THREE.Mesh(
        new THREE.BoxGeometry(1.08 * tierScale, 0.09, 1.08 * tierScale),
        mat(tier === 3 ? '#F59E0B' : '#FBBF24', 0.1, 0.05)
      );
      goo.position.y = 0.055;
      head.add(goo);
      // Glossy honey bubbles
      for (let i = 0; i < 3 + tier * 2; i++) {
        const a = (i * 2.1) % (Math.PI * 2);
        const r = 0.22 + (i % 3) * 0.16;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.1 + (i % 2) * 0.05, 10, 8), mat('#FDE047', 0.08));
        b.scale.set(1, 0.45, 1);
        b.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
        head.add(b);
      }
      break;
    }
    case 'fan': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.18, 18), mat('#0284C7', 0.35));
      base.position.y = 0.09;
      base.castShadow = true;
      root.add(base);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.5, 10), mat(tierAccent, 0.3, 0.4));
      stem.position.y = 0.36;
      root.add(stem);
      head.position.y = 0.78;
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.36, 14), mat('#38BDF8', 0.3));
      motor.rotation.x = Math.PI / 2;
      motor.position.z = -0.1;
      motor.castShadow = true;
      head.add(motor);
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.56 * tierScale, 0.05, 8, 22), mat(tierAccent, 0.25, 0.5));
      cage.position.z = 0.12;
      head.add(cage);
      const rotor = new THREE.Group();
      rotor.position.z = 0.12;
      const bladeCount = 2 + tier;
      for (let i = 0; i < bladeCount; i++) {
        const bl = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.48 * tierScale, 0.04),
          mat(tier === 3 ? '#FDE047' : '#E0F2FE', 0.25)
        );
        const a = (i / bladeCount) * Math.PI * 2;
        bl.position.set(Math.cos(a) * 0.24 * tierScale, Math.sin(a) * 0.24 * tierScale, 0);
        bl.rotation.z = a - Math.PI / 2;
        bl.rotation.y = 0.35;
        rotor.add(bl);
      }
      head.add(rotor);
      spinner = rotor;
      break;
    }
    case 'zapper': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.2, 16), mat('#1E1B4B', 0.4));
      base.position.y = 0.1;
      base.castShadow = true;
      head.add(base);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.22, 16), mat(tier === 3 ? '#FACC15' : '#312E81', 0.35, 0.3));
      cap.position.y = 1.24 * tierScale;
      cap.castShadow = true;
      head.add(cap);
      glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24 * tierScale, 0.24 * tierScale, 0.92 * tierScale, 14),
        new THREE.MeshBasicMaterial({ color: tier === 3 ? '#38BDF8' : '#A78BFA' })
      );
      glow.position.y = 0.66 * tierScale;
      head.add(glow);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.98 * tierScale, 6), mat(tierAccent, 0.3, 0.6));
        bar.position.set(Math.cos(a) * 0.44, 0.66 * tierScale, Math.sin(a) * 0.44);
        head.add(bar);
      }
      break;
    }
    case 'coil': {
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.12, 20), mat('#FFF7ED', 0.3));
      dish.position.y = 0.06;
      dish.castShadow = true;
      head.add(dish);
      // Spiral green mosquito coil rings
      for (const r of [0.52, 0.36, 0.2]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.055, 8, 20),
          mat(tier === 3 ? '#10B981' : '#2D6A4F', 0.65)
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.18 + (0.52 - r) * 0.22;
        head.add(ring);
      }
      glow = new THREE.Mesh(new THREE.SphereGeometry(0.11 * tierScale, 10, 10), new THREE.MeshBasicMaterial({ color: '#FB923C' }));
      glow.position.set(0.5, 0.22, 0);
      head.add(glow);
      spinner = head;
      break;
    }
    case 'decoy': {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.58, 0.1, 18), mat('#FDE68A', 0.3));
      plate.position.y = 0.05;
      root.add(plate);
      decoyBody = new THREE.Group();
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.46, 14), mat('#F59E0B', 0.45));
      cup.position.y = 0.32;
      cup.castShadow = true;
      decoyBody.add(cup);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.52 * tierScale, 16, 12), mat('#F472B6', 0.22));
      top.scale.set(1, 0.72, 1);
      top.position.y = 0.68;
      top.castShadow = true;
      decoyBody.add(top);
      // Silly tiny target flag on top
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), mat('#FFFFFF'));
      pole.position.y = 1.18;
      decoyBody.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.04), mat('#EF4444', 0.4));
      flag.position.set(0.18, 1.34, 0);
      decoyBody.add(flag);
      // Goofy honey drip eyes
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat('#FFFFFF'));
        e.position.set(s * 0.18, 0.68, 0.44 * tierScale);
        decoyBody.add(e);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), mat('#111827'));
        p.position.set(s * 0.18, 0.68 + s * 0.03, 0.51 * tierScale);
        decoyBody.add(p);
      }
      head.add(decoyBody);
      break;
    }
    case 'vacuum': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.36, 18), mat('#EF476F', 0.28, 0.15));
      base.position.y = 0.18;
      base.castShadow = true;
      root.add(base);
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 0.55, 16),
        mat('#E0F2FE', 0.15, 0.1, { transparent: true, opacity: 0.72 })
      );
      tank.position.y = 0.62;
      root.add(tank);
      const funnel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58 * tierScale, 0.28, 0.36, 18),
        mat(tier === 3 ? '#FACC15' : '#1F2937', 0.3, 0.4)
      );
      funnel.position.y = 1.02;
      funnel.castShadow = true;
      head.add(funnel);
      const swirlRing = new THREE.Mesh(new THREE.TorusGeometry(0.38 * tierScale, 0.05, 6, 12), new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
      swirlRing.rotation.x = Math.PI / 2;
      swirlRing.position.y = 1.22;
      head.add(swirlRing);
      spinner = swirlRing;
      break;
    }
  }

  // Tier pips on front edge of base
  const tierPips: THREE.Mesh[] = [];
  for (let i = 0; i < tier; i++) {
    const pip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: '#FACC15' }));
    pip.position.set((i - (tier - 1) / 2) * 0.22, 0.16, 0.72);
    root.add(pip);
    tierPips.push(pip);
  }

  return { root, head, spinner, glow, decoyBody, tierPips };
}

export function buildWeaponProp(id: WeaponId): THREE.Group {
  if (NEW_WEAPON_ORDER.includes(id as NewWeaponId)) return buildNewWeaponProp(id as NewWeaponId);
  const g = new THREE.Group();
  if (id === 'swatter' || id === 'golden') {
    const isGold = id === 'golden';
    const col = isGold ? '#FACC15' : '#FF3B5C';
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.09, 1.32),
      mat(col, isGold ? 0.18 : 0.35, isGold ? 0.78 : 0.05)
    );
    pad.castShadow = true;
    g.add(pad);
    // Cute grid grooves
    const holeMat = mat(isGold ? '#FEF08A' : '#9F1239', 0.4);
    for (let x = -0.36; x <= 0.36; x += 0.24) {
      for (let z = -0.4; z <= 0.4; z += 0.26) {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.14), holeMat);
        h.position.set(x, 0, z);
        g.add(h);
      }
    }
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.2, 10), mat(isGold ? '#B45309' : '#2B1810', 0.4));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.08, 1.68);
    g.add(handle);
  } else if (id === 'spray') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.3, 16), mat('#2EC4B6', 0.28, 0.35));
    can.position.set(0.75, 0.9, 0.75);
    can.rotation.set(-0.55, 0.6, 0.4);
    g.add(can);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 12), mat('#FF4D6D', 0.3));
    cap.position.set(0.42, 1.38, 0.42);
    g.add(cap);
  } else if (id === 'racket') {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 22), mat('#FACC15', 0.3));
    frame.rotation.x = Math.PI / 2;
    g.add(frame);
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.64, 18),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', wireframe: true })
    );
    mesh.rotation.x = -Math.PI / 2;
    g.add(mesh);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.9, 10), mat('#1E293B', 0.4));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.05, 1.55);
    g.add(handle);
  } else if (id === 'chancla') {
    // Iconic legendary flip-flop!
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.05, 8, 16), mat('#FF8500', 0.55));
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1, 1, 0.26);
    sole.castShadow = true;
    g.add(sole);
    const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 0.98, 8, 16), mat('#FFF7ED', 0.6));
    top.rotation.x = Math.PI / 2;
    top.scale.set(1, 1, 0.12);
    top.position.y = 0.14;
    g.add(top);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 8, 14, Math.PI), mat('#0284C7', 0.4));
    strap.position.set(0, 0.14, -0.15);
    strap.rotation.x = 0.35;
    g.add(strap);
  }
  g.visible = false;
  return g;
}

export interface EnvironmentVisual {
  group: THREE.Group;
  floaters: THREE.Object3D[];
  textures: THREE.Texture[];
}

export function buildEnvironment(theme: LevelTheme): EnvironmentVisual {
  const group = new THREE.Group();
  const floaters: THREE.Object3D[] = [];
  const textures: THREE.Texture[] = [];

  const tableTex = createTableTexture(theme.id);
  const floorTex = createFloorTexture(theme.id, theme.floorColor);
  textures.push(tableTex, floorTex);

  // Surrounding floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 72),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = theme.id === 'picnic' ? -0.14 : -1.85;
  floor.receiveShadow = true;
  group.add(floor);

  // Main tabletop slab (top strictly at y = 0)
  const isBlanket = theme.id === 'picnic';
  const thickness = isBlanket ? 0.14 : 0.62;
  const topMat = new THREE.MeshStandardMaterial({ map: tableTex, roughness: theme.id === 'bakery' ? 0.32 : 0.68, metalness: 0.02 });
  const sideMat = mat(theme.tableEdge, 0.55, theme.id === 'wedding' || theme.id === 'bakery' ? 0.35 : 0.05);
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_W, thickness, TABLE_D),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  table.position.y = -thickness / 2;
  table.receiveShadow = true;
  table.castShadow = true;
  group.add(table);

  // Subtle decorative outer frame trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_W + 0.34, thickness * 0.72, TABLE_D + 0.34),
    sideMat
  );
  trim.position.y = -thickness * 0.52;
  trim.receiveShadow = true;
  group.add(trim);

  // Chunky table legs (not for picnic blanket)
  if (!isBlanket) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 1.8, 12), sideMat);
        leg.position.set(sx * (TABLE_W / 2 - 0.85), -1.1, sz * (TABLE_D / 2 - 0.75));
        group.add(leg);
      }
    }
  }

  // Soft grounded ambient shadow beneath the table on the floor
  if (!isBlanket) {
    const underShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(TABLE_W + 1.6, TABLE_D + 1.4),
      new THREE.MeshBasicMaterial({ color: '#1F120A', transparent: true, opacity: 0.16, depthWrite: false })
    );
    underShadow.rotation.x = -Math.PI / 2;
    underShadow.position.set(0.2, -1.82, 0.25);
    group.add(underShadow);
  }

  // Thematic outer props — strictly tucked at edges/outside playable area for rich diorama charm!
  const addMug = (x: number, z: number, col: string, liquid = '#5C3317') => {
    const mg = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.54, 1.12, 20), mat(col, 0.24));
    cup.position.y = 0.56;
    cup.castShadow = true;
    mg.add(cup);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 8, 22), mat('#FFFDF9', 0.25));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.12;
    mg.add(rim);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.53, 18), mat(liquid, 0.22));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 1.13;
    mg.add(coffee);
    const foam = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), mat('#FFF5E4', 0.4));
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(-0.08, 1.135, 0.04);
    mg.add(foam);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 14), mat(col, 0.25));
    h.position.set(0.6, 0.56, 0);
    mg.add(h);
    mg.position.set(x, 0, z);
    group.add(mg);
  };

  if (theme.id === 'kitchen') {
    addMug(-5.85, -3.65, '#38BDF8');
    // Cute ceramic salt/pepper shakers on far back right
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.68, 14), mat('#FFFFFF', 0.22));
    s.position.set(5.85, 0.34, -3.8);
    s.castShadow = true;
    group.add(s);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.68, 14), mat('#FF4D6D', 0.22));
    p.position.set(6.2, 0.34, -3.2);
    p.castShadow = true;
    group.add(p);
    // Cozy folded coral napkin + shiny spoon on front-left corner
    const nap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 1.75), mat('#FFE5EC', 0.75));
    nap.position.set(-5.7, 0.025, 3.25);
    nap.rotation.y = 0.14;
    nap.receiveShadow = true;
    group.add(nap);
    const spoonH = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 1.05), mat('#E2E8F0', 0.2, 0.8));
    spoonH.position.set(-5.68, 0.075, 3.45);
    spoonH.rotation.y = 0.14;
    group.add(spoonH);
    const spoonB = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mat('#E2E8F0', 0.2, 0.8));
    spoonB.scale.set(0.85, 0.28, 1.25);
    spoonB.position.set(-5.78, 0.08, 2.8);
    spoonB.rotation.y = 0.14;
    group.add(spoonB);
  } else if (theme.id === 'picnic') {
    // Daisies in the surrounding grass + picnic basket behind blanket
    const bg = new THREE.Group();
    const basket = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.45, 1.85), mat('#C68B59', 0.7));
    basket.position.y = 0.58;
    basket.castShadow = true;
    bg.add(basket);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.2, 2.02), mat('#E0A96D', 0.65));
    lid.position.y = 1.36;
    bg.add(lid);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.1, 8, 18, Math.PI), mat('#9C6644', 0.6));
    handle.position.y = 1.38;
    bg.add(handle);
    bg.position.set(-5.8, 0, -6.2);
    bg.rotation.y = 0.25;
    group.add(bg);
    const pts = [
      [-8.4, -2], [-8.8, 2.2], [8.5, -3.1], [8.9, 1.5], [-2.2, -6.3], [3.5, -6.1], [6.4, -5.8], [-7.9, 4.6], [8.2, 4.2],
    ];
    for (const [x, z] of pts) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.38, 8), mat('#FFFFFF', 0.5));
      f.rotation.x = -Math.PI / 2;
      f.position.set(x, -0.1, z);
      group.add(f);
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mat('#FACC15', 0.4));
      c.position.set(x, -0.08, z);
      group.add(c);
    }
  } else if (theme.id === 'bakery') {
    addMug(5.95, -3.7, '#F472B6', '#8D5524');
    // Golden croissant on far left corner
    const cr = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.19, 10, 14, Math.PI * 1.15), mat('#D97706', 0.4));
    cr.rotation.x = Math.PI / 2;
    cr.position.set(-5.95, 0.18, -3.7);
    group.add(cr);
  } else if (theme.id === 'bbq') {
    // Ketchup & mustard bottles!
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.25, 14), mat('#DC2626', 0.3));
    k.position.set(-6.0, 0.62, -3.75);
    k.castShadow = true;
    group.add(k);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.18, 14), mat('#FACC15', 0.3));
    m.position.set(-5.25, 0.59, -3.95);
    m.castShadow = true;
    group.add(m);
    addMug(6.0, -3.7, '#FFFBEB', '#FACC15');
  } else if (theme.id === 'birthday') {
    // Floating colorful balloons flanking left & right (keeping top HUD completely clean!)
    const bCols = ['#FF4D6D', '#38BDF8', '#FACC15', '#A855F7'];
    const bPos: [number, number, number][] = [
      [-8.3, 1.7, -3.2],
      [-7.6, 2.3, -4.8],
      [8.3, 1.8, -3.0],
      [7.6, 2.3, -4.8],
    ];
    bPos.forEach(([x, y, z], i) => {
      const bg = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 14), mat(bCols[i], 0.2));
      b.scale.set(0.92, 1.16, 0.92);
      bg.add(b);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 5), mat('#FFFFFF', 0.6));
      str.position.y = -1.75;
      bg.add(str);
      bg.position.set(x, y, z);
      group.add(bg);
      floaters.push(bg);
    });
    // Cute mini gift boxes in far back corners
    for (const [sx, col, rib] of [[-5.95, '#38BDF8', '#FACC15'], [5.95, '#FF4D6D', '#FFFFFF']] as const) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), mat(col, 0.35));
      box.position.set(sx, 0.375, -3.75);
      box.rotation.y = sx < 0 ? 0.3 : -0.25;
      box.castShadow = true;
      group.add(box);
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.78, 0.18), mat(rib, 0.3));
      r1.position.copy(box.position);
      r1.rotation.copy(box.rotation);
      group.add(r1);
    }
  } else if (theme.id === 'beach') {
    // Starfish & beach ball outside on sand
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), mat('#FF4D6D', 0.25));
    ball.position.set(8.6, -0.7, -3.6);
    group.add(ball);
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 5), mat('#FB923C', 0.45));
    shell.position.set(-6.0, 0.12, -3.75);
    group.add(shell);
  } else if (theme.id === 'campfire') {
    // Glowing warm amber camping lanterns on far corners + cozy soft glow pools + fireflies
    for (const sx of [-1, 1]) {
      const lg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.25, 12), mat('#374151', 0.4));
      base.position.y = 0.12;
      lg.add(base);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 12), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
      bulb.position.y = 0.6;
      lg.add(bulb);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.34, 12), mat('#374151', 0.4));
      cap.position.y = 1.1;
      lg.add(cap);
      const gc = document.createElement('canvas');
      gc.width = 128;
      gc.height = 128;
      const gctx = gc.getContext('2d')!;
      const grad = gctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      grad.addColorStop(0.45, 'rgba(251, 146, 60, 0.22)');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 128, 128);
      const gTex = new THREE.CanvasTexture(gc);
      textures.push(gTex);
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 4.2),
        new THREE.MeshBasicMaterial({ map: gTex, transparent: true, depthWrite: false })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.03;
      lg.add(halo);
      lg.position.set(sx * 5.95, 0, -3.75);
      group.add(lg);
      floaters.push(bulb);
    }
    // Warm twinkling fireflies around the twilight clearing
    const ff: [number, number, number][] = [
      [-8.5, 1.2, -2.5], [-8.0, 1.8, 1.2], [8.6, 1.4, -2.2], [8.2, 2.0, 1.4], [-3.8, 1.9, -6.2], [4.0, 1.7, -6.0],
    ];
    for (const [x, y, z] of ff) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
      orb.position.set(x, y, z);
      group.add(orb);
      floaters.push(orb);
    }
  } else if (theme.id === 'matcha') {
    // Cute green teapot + floating pink sakura petals
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 14), mat('#3F6212', 0.3));
    pot.scale.set(1, 0.78, 1);
    pot.position.set(-5.95, 0.46, -3.75);
    group.add(pot);
    for (let i = 0; i < 6; i++) {
      const pt = new THREE.Mesh(new THREE.CircleGeometry(0.16, 6), mat('#FDA4AF', 0.5, 0, { side: THREE.DoubleSide }));
      pt.rotation.x = -Math.PI / 2;
      pt.position.set(-5 + i * 2.1, 0.03, -4.1 + (i % 2) * 0.4);
      group.add(pt);
    }
  } else if (theme.id === 'rooftop') {
    // Potted succulents + warm glowing string-light orbs behind
    for (const sx of [-1, 1]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.6, 12), mat('#E07A5F', 0.65));
      pot.position.set(sx * 6.0, 0.3, -3.8);
      group.add(pot);
      const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), mat('#34D399', 0.45));
      plant.position.set(sx * 6.0, 0.72, -3.8);
      group.add(plant);
    }
    for (let i = -3; i <= 3; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
      orb.position.set(i * 2.2, 2.5 + Math.abs(i) * 0.14, -6.2);
      group.add(orb);
      floaters.push(orb);
    }
  } else if (theme.id === 'wedding') {
    // Gold runner stripe + pillar candles & rose petals
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(TABLE_W - 0.1, 2.2), mat('#FDE68A', 0.35, 0.25));
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.012, 1.8);
    runner.receiveShadow = true;
    group.add(runner);
    for (const sx of [-1, 1]) {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.16, 16), mat('#EAB308', 0.22, 0.72));
      holder.position.set(sx * 5.95, 0.08, -3.75);
      group.add(holder);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 14), mat('#FFFDF5', 0.35));
      c.position.set(sx * 5.95, 0.72, -3.75);
      c.castShadow = true;
      group.add(c);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), new THREE.MeshBasicMaterial({ color: '#FDE047' }));
      fl.position.set(sx * 5.95, 1.46, -3.75);
      group.add(fl);
      floaters.push(fl);
    }
    // Scattered romantic blush rose petals along front edge
    for (let i = 0; i < 10; i++) {
      const pt = new THREE.Mesh(new THREE.CircleGeometry(0.14, 7), mat(i % 2 === 0 ? '#FDA4AF' : '#FB7185', 0.5));
      pt.rotation.x = -Math.PI / 2;
      pt.position.set(-5.8 + i * 1.28, 0.02, 3.65 + (i % 3) * 0.22);
      group.add(pt);
    }
  } else if (theme.id === 'winter') {
    // Snowman guarding the back-left corner + steaming cocoa on the right
    const snow = mat('#FFFFFF', 0.7);
    const sm = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), snow);
    s1.position.y = 0.44;
    s1.castShadow = true;
    sm.add(s1);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), snow);
    s2.position.y = 1.05;
    s2.castShadow = true;
    sm.add(s2);
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), snow);
    s3.position.y = 1.52;
    sm.add(s3);
    const coal = mat('#1F2937', 0.5);
    for (const ex of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), coal);
      eye.position.set(ex, 1.57, 0.21);
      sm.add(eye);
    }
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 8), mat('#F97316', 0.5));
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 1.5, 0.3);
    sm.add(carrot);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16), mat('#DC2626', 0.6));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.3;
    sm.add(scarf);
    for (const by of [1.15, 1.02, 0.89]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), coal);
      btn.position.set(0, by, Math.sqrt(0.34 * 0.34 - (by - 1.05) * (by - 1.05)));
      sm.add(btn);
    }
    sm.position.set(-5.95, 0, -3.65);
    sm.rotation.y = 0.35;
    group.add(sm);
    addMug(5.95, -3.7, '#DC2626', '#5C3317');
    // Snow-laden pine trees beyond the table
    const addPine = (x: number, z: number, s: number) => {
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 8), mat('#5B3A1E', 0.8));
      trunk.position.y = 0.5;
      t.add(trunk);
      [[1.5, 1.7, 1.2], [1.15, 1.5, 2.2], [0.8, 1.3, 3.1]].forEach(([r, h, y]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat('#2F7D4F', 0.7));
        cone.position.y = y;
        cone.castShadow = true;
        t.add(cone);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.82, h * 0.55, 10), mat('#FFFFFF', 0.6));
        cap.position.y = y + h * 0.26;
        t.add(cap);
      });
      t.scale.setScalar(s);
      t.position.set(x, -1.85, z);
      group.add(t);
    };
    addPine(-9.6, -4.5, 1.0);
    addPine(-10.4, 0.8, 1.2);
    addPine(9.8, -4.0, 1.1);
    addPine(10.6, 1.2, 0.95);
    addPine(-4.2, -8.2, 1.25);
    addPine(5.4, -8.6, 1.1);
    // Gently falling snowflakes
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 28; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055 + rnd() * 0.035, 6, 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
      fl.position.set(-9 + rnd() * 18, 1 + rnd() * 5, -7 + rnd() * 11);
      group.add(fl);
      floaters.push(fl);
    }
  } else if (theme.id === 'halloween') {
    // Glowing jack-o'-lanterns on the back corners
    const addJack = (x: number, z: number, s: number, rot: number) => {
      const j = new THREE.Group();
      const pk = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), mat('#F97316', 0.4));
      pk.scale.set(1.18, 0.86, 1.1);
      pk.position.y = 0.52;
      pk.castShadow = true;
      j.add(pk);
      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 6, 20), mat('#C2410C', 0.5));
        rib.rotation.y = (i / 4) * Math.PI;
        rib.scale.set(0.8, 0.9, 1.1);
        rib.position.y = 0.52;
        j.add(rib);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.22, 8), mat('#4D7C0F', 0.6));
      stem.position.y = 1.02;
      j.add(stem);
      const glow = new THREE.MeshBasicMaterial({ color: '#FDE047' });
      for (const ex of [-0.2, 0.2]) {
        const eye = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 3), glow);
        eye.position.set(ex, 0.62, 0.6);
        j.add(eye);
      }
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.05), glow);
      mouth.position.set(0, 0.34, 0.6);
      j.add(mouth);
      for (const tx of [-0.14, 0.14]) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.05), glow);
        tooth.position.set(tx, 0.27, 0.6);
        j.add(tooth);
      }
      j.scale.setScalar(s);
      j.rotation.y = rot;
      j.position.set(x, 0, z);
      group.add(j);
    };
    addJack(-5.95, -3.7, 1.0, 0.35);
    addJack(5.95, -3.7, 0.9, -0.3);
    // Candy corn scatter
    for (const [cx, cz, cr] of [[-5.1, 3.5, 0.4], [-4.6, 3.75, -0.5], [5.3, 3.6, 0.9]] as const) {
      const cc = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 8), mat('#FFFFFF', 0.4));
      c1.position.y = 0.33;
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.18, 8), mat('#FB923C', 0.4));
      c2.position.y = 0.2;
      const c3 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 8), mat('#FACC15', 0.4));
      c3.position.y = 0.08;
      cc.add(c1, c2, c3);
      cc.scale.setScalar(0.8);
      cc.position.set(cx, 0, cz);
      cc.rotation.set(0.0, cr, 0.0);
      group.add(cc);
    }
    // Crooked tombstones beyond the table
    for (const [tx, tz, tr] of [[-9.2, -3.2, 0.2], [-8.6, 2.4, -0.25], [9.3, -2.4, -0.2], [9.0, 3.0, 0.3], [-3.0, -7.4, 0.1], [4.2, -7.8, -0.15]] as const) {
      const ts = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.35), mat('#A8A29E', 0.8));
      slab.position.y = 0.75;
      const topc = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.35, 16), mat('#A8A29E', 0.8));
      topc.rotation.x = Math.PI / 2;
      topc.position.y = 1.5;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.05), mat('#57534E', 0.8));
      cross.position.set(0, 0.95, 0.19);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.05), mat('#57534E', 0.8));
      cross2.position.set(0, 1.08, 0.19);
      ts.add(slab, topc, cross, cross2);
      ts.position.set(tx, -1.85, tz);
      ts.rotation.y = tr;
      group.add(ts);
    }
    // Fluttering bats
    const batMat = new THREE.MeshBasicMaterial({ color: '#1F1235', side: THREE.DoubleSide });
    for (const [bx, by, bz] of [[-7.6, 3.4, -4.2], [7.8, 3.8, -3.6], [-2.4, 4.4, -7.2], [3.2, 3.9, -7.0]] as const) {
      const bat = new THREE.Group();
      const bb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), batMat);
      bb.scale.set(1, 1, 1.4);
      bat.add(bb);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.CircleGeometry(0.34, 3), batMat);
        wing.rotation.x = -Math.PI / 2;
        wing.rotation.z = s * Math.PI / 2;
        wing.position.set(s * 0.28, 0, 0);
        bat.add(wing);
      }
      bat.position.set(bx, by, bz);
      group.add(bat);
      floaters.push(bat);
    }
  } else if (theme.id === 'carnival') {
    // Striped tent poles with pennants at the back corners
    for (const sx of [-1, 1]) {
      const pole = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 8), mat(i % 2 === 0 ? '#F43F5E' : '#FFFFFF', 0.4));
        seg.position.y = 0.2 + i * 0.4;
        seg.castShadow = true;
        pole.add(seg);
      }
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 3), mat(sx < 0 ? '#FACC15' : '#38BDF8', 0.45, 0, { side: THREE.DoubleSide }));
      flag.rotation.z = -sx * Math.PI / 2;
      flag.position.set(sx * -0.32, 2.15, 0);
      pole.add(flag);
      pole.position.set(sx * 6.05, 0, -3.75);
      group.add(pole);
    }
    // Overhead string lights
    const bulbCols = ['#FDE047', '#F472B6', '#38BDF8', '#4ADE80'];
    for (let i = -4; i <= 4; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), new THREE.MeshBasicMaterial({ color: bulbCols[Math.abs(i) % bulbCols.length] }));
      bulb.position.set(i * 1.9, 2.7 + Math.abs(i) * 0.1 - (i % 2 === 0 ? 0.14 : 0), -6.2);
      group.add(bulb);
      floaters.push(bulb);
    }
    // Miniature Ferris wheel in the distance
    const wheel = new THREE.Group();
    const rimW = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.09, 8, 36), mat('#F43F5E', 0.4));
    wheel.add(rimW);
    const rimIn = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 8, 28), mat('#FACC15', 0.4));
    wheel.add(rimIn);
    const gondolaCols = ['#38BDF8', '#FACC15', '#4ADE80', '#F472B6'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 5), mat('#E5E7EB', 0.5));
      spoke.rotation.z = a;
      wheel.add(spoke);
      const gon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.5), mat(gondolaCols[i % 4], 0.4));
      gon.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6 - 0.3, 0);
      wheel.add(gon);
    }
    wheel.position.set(-9.6, 1.9, -8.2);
    wheel.rotation.y = 0.35;
    group.add(wheel);
    for (const lx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.4, 6), mat('#9CA3AF', 0.5));
      leg.position.set(-9.6 + lx, 0.4, -8.2);
      leg.rotation.z = -lx * 0.28;
      group.add(leg);
    }
  } else if (theme.id === 'space') {
    // Tiny rocket ship on the left, comms dish on the right
    const rk = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.3, 14), mat('#F8FAFC', 0.3, 0.3));
    rBody.position.y = 0.95;
    rBody.castShadow = true;
    rk.add(rBody);
    const rNose = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 14), mat('#EF4444', 0.35));
    rNose.position.y = 1.87;
    rk.add(rNose);
    const rWin = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), mat('#38BDF8', 0.1, 0.5));
    rWin.position.set(0, 1.1, 0.28);
    rk.add(rWin);
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.34), mat('#EF4444', 0.4));
      const a = (i / 3) * Math.PI * 2;
      fin.position.set(Math.sin(a) * 0.36, 0.52, Math.cos(a) * 0.36);
      fin.rotation.y = a;
      rk.add(fin);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 10), new THREE.MeshBasicMaterial({ color: '#FB923C' }));
    flame.rotation.x = Math.PI;
    flame.position.y = 0.05;
    rk.add(flame);
    floaters.push(flame);
    rk.position.set(-5.95, 0, -3.7);
    group.add(rk);
    const dish = new THREE.Group();
    const dishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 8), mat('#94A3B8', 0.4, 0.5));
    dishPole.position.y = 0.45;
    dish.add(dishPole);
    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      mat('#E2E8F0', 0.3, 0.4, { side: THREE.DoubleSide })
    );
    bowl.rotation.x = -1.0;
    bowl.position.y = 1.05;
    dish.add(bowl);
    const feed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: '#22D3EE' }));
    feed.position.set(0, 1.3, 0.42);
    dish.add(feed);
    floaters.push(feed);
    dish.position.set(5.95, 0, -3.7);
    group.add(dish);
    // Distant ringed planet, blue moon & stars
    const planetA = new THREE.Group();
    const pa = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 16), new THREE.MeshBasicMaterial({ color: '#F59E0B' }));
    planetA.add(pa);
    const paRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.12, 6, 36), new THREE.MeshBasicMaterial({ color: '#FDE68A' }));
    paRing.rotation.x = 1.25;
    planetA.add(paRing);
    planetA.position.set(10.4, 1.8, -8.6);
    group.add(planetA);
    floaters.push(planetA);
    const planetB = new THREE.Mesh(new THREE.SphereGeometry(1.0, 18, 14), new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
    planetB.position.set(-10.2, 2.6, -6.4);
    group.add(planetB);
    floaters.push(planetB);
    let seedS = 11;
    const rndS = () => {
      seedS = (seedS * 16807) % 2147483647;
      return (seedS - 1) / 2147483646;
    };
    for (let i = 0; i < 44; i++) {
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.045 + rndS() * 0.04, 5, 5), new THREE.MeshBasicMaterial({ color: i % 5 === 0 ? '#FDE68A' : '#FFFFFF' }));
      star.position.set(-13 + rndS() * 26, 0.5 + rndS() * 6.5, -12 + rndS() * 8);
      group.add(star);
      if (i % 3 === 0) floaters.push(star);
    }
  } else if (theme.id === 'candy') {
    // Giant lollipops planted around the table
    const addLollipop = (x: number, z: number, h: number, colA: string, colB: string, tilt: number) => {
      const l = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, h, 8), mat('#FFFFFF', 0.5));
      stick.position.y = h / 2;
      l.add(stick);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.22, 28), mat(colA, 0.3));
      disc.rotation.x = Math.PI / 2;
      disc.position.y = h + 0.8;
      l.add(disc);
      [0.82, 0.58, 0.34].forEach((r, i) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 28), mat(i % 2 === 0 ? colB : '#FFFFFF', 0.3));
        ring.position.set(0, h + 0.8, 0.12);
        l.add(ring);
      });
      l.rotation.z = tilt;
      l.position.set(x, -1.85, z);
      group.add(l);
    };
    addLollipop(-9.0, -2.6, 2.6, '#F472B6', '#FFFFFF', 0.1);
    addLollipop(9.4, -1.4, 3.0, '#38BDF8', '#FDE047', -0.12);
    addLollipop(-7.4, -7.0, 3.4, '#A3E635', '#FACC15', 0.08);
    addLollipop(7.2, -7.4, 3.0, '#C084FC', '#F472B6', -0.1);
    // Gumdrop domes in the back corners
    const gumCols = ['#EF4444', '#22C55E', '#FACC15', '#3B82F6'];
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const gd = new THREE.Group();
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          mat(gumCols[(i + (sx > 0 ? 1 : 0)) % 4], 0.22)
        );
        dome.castShadow = true;
        gd.add(dome);
        for (let k = 0; k < 8; k++) {
          const crystal = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), mat('#FFFFFF', 0.4));
          const a = k * 2.4;
          const rr = 0.12 + (k % 3) * 0.08;
          crystal.position.set(Math.cos(a) * rr, 0.3 + (1 - rr) * 0.08, Math.sin(a) * rr);
          gd.add(crystal);
        }
        gd.position.set(sx * (5.5 + i * 0.5), 0, -3.85 + (i % 2) * 0.55);
        gd.scale.setScalar(0.95 - i * 0.1);
        group.add(gd);
      }
    }
    // Candy canes
    const addCane = (x: number, z: number, rot: number) => {
      const c = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), mat(i % 2 === 0 ? '#EF4444' : '#FFFFFF', 0.35));
        seg.position.y = 0.1 + i * 0.2;
        c.add(seg);
      }
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 14, Math.PI), mat('#EF4444', 0.35));
      hook.position.set(-0.2, 1.2, 0);
      c.add(hook);
      c.position.set(x, 0, z);
      c.rotation.y = rot;
      group.add(c);
    };
    addCane(-6.35, 3.3, 0.5);
    addCane(6.4, 3.4, -0.6);
    // Floating sugar sprinkles
    const sprCols = ['#F472B6', '#FDE047', '#4ADE80', '#60A5FA', '#C084FC'];
    for (let i = 0; i < 12; i++) {
      const spr = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.16, 4, 6), new THREE.MeshBasicMaterial({ color: sprCols[i % 5] }));
      const side = i % 2 === 0 ? -1 : 1;
      spr.position.set(side * (7.8 + (i % 4) * 0.6), 1.2 + (i % 5) * 0.8, -5 + (i % 3) * 2.8);
      spr.rotation.z = i;
      group.add(spr);
      floaters.push(spr);
    }
  } else {
    // Stages 16-25 scenery lives in envExtra.ts
    buildExtraEnvironment(theme.id, { group, floaters, mat });
    // Stages 26-30 scenery lives in envNew.ts
    buildNewEnvironment(theme.id, { group, floaters, mat });
  }

  return { group, floaters, textures };
}

import * as THREE from 'three';

/**
 * Shared helpers for the "signature creatures" – every stage owns one unique
 * creature model that is used for the stage boss (big + accessory) AND for the
 * weaker "mini" version that joins the regular waves.
 */
export type V3 = [number, number, number];

export interface CreatureCtx {
  body: THREE.Group;
  mat: (
    color: string | number,
    roughness?: number,
    metalness?: number,
    extra?: THREE.MeshStandardMaterialParameters
  ) => THREE.MeshStandardMaterial;
  /** Material that flashes white when the bug is hit */
  reg: (color: string | number, rough?: number, metal?: number) => THREE.MeshStandardMaterial;
  addEyes: (z: number, y: number, spread: number, r: number, color?: string, pupil?: string, angry?: boolean) => void;
  addWings: (y: number, z: number, rx: number, rz: number, color?: string, opacity?: number) => void;
  addLegs: (pairs: number, spread: number, y: number, color?: string, len?: number) => void;
  wings: THREE.Object3D[];
  legs: THREE.Object3D[];
}

export interface CreatureResult {
  /** Where boss accessories (hats, crowns…) should sit */
  headY: number;
  headZ: number;
  /** Optional per-frame animation (t = seconds, already phase-shifted per bug) */
  anim?: (t: number) => void;
}

export const headAnchor = (centerY: number, centerZ: number): { headY: number; headZ: number } => ({
  headY: centerY + 0.24,
  headZ: centerZ - 0.08,
});

const UP = new THREE.Vector3(0, 1, 0);

export function makeKit(ctx: CreatureCtx) {
  const { body, mat } = ctx;

  const place = (m: THREE.Object3D, p: V3, rot: V3, parent: THREE.Object3D) => {
    m.position.set(p[0], p[1], p[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(m);
    return m;
  };

  const ball = (
    r: number,
    m: THREE.Material,
    p: V3,
    s: V3 = [1, 1, 1],
    parent: THREE.Object3D = body,
    shadow = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), m);
    mesh.scale.set(s[0], s[1], s[2]);
    mesh.castShadow = shadow;
    return place(mesh, p, [0, 0, 0], parent) as THREE.Mesh;
  };

  const cyl = (
    rt: number,
    rb: number,
    h: number,
    m: THREE.Material,
    p: V3,
    rot: V3 = [0, 0, 0],
    parent: THREE.Object3D = body,
    seg = 10
  ) => place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m), p, rot, parent) as THREE.Mesh;

  const cone = (
    r: number,
    h: number,
    m: THREE.Material,
    p: V3,
    rot: V3 = [0, 0, 0],
    parent: THREE.Object3D = body,
    seg = 10
  ) => place(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m), p, rot, parent) as THREE.Mesh;

  const box = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    p: V3,
    rot: V3 = [0, 0, 0],
    parent: THREE.Object3D = body
  ) => place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), p, rot, parent) as THREE.Mesh;

  const tor = (
    R: number,
    r: number,
    m: THREE.Material,
    p: V3,
    rot: V3 = [0, 0, 0],
    parent: THREE.Object3D = body,
    arc = Math.PI * 2
  ) => place(new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 20, arc), m), p, rot, parent) as THREE.Mesh;

  const grp = (p: V3, parent: THREE.Object3D = body, rot: V3 = [0, 0, 0]) =>
    place(new THREE.Group(), p, rot, parent) as THREE.Group;

  /** A rounded limb between two points (legs, arms, antennae, tails…) */
  const limb = (r: number, a: V3, b: V3, m: THREE.Material, parent: THREE.Object3D = body) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 6), m);
    mesh.position.copy(va.clone().add(vb).multiplyScalar(0.5));
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  /** Glowing, unlit-looking material */
  const glow = (color: string, intensity = 1.4) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      roughness: 0.4,
      metalness: 0,
    });

  const ghost = (color: string, opacity: number) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

  /** Two eyes on stalks / bulging sockets (white + pupil) */
  const eyeBall = (r: number, p: V3, parent: THREE.Object3D = body, color = '#FFFFFF', pupil = '#1A0F0A') => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat(color, 0.2));
    place(e, p, [0, 0, 0], parent);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 8, 8), mat(pupil, 0.2));
    place(pu, [p[0], p[1], p[2] + r * 0.62], [0, 0, 0], parent);
    return e;
  };

  return { ball, cyl, cone, box, tor, grp, limb, glow, ghost, eyeBall, mat, place };
}

export type Kit = ReturnType<typeof makeKit>;

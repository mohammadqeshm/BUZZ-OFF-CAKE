import * as THREE from 'three';
import { sound } from './audio';
import { BOSS_KITS, BossKit, BossMoveId, BossMoveSpec } from './bossKits';
import {
  BUGS,
  cakeDecayRate,
  clearBonus,
  computeLevelTime,
  createEndlessConfig,
  ENDLESS_LEVEL_ID,
  DOME_GADGET,
  econStage,
  generateEndlessWave,
  goldenJackpot,
  killBudget,
  LEVELS,
  MEME_WORDS,
  pickRandom,
  safetyPurse,
  TABLE_D,
  TABLE_W,
  TRAPS,
  WEAPON_ORDER,
  WEAPONS,
  wavePayout,
  waveRewardSum,
} from './config';
import {
  BugVisual,
  buildBugVisual,
  buildEnvironment,
  buildTrapVisual,
  buildTreatVisual,
  buildWeaponProp,
  EnvironmentVisual,
  TrapVisual,
  TreatVisual,
} from './meshes';
import { platformBridge } from './platform';
import { createPadTexture, createShadowTexture, createSplatTexture } from './textures';
import {
  BannerNotice,
  BossDef,
  BugKind,
  GamePhase,
  HudSnapshot,
  LevelConfig,
  LevelResult,
  SaveData,
  ToolId,
  TrapId,
  TreatMood,
  TutorialInfo,
  WaveDef,
  WeaponId,
} from './types';

/** Weapons (swatter, spray, ...) never run out: no charge burn, no empty state, no refills. */
const UNLIMITED_WEAPONS = true;

/**
 * Traps wear out FAST: durability points lost per second of a running wave (waiting between waves is free).
 * A normal trap (~120 durability) now falls apart after roughly 45-50 seconds of battle even if no bug
 * touches it, and working on bugs wears it down faster - so a stage-1 trap no longer survives to the end.
 * Lures (Honey Decoy / Poison Cake) are their own HP and are mostly eaten by bugs instead.
 */
const TRAP_AGE_RATE = 3.2;
const TRAP_AGE_LURE = 1.5;

interface TreatEntity {
  id: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  scale: number;
  mood: TreatMood;
  ouchTimer: number;
  cheerTimer: number;
  blinkTimer: number;
  blinkDur: number;
  squash: number;
  lookX: number;
  lookY: number;
  tearTimer: number;
  visual: TreatVisual;
  badgeEl: HTMLDivElement;
  webbed?: WebHazard;
}

interface PadEntity {
  index: number;
  x: number;
  z: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  trapId: number | null;
}

interface TrapEntity {
  id: number;
  padIndex: number;
  kind: TrapId;
  tier: number; // 1..3
  x: number;
  z: number;
  totalSpent: number;
  cooldown: number;
  auxTimer: number;
  popScale: number;
  aimAngle: number;
  // Durability: every trap wears out while it works (lure traps use it as HP)
  dur: number;
  maxDur: number;
  barGroup?: THREE.Group;
  barFill?: THREE.Mesh;
  barLast?: number;
  // Boss interference: jammed traps stop working, flung traps are mid-air
  jam?: number;
  jamColor?: string;
  jamMesh?: THREE.Mesh;
  fly?: { t: number; dur: number; sx: number; sz: number; ex: number; ez: number };
  warned?: boolean;
  visual: TrapVisual;
}

interface BugEntity {
  id: number;
  kind: BugKind;
  flying: boolean;
  isBoss: boolean;
  bossDef?: BossDef;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  baseY: number;
  hp: number;
  maxHp: number;
  speed: number;
  biteDamage: number;
  biteInterval: number;
  biteTimer: number;
  reward: number;
  armor: number;
  radius: number;
  scale: number;
  splatColor: string;
  lureWeight: number;
  phase: number;
  flashTimer: number;
  flashColor: number;
  slowTimer: number;
  slowFactor: number;
  glueTimer: number;
  stunTimer: number;
  armorShredTimer: number;
  hasteTimer: number;
  juked: boolean;
  abilityTimer: number;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  hopTimer: number;
  hopProgress: number; // -1 = grounded, 0..1 = airborne
  goldenExitX: number;
  goldenExitZ: number;
  /** Golden Disco Scarab: seconds alive (it always leaves after a short time). */
  goldLife?: number;
  squashTimer: number;
  visual: BugVisual;
  ambient?: boolean;
  orbitAngle?: number;
  orbitRadius?: number;
  vulnTimer?: number;
  shrinkTimer?: number;
  poisonT?: number;
  poisonDps?: number;
  poisonFire?: boolean;
  poisonSpread?: boolean;
  rt?: BossRt;
}

// ---- Boss kit runtime ----
interface BossAct {
  spec: BossMoveSpec;
  phase: 'wind' | 'go' | 'rec';
  t: number;
  wind: number;
  rec: number;
  dirX: number;
  dirZ: number;
  len: number;
  speed: number;
  sx: number;
  sz: number;
  ex: number;
  ez: number;
  trapId: number | null;
  hit: Set<number>;
  tele: THREE.Mesh[];
  tick: number;
}

interface BossRt {
  kit: BossKit;
  cd: number;
  bag: number[];
  act: BossAct | null;
  enraged: boolean;
  shieldHp: number;
  shieldMax: number;
  shieldT: number;
  shieldMesh: THREE.Mesh | null;
  under: boolean;
}

interface BossShot {
  kind: 'spit' | 'bomb' | 'web';
  mesh: THREE.Mesh;
  marker: THREE.Mesh | null;
  sx: number;
  sz: number;
  tx: number;
  tz: number;
  x: number;
  z: number;
  t: number;
  dur: number;
  arc: number;
  dmg: number;
  color: string;
  treatId: number | null;
  trapId: number | null;
  size: number;
}

interface WebHazard {
  treat: TreatEntity;
  hp: number;
  maxHp: number;
  t: number;
  hitCd: number;
  group: THREE.Group;
  color: string;
}

interface CloudHazard {
  x: number;
  z: number;
  r: number;
  t: number;
  max: number;
  hitCd: number;
  group: THREE.Group;
  color: string;
}

/** wind-up (telegraph) and recovery time of every boss move, in seconds */
const MOVE_WIND: Record<BossMoveId, number> = {
  charge: 1.15,
  slam: 0.95,
  leap: 0.75,
  gust: 0.85,
  screech: 0.85,
  web: 0.7,
  snatch: 0.9,
  cloud: 0.7,
  spit: 0.65,
  lob: 0.7,
  summon: 0.85,
  shield: 0.6,
  burrow: 0.65,
  blink: 0.8,
  rally: 0.65,
};
const MOVE_REC: Record<BossMoveId, number> = {
  charge: 0,
  slam: 0.7,
  leap: 0,
  gust: 0.5,
  screech: 0.6,
  web: 0.6,
  snatch: 0.5,
  cloud: 0.5,
  spit: 0.6,
  lob: 0.6,
  summon: 0.5,
  shield: 0.4,
  burrow: 0,
  blink: 0.35,
  rally: 0.4,
};

interface SpawnTask {
  time: number;
  kind: BugKind;
  edge: 'top' | 'left' | 'right' | 'any';
  boss?: BossDef;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  life: number;
  maxLife: number;
  scaleStart: number;
  scaleEnd: number;
  rotSpeed: number;
  fade: boolean;
}

interface SplatDecal {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface LightningArc {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface RingFx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface CoinFx {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  value: number;
  collected: boolean;
}

interface FloatingCallout {
  el: HTMLDivElement;
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
  maxLife: number;
  rot: number;
}

interface EngineCallbacks {
  onHud: (snap: HudSnapshot) => void;
  onResult: (res: LevelResult, updatedSave: SaveData) => void;
  onSave: (save: SaveData) => void;
  /** The 3D engine hit an unrecoverable problem (e.g. the render loop keeps throwing). */
  onFatal?: (message: string) => void;
  /** The browser took the GPU context away (true) or gave it back (false). */
  onContextLost?: (lost: boolean) => void;
}

const MOOD_RANK: Record<TreatMood, number> = {
  cheer: 0,
  happy: 1,
  nervous: 2,
  worried: 3,
  ouch: 4,
  panic: 5,
  crying: 6,
  ko: 7,
};

export class BuzzOffEngine {
  private container: HTMLElement;
  private fxLayer: HTMLElement;
  private cb: EngineCallbacks;
  private save: SaveData;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private shadowTex: THREE.CanvasTexture;
  private splatTex: THREE.CanvasTexture;
  private padTex: THREE.CanvasTexture;

  private sharedSphereGeo = new THREE.SphereGeometry(1, 8, 8);
  private sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private sharedCoinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14);
  private sharedCoinMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.18, metalness: 0.8 });
  private sharedRingGeo = new THREE.RingGeometry(0.82, 1.0, 32);
  private sharedSplatGeo = new THREE.PlaneGeometry(1, 1);

  private env: EnvironmentVisual | null = null;
  private worldGroup = new THREE.Group();
  private weaponProps: Record<WeaponId, THREE.Group>;
  private strikeAnim: {
    weapon: WeaponId;
    x: number;
    z: number;
    t: number;
    dur: number;
    rotY: number;
  } | null = null;

  private cursorRing: THREE.Mesh;
  private cursorRingMat: THREE.MeshBasicMaterial;
  private rangeRing: THREE.Mesh;
  private rangeRingMat: THREE.MeshBasicMaterial;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private tmpVec = new THREE.Vector3();
  private tmpVec2 = new THREE.Vector3();

  private phase: GamePhase = 'title';
  private level: LevelConfig = LEVELS[0];
  private waveIndex = 0; // 0-based
  private waveElapsed = 0;
  private inPrep = false;
  private prepTimer = 0;
  private spawnQueue: SpawnTask[] = [];
  private goldenSpawnedThisWave = false;

  // ONE wallet for the whole game: the persistent save's bankCash. Everything (traps, repairs, dome, shop...)
  // is paid from it and every kill / wave / stage pays into it.
  private get coins(): number {
    return this.save.bankCash;
  }
  private set coins(v: number) {
    const next = Math.max(0, Math.round(v));
    if (next === this.save.bankCash) return;
    this.save = { ...this.save, bankCash: next };
    this.walletDirty = true;
  }
  private walletDirty = false;
  private walletSaveTimer = 0;
  /** Normalises kill payouts so a whole stage pays about killBudget(stage) coins (see ECONOMY in config.ts). */
  private killScale = 1;
  private payCarry = 0;
  private waveCoinTotal = 0;
  private goldenCoinTotal = 0;
  private goldenWave = -1;
  private goldenSeen = false;
  private goldenCaught = false;
  private lastSwingAt = 0;
  private kills = 0;
  private killCoinTotal = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private sugarRushTimer = 0;
  private damageFlash = 0;

  private activeWeapon: WeaponId = 'swatter';
  private selectedTrapToBuild: TrapId | null = null;
  private selectedTrapEntityId: number | null = null;
  private hoveredPadIndex: number | null = null;
  private weaponCd = Object.fromEntries(WEAPON_ORDER.map((id) => [id, 0])) as Record<WeaponId, number>;
  private weaponCharge = Object.fromEntries(WEAPON_ORDER.map((id) => [id, 1])) as Record<WeaponId, number>;
  private firing = false;
  private wHits = 0;
  private emptyNoticeAt = 0;
  private scrapTimer = 0;
  private sprayFuel = 1;
  private domeCd = 0;
  private domeTimer = 0;

  // Temporary table-wide effects (Chrono Clock / Party Horn) and delayed actions
  private delayed: { t: number; fn: () => void }[] = [];
  private fx = { timeSlow: 0, fear: 0 };

  // Boss hazards
  private shots: BossShot[] = [];
  private webs: WebHazard[] = [];
  private clouds: CloudHazard[] = [];
  private wind: { t: number; max: number; dx: number; dz: number; color: string } | null = null;
  private deafT = 0;

  private pointerDown = false;
  private pointerIsTouch = false;
  private pointerWorld = new THREE.Vector3(0, 0, 0);
  private pointerOnTable = false;
  private holdSwatTimer = 0;

  private treats: TreatEntity[] = [];
  private pads: PadEntity[] = [];
  private traps: TrapEntity[] = [];
  private bugs: BugEntity[] = [];
  private particles: Particle[] = [];
  private splats: SplatDecal[] = [];
  private arcs: LightningArc[] = [];
  private rings: RingFx[] = [];
  private coinFxs: CoinFx[] = [];
  private callouts: FloatingCallout[] = [];

  private nextId = 1;
  private bannerId = 1;
  private banner: BannerNotice | null = null;
  private bannerTimer = 0;
  private lastCalloutAt = 0;
  private lastBiteCalloutAt = 0;
  private placedAnyTrapEver = false;
  // Guided tutorial support (driven from the React TutorialGuide overlay)
  private tutHold = false;
  private tutPads: number[] | null = null;
  private tutBugId: number | null = null;
  private swattedAnyBugEver = false;

  private camBasePos = new THREE.Vector3(0, 11.5, 11.2);
  private camTarget = new THREE.Vector3(0, 0.25, 0.45);
  private shakeAmp = 0;
  private hitstop = 0;
  private elapsed = 0;
  private timeLeft = 0;
  private timeTotal = 0;
  private timeWarn = 0;
  private decayFxTimer = 0;
  private hudAccum = 0;
  private rafId: number | null = null;
  private lastFrame = 0;
  private disposed = false;
  private width = 1280;
  private height = 720;

  constructor(container: HTMLElement, fxLayer: HTMLElement, initialSave: SaveData, cb: EngineCallbacks) {
    this.container = container;
    this.fxLayer = fxLayer;
    this.save = initialSave;
    this.cb = cb;

    this.placedAnyTrapEver = initialSave.unlockedLevel > 1;
    this.swattedAnyBugEver = initialSave.totalKills > 0;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);
    // GPU context can be taken away (mobile tab switch, memory pressure). Allow the browser to
    // restore it and keep the loop from rendering into a dead context in the meantime.
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostEvt);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredEvt);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 120);

    this.hemiLight = new THREE.HemisphereLight('#FFF9EC', '#C99768', 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFF3D1', 1.55);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 36;
    const d = 9.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#FFD6A5', 0.48);
    this.rimLight.position.set(-8, 6, -9);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);

    this.shadowTex = createShadowTexture();
    this.splatTex = createSplatTexture();
    this.padTex = createPadTexture();

    this.weaponProps = Object.fromEntries(WEAPON_ORDER.map((id) => [id, buildWeaponProp(id)])) as Record<
      WeaponId,
      THREE.Group
    >;
    for (const id of WEAPON_ORDER) {
      this.scene.add(this.weaponProps[id]);
    }

    this.cursorRingMat = new THREE.MeshBasicMaterial({
      color: '#FF4D6D',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.cursorRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 32), this.cursorRingMat);
    this.cursorRing.rotation.x = -Math.PI / 2;
    this.cursorRing.position.y = 0.05;
    this.cursorRing.visible = false;
    this.scene.add(this.cursorRing);

    this.rangeRingMat = new THREE.MeshBasicMaterial({
      color: '#22C55E',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rangeRing = new THREE.Mesh(new THREE.CircleGeometry(1, 40), this.rangeRingMat);
    this.rangeRing.rotation.x = -Math.PI / 2;
    this.rangeRing.position.y = 0.04;
    this.rangeRing.visible = false;
    this.scene.add(this.rangeRing);

    sound.setMuted(this.save.sfxMuted, this.save.musicMuted);

    this.handleResize();
    this.bindEvents();
    this.loadTitleScene();

    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public updateSave(save: SaveData) {
    // While a stage is running the engine owns the wallet (the React copy of the save can be a moment
    // behind), so a UI toggle such as "mute" must never overwrite the live coin count.
    this.save = this.phase === 'playing' ? { ...save, bankCash: this.save.bankCash } : save;
    sound.setMuted(save.sfxMuted, save.musicMuted);
    this.emitHud();
  }

  /** Writes the wallet (and the rest of the save) to storage and tells the UI. */
  private flushWallet = () => {
    this.walletSaveTimer = 0;
    if (!this.walletDirty) return;
    this.walletDirty = false;
    platformBridge.writeSave(this.save);
    this.cb.onSave(this.save);
  };

  public loadTitleScene() {
    this.phase = 'title';
    platformBridge.gameplayStop();
    sound.setBgmMode('calm');
    const previewIdx = Math.min(LEVELS.length - 1, Math.max(0, this.save.unlockedLevel - 1));
    // Showcase the iconic sunlit Sunny Kitchen on first visit, or current stage!
    const cfg = this.save.unlockedLevel === 1 ? LEVELS[0] : LEVELS[previewIdx];
    this.setupStage(cfg, true);
    this.flushWallet();
    // Spawn 3 playful ambient orbiting bugs
    const kinds: BugKind[] = ['mosquito', 'fly', 'mosquito'];
    kinds.forEach((k, i) => {
      const b = this.spawnBug(k, 0, -2, undefined, true);
      b.orbitAngle = (i / kinds.length) * Math.PI * 2;
      b.orbitRadius = 3.2 + (i % 2) * 1.1;
    });
    this.emitHud();
  }

  public startLevel(levelId: number) {
    sound.unlock();
    sound.playUi();
    const cfg = levelId === ENDLESS_LEVEL_ID ? createEndlessConfig() : LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.phase = 'playing';
    this.setupStage(cfg, false);
    this.waveIndex = 0;
    this.timeTotal = computeLevelTime(cfg);
    this.timeLeft = this.timeTotal;
    this.timeWarn = 0;
    this.decayFxTimer = 0;
    this.kills = 0;
    this.killCoinTotal = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.sugarRushTimer = 0;
    this.damageFlash = 0;
    this.domeCd = 0;
    this.domeTimer = 0;
    this.resetEffects();
    this.sprayFuel = 1;
    this.selectedTrapToBuild = null;
    this.selectedTrapEntityId = null;
    // One wallet: keep what the player owns, but never start a stage with less than the safety purse
    // (so a broke player can still plant a trap and never soft-locks).
    const purse = safetyPurse(cfg, this.save.empireLvls.richStart || 0);
    if (this.coins < purse) this.coins = purse;
    this.flushWallet();
    this.payCarry = 0;
    this.waveCoinTotal = 0;
    this.goldenCoinTotal = 0;
    this.goldenSeen = false;
    this.goldenCaught = false;
    this.killScale = cfg.endless
      ? 1
      : killBudget(cfg.id) / Math.max(1, cfg.waves.reduce((a, w) => a + waveRewardSum(w), 0));
    this.planGoldenWave(cfg);

    // Keep best/last unlocked weapon, defaulting to golden if unlocked, else swatter
    if (!this.save.unlockedTools.includes(this.activeWeapon)) {
      this.activeWeapon = 'swatter';
    }
    for (const id of WEAPON_ORDER) {
      this.weaponCd[id] = 0;
      this.weaponCharge[id] = this.weaponMax(id);
    }
    this.scrapTimer = 0;

    // Start short tactical prep before Wave 1 so players can plant a trap or slam FIGHT!
    this.inPrep = true;
    this.prepTimer = cfg.id === 1 ? 7.0 : 8.5;
    this.showBanner(cfg.endless ? 'ENDLESS FRENZY!' : `LEVEL ${cfg.id}`, cfg.name.toUpperCase(), 'wave');
    sound.setBgmMode('play');
    platformBridge.gameplayStart();
    platformBridge.levelStarted(cfg.id);
    this.emitHud();
  }

  /** Tutorial controls: freeze the between-wave timer and/or restrict which pads accept a trap. */
  public setTutorial(opts: { hold?: boolean; pads?: number[] | null }) {
    if (opts.hold !== undefined) this.tutHold = opts.hold;
    if (opts.pads !== undefined) this.tutPads = opts.pads;
    if (!this.tutHold) this.tutBugId = null;
  }

  /** Live screen-space positions the tutorial hand points at (called every frame by the overlay). */
  public getTutorialInfo(): TutorialInfo {
    let bug: { x: number; y: number } | null = null;
    if (this.phase === 'playing' && !this.inPrep) {
      let cur = this.bugs.find((b) => b.id === this.tutBugId && b.hp > 0) ?? null;
      if (cur) {
        const [, sy0] = this.projectToScreen(cur.x, cur.y, cur.z);
        if (sy0 < 70) cur = null; // still far above the table: pick a closer one
      }
      if (!cur) {
        let bestZ = -Infinity;
        for (const b of this.bugs) {
          if (b.hp <= 0 || b.ambient || b.kind === 'golden') continue;
          const [, sy] = this.projectToScreen(b.x, b.y, b.z);
          if (sy < 90 || sy > this.height - 140) continue;
          if (b.z > bestZ) {
            bestZ = b.z;
            cur = b;
          }
        }
      }
      this.tutBugId = cur ? cur.id : null;
      if (cur) {
        const [sx, sy] = this.projectToScreen(cur.x, cur.y + 0.25, cur.z);
        bug = { x: sx, y: sy };
      }
    }
    const pads = this.pads.map((p) => {
      const [sx, sy] = this.projectToScreen(p.x, 0.05, p.z);
      return { index: p.index, x: sx, y: sy, taken: p.trapId !== null };
    });
    return { kills: this.kills, bug, pads, coins: this.coins };
  }

  public triggerNextWaveEarly() {
    if (this.phase !== 'playing' || !this.inPrep) return;
    sound.unlock();
    const bonus = this.getEarlyBonus();
    if (bonus > 0 && this.waveIndex > 0) {
      this.coins += bonus;
      this.waveCoinTotal += bonus;
      this.spawnCallout(`+${bonus} RUSH!`, 0, 1.8, -1.2, '#FACC15', 1.15);
      sound.playCoin();
    } else {
      sound.playUi();
    }
    this.beginCurrentWave();
  }

  public setPaused(paused: boolean) {
    if (paused && this.phase === 'playing') {
      this.phase = 'paused';
      this.pointerDown = false;
      this.flushWallet();
      platformBridge.gameplayStop();
      platformBridge.levelPaused(this.level.id, true);
      this.emitHud();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.lastFrame = performance.now();
      platformBridge.gameplayStart();
      platformBridge.levelPaused(this.level.id, false);
      this.emitHud();
    }
  }

  public selectWeapon(id: WeaponId) {
    if (!this.save.unlockedTools.includes(id)) return;
    sound.unlock();
    sound.playUi();
    this.activeWeapon = id;
    this.selectedTrapToBuild = null;
    this.selectedTrapEntityId = null;
    this.rangeRing.visible = false;
    this.emitHud();
  }

  public selectTrapToBuild(id: TrapId | null) {
    if (id && !this.save.unlockedTools.includes(id)) return;
    sound.unlock();
    sound.playUi();
    if (this.selectedTrapToBuild === id) {
      this.selectedTrapToBuild = null;
    } else {
      this.selectedTrapToBuild = id;
    }
    this.selectedTrapEntityId = null;
    this.rangeRing.visible = false;
    this.emitHud();
  }

  public clearSelection() {
    this.selectedTrapEntityId = null;
    this.selectedTrapToBuild = null;
    this.rangeRing.visible = false;
    this.emitHud();
  }

  public upgradeSelectedTrap() {
    if (this.selectedTrapEntityId === null) return;
    const trap = this.traps.find((t) => t.id === this.selectedTrapEntityId);
    if (!trap || trap.tier >= 3) return;
    const def = TRAPS[trap.kind];
    const cost = def.upgradeCostsInMatch[trap.tier - 1];
    if (this.coins < cost) return;

    this.coins -= cost;
    trap.totalSpent += cost;
    trap.tier += 1;
    this.worldGroup.remove(trap.visual.root);
    this.disposeObject(trap.visual.root);
    trap.visual = buildTrapVisual(trap.kind, trap.tier);
    trap.visual.root.position.set(trap.x, 0, trap.z);
    this.worldGroup.add(trap.visual.root);
    trap.popScale = 1.38;

    // Upgrading rebuilds the trap: fresh durability and a bigger gauge
    trap.maxDur = this.trapMaxDur(trap.kind, trap.tier);
    trap.dur = trap.maxDur;
    this.attachDurBar(trap);

    sound.playUpgrade();
    this.spawnBurst(trap.x, 0.7, trap.z, '#FACC15', 12, 3.5);
    this.spawnRing(trap.x, trap.z, '#FACC15', 0.4, 1.8, 0.35);
    this.spawnCallout(`TIER ${trap.tier}!`, trap.x, 1.4, trap.z, '#FACC15', 1.15);
    this.emitHud();
  }

  public sellSelectedTrap() {
    if (this.selectedTrapEntityId === null) return;
    const idx = this.traps.findIndex((t) => t.id === this.selectedTrapEntityId);
    if (idx === -1) return;
    const trap = this.traps[idx];
    const refund = this.trapSellValue(trap);
    this.coins += refund;
    const pad = this.pads[trap.padIndex];
    if (pad) {
      pad.trapId = null;
      pad.mesh.visible = true;
    }
    this.worldGroup.remove(trap.visual.root);
    this.disposeObject(trap.visual.root);
    this.traps.splice(idx, 1);
    this.selectedTrapEntityId = null;
    this.rangeRing.visible = false;
    sound.playCoin();
    this.spawnBurst(trap.x, 0.5, trap.z, '#FFF3C4', 8, 2.5);
    this.spawnCallout(`+${refund}`, trap.x, 1.1, trap.z, '#4ADE80', 1.05);
    this.emitHud();
  }

  public activateDome() {
    if (this.phase !== 'playing') return;
    if (!this.save.unlockedTools.includes('dome')) return;
    if (this.domeCd > 0 || this.domeTimer > 0) return;
    if (this.coins < DOME_GADGET.cost) return;

    this.coins -= DOME_GADGET.cost;
    const lvl = this.save.domeLvl || 1;
    this.domeTimer = DOME_GADGET.duration + (lvl - 1) * 1.1;
    this.domeCd = Math.max(10, DOME_GADGET.cooldown - (lvl - 1) * 1.2);
    const healPct = DOME_GADGET.healPct + (lvl - 1) * 0.04;

    for (const tr of this.treats) {
      if (tr.hp <= 0) continue;
      tr.hp = Math.min(tr.maxHp, tr.hp + tr.maxHp * healPct);
      tr.cheerTimer = 1.2;
      tr.squash = 0.28;
      tr.visual.dome.visible = true;
      tr.visual.dome.position.y = 2.2;
      this.spawnRing(tr.x, tr.z, '#38BDF8', 0.6, 3.6, 0.45);
      // Shove nearby bugs away!
      for (const b of this.bugs) {
        const dx = b.x - tr.x;
        const dz = b.z - tr.z;
        const dist = Math.hypot(dx, dz) || 0.01;
        if (dist < 3.8) {
          const push = (b.isBoss ? 2.6 : 7.5) * (1 - dist / 4.2);
          b.vx += (dx / dist) * push;
          b.vz += (dz / dist) * push;
          b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.4 : 1.0);
        }
      }
    }
    this.shakeAmp = Math.max(this.shakeAmp, 0.22);
    sound.playDome();
    this.spawnCallout('SHIELDED!', 0, 2.2, 1.2, '#38BDF8', 1.3);
    this.emitHud();
  }

  // ---------------- GEAR WEAR, EFFECTS & NEW TRAP BRAINS ----------------
  private foes(): BugEntity[] {
    return this.bugs.filter((b) => b.hp > 0 && b.kind !== 'golden' && !b.ambient);
  }

  private bugsNear(x: number, z: number, r: number): BugEntity[] {
    return this.bugs.filter(
      (b) => b.hp > 0 && b.kind !== 'golden' && !b.ambient && Math.hypot(b.x - x, b.z - z) <= r + b.radius * 0.4
    );
  }

  private isLure(kind: TrapId): boolean {
    return kind === 'decoy' || kind === 'poisoncake';
  }

  /** Timers for temporary effects, poison/burn ticks and the emergency scrap swatter. */
  private updateEffects(dt: number) {
    const fx = this.fx;
    (Object.keys(fx) as (keyof typeof fx)[]).forEach((key) => {
      if (fx[key] > 0) fx[key] = Math.max(0, fx[key] - dt);
    });

    for (let i = this.delayed.length - 1; i >= 0; i--) {
      const d = this.delayed[i];
      d.t -= dt;
      if (d.t <= 0) {
        this.delayed.splice(i, 1);
        d.fn();
      }
    }

    // Poison / burn damage-over-time
    for (const b of [...this.bugs]) {
      if (b.hp <= 0 || !b.poisonT || b.poisonT <= 0) continue;
      b.poisonT -= dt;
      this.damageBug(b, (b.poisonDps || 4) * dt, true, 'trap', b.x, b.z, 0);
      if (b.hp > 0 && Math.random() < dt * 6) {
        this.spawnParticle(b.x, 0.5 + b.y * 0.5, b.z, 0, 0.7, 0, 0, 0.5, 0.18, 0.4, b.poisonFire ? '#FB923C' : '#A3E635', true);
      }
      // Contagious poison (Poison Cake): sick bugs infect their neighbours
      if (b.hp > 0 && b.poisonSpread && Math.random() < dt * 2.2) {
        for (const o of this.bugsNear(b.x, b.z, 1.3)) {
          if (o === b || (o.poisonT || 0) > 0.5) continue;
          o.poisonT = Math.max(o.poisonT || 0, Math.min(4, b.poisonT || 0));
          o.poisonDps = Math.max(o.poisonDps || 0, (b.poisonDps || 4) * 0.7);
          o.poisonFire = false;
          o.poisonSpread = true;
          this.spawnBurst(o.x, 0.6, o.z, '#A3E635', 4, 1.6);
          break;
        }
      }
    }

    // Emergency "scrap swatter": if every weapon is spent AND the player is broke, never soft-lock.
    const allSpent = WEAPON_ORDER.filter((id) => this.save.unlockedTools.includes(id)).every(
      (id) => this.weaponCharge[id] <= 0.01
    );
    if (allSpent && this.coins < 25 && this.traps.length === 0) {
      this.scrapTimer += dt;
      if (this.scrapTimer > 4) {
        this.scrapTimer = 0;
        this.weaponCharge.swatter = 6;
        this.spawnCallout('SCRAP SWATTER +6', 0, 1.8, 1.2, '#FACC15', 1.1, true);
        if (this.activeWeapon !== 'swatter') this.activeWeapon = 'swatter';
      }
    } else {
      this.scrapTimer = 0;
    }
  }

  // ----- Weapon charge -----
  private weaponMax(id: WeaponId): number {
    const lvl = this.save.weaponLvls[id] || 1;
    return Math.round(WEAPONS[id].durability * (1 + (lvl - 1) * 0.12));
  }

  private weaponRefillCost(id: WeaponId): number {
    if (UNLIMITED_WEAPONS) return 0;
    const max = this.weaponMax(id);
    const missing = max - this.weaponCharge[id];
    if (missing < 0.5) return 0;
    return Math.max(8, Math.ceil((WEAPONS[id].refillCost * missing) / max));
  }

  public refillWeapon(id: WeaponId) {
    if (this.phase !== 'playing' || !this.save.unlockedTools.includes(id)) return;
    const cost = this.weaponRefillCost(id);
    if (cost <= 0) return;
    if (this.coins < cost) {
      this.spawnCallout('NEED COINS!', 0, 1.6, 1.4, '#EF4444', 1, true);
      return;
    }
    this.coins -= cost;
    this.weaponCharge[id] = this.weaponMax(id);
    sound.playUpgrade();
    this.spawnCallout(`${WEAPONS[id].shortName.toUpperCase()} REFILLED!`, 0, 1.7, 1.3, WEAPONS[id].color, 1.1, true);
    this.emitHud();
  }

  private wearWeapon(id: WeaponId, amount: number) {
    // Weapons are UNLIMITED: they never lose charge, never run empty and never need a refill.
    if (amount <= 0 || UNLIMITED_WEAPONS) {
      this.weaponCharge[id] = this.weaponMax(id);
      return;
    }
    this.weaponCharge[id] = Math.max(0, this.weaponCharge[id] - amount);
    if (this.weaponCharge[id] <= 0) {
      this.spawnCallout(`${WEAPONS[id].name.toUpperCase()} EMPTY!`, 0, 1.9, 1.1, '#EF4444', 1.25, true);
      sound.playEmpty();
      if (this.activeWeapon === id) {
        const next = WEAPON_ORDER.find((w) => this.save.unlockedTools.includes(w) && this.weaponCharge[w] > 0.01);
        if (next) this.activeWeapon = next;
      }
    }
  }

  private notifyEmpty(id: WeaponId) {
    const now = performance.now();
    if (now - this.emptyNoticeAt < 900) return;
    this.emptyNoticeAt = now;
    const cost = this.weaponRefillCost(id);
    this.spawnCallout(`EMPTY! REFILL ${cost}c`, this.pointerWorld.x, 1.2, this.pointerWorld.z, '#EF4444', 1.0, true);
    sound.playEmpty();
  }

  // ----- Trap durability -----
  private trapMaxDur(kind: TrapId, tier: number): number {
    const def = TRAPS[kind];
    const lvl = this.save.trapLvls[kind] || 1;
    if (this.isLure(kind)) return this.getDecoyMaxHp(tier, kind);
    if (kind === 'mine') return def.durability + (tier - 1) + (lvl >= 3 ? 1 : 0);
    return Math.round(def.durability * (1 + (tier - 1) * 0.25) * (1 + (lvl - 1) * 0.06));
  }

  /** Selling pays 75% of what you invested, scaled by the trap's condition (a worn-out trap is worth little). */
  private trapSellValue(tr: TrapEntity): number {
    const f = Math.max(0, Math.min(1, tr.dur / tr.maxDur));
    return Math.round(tr.totalSpent * 0.75 * (0.3 + 0.7 * f));
  }

  private trapRepairCost(tr: TrapEntity): number {
    const missing = 1 - tr.dur / tr.maxDur;
    if (missing < 0.04) return 0;
    return Math.max(4, Math.round(TRAPS[tr.kind].cost * 0.55 * missing));
  }

  public repairSelectedTrap() {
    if (this.selectedTrapEntityId === null) return;
    const tr = this.traps.find((t) => t.id === this.selectedTrapEntityId);
    if (!tr) return;
    const cost = this.trapRepairCost(tr);
    if (cost <= 0 || this.coins < cost) return;
    this.coins -= cost;
    tr.dur = tr.maxDur;
    tr.warned = false;
    tr.popScale = 1.25;
    sound.playUpgrade();
    this.spawnBurst(tr.x, 0.7, tr.z, '#4ADE80', 10, 2.6);
    this.spawnCallout('REPAIRED!', tr.x, 1.5, tr.z, '#4ADE80', 1.1);
    this.emitHud();
  }

  /** Total coins needed to bring every damaged (non-lure-eaten) trap back to full durability. */
  private repairAllCost(): { cost: number; count: number } {
    let cost = 0;
    let count = 0;
    for (const tr of this.traps) {
      const c = this.trapRepairCost(tr);
      if (c > 0) {
        cost += c;
        count++;
      }
    }
    return { cost, count };
  }

  public repairAllTraps() {
    if (this.phase !== 'playing') return;
    const { cost, count } = this.repairAllCost();
    if (count === 0) return;
    if (this.coins < cost) {
      this.spawnCallout('NEED COINS!', 0, 1.6, 1.4, '#EF4444', 1, true);
      return;
    }
    this.coins -= cost;
    for (const tr of this.traps) {
      if (this.trapRepairCost(tr) <= 0) continue;
      tr.dur = tr.maxDur;
      tr.warned = false;
      tr.popScale = 1.25;
      this.spawnBurst(tr.x, 0.7, tr.z, '#4ADE80', 8, 2.4);
    }
    sound.playUpgrade();
    this.spawnCallout(`ALL TRAPS REPAIRED! -${cost}c`, 0, 1.8, 1.2, '#4ADE80', 1.2, true);
    this.emitHud();
  }

  /** Pulses the gauge and shouts a warning when a trap is about to fall apart. */
  private checkTrapWarning(tr: TrapEntity) {
    const f = tr.dur / tr.maxDur;
    if (f > 0.25) {
      tr.warned = false;
      if (tr.barGroup) tr.barGroup.scale.setScalar(1);
      return;
    }
    if (tr.barGroup) {
      const p = 1.15 + Math.sin(this.elapsed * 14) * 0.22;
      tr.barGroup.scale.setScalar(p);
    }
    if (!tr.warned && tr.kind !== 'mine') {
      tr.warned = true;
      this.spawnCallout(this.isLure(tr.kind) ? 'ALMOST GONE!' : 'NEEDS REPAIR!', tr.x, 1.9, tr.z, '#F87171', 1.05, true);
      sound.playEmpty();
    } else if (!tr.warned) {
      tr.warned = true;
      this.spawnCallout('LAST BLAST!', tr.x, 1.9, tr.z, '#F87171', 1.05, true);
    }
  }

  private attachDurBar(tr: TrapEntity) {
    // Floating gauge above the trap. Every layer is transparent + depth-test free and uses an
    // increasing renderOrder, so the coloured fill is ALWAYS painted on top of the dark frame
    // (before, the opaque fill was painted first and the translucent frame covered it = "black bar").
    const w = 1.0 + (tr.tier - 1) * 0.12;
    const mk = (color: string, opacity: number, order: number, bw: number, bh: number, z: number) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mat);
      m.renderOrder = order;
      m.position.z = z;
      return m;
    };
    const g = new THREE.Group();
    const frame = mk('#FFF7E6', 0.95, 30, w + 0.14, 0.26, 0);
    const bg = mk('#2B1810', 1, 31, w + 0.06, 0.19, 0.004);
    const fill = mk('#4ADE80', 1, 32, w, 0.13, 0.008);
    // Pre-multiplied gauge: pivot at the left edge so scaling only needs scale.x
    fill.geometry.translate(w / 2, 0, 0);
    fill.position.x = -w / 2;
    g.add(frame, bg, fill);
    g.position.set(0, 2.05 + (tr.tier - 1) * 0.12, 0.2);
    g.rotation.x = -0.75;
    g.userData.w = w;
    tr.visual.root.add(g);
    tr.barGroup = g;
    tr.barFill = fill;
    tr.barLast = -1;
    this.updateDurBar(tr);
  }

  private updateDurBar(tr: TrapEntity) {
    if (!tr.barFill) return;
    const f = Math.max(0.001, Math.min(1, tr.dur / tr.maxDur));
    // Cheap: only touch the GPU-side material when the gauge actually moved
    if (tr.barLast !== undefined && Math.abs(f - tr.barLast) < 0.004) return;
    tr.barLast = f;
    tr.barFill.scale.x = f;
    (tr.barFill.material as THREE.MeshBasicMaterial).color.set(f > 0.55 ? '#4ADE80' : f > 0.25 ? '#FACC15' : '#EF4444');
  }

  private wearTrap(tr: TrapEntity, amount: number) {
    tr.dur -= amount;
  }

  /** Removes a trap (worn out / eaten / spent) and frees its pad. */
  private breakTrap(tr: TrapEntity, text: string, color: string) {
    const idx = this.traps.indexOf(tr);
    if (idx === -1) return;
    const pad = this.pads[tr.padIndex];
    if (pad) {
      pad.trapId = null;
      pad.mesh.visible = true;
    }
    this.worldGroup.remove(tr.visual.root);
    this.disposeObject(tr.visual.root);
    this.traps.splice(idx, 1);
    if (this.selectedTrapEntityId === tr.id) {
      this.selectedTrapEntityId = null;
      this.rangeRing.visible = false;
    }
    this.spawnBurst(tr.x, 0.6, tr.z, color, 14, 3.4);
    this.spawnRing(tr.x, tr.z, color, 0.4, 1.7, 0.4);
    this.spawnCallout(text, tr.x, 1.5, tr.z, color, 1.15, true);
    sound.playTrapBreak();
    this.emitHud();
  }

  /** A lure trap (Honey Decoy / Poison Cake) has been eaten completely. */
  private lureFinished(tr: TrapEntity) {
    if (tr.kind === 'decoy') {
      const blastR = 2.8 + tr.tier * 0.35;
      const blastDmg = 75 * (1 + (tr.tier - 1) * 0.5);
      this.spawnRing(tr.x, tr.z, '#F472B6', 0.4, blastR, 0.38);
      this.spawnBurst(tr.x, 0.7, tr.z, '#F472B6', 18, 4.8);
      for (const o of [...this.bugs]) {
        if (o.hp <= 0) continue;
        if (Math.hypot(o.x - tr.x, o.z - tr.z) <= blastR) {
          o.slowTimer = Math.max(o.slowTimer, 2.8);
          o.slowFactor = Math.min(o.slowFactor, 0.35);
          this.damageBug(o, blastDmg, true, 'trap', tr.x, tr.z, 3.5);
        }
      }
      this.breakTrap(tr, 'JAM BOOM!', '#F472B6');
    } else {
      const R = 3.0 + tr.tier * 0.3;
      this.spawnRing(tr.x, tr.z, '#84CC16', 0.4, R, 0.5);
      for (const o of this.bugsNear(tr.x, tr.z, R)) {
        o.poisonT = Math.max(o.poisonT || 0, 6);
        o.poisonFire = false;
        o.poisonDps = Math.max(o.poisonDps || 0, 12 * (1 + (tr.tier - 1) * 0.5));
        o.slowTimer = Math.max(o.slowTimer, 3);
        o.slowFactor = Math.min(o.slowFactor, 0.55);
      }
      this.breakTrap(tr, 'POISON POP!', '#84CC16');
    }
  }

  /** Behaviour of the 10 brand-new traps (stages 12-30). */
  private updateNewTrap(tr: TrapEntity, dt: number, range: number, tierMult: number, metaMult: number) {
    const def = TRAPS[tr.kind];
    const dps = def.basePower * tierMult * metaMult;
    const v = tr.visual;
    switch (tr.kind) {
      case 'poisoncake': {
        if (v.decoyBody) {
          const w = 1 + Math.sin(this.elapsed * 5 + tr.id) * 0.05;
          const f = 0.62 + 0.38 * (tr.dur / tr.maxDur);
          v.decoyBody.scale.set(w * f, (2 - w) * f, w * f);
        }
        // Poison fumes weaken everything nibbling nearby
        for (const b of this.bugsNear(tr.x, tr.z, 1.7)) {
          b.poisonT = Math.max(b.poisonT || 0, 1.2);
          b.poisonFire = false;
          b.poisonDps = Math.max(b.poisonDps || 0, 5 * tierMult * metaMult);
          b.poisonSpread = true;
        }
        if (tr.auxTimer > 0.6) {
          tr.auxTimer = 0;
          this.spawnParticle(tr.x + (Math.random() - 0.5) * 0.5, 1.0, tr.z + (Math.random() - 0.5) * 0.5, 0, 0.8, 0, 0, 0.9, 0.2, 0.6, '#BEF264', true);
        }
        break;
      }
      case 'tesla': {
        if (v.glow) {
          const s = 0.9 + Math.sin(this.elapsed * 12 + tr.id) * 0.14;
          v.glow.scale.setScalar(s);
        }
        if (v.spinner) v.spinner.rotation.y += dt * 2;
        if (tr.cooldown <= 0) {
          const first = this.bugsNear(tr.x, tr.z, range).sort(
            (a, b) => Math.hypot(a.x - tr.x, a.z - tr.z) - Math.hypot(b.x - tr.x, b.z - tr.z)
          )[0];
          if (first) {
            tr.cooldown = Math.max(0.42, 0.85 - (tr.tier - 1) * 0.14);
            sound.playZap(true);
            const chain = 2 + tr.tier;
            const hit = new Set<number>();
            let cur: BugEntity | null = first;
            let prev = new THREE.Vector3(tr.x, 1.55, tr.z);
            let dmg = dps;
            for (let i = 0; i < chain && cur; i++) {
              hit.add(cur.id);
              const cp = new THREE.Vector3(cur.x, cur.y + 0.35, cur.z);
              this.spawnLightning(prev, cp, i % 2 ? '#E879F9' : '#67E8F9');
              cur.stunTimer = Math.max(cur.stunTimer, cur.isBoss ? 0.1 : 0.4);
              this.damageBug(cur, dmg, true, 'zap', tr.x, tr.z, 0.5);
              this.wearTrap(tr, 3.2);
              dmg *= 0.85;
              prev = cp;
              let next: BugEntity | null = null;
              let nd = 2.8;
              for (const c of this.bugs) {
                if (c.hp <= 0 || hit.has(c.id) || c.kind === 'golden') continue;
                const d = Math.hypot(c.x - cp.x, c.z - cp.z);
                if (d < nd) {
                  nd = d;
                  next = c;
                }
              }
              cur = next;
            }
          }
        }
        break;
      }
      case 'syrup': {
        if (v.spinner) v.spinner.rotation.y += dt * 0.15;
        let n = 0;
        for (const b of this.bugsNear(tr.x, tr.z, range)) {
          if (b.flying) continue; // a puddle of syrup only catches walkers
          n++;
          b.slowTimer = Math.max(b.slowTimer, 0.4);
          b.slowFactor = Math.min(b.slowFactor, b.isBoss ? 0.5 : 0.2);
          b.glueTimer = Math.max(b.glueTimer, 0.4);
          b.vulnTimer = Math.max(b.vulnTimer ?? 0, 1.4); // syrup-soaked: +50% damage from everything
          this.damageBug(b, dps * dt, false, 'trap', tr.x, tr.z, 0);
          this.wearTrap(tr, 3.2 * dt);
        }
        if (n > 0 && tr.auxTimer > 0.5) {
          tr.auxTimer = 0;
          this.spawnBurst(tr.x + (Math.random() - 0.5) * range, 0.15, tr.z + (Math.random() - 0.5) * range, '#FBBF24', 2, 1.0);
        }
        break;
      }
      case 'flame': {
        if (v.glow) {
          const s = 0.85 + Math.sin(this.elapsed * 17 + tr.id) * 0.16;
          v.glow.scale.set(s, 0.9 + Math.sin(this.elapsed * 23) * 0.2, s);
        }
        if (Math.random() < dt * 16) {
          const a = Math.random() * Math.PI * 2;
          const rr = Math.sqrt(Math.random()) * range;
          this.spawnParticle(tr.x + Math.cos(a) * rr, 0.1, tr.z + Math.sin(a) * rr, 0, 1.7, 0, 0, 0.55, 0.3, 0.05, Math.random() < 0.5 ? '#FB923C' : '#FDE047', true);
        }
        for (const b of this.bugsNear(tr.x, tr.z, range)) {
          b.poisonT = Math.max(b.poisonT || 0, 1.4);
          b.poisonFire = true;
          b.poisonDps = Math.max(b.poisonDps || 0, dps * 0.3);
          this.damageBug(b, dps * dt, true, 'trap', tr.x, tr.z, 0);
          this.wearTrap(tr, 4 * dt);
        }
        // FLARE: a huge fire eruption every few seconds
        if (tr.cooldown <= 0) {
          const victims = this.bugsNear(tr.x, tr.z, range * 1.15);
          if (victims.length > 0) {
            tr.cooldown = Math.max(1.6, 3.4 - (tr.tier - 1) * 0.5);
            this.spawnRing(tr.x, tr.z, '#F97316', 0.3, range * 1.3, 0.4);
            this.spawnRing(tr.x, tr.z, '#FDE047', 0.2, range * 0.9, 0.3);
            this.spawnBurst(tr.x, 0.8, tr.z, '#FDBA74', 20, 5.2);
            this.spawnCallout('FLARE!', tr.x, 1.7, tr.z, '#FDBA74', 1.2, true);
            sound.playFire();
            for (const b of victims) {
              b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.15 : 0.5);
              this.damageBug(b, dps * 2.4, true, 'trap', tr.x, tr.z, 2.6);
            }
            this.wearTrap(tr, 4);
          }
        }
        break;
      }
      case 'toxic': {
        if (v.spinner) v.spinner.rotation.y += dt * 0.5;
        if (Math.random() < dt * 9) {
          const a = Math.random() * Math.PI * 2;
          const rr = Math.sqrt(Math.random()) * range;
          this.spawnParticle(tr.x + Math.cos(a) * rr, 0.25, tr.z + Math.sin(a) * rr, 0, 0.5, 0, 0, 0.9, 0.35, 0.8, '#A3E635', true);
        }
        if (tr.auxTimer > 0.9) {
          tr.auxTimer = 0;
          this.spawnRing(tr.x, tr.z, '#A3E635', 0.4, range, 0.9);
        }
        for (const b of this.bugsNear(tr.x, tr.z, range)) {
          b.armorShredTimer = Math.max(b.armorShredTimer, 0.9);
          b.slowTimer = Math.max(b.slowTimer, 0.4);
          b.slowFactor = Math.min(b.slowFactor, 0.75);
          b.poisonT = Math.max(b.poisonT || 0, 3);
          b.poisonFire = false;
          b.poisonDps = Math.max(b.poisonDps || 0, dps * 0.6);
          // Boss killer: eats a % of the victim's max HP every second
          const pct = (b.isBoss ? 0.007 : 0.014) * tierMult;
          this.damageBug(b, dps * dt + b.maxHp * pct * dt, true, 'trap', tr.x, tr.z, 0);
          this.wearTrap(tr, 3.2 * dt);
        }
        break;
      }
      case 'vortex': {
        if (v.spinner) v.spinner.rotation.y -= dt * 7;
        for (const b of this.bugsNear(tr.x, tr.z, range)) {
          const dx = tr.x - b.x;
          const dz = tr.z - b.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.05) continue;
          const pull = (b.isBoss ? 1.1 : 4.4 + tr.tier * 0.9) * (1.15 - d / (range * 1.3));
          b.x += (dx / d) * pull * dt + (-dz / d) * pull * 0.5 * dt;
          b.z += (dz / d) * pull * dt + (dx / d) * pull * 0.5 * dt;
          b.slowTimer = Math.max(b.slowTimer, 0.3);
          b.slowFactor = Math.min(b.slowFactor, 0.6);
          if (d < 1.0 && !b.isBoss) b.stunTimer = Math.max(b.stunTimer, 0.3);
          this.damageBug(b, dps * dt, false, 'trap', tr.x, tr.z, 0);
          this.wearTrap(tr, 2.8 * dt);
        }
        if (tr.auxTimer > 0.5) {
          tr.auxTimer = 0;
          this.spawnRing(tr.x, tr.z, '#C084FC', range * 0.9, 0.4, 0.5);
        }
        // SUPERNOVA: once the pile is dense enough the vortex collapses in a huge blast
        if (tr.cooldown <= 0) {
          const pile = this.bugsNear(tr.x, tr.z, range);
          if (pile.length >= 2 || pile.some((p) => p.isBoss)) {
            tr.cooldown = Math.max(2.4, 5.0 - (tr.tier - 1) * 0.7);
            this.spawnRing(tr.x, tr.z, '#E879F9', 0.3, range * 1.3, 0.5);
            this.spawnRing(tr.x, tr.z, '#FFFFFF', 0.2, range * 0.8, 0.35);
            this.spawnBurst(tr.x, 0.8, tr.z, '#E9D5FF', 24, 6);
            this.spawnCallout('SUPERNOVA!', tr.x, 1.8, tr.z, '#E9D5FF', 1.3, true);
            this.shakeAmp = Math.max(this.shakeAmp, 0.28);
            sound.playSupernova();
            for (const b of pile) {
              b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.3 : 0.9);
              this.damageBug(b, dps * 4.2, true, 'trap', tr.x, tr.z, 3.2);
            }
            this.wearTrap(tr, 6);
          }
        }
        break;
      }
      case 'mine': {
        if (v.glow) {
          const on = Math.sin(this.elapsed * 6 + tr.id) > 0;
          v.glow.visible = on;
        }
        if (tr.cooldown <= 0) {
          const trigger = range * (1 + (tr.tier - 1) * 0.1);
          const stepped = this.bugsNear(tr.x, tr.z, trigger).filter((b) => !b.flying); // flyers never step on a mine
          if (stepped.length > 0) {
            tr.cooldown = 1.1;
            const R = 2.6 + tr.tier * 0.3;
            this.spawnRing(tr.x, tr.z, '#F43F5E', 0.3, R * 1.1, 0.4);
            this.spawnRing(tr.x, tr.z, '#FDE047', 0.2, R * 0.75, 0.3);
            this.spawnBurst(tr.x, 0.5, tr.z, '#FDA4AF', 22, 6);
            this.spawnCallout('KABOOM!', tr.x, 1.4, tr.z, '#FDE047', 1.3, true);
            this.shakeAmp = Math.max(this.shakeAmp, 0.3);
            sound.playExplosion();
            for (const b of this.bugsNear(tr.x, tr.z, R)) {
              b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.3 : 0.8);
              this.damageBug(b, dps, true, 'trap', tr.x, tr.z, 5.5);
            }
            this.wearTrap(tr, 1);
            tr.popScale = 1.3;
          }
        }
        break;
      }
      case 'fountain': {
        if (v.spinner) v.spinner.rotation.y += dt * 3;
        let healing = 0;
        const rate = (def.basePower * (1 + (tr.tier - 1) * 0.45) * metaMult) / 100;
        for (const t of this.treats) {
          if (t.hp <= 0 || t.hp >= t.maxHp) continue;
          if (Math.hypot(t.x - tr.x, t.z - tr.z) > range) continue;
          t.hp = Math.min(t.maxHp, t.hp + t.maxHp * rate * dt);
          healing++;
          if (Math.random() < dt * 4) this.spawnBurst(t.x + (Math.random() - 0.5), 1.0, t.z + (Math.random() - 0.5), '#6EE7B7', 1, 1.2);
        }
        if (healing > 0) {
          this.wearTrap(tr, (3 + healing * 1.3) * dt);
          if (tr.auxTimer > 0.8) {
            tr.auxTimer = 0;
            this.spawnRing(tr.x, tr.z, '#34D399', 0.4, range, 0.8);
          }
        }
        break;
      }
      case 'turret': {
        let target: BugEntity | null = null;
        let best = -1;
        for (const b of this.bugsNear(tr.x, tr.z, range)) {
          if (b.maxHp > best) {
            best = b.maxHp;
            target = b;
          }
        }
        if (target) {
          const desired = Math.atan2(target.x - tr.x, target.z - tr.z);
          let diff = desired - tr.aimAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          tr.aimAngle += diff * Math.min(1, dt * 9);
          v.head.rotation.y = tr.aimAngle;
          if (tr.cooldown <= 0 && Math.abs(diff) < 0.35) {
            tr.cooldown = Math.max(0.55, 1.0 - (tr.tier - 1) * 0.17);
            const muzzle = new THREE.Vector3(tr.x + Math.sin(tr.aimAngle) * 1.0, 0.85, tr.z + Math.cos(tr.aimAngle) * 1.0);
            const end = new THREE.Vector3(target.x, target.y + 0.3, target.z);
            this.spawnLightning(muzzle, end, '#FB7185');
            this.spawnLightning(muzzle, end, '#FFFFFF');
            sound.playTurret();
            this.damageBug(target, dps, true, 'zap', tr.x, tr.z, 0.8);
            this.wearTrap(tr, 3.6);
          }
        }
        break;
      }
      case 'phoenix': {
        if (v.glow) {
          const s = 0.85 + Math.sin(this.elapsed * 13 + tr.id) * 0.15;
          v.glow.scale.set(s, 0.9 + Math.sin(this.elapsed * 19) * 0.18, s);
        }
        if (Math.random() < dt * 7) {
          this.spawnParticle(tr.x + (Math.random() - 0.5) * 0.4, 1.3, tr.z + (Math.random() - 0.5) * 0.4, 0, 1.4, 0, 0, 0.7, 0.22, 0.04, '#FDBA74', true);
        }
        for (const b of this.bugsNear(tr.x, tr.z, range)) {
          b.poisonT = Math.max(b.poisonT || 0, 1.2);
          b.poisonFire = true;
          b.poisonDps = Math.max(b.poisonDps || 0, dps * 0.35);
          this.damageBug(b, dps * dt, true, 'trap', tr.x, tr.z, 0);
          this.wearTrap(tr, 2.2 * dt);
        }
        // Rebirth: a devoured cake rises again, at the price of a big chunk of wax
        const cost = tr.maxDur * 0.35;
        if (tr.dur > cost) {
          const dead = this.treats.find((t) => t.hp <= 0);
          if (dead && this.treats.some((t) => t.hp > 0)) {
            dead.hp = dead.maxHp * 0.45;
            dead.cheerTimer = 2.4;
            dead.squash = 0.4;
            this.wearTrap(tr, cost);
            this.spawnRing(dead.x, dead.z, '#FB923C', 0.4, 3.4, 0.6);
            this.spawnBurst(dead.x, 1.0, dead.z, '#FDBA74', 20, 4.5);
            this.spawnCallout('REBORN!', dead.x, 2.0, dead.z, '#FDBA74', 1.4, true);
            sound.playMagic();
          }
        }
        break;
      }
      default:
        break;
    }
  }

  public refrostCakes() {
    if (this.phase !== 'playing') return;
    const cost = this.getRefrostCost();
    if (this.coins < cost || !this.canRefrost()) return;
    this.coins -= cost;
    for (const tr of this.treats) {
      if (tr.hp > 0 && tr.hp < tr.maxHp) {
        tr.hp = Math.min(tr.maxHp, tr.hp + tr.maxHp * 0.28);
        tr.cheerTimer = 1.1;
        tr.squash = 0.3;
        this.spawnBurst(tr.x, 1.0, tr.z, '#FF8FAB', 10, 2.8);
        this.spawnCallout('+28%!', tr.x, 1.8, tr.z, '#4ADE80', 1.1);
      }
    }
    sound.playUpgrade();
    this.emitHud();
  }

  private getRefrostCost(): number {
    return 40 + this.level.id * 5;
  }

  private canRefrost(): boolean {
    return this.treats.some((t) => t.hp > 0 && t.hp < t.maxHp * 0.92);
  }

  private getEarlyBonus(): number {
    if (this.waveIndex === 0) return 0;
    return Math.max(3, Math.round(this.prepTimer * (1 + econStage(this.level, this.waveIndex + 1) * 0.05)));
  }

  /**
   * Every campaign stage sends the golden Disco Scarab through at least once: one wave is picked at random
   * (never the boss wave when avoidable) and the scarab shows up at a random moment inside it.
   */
  private planGoldenWave(cfg: LevelConfig) {
    if (cfg.endless) {
      this.goldenWave = -1; // endless: a scarab visits every second wave (see beginCurrentWave)
      return;
    }
    const all = cfg.waves.map((_, i) => i);
    const calm = all.filter((i) => !cfg.waves[i].boss);
    const pool = calm.length > 0 ? calm : all;
    this.goldenWave = pool[Math.floor(Math.random() * pool.length)];
  }

  private getDecoyMaxHp(tier: number, kind: TrapId = 'decoy'): number {
    const meta = 1 + ((this.save.trapLvls[kind] || 1) - 1) * 0.25;
    return Math.round(TRAPS[kind].basePower * (1 + (tier - 1) * 0.55) * meta);
  }

  private getTrapRange(kind: TrapId, tier: number): number {
    return TRAPS[kind].range * (1 + (tier - 1) * 0.14);
  }

  private setupStage(cfg: LevelConfig, isTitle: boolean) {
    this.clearStage();
    this.level = cfg;

    // Atmosphere & lighting
    this.scene.background = new THREE.Color(cfg.theme.bgBottom);
    this.scene.fog = new THREE.Fog(cfg.theme.fogColor, 22, 48);
    this.hemiLight.color.set(cfg.theme.ambientSky);
    this.hemiLight.groundColor.set(cfg.theme.ambientGround);
    this.hemiLight.intensity = cfg.theme.ambientIntensity;
    this.sunLight.color.set(cfg.theme.sunColor);
    this.sunLight.intensity = cfg.theme.sunIntensity;
    this.sunLight.position.set(...cfg.theme.sunPos);
    this.rimLight.color.set(cfg.theme.rimColor);

    this.env = buildEnvironment(cfg.theme);
    this.worldGroup.add(this.env.group);

    // Treats
    const hpMult = 1 + (this.save.empireLvls.frosting || 0) * 0.18;
    cfg.treats.forEach((tp, idx) => {
      const sc = tp.scale ?? 1;
      const visual = buildTreatVisual(tp.kind, sc);
      visual.root.position.set(tp.x, 0, tp.z);
      visual.hpRingMesh.visible = !isTitle;
      this.worldGroup.add(visual.root);

      const badge = document.createElement('div');
      badge.className =
        'font-display absolute left-0 top-0 pointer-events-none px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-bold leading-none border-2 border-[#2B1810] bg-[#FFF9EE]/95 text-[#2B1810] shadow-sm transition-colors';
      badge.style.display = isTitle ? 'none' : 'block';
      badge.textContent = '100%';
      this.fxLayer.appendChild(badge);

      const maxHp = Math.round(tp.hp * hpMult);
      this.treats.push({
        id: idx + 1,
        x: tp.x,
        z: tp.z,
        hp: maxHp,
        maxHp,
        scale: sc,
        mood: 'happy',
        ouchTimer: 0,
        cheerTimer: 0,
        blinkTimer: 1.5 + Math.random() * 2.5,
        blinkDur: 0,
        squash: 0,
        lookX: 0,
        lookY: 0,
        tearTimer: 0,
        visual,
        badgeEl: badge,
      });
    });

    // Tactical trap pads
    if (!isTitle) {
      cfg.pads.forEach(([x, z], index) => {
        const m = new THREE.MeshBasicMaterial({
          map: this.padTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.38), m);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, 0.022, z);
        this.worldGroup.add(mesh);
        this.pads.push({ index, x, z, mesh, mat: m, trapId: null });
      });
    }

    this.updateCameraFraming();
  }

  private resetEffects() {
    this.resetBossHazards();
    this.delayed = [];
    this.fx = { timeSlow: 0, fear: 0 };
  }

  private clearStage() {
    // Coins still flying towards the counter belong to the player
    for (const c of this.coinFxs) {
      if (!c.collected && c.value > 0) {
        c.collected = true;
        this.coins += c.value;
      }
    }
    this.resetEffects();
    for (const t of this.treats) {
      t.visual.facePainter.dispose();
      t.visual.hpRingTex.dispose();
      t.badgeEl.remove();
    }
    for (const c of this.callouts) c.el.remove();
    this.treats = [];
    this.pads = [];
    this.traps = [];
    this.bugs = [];
    this.particles = [];
    this.splats = [];
    this.arcs = [];
    this.rings = [];
    this.coinFxs = [];
    this.callouts = [];
    this.spawnQueue = [];
    this.hoveredPadIndex = null;
    this.rangeRing.visible = false;
    this.cursorRing.visible = false;
    this.strikeAnim = null;
    for (const id of WEAPON_ORDER) this.weaponProps[id].visible = false;

    if (this.env) {
      for (const tex of this.env.textures) tex.dispose();
      this.env = null;
    }
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      this.disposeObject(child);
    }
  }

  private disposeObject(obj: THREE.Object3D) {
    obj.traverse((node) => {
      if (node instanceof THREE.Mesh || node instanceof THREE.Line) {
        if (
          node.geometry &&
          node.geometry !== this.sharedSphereGeo &&
          node.geometry !== this.sharedBoxGeo &&
          node.geometry !== this.sharedCoinGeo &&
          node.geometry !== this.sharedRingGeo &&
          node.geometry !== this.sharedSplatGeo
        ) {
          node.geometry.dispose();
        }
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (m && m !== this.sharedCoinMat) m.dispose();
        }
      }
    });
  }

  private getCurrentWaveDef(): WaveDef {
    if (this.level.endless) {
      return generateEndlessWave(this.waveIndex + 1);
    }
    return this.level.waves[Math.min(this.waveIndex, this.level.waves.length - 1)];
  }

  private beginCurrentWave() {
    this.inPrep = false;
    this.waveElapsed = 0;
    this.goldenSpawnedThisWave = false;
    this.spawnQueue = [];
    const wave = this.getCurrentWaveDef();

    for (const g of wave.groups) {
      for (let i = 0; i < g.count; i++) {
        this.spawnQueue.push({
          time: g.delay + i * g.interval,
          kind: g.kind,
          edge: g.edge || 'any',
        });
      }
    }

    if (wave.boss) {
      this.spawnQueue.push({
        time: 2.2,
        kind: wave.boss.baseKind,
        edge: 'top',
        boss: wave.boss,
      });
      this.showBanner(`BOSS: ${wave.boss.name}!`, wave.boss.title.toUpperCase(), 'boss');
      sound.playBossHorn();
      sound.setBgmMode('boss');
      this.shakeAmp = Math.max(this.shakeAmp, 0.25);
    } else {
      const label = this.level.endless
        ? `WAVE ${this.waveIndex + 1}`
        : `WAVE ${this.waveIndex + 1} / ${this.level.waves.length}`;
      this.showBanner(label, 'GUARD THE CAKE!', 'wave');
      sound.setBgmMode('play');
    }

    // Endless Frenzy: kill payouts are normalised per wave (the waves are generated on the fly)
    if (this.level.endless) {
      const st = econStage(this.level, this.waveIndex + 1);
      this.killScale = (killBudget(st) / 5) / Math.max(1, waveRewardSum(wave));
    }

    // Golden Disco Scarab: ONE guaranteed visit per stage (in a random wave, at a random moment among the
    // other bugs) plus a small extra chance in other waves. If you miss it, it is gone for good.
    const bountyBonus = (this.save.empireLvls.bounty || 0) * 0.03;
    const extraChance = (wave.goldenChance ?? 0.25) * 0.16 + bountyBonus;
    const guaranteed = this.level.endless ? this.waveIndex % 2 === 1 : this.waveIndex === this.goldenWave;
    if (!this.goldenSpawnedThisWave && (guaranteed || Math.random() < extraChance)) {
      this.goldenSpawnedThisWave = true;
      const lastSpawn = this.spawnQueue.reduce((m, t) => Math.max(m, t.time), 0);
      this.spawnQueue.push({
        time: 3.2 + Math.random() * Math.max(3, lastSpawn - 3.2),
        kind: 'golden',
        edge: Math.random() < 0.5 ? 'left' : 'right',
      });
    }

    this.spawnQueue.sort((a, b) => a.time - b.time);
    this.emitHud();
  }

  private pickSpawnPos(edge: 'top' | 'left' | 'right' | 'any'): [number, number] {
    const e = edge === 'any' ? pickRandom(['top', 'top', 'left', 'right'] as const) : edge;
    if (e === 'top') {
      return [(Math.random() - 0.5) * (TABLE_W - 2.2), -TABLE_D / 2 - 0.55];
    }
    if (e === 'left') {
      return [-TABLE_W / 2 - 0.55, -3.4 + Math.random() * 4.9];
    }
    return [TABLE_W / 2 + 0.55, -3.4 + Math.random() * 4.9];
  }

  private spawnBug(kind: BugKind, x: number, z: number, boss?: BossDef, ambient = false): BugEntity {
    const def = BUGS[kind];
    const endlessMult = this.level.endless ? 1 + this.waveIndex * 0.14 : 1;
    const hp = boss
      ? boss.hp
      : Math.round(def.hp * (ambient ? 1 : this.level.hpScale * endlessMult));
    const speed = boss
      ? boss.speed
      : def.speed * (ambient ? 0.7 : this.level.speedScale * Math.min(1.35, 1 + (this.level.endless ? this.waveIndex * 0.02 : 0)));
    const scale = boss ? boss.scale : def.scale;
    const visual = buildBugVisual(kind, scale, this.shadowTex, boss);
    const baseY = def.flying ? (boss ? 0.65 : 0.72 + Math.random() * 0.25) : 0;
    visual.root.position.set(x, 0, z);
    visual.body.position.y = baseY;
    this.worldGroup.add(visual.root);

    const isLeft = x < 0;
    const bug: BugEntity = {
      id: this.nextId++,
      kind,
      flying: def.flying,
      isBoss: !!boss,
      bossDef: boss,
      x,
      y: baseY,
      z,
      vx: 0,
      vz: 0,
      baseY,
      hp,
      maxHp: hp,
      speed,
      biteDamage: boss ? boss.biteDamage : def.biteDamage,
      biteInterval: def.biteInterval,
      biteTimer: 0.25,
      reward: boss ? boss.reward : def.reward,
      armor: boss ? boss.armor : def.armor,
      radius: def.radius * (boss ? 1.85 : 1),
      scale,
      splatColor: def.splatColor,
      lureWeight: def.lureWeight,
      phase: Math.random() * Math.PI * 2,
      flashTimer: 0,
      flashColor: 0xffffff,
      slowTimer: 0,
      slowFactor: 1,
      glueTimer: 0,
      stunTimer: 0,
      armorShredTimer: 0,
      hasteTimer: 0,
      juked: false,
      abilityTimer: boss ? 4.2 : 2.6 + Math.random() * 2,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 1,
      hopTimer: 1.4 + Math.random() * 1.2,
      hopProgress: -1,
      goldenExitX: isLeft ? TABLE_W / 2 + 1.2 : -TABLE_W / 2 - 1.2,
      goldenExitZ: -2.4 + Math.random() * 2.8,
      squashTimer: 0,
      visual,
      ambient,
      rt: boss ? this.makeBossRt(boss) : undefined,
    };
    this.bugs.push(bug);

    if (kind === 'golden') {
      this.goldenSeen = true;
      bug.goldLife = 0;
      bug.abilityTimer = 0.5 + Math.random() * 0.5;
      this.spawnCallout('GOLD BUG!', Math.max(-5, Math.min(5, x)), 1.5, z, '#FACC15', 1.2, true);
      this.showBanner('GOLD BUG!', 'CATCH IT BEFORE IT FLIES AWAY!', 'rush');
      sound.playCoin();
    }
    return bug;
  }

  private showBanner(text: string, sub: string | undefined, tone: BannerNotice['tone']) {
    this.banner = { id: this.bannerId++, text, sub, tone };
    this.bannerTimer = 2.25;
  }

  // ---------------- INPUT HANDLING ----------------
  private bindEvents() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    el.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientation);
    // Also follow the container itself (mobile URL-bar show/hide, split-screen, devtools, ...)
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.flushWallet);
  }

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    if (this.selectedTrapToBuild || this.selectedTrapEntityId !== null) {
      this.clearSelection();
    }
  };

  private onVisibility = () => {
    const hidden = document.hidden;
    sound.setHidden(hidden || !platformBridge.isAudioEnabled());
    if (hidden && this.phase === 'playing') {
      this.setPaused(true);
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.phase === 'playing') {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (this.selectedTrapToBuild || this.selectedTrapEntityId !== null) {
          this.clearSelection();
        } else {
          this.setPaused(true);
        }
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (this.inPrep) this.triggerNextWaveEarly();
        else if (this.save.unlockedTools.includes('dome')) this.activateDome();
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= Math.min(9, WEAPON_ORDER.length)) {
        const w = WEAPON_ORDER[num - 1];
        if (this.save.unlockedTools.includes(w)) this.selectWeapon(w);
      }
      const trapKeys: Record<string, TrapId> = {
        q: 'glue',
        w: 'fan',
        e: 'zapper',
        r: 'coil',
        t: 'decoy',
        y: 'vacuum',
      };
      const tk = trapKeys[e.key.toLowerCase()];
      if (tk && this.save.unlockedTools.includes(tk)) {
        this.selectTrapToBuild(tk);
      }
    } else if (this.phase === 'paused' && (e.key === 'Escape' || e.key.toLowerCase() === 'p')) {
      this.setPaused(false);
    }
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.pointerWorld);
    this.pointerOnTable =
      !!hit &&
      Math.abs(this.pointerWorld.x) <= TABLE_W / 2 + 1.2 &&
      Math.abs(this.pointerWorld.z) <= TABLE_D / 2 + 1.2;
  }

  private findNearestPad(x: number, z: number, maxDist = 1.05): PadEntity | null {
    let best: PadEntity | null = null;
    let bestD = maxDist;
    for (const p of this.pads) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /** Returns the best world XZ aim point, snapping cleanly onto a hovered flying bug's 3D body! */
  private resolveAimPoint(isTouch: boolean): { x: number; z: number; directBug: BugEntity | null } {
    const snapPad = isTouch ? 0.55 : 0.35;
    let bestBug: BugEntity | null = null;
    let bestDist = Infinity;
    for (const b of this.bugs) {
      if (b.hp <= 0) continue;
      this.tmpVec.set(b.x, b.y + 0.28 * b.scale, b.z);
      const rayD = this.raycaster.ray.distanceToPoint(this.tmpVec);
      if (rayD <= b.radius + snapPad && rayD < bestDist) {
        bestDist = rayD;
        bestBug = b;
      }
    }
    if (bestBug) {
      return { x: bestBug.x, z: bestBug.z, directBug: bestBug };
    }
    return { x: this.pointerWorld.x, z: this.pointerWorld.z, directBug: null };
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button === 2) return;
    sound.unlock();
    this.pointerIsTouch = e.pointerType === 'touch';
    this.updatePointer(e);

    // Playful swatting right on the live title screen!
    if (this.phase === 'title') {
      const aim = this.resolveAimPoint(this.pointerIsTouch);
      if (aim.directBug) {
        this.triggerStrikeAnim('swatter', aim.x, aim.z);
        sound.playSwat(true);
        sound.playSplat(2);
        this.spawnBurst(aim.x, 0.7, aim.z, '#FF6B8B', 10, 3.2);
        this.spawnCallout('BONK!', aim.x, 1.3, aim.z, '#FF4D6D', 1.2);
        aim.directBug.orbitAngle = (aim.directBug.orbitAngle || 0) + 2.4;
        aim.directBug.flashTimer = 0.2;
      }
      return;
    }

    if (this.phase !== 'playing') return;

    // 1. If placing a trap:
    if (this.selectedTrapToBuild) {
      const pad = this.findNearestPad(this.pointerWorld.x, this.pointerWorld.z, this.pointerIsTouch ? 1.25 : 1.05);
      if (this.tutPads) {
        // Tutorial: only the highlighted pads accept a trap, everything else is ignored
        if (pad && pad.trapId === null && this.tutPads.includes(pad.index)) this.placeTrap(this.selectedTrapToBuild, pad);
        return;
      }
      if (pad && pad.trapId === null) {
        this.placeTrap(this.selectedTrapToBuild, pad);
        return;
      }
      // If tapping a bug or away from any empty pad, cancel build mode & swat immediately!
      this.selectedTrapToBuild = null;
      this.rangeRing.visible = false;
      this.emitHud();
    }

    const aim = this.resolveAimPoint(this.pointerIsTouch);

    // 2. If tapping an existing trap with NO bug right on top of it, inspect/upgrade it
    // Only a deliberate, calm tap opens the trap menu: never while a bug is close to the finger, never in the
    // middle of a swatting spree, so fast swatting can't pop the repair / upgrade / sell menu by accident.
    const nearBug =
      aim.directBug ||
      this.bugs.some((b) => b.hp > 0 && !b.ambient && Math.hypot(b.x - this.pointerWorld.x, b.z - this.pointerWorld.z) < 1.8);
    const swatting = !this.inPrep && performance.now() - this.lastSwingAt < 1300 && this.bugs.some((b) => b.hp > 0 && !b.ambient);
    if (!nearBug && !swatting) {
      const pad = this.findNearestPad(this.pointerWorld.x, this.pointerWorld.z, this.pointerIsTouch ? 0.85 : 0.75);
      if (pad && pad.trapId !== null) {
        if (this.traps.find((t) => t.id === pad.trapId)?.fly) return;
        this.selectedTrapEntityId = this.selectedTrapEntityId === pad.trapId ? null : pad.trapId;
        sound.playUi();
        this.emitHud();
        return;
      }
    }

    if (this.selectedTrapEntityId !== null) {
      this.selectedTrapEntityId = null;
      this.rangeRing.visible = false;
      this.emitHud();
    }

    // 3. Fire active weapon!
    this.pointerDown = true;
    this.holdSwatTimer = 0;
    this.tryFireWeapon(aim.x, aim.z, this.pointerIsTouch);
  };

  private onPointerMove = (e: PointerEvent) => {
    this.pointerIsTouch = e.pointerType === 'touch';
    this.updatePointer(e);
    if (this.phase === 'playing' && this.selectedTrapToBuild && !this.pointerIsTouch) {
      const pad = this.findNearestPad(this.pointerWorld.x, this.pointerWorld.z, 1.05);
      this.hoveredPadIndex = pad && pad.trapId === null ? pad.index : null;
    } else {
      this.hoveredPadIndex = null;
    }
  };

  private onPointerUp = () => {
    this.pointerDown = false;
  };

  private placeTrap(kind: TrapId, pad: PadEntity) {
    const def = TRAPS[kind];
    if (this.coins < def.cost) {
      this.spawnCallout('NEED COINS!', pad.x, 1.0, pad.z, '#EF4444', 0.95);
      this.selectedTrapToBuild = null;
      this.emitHud();
      return;
    }
    this.coins -= def.cost;
    const visual = buildTrapVisual(kind, 1);
    visual.root.position.set(pad.x, 0, pad.z);
    this.worldGroup.add(visual.root);

    // Point fan initially outward (away from nearest treat)
    let aimAngle = Math.PI;
    const nt = this.findNearestTreat(pad.x, pad.z);
    if (nt) aimAngle = Math.atan2(pad.x - nt.x, pad.z - nt.z);
    if (kind === 'fan') visual.head.rotation.y = aimAngle;

    const entity: TrapEntity = {
      id: this.nextId++,
      padIndex: pad.index,
      kind,
      tier: 1,
      x: pad.x,
      z: pad.z,
      totalSpent: def.cost,
      cooldown: 0.2,
      auxTimer: 0,
      popScale: 1.42,
      aimAngle,
      dur: this.trapMaxDur(kind, 1),
      maxDur: this.trapMaxDur(kind, 1),
      visual,
    };
    this.attachDurBar(entity);
    this.traps.push(entity);
    pad.trapId = entity.id;
    pad.mesh.visible = false;
    this.placedAnyTrapEver = true;

    sound.playPlace();
    this.spawnBurst(pad.x, 0.35, pad.z, def.color, 9, 2.6);
    this.spawnRing(pad.x, pad.z, def.color, 0.3, 1.35, 0.28);

    // During active waves, auto-return to weapon so the next tap swats immediately!
    if (!this.inPrep || this.coins < def.cost) {
      this.selectedTrapToBuild = null;
      this.rangeRing.visible = false;
    }
    this.emitHud();
  }

  // ---------------- WEAPON COMBAT ----------------
  private getWeaponStats(id: WeaponId) {
    const def = WEAPONS[id];
    const lvl = this.save.weaponLvls[id] || 1;
    const rushMult = this.sugarRushTimer > 0 ? 0.72 : 1;
    return {
      def,
      lvl,
      damage: (def.baseDamage + (lvl - 1) * def.damagePerLvl) * (this.sugarRushTimer > 0 ? 1.2 : 1),
      radius: def.radius + (lvl - 1) * def.radiusPerLvl,
      cooldown: def.cooldown * rushMult,
    };
  }

  private tryFireWeapon(x: number, z: number, isTouch: boolean) {
    const id = this.activeWeapon;
    if (this.weaponCd[id] > 0) return;
    // Boss screech: weapons are silenced (traps & the dome still work)
    if (this.deafT > 0) {
      const now = performance.now();
      if (now - this.emptyNoticeAt > 900) {
        this.emptyNoticeAt = now;
        this.spawnCallout('SILENCED!', this.pointerWorld.x, 1.2, this.pointerWorld.z, '#C084FC', 1.0, true);
        sound.playArmorClink();
      }
      return;
    }
    // Boss wind: every swing lands off-target (the cursor ring shows where)
    if (this.wind) {
      const o = this.windOffset();
      x += o.x;
      z += o.z;
    }
    if (this.weaponCharge[id] <= 0.001) {
      this.notifyEmpty(id);
      return;
    }
    this.firing = true;
    this.wHits = 0;
    this.lastSwingAt = performance.now();
    this.fireWeaponCore(id, x, z, isTouch);
    this.firing = false;
    this.spookGolden(x, z);
    // Charge only burns when the weapon really touched bugs
    // (area weapons are capped so one big swing never drains the whole gauge)
    if (this.wHits > 0) this.wearWeapon(id, Math.min(this.wHits, 6) * WEAPONS[id].hitCost);
  }

  private fireWeaponCore(id: WeaponId, x: number, z: number, isTouch: boolean) {
    const { def, lvl, damage, radius, cooldown } = this.getWeaponStats(id);
    const hitR = radius + (isTouch ? 0.26 : 0);
    // Tapping can pop boss projectiles, cut webs and blow away clouds
    if (this.shots.length > 0 || this.webs.length > 0 || this.clouds.length > 0) this.hitHazards(x, z, hitR);

    if (id === 'spray') {
      if (this.sprayFuel < 0.05) return;
      if (!UNLIMITED_WEAPONS) this.sprayFuel = Math.max(0, this.sprayFuel - 0.055);
      this.weaponCd.spray = cooldown;
      this.triggerStrikeAnim('spray', x, z);
      sound.playSpray();
      // Billowing mint aerosol puffs
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * (radius * 0.55);
        this.spawnParticle(
          x + Math.cos(a) * r,
          0.45 + Math.random() * 0.4,
          z + Math.sin(a) * r,
          (Math.random() - 0.5) * 1.4,
          0.5 + Math.random() * 0.6,
          (Math.random() - 0.5) * 1.4,
          0,
          0.42,
          0.26,
          0.78,
          i % 2 === 0 ? '#5EEAD4' : '#A7F3D0',
          true
        );
      }
      for (const b of [...this.bugs]) {
        if (b.hp <= 0) continue;
        if (Math.hypot(b.x - x, b.z - z) <= hitR + b.radius) {
          b.slowTimer = Math.max(b.slowTimer, 1.35);
          b.slowFactor = Math.min(b.slowFactor, 0.52);
          this.damageBug(b, damage, false, 'spray', x, z, def.knockback);
        }
      }
      return;
    }

    this.weaponCd[id] = cooldown;
    this.triggerStrikeAnim(id, x, z);

    if (id === 'swatter' || id === 'golden') {
      const isGold = id === 'golden';
      let hitCount = 0;
      for (const b of [...this.bugs]) {
        if (b.hp <= 0) continue;
        if (Math.hypot(b.x - x, b.z - z) <= hitR + b.radius) {
          hitCount++;
          this.damageBug(b, damage, def.armorPierce, isGold ? 'golden' : 'swat', x, z, def.knockback);
        }
      }
      sound.playSwat(hitCount > 0, isGold);
      this.spawnRing(x, z, isGold ? '#FACC15' : '#FF4D6D', 0.25, radius * 1.05, 0.2);
      if (hitCount > 0) {
        this.swattedAnyBugEver = true;
        this.shakeAmp = Math.max(this.shakeAmp, isGold ? 0.16 : 0.09);
        this.spawnBurst(x, 0.45, z, isGold ? '#FDE047' : '#FFF3C4', isGold ? 10 : 6, 3.2);
      }
    } else if (id === 'racket') {
      // Find primary target(s) then chain lightning up to 3 + lvl!
      const inRange = this.bugs
        .filter((b) => b.hp > 0 && Math.hypot(b.x - x, b.z - z) <= hitR + b.radius)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      sound.playZap(inRange.length > 0);
      this.spawnRing(x, z, '#38BDF8', 0.3, radius * 1.1, 0.22);
      if (inRange.length > 0) {
        this.swattedAnyBugEver = true;
        const maxChain = 3 + Math.min(3, Math.floor(lvl * 0.7));
        const hitSet = new Set<number>();
        let curr: BugEntity | null = inRange[0];
        let prevPos = new THREE.Vector3(x, 0.9, z);
        let dmg = damage;
        for (let step = 0; step < maxChain && curr; step++) {
          hitSet.add(curr.id);
          const cp = new THREE.Vector3(curr.x, curr.y + 0.35, curr.z);
          this.spawnLightning(prevPos, cp, '#38BDF8');
          prevPos = cp;
          curr.stunTimer = Math.max(curr.stunTimer, curr.isBoss ? 0.12 : 0.32);
          this.damageBug(curr, dmg, true, 'zap', x, z, def.knockback);
          dmg *= 0.8;
          // Find next closest unhit bug within 3.2 units
          let next: BugEntity | null = null;
          let nd = 3.2;
          for (const cand of this.bugs) {
            if (cand.hp <= 0 || hitSet.has(cand.id)) continue;
            const d = Math.hypot(cand.x - cp.x, cand.z - cp.z);
            if (d < nd) {
              nd = d;
              next = cand;
            }
          }
          curr = next;
        }
        this.shakeAmp = Math.max(this.shakeAmp, 0.15);
        this.hitstop = Math.max(this.hitstop, 0.024);
      }
    } else if (id === 'chancla') {
      // LA CHANCLA — legendary shockwave slam!
      sound.playChancla();
      this.spawnRing(x, z, '#FF8500', 0.35, radius * 1.25, 0.34);
      this.spawnRing(x, z, '#FDE047', 0.2, radius * 0.85, 0.24);
      this.spawnBurst(x, 0.4, z, '#FDBA74', 14, 4.6);
      this.shakeAmp = Math.max(this.shakeAmp, 0.32);
      let hitAny = false;
      for (const b of [...this.bugs]) {
        if (b.hp <= 0) continue;
        const d = Math.hypot(b.x - x, b.z - z);
        if (d <= hitR + b.radius) {
          hitAny = true;
          b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.55 : 1.45);
          b.armorShredTimer = Math.max(b.armorShredTimer, 3.5);
          this.damageBug(b, damage, true, 'chancla', x, z, def.knockback);
        }
      }
      if (hitAny) {
        this.swattedAnyBugEver = true;
        this.hitstop = Math.max(this.hitstop, 0.042);
      }
    } else {
      this.fireNewWeapon(id, x, z, hitR, radius, damage, lvl, def);
      if (this.wHits > 0) this.swattedAnyBugEver = true;
    }
  }

  /** The 10 brand-new weapons (stages 11-29). Charge is only burned for bugs they actually affect. */
  private fireNewWeapon(
    id: WeaponId,
    x: number,
    z: number,
    hitR: number,
    radius: number,
    damage: number,
    lvl: number,
    def: (typeof WEAPONS)[WeaponId]
  ) {
    const color = def.color;
    const inR = (b: BugEntity, r = hitR) => b.hp > 0 && Math.hypot(b.x - x, b.z - z) <= r + b.radius;
    switch (id) {
      case 'frostgun': {
        sound.playFrost();
        this.spawnRing(x, z, '#7DD3FC', 0.3, radius * 1.1, 0.3);
        this.spawnBurst(x, 0.5, z, '#BAE6FD', 10, 3);
        for (const b of [...this.bugs]) {
          if (!inR(b)) continue;
          b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.45 : 1.3);
          b.slowTimer = Math.max(b.slowTimer, 3.5);
          b.slowFactor = Math.min(b.slowFactor, 0.45);
          this.damageBug(b, damage, false, 'gear', x, z, def.knockback);
        }
        break;
      }
      case 'bomb': {
        this.spawnRing(x, z, '#EF4444', 0.4, radius * 1.15, 0.4);
        this.spawnRing(x, z, '#FDE047', 0.2, radius * 0.8, 0.3);
        this.spawnBurst(x, 0.5, z, '#FDBA74', 26, 6.5);
        this.spawnCallout('KABOOM!', x, 1.6, z, '#FDE047', 1.5, true);
        this.shakeAmp = Math.max(this.shakeAmp, 0.4);
        this.hitstop = Math.max(this.hitstop, 0.05);
        sound.playExplosion();
        for (const b of [...this.bugs]) {
          if (!inR(b)) continue;
          b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.4 : 0.9);
          this.damageBug(b, damage, true, 'gear', x, z, def.knockback);
        }
        break;
      }
      case 'laser': {
        for (let i = 0; i < 4; i++) {
          this.spawnLightning(
            new THREE.Vector3(x + (i - 1.5) * 0.14, 6, -5.2),
            new THREE.Vector3(x + (i - 1.5) * 0.14, 0.3, 5),
            i % 2 ? '#F9A8D4' : '#FFFFFF'
          );
        }
        for (let zz = -4; zz <= 4; zz += 2) this.spawnRing(x, zz, '#EC4899', 0.3, 1.3, 0.35);
        this.spawnCallout('PEW PEW!', x, 1.8, z, '#F472B6', 1.3, true);
        this.shakeAmp = Math.max(this.shakeAmp, 0.22);
        sound.playLaser();
        for (const b of [...this.bugs]) {
          if (b.hp <= 0) continue;
          if (Math.abs(b.x - x) <= radius + b.radius * 0.4) this.damageBug(b, damage, true, 'gear', x, b.z, def.knockback);
        }
        break;
      }
      case 'shrink': {
        sound.playShrink();
        this.spawnRing(x, z, '#22D3EE', radius, 0.3, 0.4);
        this.spawnBurst(x, 0.6, z, '#67E8F9', 10, 2.6);
        for (const b of [...this.bugs]) {
          if (!inR(b)) continue;
          b.shrinkTimer = 4.5;
          b.slowTimer = Math.max(b.slowTimer, 3.5);
          b.slowFactor = Math.min(b.slowFactor, 0.55);
          this.damageBug(b, damage, false, 'gear', x, z, def.knockback);
        }
        break;
      }
      case 'sniper': {
        let target: BugEntity | null = null;
        let bd = Infinity;
        for (const b of this.bugs) {
          if (!inR(b)) continue;
          const d = Math.hypot(b.x - x, b.z - z);
          if (d < bd) {
            bd = d;
            target = b;
          }
        }
        sound.playSniper();
        this.spawnRing(x, z, '#E2E8F0', 0.2, 1.0, 0.22);
        if (target) {
          this.spawnLightning(new THREE.Vector3(target.x + 3, 7, target.z - 4), new THREE.Vector3(target.x, target.y + 0.3, target.z), '#F8FAFC');
          const bonus = target.maxHp * (target.isBoss ? 0.035 : 0.1);
          this.spawnCallout('HEADSHOT!', target.x, 1.7, target.z, '#F87171', 1.3, true);
          this.shakeAmp = Math.max(this.shakeAmp, 0.2);
          this.hitstop = Math.max(this.hitstop, 0.04);
          this.damageBug(target, damage + bonus, true, 'gear', x, z, def.knockback);
        }
        break;
      }
      case 'storm': {
        const pool = this.foes().sort(() => Math.random() - 0.5);
        const n = 3 + Math.floor(lvl * 0.6);
        sound.playThunder();
        if (pool.length > 0) this.spawnCallout('THUNDER!', x, 1.8, z, '#A5B4FC', 1.3, true);
        for (const b of pool.slice(0, n)) {
          this.spawnLightning(new THREE.Vector3(b.x + (Math.random() - 0.5), 7, b.z - 0.5), new THREE.Vector3(b.x, b.y + 0.3, b.z), '#FDE047');
          this.spawnRing(b.x, b.z, '#FDE047', 0.3, 1.5, 0.35);
          b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.15 : 0.45);
          this.damageBug(b, damage, true, 'zap', b.x, b.z, def.knockback);
        }
        if (pool.length > 0) this.shakeAmp = Math.max(this.shakeAmp, 0.25);
        break;
      }
      case 'horn': {
        sound.playPartyHorn();
        this.spawnRing(x, z, '#FB7185', 0.4, radius, 0.5);
        this.spawnRing(x, z, '#FDE68A', 0.3, radius * 0.7, 0.4);
        let hits = 0;
        for (const b of [...this.bugs]) {
          if (!inR(b)) continue;
          hits++;
          b.stunTimer = Math.max(b.stunTimer, 0.3);
          this.damageBug(b, damage, false, 'gear', x, z, def.knockback);
        }
        if (hits > 0) {
          this.fx.fear = Math.max(this.fx.fear, 2.2);
          this.spawnCallout('RUN AWAY!', x, 1.9, z, '#FDA4AF', 1.3, true);
          this.shakeAmp = Math.max(this.shakeAmp, 0.2);
        }
        break;
      }
      case 'timewarp': {
        const foes = this.foes();
        if (foes.length === 0) {
          this.weaponCd[id] = 0;
          break;
        }
        this.fx.timeSlow = Math.max(this.fx.timeSlow, 4.5 + lvl * 0.4);
        this.spawnRing(0, 0, '#A78BFA', 1, 12, 0.8);
        this.spawnCallout('TIME WARP!', 0, 2.3, 0.6, '#C4B5FD', 1.4, true);
        sound.playTimeWarp();
        for (const b of foes) {
          b.slowTimer = Math.max(b.slowTimer, 4.5);
          b.slowFactor = Math.min(b.slowFactor, 0.4);
          this.spawnBurst(b.x, 0.6, b.z, '#DDD6FE', 4, 1.8);
          this.wHits++; // charge is burned per bug slowed
        }
        break;
      }
      case 'rollpin': {
        sound.playRollingPin();
        for (let xx = -6; xx <= 6; xx += 2) this.spawnRing(xx, z, '#D97706', 0.3, 1.3, 0.35);
        this.spawnCallout('ROLL OUT!', x, 1.6, z, '#FDE68A', 1.3, true);
        this.shakeAmp = Math.max(this.shakeAmp, 0.3);
        for (const b of [...this.bugs]) {
          if (b.hp <= 0) continue;
          if (Math.abs(b.z - z) <= radius + b.radius * 0.5) {
            b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.3 : 0.7);
            // launch every bug back towards the edge of the table, away from the cakes
            this.damageBug(b, damage, true, 'gear', b.x, 9, def.knockback);
          }
        }
        break;
      }
      case 'scepter': {
        const foes = this.foes();
        if (foes.length === 0) {
          this.weaponCd[id] = 0;
          break;
        }
        sound.playMagic();
        this.spawnRing(0, 0, '#E879F9', 1, 14, 0.8);
        this.spawnConfetti(0, 2.2, 0.5, 34);
        this.spawnCallout('ALL BOW!', 0, 2.3, 0.6, '#F0ABFC', 1.5, true);
        this.shakeAmp = Math.max(this.shakeAmp, 0.3);
        for (const b of foes) {
          b.stunTimer = Math.max(b.stunTimer, b.isBoss ? 0.8 : 2.0);
          this.damageBug(b, damage, true, 'gear', b.x, b.z, 0);
        }
        for (const tr of this.treats) {
          if (tr.hp > 0) {
            tr.hp = Math.min(tr.maxHp, tr.hp + tr.maxHp * 0.06);
            tr.cheerTimer = 1.4;
            tr.squash = 0.25;
          }
        }
        break;
      }
      default:
        break;
    }
    void color;
  }


  private triggerStrikeAnim(weapon: WeaponId, x: number, z: number) {
    for (const id of WEAPON_ORDER) this.weaponProps[id].visible = id === weapon;
    this.strikeAnim = {
      weapon,
      x,
      z,
      t: 0,
      dur: weapon === 'chancla' ? 0.3 : weapon === 'spray' ? 0.18 : 0.17,
      rotY: (Math.random() - 0.5) * 0.55,
    };
  }

  private damageBug(
    b: BugEntity,
    rawDmg: number,
    pierce: boolean,
    source: 'swat' | 'spray' | 'zap' | 'chancla' | 'golden' | 'trap' | 'vac' | 'gear',
    fromX: number,
    fromZ: number,
    knockback: number
  ) {
    if (b.hp <= 0) return;
    if (b.rt?.under) return; // burrowed bosses cannot be touched
    if (this.firing) this.wHits++;
    const effArmor = pierce || b.armorShredTimer > 0 ? 0 : b.armor;
    const vuln = ((b.vulnTimer ?? 0) > 0 ? 1.5 : 1) * ((b.shrinkTimer ?? 0) > 0 ? 1.6 : 1);
    const dmg = Math.max(1, rawDmg * (1 - effArmor) * vuln);
    // Boss shell soaks the damage first; once cracked the boss is stunned and exposed
    if (b.rt && b.rt.shieldHp > 0) {
      b.rt.shieldHp -= dmg;
      b.flashTimer = 0.1;
      b.flashColor = 0x7dd3fc;
      if (source === 'swat') sound.playArmorClink();
      if (b.rt.shieldHp <= 0) this.breakShield(b);
      return;
    }
    b.hp -= dmg;
    b.flashTimer = 0.11;
    b.flashColor = source === 'zap' ? 0x7dd3fc : 0xffffff;
    b.squashTimer = source === 'spray' ? 0.04 : 0.14;

    if (effArmor >= 0.3 && source === 'swat') {
      sound.playArmorClink();
    }

    if (knockback > 0) {
      const dx = b.x - fromX;
      const dz = b.z - fromZ;
      const len = Math.hypot(dx, dz) || 1;
      const kb = knockback * (b.isBoss ? 0.22 : 1);
      // Slight bias away from center-bottom (cakes)
      b.vx += (dx / len) * kb;
      b.vz += (dz / len) * kb - kb * 0.25;
    }

    // The golden scarab bolts the moment it is hit (but never gets away for free)
    if (b.hp > 0 && b.kind === 'golden') {
      const ang = Math.random() * Math.PI * 2;
      b.vx += Math.cos(ang) * 9;
      b.vz += Math.sin(ang) * 9;
      this.spawnCallout('OUCH! GOLD!', b.x, 1.2, b.z, '#FDE047', 0.95);
    }

    // Hilarious Turbo Roach panic sideways juke on first non-lethal hit!
    if (b.hp > 0 && b.kind === 'roach' && !b.juked && !b.isBoss && source !== 'trap') {
      b.juked = true;
      const dir = Math.random() < 0.5 ? -1 : 1;
      b.vx += dir * 6.2;
      b.vz -= 2.2;
      this.spawnCallout(pickRandom(MEME_WORDS.juke), b.x, 1.0, b.z, '#FDE047', 0.9);
    }

    if (b.hp <= 0) {
      this.killBug(b, source);
    }
  }

  private killBug(
    b: BugEntity,
    source: 'swat' | 'spray' | 'zap' | 'chancla' | 'golden' | 'trap' | 'vac' | 'gear'
  ) {
    const idx = this.bugs.indexOf(b);
    if (idx !== -1) this.bugs.splice(idx, 1);
    if (b.rt) this.endBossFight(b);
    this.worldGroup.remove(b.visual.root);
    this.disposeObject(b.visual.root);

    this.kills++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const rushLvl = this.save.empireLvls.sugarRush || 0;
    this.comboTimer = 2.6 + rushLvl * 0.35;

    // Trigger SUGAR RUSH fever every 10 combo streak!
    if (this.combo >= 10 && this.combo % 10 === 0 && this.sugarRushTimer <= 0.5) {
      this.sugarRushTimer = 6.0 + rushLvl * 1.2;
      sound.playSugarRush();
      this.showBanner('SUGAR RUSH!', '+50% COINS • TURBO SPEED!', 'rush');
    }

    // Coin calculation. Regular bugs pay very little (their share of the stage's kill budget); the golden
    // scarab pays a big fixed jackpot. Bounty / combo / rush only add modest bonuses on top.
    const bountyMult = 1 + (this.save.empireLvls.bounty || 0) * 0.1;
    const comboMult = 1 + Math.min(0.3, Math.floor(this.combo / 5) * 0.06);
    const sourceMult = source === 'golden' ? 1.25 : source === 'vac' ? 1.15 : source === 'zap' ? 1.1 : 1.0;
    const rushMult = this.sugarRushTimer > 0 ? 1.5 : 1.0;
    const isJackpot = b.kind === 'golden';
    let totalCoins: number;
    if (isJackpot) {
      totalCoins = Math.max(1, Math.round(goldenJackpot(econStage(this.level, this.waveIndex + 1)) * bountyMult));
      this.goldenCoinTotal += totalCoins;
      this.goldenCaught = true;
    } else {
      // fractional payouts are carried over so cheap bugs never round to a fake free coin
      this.payCarry += b.reward * this.killScale * bountyMult * comboMult * sourceMult * rushMult;
      totalCoins = Math.floor(this.payCarry);
      this.payCarry -= totalCoins;
      this.killCoinTotal += totalCoins;
    }

    // Spawn glossy bouncing 3D coins!
    if (totalCoins > 0) {
      const coinCount = Math.min(totalCoins, b.isBoss ? 10 : isJackpot ? 16 : totalCoins >= 20 ? 3 : 1);
      const perCoin = Math.floor(totalCoins / coinCount);
      let rem = totalCoins - perCoin * coinCount;
      for (let i = 0; i < coinCount; i++) {
        const val = perCoin + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        this.spawnCoin(b.x, Math.max(0.3, b.y), b.z, val);
      }
    }

    // Splat decal & burst
    if (source !== 'vac') {
      this.spawnSplat(b.x, b.z, b.splatColor, (b.isBoss ? 2.4 : 0.95) * Math.min(1.5, b.scale));
    }
    this.spawnBurst(b.x, Math.max(0.35, b.y), b.z, b.splatColor, b.isBoss ? 26 : 8, b.isBoss ? 6.0 : 3.3);

    if (source === 'vac') sound.playSlurp();
    else sound.playBugDeath(b.kind, b.isBoss, this.combo);

    // Punchy meme callouts (throttled for clean readability!)
    const now = performance.now();
    if (b.isBoss) {
      this.shakeAmp = 0.45;
      this.hitstop = 0.065;
      this.spawnConfetti(b.x, 1.4, b.z, 28);
      this.spawnCallout(pickRandom(MEME_WORDS.bosskill), b.x, 1.8, b.z, '#FACC15', 1.55, true);
    } else if (b.kind === 'golden') {
      this.goldenJackpotBlast(b, totalCoins);
    } else if (now - this.lastCalloutAt > 260) {
      const pool =
        source === 'chancla'
          ? MEME_WORDS.chanclakill
          : source === 'zap'
          ? MEME_WORDS.zapkill
          : source === 'golden'
          ? MEME_WORDS.goldenkill
          : source === 'spray'
          ? MEME_WORDS.spraykill
          : source === 'vac'
          ? MEME_WORDS.vackill
          : source === 'gear'
          ? MEME_WORDS.gearkill
          : MEME_WORDS.swatkill;
      const col =
        source === 'chancla'
          ? '#FB923C'
          : source === 'zap'
          ? '#38BDF8'
          : source === 'golden'
          ? '#FACC15'
          : source === 'spray'
          ? '#2DD4BF'
          : source === 'vac'
          ? '#F472B6'
          : source === 'gear'
          ? '#A5B4FC'
          : '#FFF9EE';
      if (source !== 'trap' || Math.random() < 0.35) {
        this.spawnCallout(pickRandom(pool), b.x, Math.max(0.8, b.y + 0.4), b.z, col, source === 'chancla' ? 1.25 : 0.98);
      }
    }
  }

  /** The surprise: the Disco Scarab bursts into a fountain of gold, rings, confetti and a big jackpot shout. */
  private goldenJackpotBlast(b: BugEntity, totalCoins: number) {
    this.shakeAmp = Math.max(this.shakeAmp, 0.42);
    this.hitstop = Math.max(this.hitstop, 0.09);
    this.spawnConfetti(b.x, 1.1, b.z, 44);
    this.spawnRing(b.x, b.z, '#FACC15', 0.3, 4.6, 0.55);
    this.spawnRing(b.x, b.z, '#FFFFFF', 0.2, 3.0, 0.4);
    this.spawnRing(b.x, b.z, '#FB923C', 0.4, 6.0, 0.75);
    this.spawnBurst(b.x, Math.max(0.5, b.y), b.z, '#FDE047', 34, 7.5);
    this.spawnBurst(b.x, Math.max(0.5, b.y), b.z, '#FFFFFF', 18, 4.5);
    // glittering gold sparks rain down for a moment
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 1.4;
      this.spawnParticle(b.x + Math.cos(a) * r, 0.9 + Math.random() * 1.4, b.z + Math.sin(a) * r, 0, -1.2 - Math.random(), 0, 0, 1.0, 0.16, 0.02, i % 2 ? '#FDE047' : '#FFFFFF', true);
    }
    this.delayed.push({
      t: 0.22,
      fn: () => {
        this.spawnRing(b.x, b.z, '#FDE047', 0.3, 5.2, 0.5);
        this.spawnConfetti(b.x, 1.6, b.z, 30);
      },
    });
    sound.playPartyHorn();
    sound.playCashRegister();
    this.showBanner('GOLDEN JACKPOT!', `+${totalCoins} COINS`, 'rush');
    this.spawnCallout(`JACKPOT +${totalCoins}!`, b.x, 1.5, b.z, '#FACC15', 1.6, true);
  }

  /** Swinging near the golden scarab spooks it: it jukes away (it is fast and slippery, but never untouchable). */
  private spookGolden(x: number, z: number) {
    for (const g of this.bugs) {
      if (g.kind !== 'golden' || g.hp <= 0) continue;
      const dx = g.x - x;
      const dz = g.z - z;
      const d = Math.hypot(dx, dz);
      if (d < 3.0 && Math.random() < 0.6) {
        const l = d || 1;
        // dash mostly sideways/away from the swing
        g.vx += (dx / l) * 6.5 + (Math.random() - 0.5) * 6;
        g.vz += (dz / l) * 6.5 + (Math.random() - 0.5) * 6;
        this.spawnRing(g.x, g.z, '#FDE047', 0.2, 1.1, 0.25);
        this.spawnCallout(pickRandom(['WHOOSH!', 'MISSED ME!', 'TOO SLOW!', 'NOPE!']), g.x, 1.3, g.z, '#FDE047', 0.95);
      }
    }
  }

  // ---------------- MAIN LOOP ----------------
  private glLost = false;
  private frameErrors = 0;

  private onContextLostEvt = (e: Event) => {
    e.preventDefault(); // required so the browser is allowed to restore the context later
    this.glLost = true;
    this.cb.onContextLost?.(true);
  };

  private onContextRestoredEvt = () => {
    this.glLost = false;
    this.lastFrame = performance.now();
    this.cb.onContextLost?.(false);
  };

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    if (this.glLost) {
      this.lastFrame = now;
      return;
    }
    try {
      this.frame(now);
      this.frameErrors = 0;
    } catch (err) {
      // One bad frame must never freeze the page silently: tolerate a few, then report a fatal error.
      this.frameErrors++;
      console.error('[BUZZ OFF CAKE] frame error', err);
      if (this.frameErrors >= 30) {
        this.disposed = true;
        if (this.rafId !== null) cancelAnimationFrame(this.rafId);
        this.cb.onFatal?.(err instanceof Error ? err.message : String(err));
      }
    }
  };

  private frame(now: number) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.phase === 'paused') {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.elapsed += rawDt;
    this.update(rawDt);
    this.renderer.render(this.scene, this.camera);
    this.updateProjectedDom();
  }

  private update(dt: number) {
    // Animate subtle ambient environment floaters
    if (this.env) {
      this.env.floaters.forEach((f, i) => {
        f.position.y += Math.sin(this.elapsed * 2.1 + i * 1.3) * dt * 0.18;
      });
    }

    if (this.phase === 'title') {
      for (const b of this.bugs) {
        if (!b.ambient) continue;
        b.orbitAngle = (b.orbitAngle || 0) + dt * 0.72;
        const r = b.orbitRadius || 3.4;
        const nx = Math.cos(b.orbitAngle) * r;
        const nz = 0.6 + Math.sin(b.orbitAngle) * (r * 0.62);
        b.visual.body.rotation.y = Math.atan2(nx - b.x, nz - b.z);
        b.x = nx;
        b.z = nz;
        b.y = 0.9 + Math.sin(this.elapsed * 5 + b.phase) * 0.18;
        b.visual.root.position.set(b.x, 0, b.z);
        b.visual.body.position.y = b.y;
        this.animateBugLimbs(b, dt);
      }
      this.updateTreats(dt);
      this.updateFx(dt);
      this.updateStrikeAnim(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.phase === 'victory' || this.phase === 'defeat') {
      this.updateTreats(dt);
      this.updateFx(dt);
      this.updateCamera(dt);
      return;
    }

    // --- ACTIVE GAMEPLAY ---
    for (const id of WEAPON_ORDER) {
      if (this.weaponCd[id] > 0) this.weaponCd[id] = Math.max(0, this.weaponCd[id] - dt);
    }

    // Continuous spray or comfy hold-to-swat
    if (this.pointerDown && !this.selectedTrapToBuild) {
      if (this.activeWeapon === 'spray') {
        this.tryFireWeapon(this.pointerWorld.x, this.pointerWorld.z, this.pointerIsTouch);
      } else {
        this.holdSwatTimer += dt;
        if (this.holdSwatTimer > 0.24 && this.weaponCd[this.activeWeapon] <= 0) {
          const aim = this.resolveAimPoint(this.pointerIsTouch);
          this.tryFireWeapon(aim.x, aim.z, this.pointerIsTouch);
        }
      }
    } else {
      // Recharge spray smoothly
      this.sprayFuel = Math.min(1, this.sprayFuel + dt * 0.34);
    }

    if (this.domeCd > 0) this.domeCd = Math.max(0, this.domeCd - dt);
    if (this.domeTimer > 0) {
      this.domeTimer = Math.max(0, this.domeTimer - dt);
      if (this.domeTimer === 0) {
        for (const tr of this.treats) tr.visual.dome.visible = false;
      }
    }

    this.updateEffects(dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.sugarRushTimer > 0) this.sugarRushTimer = Math.max(0, this.sugarRushTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.4);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }

    // Persist the wallet every few seconds (cheap: only when it changed)
    this.walletSaveTimer += dt;
    if (this.walletDirty && this.walletSaveTimer > 3) this.flushWallet();

    // Wave state machine
    if (this.inPrep) {
      if (!this.tutHold) this.prepTimer -= dt;
      if (this.prepTimer <= 0) {
        this.beginCurrentWave();
      }
    } else {
      this.waveElapsed += dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].time <= this.waveElapsed) {
        const task = this.spawnQueue.shift()!;
        const [sx, sz] = this.pickSpawnPos(task.edge);
        this.spawnBug(task.kind, sx, sz, task.boss);
      }

      // Check wave clear (ignore fleeing golden bug? No, wait until combat bugs cleared!)
      // The golden scarab is part of the wave: it either gets squashed or flies away (it always leaves within seconds)
      const activeCombatBugs = this.bugs.some((b) => !b.ambient);
      const queuedCombat = this.spawnQueue.length > 0;
      if (!activeCombatBugs && !queuedCombat) {
        this.onWaveCleared();
      }
    }

    this.updatePadsAndCursor();
    this.updateTraps(dt);
    this.updateBugs(dt);
    this.updateBossHazards(dt);
    this.updateTreats(dt);
    this.updateFx(dt);
    this.updateStrikeAnim(dt);
    this.updateCamera(dt);

    // Party clock + cake staling: the stage can never drag on forever
    this.updatePartyClock(dt);
    if (this.phase !== 'playing') return;

    // Check defeat: the moment ANY single cake is eaten the party is over and the stage is lost.
    if (this.treats.length > 0 && this.treats.some((t) => t.hp <= 0.0001)) {
      const eaten = this.treats.find((t) => t.hp <= 0.0001)!;
      this.spawnCallout('A CAKE WAS EATEN!', eaten.x, 2.2, eaten.z, '#EF4444', 1.5, true);
      this.finishLevel(false);
      return;
    }

    this.hudAccum += dt;
    if (this.hudAccum >= 0.065) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  /** Combined health of all cakes as 0..1 (sum of HP / sum of max HP). */
  private pooledFreshness(): number {
    let hp = 0;
    let max = 0;
    for (const t of this.treats) {
      hp += Math.max(0, t.hp);
      max += t.maxHp;
    }
    return max > 0 ? Math.min(1, hp / max) : 0;
  }

  private isHurry(): boolean {
    return this.timeTotal > 0 && this.timeLeft <= this.timeTotal * 0.2;
  }

  private updatePartyClock(dt: number) {
    if (this.timeTotal > 0) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 30 && this.timeWarn < 1 && this.timeTotal > 60) {
        this.timeWarn = 1;
        this.showBanner('30 SECONDS LEFT!', 'CAKES ARE GOING STALE FAST!', 'boss');
        this.shakeAmp = Math.max(this.shakeAmp, 0.12);
      }
      if (this.timeLeft <= 10 && this.timeWarn < 2) {
        this.timeWarn = 2;
        this.showBanner('10 SECONDS!', 'HURRY!', 'boss');
      }
      if (this.timeLeft <= 0) {
        this.finishLevel(false, true);
        return;
      }
    }

    // Cakes slowly get nibbled / go stale while a wave is running
    if (this.inPrep || this.domeTimer > 0) return;
    const rate = cakeDecayRate(this.level, this.waveIndex) * (this.isHurry() ? 2 : 1);
    this.decayFxTimer -= dt;
    const fx = this.decayFxTimer <= 0;
    if (fx) this.decayFxTimer = 1.8;
    for (const tr of this.treats) {
      if (tr.hp <= 0) continue;
      tr.hp = Math.max(0, tr.hp - tr.maxHp * rate * dt);
      if (tr.hp <= 0) {
        sound.playCakeKo();
        this.spawnCallout('STALE!', tr.x, 1.9, tr.z, '#EF4444', 1.3, true);
      } else if (fx) {
        this.spawnBurst(tr.x + (Math.random() - 0.5) * 0.8, 0.9, tr.z + (Math.random() - 0.5) * 0.8, tr.visual.crumbColor, 2, 1.2);
      }
    }
  }

  private onWaveCleared() {
    this.spawnQueue = [];
    // Collect any airborne coins right away
    for (const c of this.coinFxs) {
      if (!c.collected) {
        c.collected = true;
        this.coins += c.value;
      }
    }

    // Wave payout (Bakery Bank makes it bigger). It is a flat, stage-scaled amount: hoarding earns nothing extra.
    const payout = wavePayout(econStage(this.level, this.waveIndex + 1), this.save.empireLvls.interest || 0);
    this.coins += payout;
    this.waveCoinTotal += payout;

    const isLast = !this.level.endless && this.waveIndex >= this.level.waves.length - 1;
    if (isLast) {
      this.finishLevel(true);
      return;
    }

    const regenPct = (this.save.empireLvls.frosting || 0) * 0.035;
    for (const tr of this.treats) {
      if (tr.hp > 0) {
        if (regenPct > 0) tr.hp = Math.min(tr.maxHp, tr.hp + tr.maxHp * regenPct);
        tr.cheerTimer = 1.6;
        tr.squash = 0.25;
      }
    }

    // Weapons get a free partial recharge between waves (but never a full one!)
    for (const id of WEAPON_ORDER) {
      if (!this.save.unlockedTools.includes(id)) continue;
      this.weaponCharge[id] = Math.min(this.weaponMax(id), this.weaponCharge[id] + this.weaponMax(id) * 0.35);
    }

    sound.playWaveClear();
    sound.setBgmMode('play');
    this.showBanner('WAVE CLEAR!', `+${payout} COINS`, 'interest');
    this.spawnCallout(`+${payout} WAVE BONUS!`, 0, 2.0, 0, '#4ADE80', 1.25, true);

    this.waveIndex++;
    this.inPrep = true;
    this.prepTimer = 7.0;
    this.emitHud();
  }

  private finishLevel(victory: boolean, timeUp = false) {
    this.phase = victory ? 'victory' : 'defeat';
    this.pointerDown = false;
    this.selectedTrapToBuild = null;
    this.selectedTrapEntityId = null;
    this.cursorRing.visible = false;
    this.rangeRing.visible = false;
    platformBridge.gameplayStop();

    // Pooled freshness: every cake's HP summed up = 100%. A fallen cake simply contributes 0.
    const freshnessExact = this.pooledFreshness() * 100;
    const freshnessPct = Math.round(freshnessExact);
    const treatsAlive = this.treats.filter((t) => t.hp > 0).length;

    let stars = 0;
    if (victory) {
      // 3★ needs MORE than 95% of the combined cake health, 2★ from 60%, otherwise 1★
      stars = freshnessExact > 95 ? 3 : freshnessExact >= 60 ? 2 : 1;
      sound.playVictory();
      sound.setBgmMode('calm');
      platformBridge.happyTime(stars / 3);
      for (const tr of this.treats) {
        if (tr.hp > 0) tr.cheerTimer = 99;
      }
      this.spawnConfetti(0, 2.2, 0.5, 48);
    } else {
      sound.playDefeat();
      sound.setBgmMode('calm');
    }

    // Coins still flying towards the counter are already earned
    for (const c of this.coinFxs) {
      if (!c.collected && c.value > 0) {
        c.collected = true;
        this.coins += c.value;
      }
    }

    // ONE wallet: kills, the golden jackpot and wave payouts were already paid into it live during the
    // stage. Only the end-of-stage bonuses are added now. The receipt shows the whole gross income.
    const stage = econStage(this.level, this.waveIndex + 1);
    const firstClear = victory && !this.level.endless && !(this.save.stars[this.level.id] > 0);
    const bonusBase = clearBonus(stage);
    const cashFromKills = this.killCoinTotal;
    const cashFromGolden = this.goldenCoinTotal;
    const cashFromWaves = this.waveCoinTotal;
    const cashFromBonus = victory && !this.level.endless ? Math.round(bonusBase * (firstClear ? 1 : 0.55)) : 0;
    const cashFromFreshness = victory && !this.level.endless ? Math.round((freshnessPct / 100) * bonusBase * 0.4) : 0;
    const cashFromTime =
      victory && this.timeTotal > 0 ? Math.min(Math.round(15 + stage * 2), Math.round(this.timeLeft * 0.2)) : 0;
    const lateBonuses = cashFromBonus + cashFromFreshness + cashFromTime;
    const totalCashEarned = cashFromKills + cashFromGolden + cashFromWaves + lateBonuses;
    this.coins += lateBonuses;
    this.walletDirty = false;

    // Update persistent save (the wallet is already part of this.save)
    const nextSave: SaveData = {
      ...this.save,
      stars: { ...this.save.stars },
      unlockedTools: [...this.save.unlockedTools],
      totalKills: this.save.totalKills + this.kills,
    };

    let newlyUnlocked: ToolId | null = null;
    let unlockedEndless = false;

    if (this.level.endless) {
      nextSave.endlessBestWave = Math.max(nextSave.endlessBestWave, this.waveIndex + 1);
    } else if (victory) {
      nextSave.stars[this.level.id] = Math.max(nextSave.stars[this.level.id] || 0, stars);
      if (this.level.id < LEVELS.length) {
        nextSave.unlockedLevel = Math.max(nextSave.unlockedLevel, this.level.id + 1);
      } else if (!nextSave.endlessUnlocked) {
        nextSave.endlessUnlocked = true;
        unlockedEndless = true;
      }
      if (this.level.unlockTool && !nextSave.unlockedTools.includes(this.level.unlockTool)) {
        nextSave.unlockedTools.push(this.level.unlockTool);
        newlyUnlocked = this.level.unlockTool;
      }
    }

    this.save = nextSave;
    platformBridge.writeSave(nextSave);
    platformBridge.levelEnded(this.level.id, victory);
    this.emitHud();

    this.cb.onResult(
      {
        victory,
        levelId: this.level.id,
        levelName: this.level.name,
        endless: !!this.level.endless,
        waveReached: this.waveIndex + 1,
        stars,
        freshnessPct,
        treatsAlive,
        treatsTotal: this.treats.length,
        kills: this.kills,
        maxCombo: this.maxCombo,
        cashFromKills,
        cashFromGolden,
        cashFromWaves,
        cashFromFreshness,
        cashFromBonus,
        totalCashEarned,
        goldenCaught: this.goldenCaught,
        goldenSeen: this.goldenSeen,
        walletAfter: nextSave.bankCash,
        newlyUnlocked,
        unlockedEndless,
        timeUp,
        cashFromTime,
      },
      nextSave
    );
  }

  private updatePadsAndCursor() {
    const building = this.selectedTrapToBuild;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 6);
    for (const p of this.pads) {
      if (p.trapId !== null) continue;
      if (building) {
        const hovered = p.index === this.hoveredPadIndex;
        p.mat.color.set(hovered ? '#4ADE80' : '#86EFAC');
        p.mat.opacity = hovered ? 1.0 : 0.72 + pulse * 0.25;
        const sc = hovered ? 1.16 : 1.0 + pulse * 0.06;
        p.mesh.scale.setScalar(sc);
      } else {
        p.mat.color.set('#FFFFFF');
        p.mat.opacity = this.inPrep ? 0.65 : 0.34;
        p.mesh.scale.setScalar(1);
      }
    }

    // Range preview ring
    if (building && this.hoveredPadIndex !== null) {
      const p = this.pads[this.hoveredPadIndex];
      const r = this.getTrapRange(building, 1);
      this.rangeRing.visible = true;
      this.rangeRing.position.set(p.x, 0.04, p.z);
      this.rangeRing.scale.setScalar(r);
      this.rangeRingMat.color.set(TRAPS[building].color);
    } else if (this.selectedTrapEntityId !== null) {
      const tr = this.traps.find((t) => t.id === this.selectedTrapEntityId);
      if (tr) {
        this.rangeRing.visible = true;
        this.rangeRing.position.set(tr.x, 0.04, tr.z);
        this.rangeRing.scale.setScalar(this.getTrapRange(tr.kind, tr.tier));
        this.rangeRingMat.color.set(TRAPS[tr.kind].color);
      } else {
        this.rangeRing.visible = false;
      }
    } else {
      this.rangeRing.visible = false;
    }

    // Desktop subtle weapon radius cursor ring
    if (!this.pointerIsTouch && this.pointerOnTable && !building && this.phase === 'playing') {
      const st = this.getWeaponStats(this.activeWeapon);
      this.cursorRing.visible = true;
      const wo = this.windOffset();
      this.cursorRing.position.set(this.pointerWorld.x + wo.x, 0.045, this.pointerWorld.z + wo.z);
      this.cursorRing.scale.setScalar(st.radius);
      this.cursorRingMat.color.set(this.deafT > 0 ? '#9CA3AF' : this.wind ? '#7DD3FC' : st.def.color);
      this.cursorRingMat.opacity = this.deafT > 0 ? 0.15 : this.weaponCd[this.activeWeapon] > 0 ? 0.2 : 0.45;
    } else {
      this.cursorRing.visible = false;
    }
  }

  // ================= BOSS KITS: signature moves, hazards & counter-play =================
  private lvlNo(): number {
    return this.level.endless ? 26 : this.level.id;
  }

  /** Pause between two boss moves: shorter on later stages and when enraged. */
  private bossInterval(b: BugEntity): number {
    const base = Math.max(2.6, 4.9 - this.lvlNo() * 0.075);
    return (base + Math.random() * 1.1) * (b.rt?.enraged ? 0.7 : 1);
  }

  private bossBusy(b: BugEntity): boolean {
    return !!b.rt && !!b.rt.act && b.rt.act.phase !== 'rec';
  }

  private makeBossRt(def: BossDef): BossRt | undefined {
    const kit = BOSS_KITS[def.baseKind];
    if (!kit) return undefined;
    return {
      kit,
      cd: 3.2 + Math.random() * 0.8,
      bag: [],
      act: null,
      enraged: false,
      shieldHp: 0,
      shieldMax: 0,
      shieldT: 0,
      shieldMesh: null,
      under: false,
    };
  }

  // ----- telegraph helpers -----
  private makeDisc(x: number, z: number, r: number, color: string, opacity = 0.3): THREE.Mesh {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 36), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.055, z);
    mesh.scale.setScalar(r);
    const edgeMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    const edge = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), edgeMat);
    edge.position.z = 0.005;
    mesh.add(edge);
    this.worldGroup.add(mesh);
    return mesh;
  }

  private makeLane(x: number, z: number, dx: number, dz: number, len: number, w: number, color: string): THREE.Mesh {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.placeLane(mesh, x, z, dx, dz, len, w);
    this.worldGroup.add(mesh);
    return mesh;
  }

  private placeLane(mesh: THREE.Mesh, x: number, z: number, dx: number, dz: number, len: number, w: number) {
    mesh.rotation.set(-Math.PI / 2, 0, Math.atan2(-dx, -dz));
    mesh.position.set(x + dx * len * 0.5, 0.055, z + dz * len * 0.5);
    mesh.scale.set(w, len, 1);
  }

  private clearTele(act: BossAct) {
    for (const m of act.tele) {
      this.worldGroup.remove(m);
      this.disposeObject(m);
    }
    act.tele = [];
  }

  private lerp(a: number, b: number, t: number) {
    return a + (b - a) * t;
  }

  // ----- trap helpers -----
  private jamTrap(tr: TrapEntity, secs: number, color: string) {
    if (this.isLure(tr.kind)) return;
    tr.jam = Math.max(tr.jam ?? 0, secs);
    tr.jamColor = color;
  }

  /** Boss attacks cripple a trap (wear + jam) but never destroy it outright. */
  private bossHurtTrap(tr: TrapEntity, pct: number, jamSecs: number, color: string, text?: string) {
    tr.dur = Math.max(tr.maxDur * 0.05, tr.dur - tr.maxDur * pct);
    tr.warned = false;
    this.jamTrap(tr, jamSecs, color);
    this.spawnBurst(tr.x, 0.8, tr.z, color, 8, 3);
    if (text) this.spawnCallout(text, tr.x, 1.7, tr.z, color, 1.0, true);
  }

  private tickJam(tr: TrapEntity, dt: number) {
    tr.jam = (tr.jam ?? 0) - dt;
    if (tr.jam > 0) {
      if (!tr.jamMesh || tr.jamMesh.parent !== tr.visual.root) {
        const mat = new THREE.MeshBasicMaterial({
          color: tr.jamColor ?? '#CBD5E1',
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), mat);
        mesh.position.y = 0.6;
        tr.visual.root.add(mesh);
        tr.jamMesh = mesh;
      }
      const mat = tr.jamMesh.material as THREE.MeshBasicMaterial;
      mat.color.set(tr.jamColor ?? '#CBD5E1');
      mat.opacity = 0.3 + Math.sin(this.elapsed * 12) * 0.1;
      if (Math.random() < dt * 3) this.spawnParticle(tr.x + (Math.random() - 0.5) * 0.6, 1.2, tr.z + (Math.random() - 0.5) * 0.6, 0, 0.8, 0, 0, 0.5, 0.12, 0.02, '#FDE047', true);
    } else {
      this.dropJamMesh(tr);
    }
  }

  private dropJamMesh(tr: TrapEntity) {
    if (!tr.jamMesh) return;
    tr.jamMesh.parent?.remove(tr.jamMesh);
    this.disposeObject(tr.jamMesh);
    tr.jamMesh = undefined;
    tr.jam = 0;
  }

  private flingTrap(tr: TrapEntity, pad: PadEntity) {
    const old = this.pads[tr.padIndex];
    if (old) {
      old.trapId = null;
      old.mesh.visible = true;
    }
    pad.trapId = tr.id;
    pad.mesh.visible = false;
    tr.padIndex = pad.index;
    tr.fly = { t: 0, dur: 0.95, sx: tr.x, sz: tr.z, ex: pad.x, ez: pad.z };
    this.dropJamMesh(tr);
    if (this.selectedTrapEntityId === tr.id) {
      this.selectedTrapEntityId = null;
      this.rangeRing.visible = false;
    }
    this.emitHud();
  }

  private updateFlyingTrap(tr: TrapEntity, dt: number) {
    const f = tr.fly;
    if (!f) return;
    f.t += dt;
    const p = Math.min(1, f.t / f.dur);
    tr.visual.root.position.set(this.lerp(f.sx, f.ex, p), Math.sin(p * Math.PI) * 2.6, this.lerp(f.sz, f.ez, p));
    tr.visual.root.rotation.y += dt * 16;
    if (p >= 1) {
      tr.x = f.ex;
      tr.z = f.ez;
      tr.fly = undefined;
      tr.visual.root.position.set(tr.x, 0, tr.z);
      tr.visual.root.rotation.y = 0;
      tr.popScale = 1.35;
      this.spawnRing(tr.x, tr.z, '#FACC15', 0.3, 1.5, 0.3);
      this.bossHurtTrap(tr, 0.12, 1.6, '#FACC15', 'DAZED!');
      sound.playTrapLand();
    }
  }

  // ----- cake helpers -----
  private bossHitCake(b: BugEntity | null, t: TreatEntity, mult: number, dmgOverride?: number) {
    if (t.hp <= 0) return;
    if (this.domeTimer > 0) {
      this.spawnRing(t.x, t.z, '#7DD3FC', 0.5, 1.8, 0.3);
      return;
    }
    const dmg = dmgOverride ?? (b ? b.biteDamage * mult : 10 * mult);
    t.hp = Math.max(0, t.hp - dmg);
    t.ouchTimer = 0.34;
    t.squash = -0.26;
    this.damageFlash = Math.min(0.85, this.damageFlash + 0.42);
    this.shakeAmp = Math.max(this.shakeAmp, 0.2);
    this.spawnBurst(t.x, 0.8, t.z, t.visual.crumbColor, 7, 3);
    if (t.hp <= 0) {
      sound.playCakeKo();
      this.spawnCallout('OH NO!', t.x, 1.9, t.z, '#EF4444', 1.35, true);
    } else {
      sound.playBite();
    }
  }

  private bossShockwave(b: BugEntity, x: number, z: number, R: number, color: string, cakeMult: number, wearPct: number, jam: number) {
    this.spawnRing(x, z, color, 0.4, R * 1.05, 0.38);
    this.spawnRing(x, z, '#FFFFFF', 0.2, R * 0.75, 0.28);
    this.spawnBurst(x, 0.5, z, color, 16, 5);
    this.shakeAmp = Math.max(this.shakeAmp, 0.42);
    sound.playSlam();
    for (const tr of this.traps) {
      if (tr.fly) continue;
      if (Math.hypot(tr.x - x, tr.z - z) <= R + 0.35) this.bossHurtTrap(tr, wearPct, jam, color, 'JAMMED!');
    }
    for (const t of this.treats) {
      if (t.hp > 0 && Math.hypot(t.x - x, t.z - z) <= R + t.visual.radius * 0.5) this.bossHitCake(b, t, cakeMult);
    }
  }

  private dizzy(b: BugEntity, stun: number, vuln: number, text: string) {
    b.stunTimer = Math.max(b.stunTimer, stun);
    b.vulnTimer = Math.max(b.vulnTimer ?? 0, vuln);
    this.spawnCallout(text, b.x, 2.3, b.z, '#FDE047', 1.2, true);
    this.spawnRing(b.x, b.z, '#FDE047', 0.4, 1.8, 0.45);
  }

  // ----- AI core -----
  private pickBossMove(b: BugEntity): BossMoveSpec | null {
    const rt = b.rt!;
    const moves = rt.kit.moves;
    for (let tries = 0; tries < moves.length * 2; tries++) {
      if (rt.bag.length === 0) {
        rt.bag = moves.map((_, i) => i).sort(() => Math.random() - 0.5);
      }
      const spec = moves[rt.bag.pop()!];
      if (this.bossMoveUsable(b, spec)) return spec;
    }
    return null;
  }

  private bossMoveUsable(b: BugEntity, spec: BossMoveSpec): boolean {
    const treat = this.findNearestTreat(b.x, b.z);
    if (!treat) return false;
    const dist = Math.hypot(treat.x - b.x, treat.z - b.z);
    const others = this.bugs.filter((o) => o !== b && o.kind !== 'golden' && !o.ambient).length;
    switch (spec.id) {
      case 'charge':
        return dist > 3;
      case 'leap':
        return dist > 3.2;
      case 'snatch':
        return this.traps.some((t) => !t.fly && !this.isLure(t.kind));
      case 'web':
        return this.domeTimer <= 0 && this.treats.some((t) => t.hp > 0 && !t.webbed);
      case 'spit':
        return this.domeTimer <= 0;
      case 'lob':
        return this.domeTimer <= 0 || this.traps.length > 0;
      case 'summon':
        return this.bugs.length < 30;
      case 'shield':
        return b.rt!.shieldHp <= 0 && b.hp < b.maxHp * 0.97;
      case 'gust':
        return !this.wind && this.deafT <= 0;
      case 'screech':
        return this.deafT <= 0 && !this.wind;
      case 'rally':
        return others >= 3;
      case 'cloud':
        return this.clouds.length < 3;
      default:
        return true;
    }
  }

  private startBossMove(b: BugEntity, spec: BossMoveSpec) {
    const rt = b.rt!;
    const treat = this.findNearestTreat(b.x, b.z);
    if (!treat) return;
    const wind = MOVE_WIND[spec.id] * (rt.enraged ? 0.85 : 1);
    const act: BossAct = {
      spec,
      phase: 'wind',
      t: 0,
      wind,
      rec: MOVE_REC[spec.id],
      dirX: 0,
      dirZ: 1,
      len: 0,
      speed: 0,
      sx: b.x,
      sz: b.z,
      ex: b.x,
      ez: b.z,
      trapId: null,
      hit: new Set<number>(),
      tele: [],
      tick: 0,
    };
    rt.act = act;
    b.dashTimer = 0;
    this.spawnCallout(spec.shout, b.x, 2.15, b.z, spec.color, 1.3, true);
    const dx = treat.x - b.x;
    const dz = treat.z - b.z;
    const dist = Math.hypot(dx, dz) || 1;
    const col = spec.color;

    switch (spec.id) {
      case 'charge': {
        act.dirX = dx / dist;
        act.dirZ = dz / dist;
        act.len = Math.min(9.5, dist + 0.8);
        const w = Math.max(1.3, b.radius * 1.5);
        act.tele.push(this.makeLane(b.x, b.z, act.dirX, act.dirZ, act.len, w, col));
        break;
      }
      case 'slam': {
        act.len = 2.5 + b.scale * 0.35;
        act.tele.push(this.makeDisc(b.x, b.z, act.len, col));
        break;
      }
      case 'leap': {
        const stand = treat.visual.radius + b.radius * 0.5 + 0.3;
        act.ex = treat.x - (dx / dist) * stand;
        act.ez = treat.z - (dz / dist) * stand;
        act.len = 2.1;
        act.tele.push(this.makeDisc(act.ex, act.ez, act.len, col));
        break;
      }
      case 'blink': {
        const base = Math.atan2(b.z - treat.z, b.x - treat.x);
        const a = base + (Math.random() - 0.5) * 2.4;
        const d = treat.visual.radius + b.radius * 0.5 + 0.55;
        act.ex = Math.max(-TABLE_W / 2, Math.min(TABLE_W / 2, treat.x + Math.cos(a) * d));
        act.ez = Math.max(-TABLE_D / 2, Math.min(TABLE_D / 2 - 0.6, treat.z + Math.sin(a) * d));
        act.tele.push(this.makeDisc(act.ex, act.ez, 1.1, col, 0.4));
        break;
      }
      case 'snatch': {
        const cands = this.traps.filter((t) => !t.fly && !this.isLure(t.kind));
        cands.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
        const pick = cands[Math.min(cands.length - 1, Math.floor(Math.random() * Math.min(2, cands.length)))];
        act.trapId = pick ? pick.id : null;
        if (pick) act.tele.push(this.makeDisc(pick.x, pick.z, 1.0, col, 0.35));
        break;
      }
      case 'cloud': {
        const near = this.traps
          .filter((t) => !t.fly && !this.isLure(t.kind))
          .sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        act.ex = near ? near.x : treat.x;
        act.ez = near ? near.z : treat.z;
        act.len = 2.1;
        act.tele.push(this.makeDisc(act.ex, act.ez, act.len, col, 0.28));
        break;
      }
      default:
        this.spawnRing(b.x, b.z, col, 0.4, 2.3, Math.max(0.4, wind));
        break;
    }
  }

  private interruptBossMove(b: BugEntity) {
    const rt = b.rt!;
    if (rt.act) this.clearTele(rt.act);
    rt.act = null;
    rt.cd = 2.2;
    this.spawnCallout('INTERRUPTED!', b.x, 2.2, b.z, '#FDE047', 1.2, true);
    this.spawnRing(b.x, b.z, '#FDE047', 0.4, 2.0, 0.4);
    sound.playArmorClink();
  }

  private finishBossMove(b: BugEntity, act: BossAct, cdScale = 1) {
    this.clearTele(act);
    const rt = b.rt!;
    rt.act = null;
    rt.cd = this.bossInterval(b) * cdScale;
  }

  private updateBossAI(b: BugEntity, dt: number) {
    const rt = b.rt;
    if (!rt) return;

    // Enrage at half health: faster, nastier, shorter pauses
    if (!rt.enraged && b.hp < b.maxHp * 0.5) {
      rt.enraged = true;
      b.speed *= 1.2;
      this.showBanner(`${b.bossDef?.name ?? 'BOSS'} IS ENRAGED!`, 'FASTER & MEANER!', 'boss');
      this.shakeAmp = Math.max(this.shakeAmp, 0.35);
      this.spawnRing(b.x, b.z, '#EF4444', 0.5, 4.4, 0.6);
      sound.playBossRage();
    }

    // Shell upkeep
    if (rt.shieldMesh) {
      rt.shieldT -= dt;
      const mat = rt.shieldMesh.material as THREE.MeshBasicMaterial;
      const frac = Math.max(0, rt.shieldHp / Math.max(1, rt.shieldMax));
      mat.opacity = 0.16 + frac * 0.3 + Math.sin(this.elapsed * 9) * 0.04;
      if (rt.shieldT <= 0 && rt.shieldHp > 0) {
        rt.shieldHp = 0;
        this.dropShield(b);
      }
    }

    if (rt.under) b.stunTimer = 0;
    const act = rt.act;
    if (act) {
      const interruptible = act.phase === 'wind' || (act.phase === 'go' && act.spec.id === 'charge');
      if (interruptible && b.stunTimer > 0.28 && !rt.under) {
        this.interruptBossMove(b);
        return;
      }
      const airborne = act.phase === 'go' && (act.spec.id === 'leap' || act.spec.id === 'burrow');
      if (b.stunTimer > 0 && !airborne) return;
      this.tickBossAct(b, act, dt);
      return;
    }
    if (b.stunTimer > 0) return;
    rt.cd -= dt;
    if (rt.cd <= 0) {
      const spec = this.pickBossMove(b);
      if (spec) this.startBossMove(b, spec);
      else rt.cd = 0.9;
    }
  }

  private tickBossAct(b: BugEntity, act: BossAct, dt: number) {
    act.t += dt;
    if (act.phase === 'wind') {
      this.windupBoss(b, act, dt);
      if (act.t >= act.wind) {
        act.t = 0;
        this.executeBossMove(b, act);
      }
    } else if (act.phase === 'go') {
      this.runBossMove(b, act, dt);
    } else if (act.t >= act.rec) {
      this.finishBossMove(b, act);
    }
  }

  private windupBoss(b: BugEntity, act: BossAct, dt: number) {
    const pulse = 0.2 + 0.2 * (0.5 + 0.5 * Math.sin(act.t * 18));
    for (const m of act.tele) (m.material as THREE.MeshBasicMaterial).opacity = pulse + (act.t / Math.max(0.1, act.wind)) * 0.22;
    const id = act.spec.id;

    if (id === 'charge') {
      // keep aiming at the cake until the last third of the wind-up, then lock the lane
      if (act.t < act.wind * 0.65) {
        const t = this.findNearestTreat(b.x, b.z);
        if (t) {
          const dx = t.x - b.x;
          const dz = t.z - b.z;
          const d = Math.hypot(dx, dz) || 1;
          act.dirX = dx / d;
          act.dirZ = dz / d;
          act.len = Math.min(9.5, d + 0.8);
          const w = Math.max(1.3, b.radius * 1.5);
          this.placeLane(act.tele[0], b.x, b.z, act.dirX, act.dirZ, act.len, w);
        }
      }
      b.vx = 0;
      b.vz = 0;
    } else if (id === 'snatch') {
      const tr = this.traps.find((t) => t.id === act.trapId);
      act.tick -= dt;
      if (tr && act.tick <= 0) {
        act.tick = 0.14;
        this.spawnLightning(new THREE.Vector3(b.x, 0.9, b.z), new THREE.Vector3(tr.x, 0.9, tr.z), act.spec.color);
      }
    } else if (id === 'burrow') {
      if (Math.random() < dt * 22) this.spawnParticle(b.x + (Math.random() - 0.5) * 1.2, 0.2, b.z + (Math.random() - 0.5) * 1.2, 0, 1.6, 0, -4, 0.5, 0.2, 0.05, act.spec.color, true);
    }
  }

  private executeBossMove(b: BugEntity, act: BossAct) {
    const rt = b.rt!;
    const spec = act.spec;
    const col = spec.color;
    const lvl = this.lvlNo();
    const treat = this.findNearestTreat(b.x, b.z);
    act.phase = 'rec';
    act.t = 0;

    switch (spec.id) {
      case 'charge':
        act.phase = 'go';
        act.speed = Math.max(6.4, b.speed * 4.6);
        break;
      case 'leap':
        act.phase = 'go';
        act.sx = b.x;
        act.sz = b.z;
        break;
      case 'burrow':
        act.phase = 'go';
        rt.under = true;
        b.visual.root.visible = false;
        b.stunTimer = 0;
        act.speed = Math.max(4.6, b.speed * 3.4);
        this.spawnBurst(b.x, 0.3, b.z, col, 14, 4);
        this.spawnRing(b.x, b.z, col, 0.3, 2.0, 0.45);
        break;
      case 'slam': {
        this.clearTele(act);
        this.bossShockwave(b, b.x, b.z, act.len, col, 1.15, 0.3, 2.4);
        b.vulnTimer = Math.max(b.vulnTimer ?? 0, 1.4);
        break;
      }
      case 'gust': {
        const base = treat ? Math.atan2(treat.z - b.z, treat.x - b.x) : Math.PI / 2;
        const ang = base + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2) + (Math.random() - 0.5) * 0.7;
        const dur = rt.enraged ? 5.2 : 4.4;
        this.wind = { t: dur, max: dur, dx: Math.cos(ang), dz: Math.sin(ang), color: col };
        this.showBanner('GUST!', 'AIM AGAINST THE WIND', 'info');
        for (let i = 0; i < 3; i++) this.spawnRing(b.x, b.z, col, 0.4 + i * 0.3, 5 + i * 1.4, 0.5 + i * 0.12);
        this.shakeAmp = Math.max(this.shakeAmp, 0.22);
        sound.playGust();
        break;
      }
      case 'screech': {
        this.deafT = 2.8 + (rt.enraged ? 0.6 : 0) + (lvl > 20 ? 0.4 : 0);
        this.showBanner('EARS RINGING!', 'WEAPONS SILENT - USE TRAPS!', 'info');
        for (let i = 0; i < 4; i++) this.spawnRing(b.x, b.z, col, 0.3 + i * 0.2, 6 + i * 1.5, 0.5 + i * 0.14);
        for (const t of this.treats) if (t.hp > 0) t.ouchTimer = 0.6;
        this.shakeAmp = Math.max(this.shakeAmp, 0.3);
        sound.playScreech();
        break;
      }
      case 'web': {
        const cands = this.treats.filter((t) => t.hp > 0 && !t.webbed).sort((p, q) => q.hp - p.hp);
        const t = cands[0];
        if (t) this.fireShot('web', b, t.x, t.z, { dur: 0.85, arc: 1.0, dmg: 0, color: col, treatId: t.id, size: 0.3 });
        break;
      }
      case 'snatch': {
        const tr = this.traps.find((x) => x.id === act.trapId);
        this.clearTele(act);
        if (tr && !tr.fly) {
          const free = this.pads
            .filter((p) => p.trapId === null)
            .sort((p, q) => Math.hypot(q.x - b.x, q.z - b.z) - Math.hypot(p.x - b.x, p.z - b.z));
          const pad = free[Math.floor(Math.random() * Math.min(3, free.length))];
          this.spawnLightning(new THREE.Vector3(b.x, 0.9, b.z), new THREE.Vector3(tr.x, 0.9, tr.z), '#FFFFFF');
          if (pad) {
            this.spawnCallout('YANKED!', tr.x, 1.9, tr.z, col, 1.2, true);
            this.flingTrap(tr, pad);
          } else {
            this.bossHurtTrap(tr, 0.2, 4, col, 'STUCK!');
          }
          sound.playGlue();
        }
        break;
      }
      case 'cloud': {
        this.clearTele(act);
        this.spawnCloud(act.ex, act.ez, act.len, col);
        break;
      }
      case 'spit': {
        const alive = this.treats.filter((t) => t.hp > 0);
        const n = Math.min(4, 2 + (lvl >= 14 ? 1 : 0) + (rt.enraged ? 1 : 0));
        for (let i = 0; i < n && alive.length > 0; i++) {
          const t = alive[i % alive.length];
          const tx = t.x + (Math.random() - 0.5) * 0.7;
          const tz = t.z + (Math.random() - 0.5) * 0.7;
          const d = Math.hypot(tx - b.x, tz - b.z);
          this.fireShot('spit', b, tx, tz, { dur: Math.max(0.95, Math.min(2.6, d / 3.3)), arc: 0.35, dmg: b.biteDamage * 0.75, color: col, delay: i * 0.3, treatId: t.id, size: 0.24 });
        }
        break;
      }
      case 'lob': {
        const n = Math.min(3, 1 + (lvl >= 16 ? 1 : 0) + (rt.enraged ? 1 : 0));
        const cands = this.traps.filter((t) => !t.fly).sort(() => Math.random() - 0.5);
        for (let i = 0; i < n; i++) {
          const tr = cands[i];
          if (tr) {
            this.fireShot('bomb', b, tr.x, tr.z, { dur: 1.6, arc: 2.8, dmg: 0, color: col, delay: i * 0.45, trapId: tr.id, size: 0.3, marker: true });
          } else if (treat && this.domeTimer <= 0) {
            this.fireShot('bomb', b, treat.x, treat.z, { dur: 1.6, arc: 2.8, dmg: b.biteDamage * 0.9, color: col, delay: i * 0.45, treatId: treat.id, size: 0.3, marker: true });
          }
        }
        break;
      }
      case 'summon': {
        const kind: BugKind = spec.minion ?? b.bossDef?.summonKind ?? b.kind;
        const cnt = 2 + (lvl >= 12 ? 1 : 0) + (rt.enraged ? 1 : 0);
        for (let i = 0; i < cnt && this.bugs.length < 34; i++) {
          const a = (i / cnt) * Math.PI * 2 + Math.random();
          this.spawnBug(kind, Math.max(-5.8, Math.min(5.8, b.x + Math.cos(a) * 1.4)), Math.max(-4.0, Math.min(2.5, b.z + Math.sin(a) * 1.4)));
        }
        this.spawnBurst(b.x, 0.8, b.z, col, 14, 4);
        break;
      }
      case 'shield': {
        this.dropShield(b);
        rt.shieldMax = b.maxHp * (0.07 + lvl * 0.0015);
        rt.shieldHp = rt.shieldMax;
        rt.shieldT = 7.5;
        const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
        const sc = Math.max(1.2, b.radius * 1.25);
        mesh.scale.setScalar(sc);
        mesh.position.y = 0.5 * b.scale;
        b.visual.root.add(mesh);
        rt.shieldMesh = mesh;
        sound.playShieldUp();
        break;
      }
      case 'blink': {
        this.spawnBurst(b.x, 0.8, b.z, col, 14, 4);
        this.spawnRing(b.x, b.z, col, 0.3, 2, 0.35);
        b.x = act.ex;
        b.z = act.ez;
        b.vx = 0;
        b.vz = 0;
        b.biteTimer = 0.2;
        this.clearTele(act);
        this.spawnBurst(b.x, 0.8, b.z, col, 14, 4);
        this.spawnRing(b.x, b.z, col, 0.3, 2, 0.35);
        sound.playBlink();
        break;
      }
      case 'rally': {
        this.spawnRing(b.x, b.z, col, 0.4, 4.6, 0.55);
        for (const o of this.bugs) {
          if (o.kind === 'golden' || o.ambient) continue;
          if (Math.hypot(o.x - b.x, o.z - b.z) < 4.6) o.hasteTimer = 3.8;
        }
        break;
      }
    }
  }

  private runBossMove(b: BugEntity, act: BossAct, dt: number) {
    const rt = b.rt!;
    const spec = act.spec;
    if (spec.id === 'charge') {
      const sp = act.speed * Math.max(0.55, b.slowFactor);
      const step = sp * dt;
      b.x += act.dirX * step;
      b.z += act.dirZ * step;
      b.vx = 0;
      b.vz = 0;
      act.len -= step;
      if (Math.random() < dt * 40) this.spawnParticle(b.x, 0.3, b.z, 0, 1, 0, -2, 0.4, 0.18, 0.04, spec.color, true);
      for (const tr of this.traps) {
        if (act.hit.has(tr.id) || tr.fly) continue;
        if (Math.hypot(tr.x - b.x, tr.z - b.z) < b.radius * 0.85 + 0.55) {
          act.hit.add(tr.id);
          this.bossHurtTrap(tr, 0.38, 3.2, spec.color, 'SMASHED!');
          this.shakeAmp = Math.max(this.shakeAmp, 0.3);
          sound.playTrapLand();
        }
      }
      const tt = this.findNearestTreat(b.x, b.z);
      const hitCake = !!tt && Math.hypot(tt.x - b.x, tt.z - b.z) <= tt.visual.radius + b.radius * 0.6;
      if (act.len <= 0 || hitCake) {
        if (hitCake && tt) this.bossHitCake(b, tt, 1.6);
        this.shakeAmp = Math.max(this.shakeAmp, 0.3);
        this.spawnRing(b.x, b.z, spec.color, 0.4, 2.4, 0.4);
        this.clearTele(act);
        // the big counter-play window: a charging boss is spent afterwards
        this.dizzy(b, 1.9, 2.6, 'EXHAUSTED!');
        this.finishBossMove(b, act, 0.8);
      }
    } else if (spec.id === 'leap') {
      const dur = 0.95;
      const p = Math.min(1, act.t / dur);
      b.x = this.lerp(act.sx, act.ex, p);
      b.z = this.lerp(act.sz, act.ez, p);
      b.vx = 0;
      b.vz = 0;
      b.hopProgress = p < 1 ? p : -1;
      for (const m of act.tele) m.scale.setScalar(act.len * (0.85 + 0.15 * Math.sin(act.t * 20)));
      if (p >= 1) {
        this.clearTele(act);
        this.bossShockwave(b, b.x, b.z, act.len, spec.color, 1.1, 0.22, 1.8);
        this.dizzy(b, 1.3, 2.0, 'DIZZY!');
        this.finishBossMove(b, act, 0.85);
      }
    } else if (spec.id === 'burrow') {
      const t = this.findNearestTreat(b.x, b.z);
      b.stunTimer = 0;
      b.vx = 0;
      b.vz = 0;
      let arrived = !t;
      if (t) {
        const dx = t.x - b.x;
        const dz = t.z - b.z;
        const d = Math.hypot(dx, dz) || 1;
        const stop = t.visual.radius + b.radius * 0.6 + 0.2;
        if (d > stop) {
          b.x += (dx / d) * act.speed * dt;
          b.z += (dz / d) * act.speed * dt;
        } else arrived = true;
      }
      act.tick -= dt;
      if (act.tick <= 0) {
        act.tick = 0.16;
        for (let i = 0; i < 3; i++) this.spawnParticle(b.x + (Math.random() - 0.5) * 0.8, 0.12, b.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.4, 1.8, (Math.random() - 0.5) * 1.4, -6, 0.5, 0.2, 0.05, spec.color, true);
      }
      if (arrived || act.t > 2.1) {
        rt.under = false;
        b.visual.root.visible = true;
        this.bossShockwave(b, b.x, b.z, 2.1, spec.color, 1.1, 0.25, 2.0);
        this.dizzy(b, 1.1, 2.4, 'SURFACED!');
        this.finishBossMove(b, act, 0.9);
      }
    }
  }

  private dropShield(b: BugEntity) {
    const rt = b.rt;
    if (!rt?.shieldMesh) return;
    rt.shieldMesh.parent?.remove(rt.shieldMesh);
    this.disposeObject(rt.shieldMesh);
    rt.shieldMesh = null;
  }

  private breakShield(b: BugEntity) {
    const rt = b.rt!;
    rt.shieldHp = 0;
    this.dropShield(b);
    this.spawnBurst(b.x, 0.9, b.z, rt.act?.spec.color ?? '#7DD3FC', 22, 5);
    this.spawnRing(b.x, b.z, '#FFFFFF', 0.4, 3.2, 0.45);
    sound.playShieldBreak();
    this.dizzy(b, 1.3, 3.6, 'SHELL CRACKED!');
  }

  // ----- projectiles (spit / bombs / web shots) -----
  private fireShot(
    kind: BossShot['kind'],
    b: BugEntity,
    tx: number,
    tz: number,
    o: { dur: number; arc: number; dmg: number; color: string; delay?: number; treatId?: number; trapId?: number; size?: number; marker?: boolean }
  ) {
    const mat = new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.95 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mat);
    const size = o.size ?? 0.25;
    mesh.scale.setScalar(size);
    mesh.position.set(b.x, 1.1, b.z);
    mesh.visible = !(o.delay && o.delay > 0);
    this.worldGroup.add(mesh);
    const marker = o.marker ? this.makeDisc(tx, tz, 1.25, o.color, 0.26) : null;
    this.shots.push({
      kind,
      mesh,
      marker,
      sx: b.x,
      sz: b.z,
      tx,
      tz,
      x: b.x,
      z: b.z,
      t: -(o.delay ?? 0),
      dur: o.dur,
      arc: o.arc,
      dmg: o.dmg,
      color: o.color,
      treatId: o.treatId ?? null,
      trapId: o.trapId ?? null,
      size,
    });
  }

  private removeShot(s: BossShot) {
    const i = this.shots.indexOf(s);
    if (i !== -1) this.shots.splice(i, 1);
    this.worldGroup.remove(s.mesh);
    this.disposeObject(s.mesh);
    if (s.marker) {
      this.worldGroup.remove(s.marker);
      this.disposeObject(s.marker);
    }
  }

  private shotLanded(s: BossShot) {
    if (s.kind === 'web') {
      const t = this.treats.find((x) => x.id === s.treatId);
      if (t && t.hp > 0 && !t.webbed) {
        if (this.domeTimer > 0) {
          this.spawnRing(t.x, t.z, '#7DD3FC', 0.5, 1.8, 0.3);
        } else {
          this.applyWeb(t, s.color);
        }
      }
    } else if (s.kind === 'spit') {
      const t = this.treats.find((x) => x.id === s.treatId);
      this.spawnBurst(s.tx, 0.6, s.tz, s.color, 8, 3);
      if (t) this.bossHitCake(null, t, 1, s.dmg);
    } else {
      this.spawnRing(s.tx, s.tz, s.color, 0.3, 2.4, 0.4);
      this.spawnBurst(s.tx, 0.7, s.tz, s.color, 16, 5);
      this.shakeAmp = Math.max(this.shakeAmp, 0.28);
      sound.playExplosion();
      if (s.trapId !== null) {
        for (const tr of this.traps) {
          if (tr.fly) continue;
          if (Math.hypot(tr.x - s.tx, tr.z - s.tz) <= 1.5) this.bossHurtTrap(tr, tr.id === s.trapId ? 0.34 : 0.15, 3, s.color, 'BOOM!');
        }
      } else {
        const t = this.treats.find((x) => x.id === s.treatId);
        if (t) this.bossHitCake(null, t, 1, s.dmg);
      }
    }
    this.removeShot(s);
  }

  private shotPopped(s: BossShot) {
    this.spawnBurst(s.x, 1.0, s.z, s.color, 10, 3.6);
    this.spawnRing(s.x, s.z, '#FFFFFF', 0.2, 1.1, 0.25);
    this.spawnCallout('POP!', s.x, 1.5, s.z, '#FFFFFF', 0.95, true);
    sound.playPop();
    this.removeShot(s);
  }

  // ----- webs on cakes -----
  private applyWeb(t: TreatEntity, color: string) {
    const r = t.visual.radius * 1.25 + 0.15;
    const g = new THREE.Group();
    const mat = () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false });
    for (const rr of [0.45, 0.78, 0.97]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * rr, 0.03, 5, 32), mat());
      ring.rotation.x = Math.PI / 2;
      ring.position.y = Math.sqrt(1 - rr * rr) * r * 1.05 + 0.05;
      g.add(ring);
    }
    for (let i = 0; i < 3; i++) {
      const mer = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 5, 32), mat());
      mer.rotation.y = (i * Math.PI) / 3;
      mer.scale.y = 1.05;
      g.add(mer);
    }
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })
    );
    g.add(dome);
    g.position.set(t.x, 0.02, t.z);
    this.worldGroup.add(g);
    const hp = this.lvlNo() <= 6 ? 2 : 3;
    const web: WebHazard = { treat: t, hp, maxHp: hp, t: 0, hitCd: 0, group: g, color };
    t.webbed = web;
    this.webs.push(web);
    this.spawnCallout('WEBBED! TAP IT!', t.x, 2.1, t.z, color, 1.15, true);
    this.spawnBurst(t.x, 0.9, t.z, color, 12, 3);
    sound.playGlue();
  }

  private removeWeb(w: WebHazard, text?: string) {
    const i = this.webs.indexOf(w);
    if (i !== -1) this.webs.splice(i, 1);
    this.worldGroup.remove(w.group);
    this.disposeObject(w.group);
    if (w.treat.webbed === w) w.treat.webbed = undefined;
    if (text) {
      this.spawnCallout(text, w.treat.x, 2.0, w.treat.z, '#4ADE80', 1.15, true);
      this.spawnBurst(w.treat.x, 0.9, w.treat.z, w.color, 12, 4);
    }
  }

  // ----- clouds (ink / dust / flash / shock) -----
  private spawnCloud(x: number, z: number, r: number, color: string) {
    if (this.clouds.length >= 3) this.removeCloud(this.clouds[0]);
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false })
    );
    body.scale.set(r, r * 0.55, r);
    body.position.y = r * 0.3;
    const base = this.makeDisc(0, 0, r, color, 0.25);
    this.worldGroup.remove(base);
    base.position.set(0, 0.06, 0);
    g.add(body, base);
    g.position.set(x, 0, z);
    this.worldGroup.add(g);
    this.clouds.push({ x, z, r, t: 7.5, max: 7.5, hitCd: 0, group: g, color });
    this.spawnCallout('TAP THE CLOUD!', x, 1.9, z, color, 1.05, true);
  }

  private removeCloud(c: CloudHazard) {
    const i = this.clouds.indexOf(c);
    if (i !== -1) this.clouds.splice(i, 1);
    this.worldGroup.remove(c.group);
    this.disposeObject(c.group);
  }

  // ----- player taps vs. hazards -----
  private hitHazards(x: number, z: number, r: number) {
    for (const s of [...this.shots]) {
      if (s.t < 0) continue;
      if (Math.hypot(s.x - x, s.z - z) <= r + 0.6) this.shotPopped(s);
    }
    for (const w of [...this.webs]) {
      if (w.hitCd > 0) continue;
      if (Math.hypot(w.treat.x - x, w.treat.z - z) <= w.treat.visual.radius * 1.2 + r * 0.5 + 0.35) {
        w.hitCd = 0.2;
        w.hp -= 1;
        this.spawnBurst(w.treat.x, 1.0, w.treat.z, w.color, 6, 3);
        sound.playSwat(true);
        if (w.hp <= 0) this.removeWeb(w, 'CUT FREE!');
        else this.spawnCallout(`${w.hp} MORE!`, w.treat.x, 2.0, w.treat.z, '#FFFFFF', 0.9, true);
      }
    }
    for (const c of [...this.clouds]) {
      if (c.hitCd > 0) continue;
      if (Math.hypot(c.x - x, c.z - z) <= c.r + r * 0.4) {
        c.hitCd = 0.2;
        c.t -= 2.4;
        this.spawnBurst(x, 0.8, z, c.color, 8, 3.5);
        if (c.t <= 0) {
          this.spawnCallout('CLEARED!', c.x, 1.7, c.z, '#4ADE80', 1.1, true);
          this.removeCloud(c);
        }
      }
    }
  }

  private windOffset(): { x: number; z: number } {
    const w = this.wind;
    if (!w) return { x: 0, z: 0 };
    const k = 1.2 * Math.min(1, w.t / 0.5);
    return { x: w.dx * k, z: w.dz * k };
  }

  private updateBossHazards(dt: number) {
    if (this.deafT > 0) this.deafT = Math.max(0, this.deafT - dt);

    if (this.wind) {
      this.wind.t -= dt;
      if (Math.random() < dt * 34) {
        const w = this.wind;
        const px = -w.dz;
        const pz = w.dx;
        const off = (Math.random() - 0.5) * 12;
        this.spawnParticle(-w.dx * 7 + px * off, 0.4 + Math.random() * 1.6, -w.dz * 4 + pz * off, w.dx * 10, 0, w.dz * 10, 0, 0.9, 0.14, 0.05, '#E0F2FE', true, true);
      }
      if (this.wind.t <= 0) this.wind = null;
    }

    for (const s of [...this.shots]) {
      s.t += dt;
      if (s.t < 0) continue;
      s.mesh.visible = true;
      const p = Math.min(1, s.t / s.dur);
      s.x = this.lerp(s.sx, s.tx, p);
      s.z = this.lerp(s.sz, s.tz, p);
      const y = 0.85 + Math.sin(p * Math.PI) * s.arc;
      s.mesh.position.set(s.x, y, s.z);
      const pulse = 1 + Math.sin(this.elapsed * 22) * 0.15;
      s.mesh.scale.setScalar(s.size * pulse);
      if (s.marker) (s.marker.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.15 * Math.sin(this.elapsed * 14);
      if (Math.random() < dt * 20) this.spawnParticle(s.x, y, s.z, 0, 0.2, 0, 0, 0.3, 0.12, 0.02, s.color, true);
      if (p >= 1) this.shotLanded(s);
    }

    for (const w of [...this.webs]) {
      w.t += dt;
      if (w.hitCd > 0) w.hitCd -= dt;
      const t = w.treat;
      if (t.hp <= 0 || w.t > 12) {
        this.removeWeb(w, t.hp > 0 ? 'WEB GONE' : undefined);
        continue;
      }
      if (this.domeTimer <= 0) {
        // the sticky web slowly eats the cake until the player cuts it
        t.hp = Math.max(0, t.hp - t.maxHp * 0.011 * dt);
        if (t.hp <= 0) {
          sound.playCakeKo();
          this.spawnCallout('OH NO!', t.x, 1.9, t.z, '#EF4444', 1.35, true);
        }
      }
      w.group.rotation.y = Math.sin(this.elapsed * 3) * 0.05;
      w.group.scale.setScalar(1 + Math.sin(this.elapsed * 7) * 0.015);
    }

    for (const c of [...this.clouds]) {
      c.t -= dt;
      if (c.hitCd > 0) c.hitCd -= dt;
      if (c.t <= 0) {
        this.removeCloud(c);
        continue;
      }
      const fade = Math.min(1, c.t / 1.0);
      c.group.scale.setScalar(0.92 + Math.sin(this.elapsed * 3 + c.x) * 0.04);
      c.group.children.forEach((ch) => {
        const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && 'opacity' in m) m.opacity = (ch === c.group.children[0] ? 0.4 : 0.25) * fade;
      });
      for (const tr of this.traps) {
        if (tr.fly || this.isLure(tr.kind)) continue;
        if (Math.hypot(tr.x - c.x, tr.z - c.z) <= c.r) this.jamTrap(tr, 0.35, c.color);
      }
      if (Math.random() < dt * 9) {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.random() * c.r * 0.9;
        this.spawnParticle(c.x + Math.cos(a) * rr, 0.3, c.z + Math.sin(a) * rr, 0, 0.7, 0, 0, 0.8, 0.28, 0.08, c.color, true);
      }
    }
  }

  /** Clears everything a boss left behind (called when the last boss falls). */
  private endBossFight(b: BugEntity) {
    if (b.rt?.act) this.clearTele(b.rt.act);
    if (this.bugs.some((o) => o !== b && o.isBoss && o.hp > 0)) return;
    for (const s of [...this.shots]) this.removeShot(s);
    for (const w of [...this.webs]) this.removeWeb(w);
    for (const c of [...this.clouds]) this.removeCloud(c);
    this.wind = null;
    this.deafT = 0;
    for (const tr of this.traps) if ((tr.jam ?? 0) > 0.5) tr.jam = 0.5;
  }

  private resetBossHazards() {
    this.shots = [];
    this.webs = [];
    this.clouds = [];
    this.wind = null;
    this.deafT = 0;
  }

  private updateTraps(dt: number) {
    for (const tr of this.traps) {
      if (tr.popScale > 1) {
        tr.popScale = Math.max(1, tr.popScale - dt * 2.8);
        tr.visual.root.scale.setScalar(tr.popScale);
      }
      // Boss interference: flung traps fly, jammed traps are out of action
      if (tr.fly) {
        this.updateFlyingTrap(tr, dt);
        this.updateDurBar(tr);
        continue;
      }
      if ((tr.jam ?? 0) > 0) {
        this.tickJam(tr, dt);
        this.updateDurBar(tr);
        this.checkTrapWarning(tr);
        continue;
      } else if (tr.jamMesh) {
        this.dropJamMesh(tr);
      }
      const metaLvl = this.save.trapLvls[tr.kind] || 1;
      const metaMult = 1 + (metaLvl - 1) * 0.22;
      const tierMult = 1 + (tr.tier - 1) * 0.48;
      const range = this.getTrapRange(tr.kind, tr.tier);
      tr.cooldown = Math.max(0, tr.cooldown - dt);
      tr.auxTimer += dt;

      if (tr.kind === 'glue') {
        const dps = TRAPS.glue.basePower * tierMult * metaMult;
        const slow = Math.max(0.14, 0.28 - (tr.tier - 1) * 0.06);
        for (const b of [...this.bugs]) {
          // Glue lies on the table: only creatures that WALK can get stuck in it.
          // Flyers (mosquitoes, flies, wasps...) buzz right over it untouched.
          if (b.hp <= 0 || b.flying || b.ambient || b.hopProgress >= 0 || b.kind === 'golden') continue;
          if (Math.hypot(b.x - tr.x, b.z - tr.z) <= range) {
            if (b.glueTimer <= 0.05) sound.playGlue();
            b.glueTimer = 0.35;
            b.slowTimer = Math.max(b.slowTimer, 0.35);
            b.slowFactor = Math.min(b.slowFactor, b.isBoss ? Math.max(slow, 0.4) : slow);
            this.damageBug(b, dps * dt, false, 'trap', tr.x, tr.z, 0);
            this.wearTrap(tr, 4.5 * dt);
          }
        }
      } else if (tr.kind === 'fan') {
        if (tr.visual.spinner) tr.visual.spinner.rotation.z += dt * (14 + tr.tier * 5);
        // Find closest bug in range
        let target: BugEntity | null = null;
        let bestD = range;
        for (const b of this.bugs) {
          if (b.hp <= 0 || b.kind === 'golden') continue;
          const d = Math.hypot(b.x - tr.x, b.z - tr.z);
          if (d < bestD) {
            bestD = d;
            target = b;
          }
        }
        if (target) {
          const desired = Math.atan2(target.x - tr.x, target.z - tr.z);
          let diff = desired - tr.aimAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          tr.aimAngle += diff * Math.min(1, dt * 8);
          tr.visual.head.rotation.y = tr.aimAngle;

          const fx = Math.sin(tr.aimAngle);
          const fz = Math.cos(tr.aimAngle);
          // The wind pushes a bug BACK at a fraction of its own walking speed, so it is badly slowed and
          // shoved off course but ALWAYS keeps creeping towards the cake (it can never be pinned in place).
          const windFrac = Math.min(0.6, 0.42 + (tr.tier - 1) * 0.04 + (metaLvl - 1) * 0.02);
          let blown = 0;
          for (const b of [...this.bugs]) {
            if (b.hp <= 0 || b.kind === 'golden') continue;
            const dx = b.x - tr.x;
            const dz = b.z - tr.z;
            const d = Math.hypot(dx, dz);
            if (d > range || d < 0.05) continue;
            const dot = (dx * fx + dz * fz) / d;
            if (dot > 0.58) {
              blown++;
              // steady-state wind speed = windFrac x the bug's own speed (velocity damping is exp(-5.8 t))
              const windSpeed = b.speed * windFrac * (b.flying ? 1 : 0.85) * (b.isBoss ? 0.35 : 1);
              const lat = (b.id % 2 === 0 ? 1 : -1) * 0.38; // gentle sideways deflection
              b.vx += (fx - fz * lat) * windSpeed * 5.8 * dt;
              b.vz += (fz + fx * lat) * windSpeed * 5.8 * dt;
              if (tr.tier >= 2) {
                this.damageBug(b, (5 * tr.tier * metaMult) * dt, false, 'trap', tr.x, tr.z, 0);
              }
            }
          }
          this.wearTrap(tr, (2 + blown * 1.6) * dt);
          if (tr.auxTimer > 0.14) {
            tr.auxTimer = 0;
            sound.playFan();
            const spread = (Math.random() - 0.5) * 0.7;
            this.spawnParticle(
              tr.x + fx * 0.5,
              0.72 + (Math.random() - 0.5) * 0.25,
              tr.z + fz * 0.5,
              (fx + spread * fz) * 7.5,
              0.1,
              (fz - spread * fx) * 7.5,
              0,
              0.38,
              0.12,
              0.24,
              '#E0F2FE',
              true
            );
          }
        }
      } else if (tr.kind === 'zapper') {
        if (tr.visual.glow) {
          const s = 0.94 + Math.sin(this.elapsed * 9 + tr.id) * 0.08;
          tr.visual.glow.scale.set(s, 1, s);
        }
        // Gently lure flying bugs toward UV lamp!
        for (const b of this.bugs) {
          if (b.hp <= 0 || !b.flying || b.lureWeight <= 0 || b.isBoss) continue;
          const dx = tr.x - b.x;
          const dz = tr.z - b.z;
          const d = Math.hypot(dx, dz);
          if (d < range * 1.25 && d > 0.55) {
            const pull = 1.65 * b.lureWeight;
            b.vx += (dx / d) * pull * dt;
            b.vz += (dz / d) * pull * dt;
          }
        }
        if (tr.cooldown <= 0) {
          const targets = this.bugs
            .filter((b) => b.hp > 0 && Math.hypot(b.x - tr.x, b.z - tr.z) <= range)
            .sort((a, b) => Math.hypot(a.x - tr.x, a.z - tr.z) - Math.hypot(b.x - tr.x, b.z - tr.z))
            .slice(0, tr.tier);
          if (targets.length > 0) {
            tr.cooldown = Math.max(0.48, 0.92 - (tr.tier - 1) * 0.16);
            const dmg = TRAPS.zapper.basePower * tierMult * metaMult;
            const origin = new THREE.Vector3(tr.x, 0.85, tr.z);
            sound.playZap(false);
            for (const tgt of targets) {
              this.spawnLightning(origin, new THREE.Vector3(tgt.x, tgt.y + 0.3, tgt.z), '#A78BFA');
              this.damageBug(tgt, dmg, true, 'zap', tr.x, tr.z, 0.6);
              this.wearTrap(tr, 3);
            }
          }
        }
      } else if (tr.kind === 'coil') {
        if (tr.visual.spinner) tr.visual.spinner.rotation.y += dt * 0.9;
        const dps = TRAPS.coil.basePower * tierMult * metaMult;
        for (const b of [...this.bugs]) {
          if (b.hp <= 0 || b.kind === 'golden') continue;
          if (Math.hypot(b.x - tr.x, b.z - tr.z) <= range) {
            b.slowTimer = Math.max(b.slowTimer, 0.4);
            b.slowFactor = Math.min(b.slowFactor, 0.74 - (tr.tier - 1) * 0.06);
            b.armorShredTimer = Math.max(b.armorShredTimer, 1.8);
            this.damageBug(b, dps * dt, true, 'trap', tr.x, tr.z, 0);
            this.wearTrap(tr, 2.4 * dt);
          }
        }
        if (tr.auxTimer > 0.75) {
          tr.auxTimer = 0;
          this.spawnRing(tr.x, tr.z, '#52B788', 0.35, range, 0.95);
        }
      } else if (tr.kind === 'decoy') {
        if (tr.visual.decoyBody) {
          const w = 1 + Math.sin(this.elapsed * 5 + tr.id) * 0.06;
          const hpFrac = 0.65 + 0.35 * (tr.dur / tr.maxDur);
          tr.visual.decoyBody.scale.set(w * hpFrac, (2 - w) * hpFrac, w * hpFrac);
        }
      } else if (tr.kind === 'vacuum') {
        if (tr.visual.spinner) tr.visual.spinner.rotation.z += dt * 16;
        const dps = TRAPS.vacuum.basePower * tierMult * metaMult;
        for (const b of [...this.bugs]) {
          if (b.hp <= 0 || b.kind === 'golden') continue;
          const dx = tr.x - b.x;
          const dz = tr.z - b.z;
          const d = Math.hypot(dx, dz);
          if (d <= range && d > 0.05) {
            const pull = (b.isBoss ? 1.0 : 5.2 + tr.tier * 1.1) * (1.15 - d / (range * 1.2));
            b.vx += (dx / d) * pull * dt * 2.2;
            b.vz += (dz / d) * pull * dt * 2.2;
            this.damageBug(b, dps * dt, true, 'vac', tr.x, tr.z, 0);
            this.wearTrap(tr, 3.2 * dt);
            if (b.hp > 0 && !b.isBoss && d < 0.85 && b.hp <= b.maxHp * 0.42) {
              this.killBug(b, 'vac');
              this.wearTrap(tr, 2);
            }
          }
        }
        if (tr.auxTimer > 0.55) {
          tr.auxTimer = 0;
          this.spawnRing(tr.x, tr.z, '#38BDF8', range * 0.85, 0.35, 0.48);
        }
      } else {
        this.updateNewTrap(tr, dt, range, tierMult, metaMult);
      }
      // Nothing lasts forever: every trap ages while a wave is running (mines only wear per blast)
      if (!this.inPrep && tr.kind !== 'mine') this.wearTrap(tr, (this.isLure(tr.kind) ? TRAP_AGE_LURE : TRAP_AGE_RATE) * dt);
      this.checkTrapWarning(tr);
      this.updateDurBar(tr);
    }

    // Spent traps fall apart and free their pad (lure traps pop when they are used up too)
    for (const tr of [...this.traps]) {
      if (tr.dur <= 0 && this.traps.includes(tr)) {
        if (this.isLure(tr.kind)) {
          this.lureFinished(tr);
        } else {
          const mine = tr.kind === 'mine';
          this.breakTrap(tr, mine ? 'SPENT!' : 'WORN OUT!', TRAPS[tr.kind].color);
        }
      }
    }
  }

  private findNearestTreat(x: number, z: number): TreatEntity | null {
    let best: TreatEntity | null = null;
    let bestD = Infinity;
    for (const t of this.treats) {
      if (t.hp <= 0) continue;
      const d = Math.hypot(t.x - x, t.z - z);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  private updateBugs(dt: number) {
    for (const b of [...this.bugs]) {
      if (b.hp <= 0) continue;
      b.phase += dt * 6;
      if (b.slowTimer > 0) {
        b.slowTimer -= dt;
        if (b.slowTimer <= 0) b.slowFactor = 1;
      }
      if (b.glueTimer > 0) b.glueTimer -= dt;
      if (b.stunTimer > 0) b.stunTimer -= dt;
      if (b.armorShredTimer > 0) b.armorShredTimer -= dt;
      if (b.hasteTimer > 0) b.hasteTimer -= dt;
      if (b.squashTimer > 0) b.squashTimer -= dt;
      if ((b.vulnTimer ?? 0) > 0) b.vulnTimer = (b.vulnTimer ?? 0) - dt;
      if ((b.shrinkTimer ?? 0) > 0) b.shrinkTimer = (b.shrinkTimer ?? 0) - dt;

      // Hit flash
      if (b.flashTimer > 0) {
        b.flashTimer -= dt;
        const on = b.flashTimer > 0;
        for (const fm of b.visual.flashMats) {
          fm.m.color.setHex(on ? b.flashColor : fm.orig);
        }
      }

      // Golden Disco Scarab: a fast, twitchy flyer that weaves and jukes across the table and leaves for good
      if (b.kind === 'golden') {
        b.goldLife = (b.goldLife ?? 0) + dt;
        const dx = b.goldenExitX - b.x;
        const dz = b.goldenExitZ - b.z;
        const d = Math.hypot(dx, dz) || 0.001;
        if (d < 0.5 || b.goldLife > 13) {
          const idx = this.bugs.indexOf(b);
          if (idx !== -1) this.bugs.splice(idx, 1);
          this.spawnCallout('IT GOT AWAY...', Math.max(-5, Math.min(5, b.x)), 1.3, Math.max(-3.5, Math.min(2, b.z)), '#CBD5E1', 1.0, true);
          this.worldGroup.remove(b.visual.root);
          this.disposeObject(b.visual.root);
          continue;
        }
        const fx = dx / d;
        const fz = dz / d;
        const lx = -fz;
        const lz = fx;
        // zig-zag weave + random sideways juke bursts
        const weave = Math.sin(b.goldLife * 3.6 + b.phase) * 0.9 + Math.sin(b.goldLife * 8.3) * 0.25;
        b.abilityTimer -= dt;
        if (b.abilityTimer <= 0) {
          b.abilityTimer = 0.55 + Math.random() * 0.75;
          const side = Math.random() < 0.5 ? -1 : 1;
          b.vx += lx * side * 8.5;
          b.vz += lz * side * 8.5;
          this.spawnRing(b.x, b.z, '#FDE047', 0.15, 0.9, 0.22);
        }
        const sp = b.speed * (b.stunTimer > 0 ? 0 : b.slowFactor) * (this.fx.timeSlow > 0 ? 0.5 : 1);
        b.x += (fx * sp + lx * weave * sp * 0.55) * dt + b.vx * dt;
        b.z += (fz * sp + lz * weave * sp * 0.55) * dt + b.vz * dt;
        const gd = Math.exp(-4.2 * dt);
        b.vx *= gd;
        b.vz *= gd;
        b.x = Math.max(-TABLE_W / 2 - 1.4, Math.min(TABLE_W / 2 + 1.4, b.x));
        b.z = Math.max(-TABLE_D / 2 - 0.2, Math.min(TABLE_D / 2 - 1.2, b.z));
        b.y = 0.95 + Math.sin(b.goldLife * 7 + b.phase) * 0.28;
        b.visual.root.position.set(b.x, 0, b.z);
        b.visual.body.position.y = b.y;
        b.visual.body.rotation.y = Math.atan2(fx + lx * weave * 0.5, fz + lz * weave * 0.5);
        b.visual.body.rotation.z = Math.sin(b.goldLife * 9) * 0.25;
        b.visual.stunRing.visible = b.stunTimer > 0;
        if (Math.random() < dt * 28) {
          this.spawnParticle(b.x, b.y, b.z, 0, 0.6, 0, 0, 0.45, 0.13, 0.01, Math.random() < 0.5 ? '#FDE047' : '#FFFFFF', true);
        }
        this.animateBugLimbs(b, dt);
        continue;
      }

      // Pick target: active Honey Decoy in range OR nearest living cake
      let decoyTarget: TrapEntity | null = null;
      let decoyDist = Infinity;
      for (const tr of this.traps) {
        if (!this.isLure(tr.kind) || tr.dur <= 0) continue;
        const d = Math.hypot(tr.x - b.x, tr.z - b.z);
        if (d < this.getTrapRange(tr.kind, tr.tier) && d < decoyDist) {
          decoyDist = d;
          decoyTarget = tr;
        }
      }
      const treatTarget = decoyTarget ? null : this.findNearestTreat(b.x, b.z);
      const tx = decoyTarget ? decoyTarget.x : treatTarget ? treatTarget.x : 0;
      const tz = decoyTarget ? decoyTarget.z : treatTarget ? treatTarget.z : 1.4;
      const stopR = decoyTarget ? 0.82 : treatTarget ? treatTarget.visual.radius + b.radius * 0.45 : 1.0;

      const dx = tx - b.x;
      const dz = tz - b.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;

      // Boss signature kit (telegraphed moves, hazards, counter-play)
      if (b.rt) this.updateBossAI(b, dt * (this.fx.timeSlow > 0 ? 0.45 : 1));
      const halted = b.stunTimer > 0 || this.bossBusy(b);

      // Special abilities (wasp dash, hopper leap, stinkbug puff, boss moves!)
      if (b.stunTimer <= 0 && !halted) {
        if (!b.rt && (b.kind === 'hopper' || b.kind === 'toad' || b.kind === 'flea' || (b.isBoss && b.bossDef?.ability === 'hop'))) {
          if (b.hopProgress >= 0) {
            b.hopProgress += dt * 1.65;
            if (b.hopProgress >= 1) b.hopProgress = -1;
          } else {
            b.hopTimer -= dt;
            if (b.hopTimer <= 0 && dist > stopR + 1.0) {
              b.hopProgress = 0;
              b.hopTimer = b.isBoss ? 2.6 : 2.3;
              b.vx += nx * 3.4;
              b.vz += nz * 3.4;
            }
          }
        }

        if (b.kind === 'stinkbug' && !b.isBoss) {
          b.abilityTimer -= dt;
          if (b.abilityTimer <= 0) {
            b.abilityTimer = 5.0;
            this.spawnRing(b.x, b.z, '#A3E635', 0.3, 2.5, 0.5);
            for (const o of this.bugs) {
              if (Math.hypot(o.x - b.x, o.z - b.z) < 2.5) o.hasteTimer = 2.4;
            }
          }
        }

        if (b.kind === 'wasp' && !b.isBoss) {
          b.abilityTimer -= dt;
          if (b.abilityTimer <= 0 && dist > stopR + 1.2 && dist < 5.5) {
            b.abilityTimer = 3.6;
            b.dashTimer = 0.34;
            b.dashDirX = nx;
            b.dashDirZ = nz;
          }
        }

        if (b.isBoss && b.bossDef && !b.rt) {
          b.abilityTimer -= dt;
          if (b.abilityTimer <= 0) {
            const ab = b.bossDef.ability;
            b.abilityTimer = ab === 'empress' ? 4.4 : 5.4;
            if (ab === 'dash' || (ab === 'empress' && Math.random() < 0.45)) {
              b.dashTimer = 0.42;
              b.dashDirX = nx;
              b.dashDirZ = nz;
              this.spawnRing(b.x, b.z, '#FF2E55', 0.5, 2.2, 0.32);
            } else if ((ab === 'summon' || ab === 'empress') && b.bossDef.summonKind && this.bugs.length < 34) {
              const cnt = ab === 'empress' ? 3 : 2;
              for (let i = 0; i < cnt; i++) {
                const a = (i / cnt) * Math.PI * 2 + Math.random();
                this.spawnBug(
                  b.bossDef.summonKind,
                  Math.max(-5.8, Math.min(5.8, b.x + Math.cos(a) * 1.1)),
                  Math.max(-4.0, Math.min(2.5, b.z + Math.sin(a) * 1.1))
                );
              }
              this.spawnCallout('SQUAD!', b.x, 1.8, b.z, '#FF4D6D', 1.15);
            } else if (ab === 'boost') {
              this.spawnRing(b.x, b.z, '#A3E635', 0.4, 3.8, 0.55);
              for (const o of this.bugs) {
                if (Math.hypot(o.x - b.x, o.z - b.z) < 3.8) o.hasteTimer = 3.2;
              }
              this.spawnCallout(b.kind === 'stinkbug' ? 'STINK BOOST!' : 'TURBO BOOST!', b.x, 1.8, b.z, '#A3E635', 1.15);
            }
          }
        }
      }

      // Movement
      const speedMult =
        (b.stunTimer > 0 ? 0 : 1) * b.slowFactor * (b.hasteTimer > 0 ? 1.38 : 1) * (this.fx.timeSlow > 0 ? 0.4 : 1);
      if (halted) {
        // stunned or busy with a boss move: stand still
      } else if (b.dashTimer > 0 && b.stunTimer <= 0) {
        b.dashTimer -= dt;
        b.x += b.dashDirX * b.speed * 2.45 * dt;
        b.z += b.dashDirZ * b.speed * 2.45 * dt;
      } else if (dist > stopR && b.stunTimer <= 0) {
        let weave = 0;
        if (b.kind === 'fruitfly') weave = Math.sin(b.phase * 1.6) * 0.9;
        else if (b.kind === 'fly' || b.kind === 'moth') weave = Math.sin(b.phase * 0.7) * 0.45;
        else if (b.kind === 'mosquito') weave = Math.sin(b.phase * 0.85) * 0.3;
        else if (b.kind === 'firefly') weave = Math.sin(b.phase * 0.9) * 0.5;
        else if (b.kind === 'bat') weave = Math.sin(b.phase * 1.1) * 0.55;
        else if (b.kind === 'dragonfly' || b.kind === 'jellyfish') weave = Math.sin(b.phase * 0.8) * 0.22;
        const mx = nx - nz * weave;
        const mz = nz + nx * weave;
        const ml = Math.hypot(mx, mz) || 1;
        b.x += (mx / ml) * b.speed * speedMult * dt;
        b.z += (mz / ml) * b.speed * speedMult * dt;
      } else if (dist <= stopR + 0.12 && b.stunTimer <= 0) {
        // Bite target!
        b.biteTimer -= dt * (b.slowFactor < 0.6 ? 0.65 : 1) * (this.fx.timeSlow > 0 ? 0.45 : 1);
        if (b.biteTimer <= 0) {
          b.biteTimer = b.biteInterval;
          if (decoyTarget) {
            const lure = decoyTarget;
            lure.dur -= b.biteDamage;
            const poisonCake = lure.kind === 'poisoncake';
            this.spawnBurst(lure.x, 0.65, lure.z, poisonCake ? '#A3E635' : '#F472B6', 4, 2.0);
            if (poisonCake) {
              // Every nibble poisons the biter!
              b.poisonT = Math.max(b.poisonT || 0, 5 + lure.tier);
              b.poisonFire = false;
              b.poisonSpread = true;
              b.poisonDps = Math.max(b.poisonDps || 0, 14 * (1 + (lure.tier - 1) * 0.5) * (1 + ((this.save.trapLvls.poisoncake || 1) - 1) * 0.15));
            }
            if (lure.dur <= 0) this.lureFinished(lure);
          } else if (treatTarget && treatTarget.hp > 0) {
            if (this.domeTimer > 0) {
              // Bounce harmlessly off Glass Dome!
              b.vx -= nx * 3.8;
              b.vz -= nz * 3.8;
            } else {
              treatTarget.hp = Math.max(0, treatTarget.hp - b.biteDamage);
              treatTarget.ouchTimer = 0.34;
              treatTarget.squash = -0.26;
              this.damageFlash = Math.min(0.85, this.damageFlash + 0.42);
              this.shakeAmp = Math.max(this.shakeAmp, b.isBoss ? 0.2 : 0.08);
              this.spawnBurst(
                treatTarget.x - nx * 0.65,
                0.7,
                treatTarget.z - nz * 0.65,
                treatTarget.visual.crumbColor,
                5,
                2.5
              );
              if (treatTarget.hp <= 0) {
                sound.playCakeKo();
                this.spawnCallout('OH NO!', treatTarget.x, 1.9, treatTarget.z, '#EF4444', 1.35, true);
              } else {
                sound.playBite();
                const now = performance.now();
                if (now - this.lastBiteCalloutAt > 950) {
                  this.lastBiteCalloutAt = now;
                  this.spawnCallout(pickRandom(MEME_WORDS.bite), treatTarget.x, 1.85, treatTarget.z, '#FF4D6D', 1.0, true);
                }
              }
            }
          }
        }
      }

      // Party Horn: everyone flees from the cakes
      if (this.fx.fear > 0 && !b.ambient) {
        const k = b.isBoss ? 0.5 : 1;
        b.x -= nx * b.speed * 2.3 * k * dt;
        b.z -= nz * b.speed * 2.3 * k * dt;
        b.biteTimer = Math.max(b.biteTimer, 0.4);
      }

      // Apply knockback/wind velocity with smooth damping
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const damp = Math.exp(-5.8 * dt);
      b.vx *= damp;
      b.vz *= damp;

      // Keep inside outer playable bounds so fans can't lose a bug forever
      b.x = Math.max(-TABLE_W / 2 - 0.6, Math.min(TABLE_W / 2 + 0.6, b.x));
      b.z = Math.max(-TABLE_D / 2 - 0.6, Math.min(TABLE_D / 2 - 0.4, b.z));

      // Vertical position (hover, glue tug-down, or hopper arc!)
      if (b.hopProgress >= 0) {
        b.y = Math.sin(b.hopProgress * Math.PI) * 1.65;
      } else if (b.flying) {
        const targetY = b.glueTimer > 0 ? 0.22 : b.baseY + Math.sin(b.phase * 1.2) * 0.14;
        b.y += (targetY - b.y) * Math.min(1, dt * 10);
      } else {
        b.y = 0;
      }

      b.visual.root.position.set(b.x, 0, b.z);
      b.visual.body.position.y = b.y;
      b.visual.body.rotation.y = Math.atan2(nx, nz);

      // Squash feedback
      const sq = b.squashTimer > 0 ? 0.62 : 1;
      const sw = b.squashTimer > 0 ? 1.28 : 1;
      const shr = (b.shrinkTimer ?? 0) > 0 ? 0.74 : 1;
      b.visual.body.scale.set(b.scale * sw * shr, b.scale * sq * shr, b.scale * sw * shr);

      // Stun & boss ring
      b.visual.stunRing.visible = b.stunTimer > 0;
      if (b.stunTimer > 0) b.visual.stunRing.rotation.z += dt * 7;
      if (b.visual.bossRing) {
        const p = 1 + Math.sin(this.elapsed * 5) * 0.08;
        b.visual.bossRing.scale.setScalar(p);
      }

      // Floating HP bar for damaged non-boss bugs
      if (!b.isBoss && b.hp < b.maxHp) {
        b.visual.hpBarGroup.visible = true;
        b.visual.hpBarGroup.position.y = b.y + 0.85 * b.scale;
        const frac = Math.max(0.02, b.hp / b.maxHp);
        b.visual.hpFill.scale.x = frac;
        b.visual.hpFill.position.x = -(1 - frac) * 0.4;
        (b.visual.hpFill.material as THREE.MeshBasicMaterial).color.set(
          frac > 0.5 ? '#22C55E' : frac > 0.25 ? '#F59E0B' : '#EF4444'
        );
      } else {
        b.visual.hpBarGroup.visible = false;
      }

      this.animateBugLimbs(b, dt);
    }
  }

  private animateBugLimbs(b: BugEntity, _dt: number) {
    // Signature creatures animate themselves (worm wiggle, claw snap, tentacles, glow…)
    if (b.visual.anim) b.visual.anim(this.elapsed + b.phase);
    if (b.visual.wings.length >= 2) {
      const flapSpeed = b.kind === 'moth' ? 18 : b.kind === 'dragon' ? 13 : b.kind === 'cicada' ? 46 : b.kind === 'bat' ? 22 : b.kind === 'queenbee' ? 54 : 38;
      const flap = Math.sin(this.elapsed * flapSpeed + b.phase) * 0.62;
      b.visual.wings[0].rotation.z = flap;
      b.visual.wings[1].rotation.z = -flap;
    }
    if (b.visual.legs.length > 0 && b.stunTimer <= 0) {
      const spd = b.glueTimer > 0 ? 28 : 18;
      b.visual.legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(this.elapsed * spd + i * 1.4 + b.phase) * 0.32;
      });
    }
  }

  private updateTreats(dt: number) {
    for (const tr of this.treats) {
      const pct = Math.max(0, tr.hp / tr.maxHp);
      if (tr.ouchTimer > 0) tr.ouchTimer -= dt;
      if (tr.cheerTimer > 0) tr.cheerTimer -= dt;

      // Blink timer
      tr.blinkTimer -= dt;
      if (tr.blinkTimer <= 0) {
        tr.blinkDur = 0.12;
        tr.blinkTimer = 2.4 + Math.random() * 2.8;
      }
      if (tr.blinkDur > 0) tr.blinkDur -= dt;

      // Find nearest bug for pupil tracking & nervousness!
      let nearBug: BugEntity | null = null;
      let nearD = 9.0;
      for (const b of this.bugs) {
        if (b.hp <= 0 || b.kind === 'golden') continue;
        const d = Math.hypot(b.x - tr.x, b.z - tr.z);
        if (d < nearD) {
          nearD = d;
          nearBug = b;
        }
      }
      const targetLX = nearBug ? Math.max(-1, Math.min(1, (nearBug.x - tr.x) / 3.2)) : 0;
      const targetLY = nearBug ? Math.max(-0.8, Math.min(0.6, (nearBug.z - tr.z) / 4.5 - 0.15)) : 0;
      tr.lookX += (targetLX - tr.lookX) * Math.min(1, dt * 8);
      tr.lookY += (targetLY - tr.lookY) * Math.min(1, dt * 8);

      // Determine hilarious expressive mood
      let mood: TreatMood = 'happy';
      if (tr.hp <= 0) mood = 'ko';
      else if (tr.ouchTimer > 0) mood = 'ouch';
      else if (tr.cheerTimer > 0) mood = 'cheer';
      else if (pct <= 0.28) mood = 'crying';
      else if (pct <= 0.52) mood = 'panic';
      else if (pct <= 0.76) mood = 'worried';
      else if (nearD < 3.4) mood = 'nervous';
      tr.mood = mood;

      tr.visual.facePainter.draw(mood, tr.lookX, tr.lookY, tr.blinkDur > 0, this.elapsed);
      tr.visual.updateHpRing(pct, this.domeTimer > 0 && tr.hp > 0);

      // Progressive visible nibbling: hide garnishes & reveal crumbs!
      const gCount = tr.visual.garnishes.length;
      tr.visual.garnishes.forEach((g, i) => {
        const thresh = (i + 1) / (gCount + 1);
        g.visible = pct > thresh * 0.85;
      });
      const cCount = tr.visual.crumbs.length;
      tr.visual.crumbs.forEach((c, i) => {
        const thresh = 1 - (i + 1) / (cCount + 1);
        c.visible = pct < thresh;
      });

      // Candle flame flicker
      for (const fl of tr.visual.flames) {
        const s = 0.88 + Math.sin(this.elapsed * 16 + tr.id) * 0.16;
        fl.scale.set(s, 1.1 - (s - 1) * 0.5, s);
      }

      // Body squash, breathing, shivering & KO collapse
      tr.squash += (0 - tr.squash) * Math.min(1, dt * 11);
      if (tr.hp <= 0) {
        tr.visual.koGroup.visible = true;
        tr.visual.body.scale.set(0.9, 0.28, 0.9);
        tr.visual.body.position.set(0, 0.14, 0);
        tr.visual.faceMesh.position.y = 1.05;
        tr.visual.faceMesh.scale.set(1, 2.2, 1);
      } else {
        tr.visual.koGroup.visible = false;
        tr.visual.faceMesh.position.y = tr.visual.faceBaseY;
        tr.visual.faceMesh.scale.set(1, 1, 1);
        const wear = 0.84 + pct * 0.16;
        const breathe = Math.sin(this.elapsed * (mood === 'panic' || mood === 'crying' ? 11 : 3.2) + tr.id) * 0.035;
        const hop = mood === 'cheer' ? Math.abs(Math.sin(this.elapsed * 9 + tr.id)) * 0.28 : 0;
        const shiver =
          mood === 'crying' ? 0.055 : mood === 'panic' ? 0.04 : mood === 'worried' ? 0.018 : 0;
        const sx = (1 - tr.squash * 0.6 - breathe * 0.5) * wear;
        const sy = (1 + tr.squash + breathe) * wear;
        tr.visual.body.scale.set(sx, sy, sx);
        tr.visual.body.position.set(
          Math.sin(this.elapsed * 42 + tr.id) * shiver,
          0.14 + hop,
          0
        );

        // Shoot adorable 3D anime tear droplets when crying!
        if (mood === 'crying') {
          tr.tearTimer -= dt;
          if (tr.tearTimer <= 0) {
            tr.tearTimer = 0.22;
            for (const s of [-1, 1]) {
              this.spawnParticle(
                tr.x + s * 0.42 * tr.scale,
                0.82 * tr.scale,
                tr.z + 0.78 * tr.scale,
                s * (1.8 + Math.random() * 0.9),
                1.6,
                0.8,
                -7.5,
                0.55,
                0.09,
                0.03,
                '#38BDF8',
                false
              );
            }
          }
        }
      }

      // Smoothly drop Glass Dome onto plate
      if (tr.visual.dome.visible) {
        tr.visual.dome.position.y += (0 - tr.visual.dome.position.y) * Math.min(1, dt * 16);
      }
    }
  }

  private updateStrikeAnim(dt: number) {
    if (!this.strikeAnim) return;
    const a = this.strikeAnim;
    a.t += dt;
    const prop = this.weaponProps[a.weapon];
    const p = Math.min(1, a.t / a.dur);
    prop.position.set(a.x, 0.25, a.z);
    if (a.weapon === 'spray') {
      prop.position.set(this.pointerWorld.x, 0.1, this.pointerWorld.z);
      prop.rotation.set(0, 0, Math.sin(this.elapsed * 30) * 0.05);
    } else if (a.weapon === 'chancla') {
      const slam = p < 0.35 ? 1 - p / 0.35 : (p - 0.35) * 0.25;
      prop.position.y = 0.22 + slam * 2.8;
      prop.rotation.set(slam * 1.4, a.rotY, 0);
      const sc = p >= 0.32 && p <= 0.52 ? 1.25 : 1.05;
      prop.scale.set(sc, 1 / sc, sc);
    } else {
      const swing = p < 0.3 ? (1 - p / 0.3) * 0.95 : (p - 0.3) * 0.45;
      prop.position.y = 0.2 + swing * 1.4;
      prop.rotation.set(-swing * 0.75, a.rotY, 0);
    }
    if (p >= 1) {
      prop.visible = false;
      this.strikeAnim = null;
    }
  }

  // ---------------- FX HELPERS ----------------
  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    gravity: number,
    maxLife: number,
    scaleStart: number,
    scaleEnd: number,
    color: string,
    fade: boolean,
    box = false
  ) {
    if (this.particles.length > 140) return;
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: fade,
      opacity: fade ? 0.85 : 1,
      depthWrite: !fade,
    });
    const mesh = new THREE.Mesh(box ? this.sharedBoxGeo : this.sharedSphereGeo, m);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scaleStart);
    this.worldGroup.add(mesh);
    this.particles.push({
      mesh,
      vx,
      vy,
      vz,
      gravity,
      life: 0,
      maxLife,
      scaleStart,
      scaleEnd,
      rotSpeed: box ? (Math.random() - 0.5) * 12 : 0,
      fade,
    });
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      this.spawnParticle(
        x,
        y,
        z,
        Math.cos(a) * sp,
        1.6 + Math.random() * speed * 0.7,
        Math.sin(a) * sp,
        -11,
        0.35 + Math.random() * 0.22,
        0.13 + Math.random() * 0.06,
        0.01,
        color,
        false
      );
    }
  }

  private spawnConfetti(x: number, y: number, z: number, count: number) {
    const cols = ['#FF4D6D', '#FACC15', '#38BDF8', '#4ADE80', '#A855F7', '#FB923C'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 5.5;
      this.spawnParticle(
        x,
        y,
        z,
        Math.cos(a) * sp,
        3.5 + Math.random() * 5,
        Math.sin(a) * sp,
        -7.2,
        1.1 + Math.random() * 0.6,
        0.18,
        0.12,
        cols[i % cols.length],
        false,
        true
      );
    }
  }

  private spawnSplat(x: number, z: number, color: string, size: number) {
    if (this.splats.length > 26) {
      const old = this.splats.shift()!;
      this.worldGroup.remove(old.mesh);
      old.mat.dispose();
    }
    const m = new THREE.MeshBasicMaterial({
      map: this.splatTex,
      color,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sharedSplatGeo, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, 0.018, z);
    mesh.scale.setScalar(size);
    this.worldGroup.add(mesh);
    this.splats.push({ mesh, mat: m, life: 0, maxLife: 2.8 });
  }

  private spawnRing(x: number, z: number, color: string, startScale: number, endScale: number, maxLife: number) {
    if (this.rings.length > 24) return;
    const m = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sharedRingGeo, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.06, z);
    mesh.scale.setScalar(startScale);
    this.worldGroup.add(mesh);
    this.rings.push({ mesh, mat: m, life: 0, maxLife, startScale, endScale });
  }

  private spawnLightning(from: THREE.Vector3, to: THREE.Vector3, color: string) {
    const pts: THREE.Vector3[] = [];
    const segs = 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = new THREE.Vector3().lerpVectors(from, to, t);
      if (i > 0 && i < segs) {
        p.x += (Math.random() - 0.5) * 0.42;
        p.y += (Math.random() - 0.5) * 0.35;
        p.z += (Math.random() - 0.5) * 0.42;
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 });
    const line = new THREE.Line(geo, m);
    this.worldGroup.add(line);
    this.arcs.push({ line, life: 0, maxLife: 0.16 });
  }

  private spawnCoin(x: number, y: number, z: number, value: number) {
    if (this.coinFxs.length > 36) {
      this.coins += value;
      return;
    }
    const mesh = new THREE.Mesh(this.sharedCoinGeo, this.sharedCoinMat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI / 2;
    this.worldGroup.add(mesh);
    const a = Math.random() * Math.PI * 2;
    this.coinFxs.push({
      mesh,
      vx: Math.cos(a) * (1.2 + Math.random() * 1.4),
      vy: 4.2 + Math.random() * 2.0,
      vz: Math.sin(a) * (1.2 + Math.random() * 1.4),
      age: 0,
      value,
      collected: false,
    });
  }

  private spawnCallout(text: string, x: number, y: number, z: number, color: string, scale = 1, force = false) {
    if (!force && this.callouts.length >= 7) return;
    if (!force) this.lastCalloutAt = performance.now();
    const el = document.createElement('div');
    el.className = 'font-display text-stroke-sm absolute left-0 top-0 pointer-events-none whitespace-nowrap font-bold';
    el.style.color = color;
    el.style.fontSize = `${Math.round(18 * scale)}px`;
    el.textContent = text;
    this.fxLayer.appendChild(el);
    this.callouts.push({
      el,
      x,
      y,
      z,
      vy: 1.55,
      life: 0,
      maxLife: force ? 1.05 : 0.72,
      rot: (Math.random() - 0.5) * 18,
    });
  }

  private updateFx(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.worldGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.scaleStart + (p.scaleEnd - p.scaleStart) * t);
      if (p.rotSpeed) {
        p.mesh.rotation.x += p.rotSpeed * dt;
        p.mesh.rotation.y += p.rotSpeed * 0.7 * dt;
      }
      if (p.fade) {
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
      }
    }

    for (let i = this.splats.length - 1; i >= 0; i--) {
      const s = this.splats[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.worldGroup.remove(s.mesh);
        s.mat.dispose();
        this.splats.splice(i, 1);
      } else if (s.life > s.maxLife * 0.55) {
        s.mat.opacity = 0.78 * (1 - (s.life - s.maxLife * 0.55) / (s.maxLife * 0.45));
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.worldGroup.remove(r.mesh);
        r.mat.dispose();
        this.rings.splice(i, 1);
      } else {
        const t = r.life / r.maxLife;
        r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * (1 - (1 - t) * (1 - t)));
        r.mat.opacity = 0.72 * (1 - t);
      }
    }

    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      a.life += dt;
      if (a.life >= a.maxLife) {
        this.worldGroup.remove(a.line);
        a.line.geometry.dispose();
        (a.line.material as THREE.Material).dispose();
        this.arcs.splice(i, 1);
      } else {
        (a.line.material as THREE.LineBasicMaterial).opacity = 1 - a.life / a.maxLife;
      }
    }

    for (let i = this.coinFxs.length - 1; i >= 0; i--) {
      const c = this.coinFxs[i];
      c.age += dt;
      c.mesh.rotation.z += dt * 10;
      if (c.age < 0.42 && !c.collected) {
        c.vy -= 14 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.z += c.vz * dt;
        c.mesh.position.y += c.vy * dt;
        if (c.mesh.position.y < 0.24) {
          c.mesh.position.y = 0.24;
          c.vy = Math.abs(c.vy) * 0.42;
        }
      } else {
        // Auto-magnetize smoothly upward toward the top-right coin counter!
        c.mesh.position.y += dt * 11;
        c.mesh.position.x += (5.5 - c.mesh.position.x) * dt * 6;
        c.mesh.scale.multiplyScalar(Math.max(0.85, 1 - dt * 2.5));
        if (c.age >= 0.72) {
          if (!c.collected) {
            c.collected = true;
            this.coins += c.value;
            sound.playCoin();
          }
          this.worldGroup.remove(c.mesh);
          this.coinFxs.splice(i, 1);
        }
      }
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.y += c.vy * dt;
      c.vy *= 0.94;
      if (c.life >= c.maxLife) {
        c.el.remove();
        this.callouts.splice(i, 1);
      }
    }
  }

  private projectToScreen(x: number, y: number, z: number): [number, number] {
    this.tmpVec2.set(x, y, z).project(this.camera);
    return [
      (this.tmpVec2.x * 0.5 + 0.5) * this.width,
      (-this.tmpVec2.y * 0.5 + 0.5) * this.height,
    ];
  }

  private updateProjectedDom() {
    for (const tr of this.treats) {
      if (this.phase === 'title') {
        tr.badgeEl.style.display = 'none';
        continue;
      }
      tr.badgeEl.style.display = 'block';
      const [sx, sy] = this.projectToScreen(tr.x, 0.08, tr.z + 1.28 * tr.scale);
      const pct = Math.ceil((Math.max(0, tr.hp) / tr.maxHp) * 100);
      tr.badgeEl.textContent = pct <= 0 ? 'KO' : `${pct}%`;
      tr.badgeEl.style.backgroundColor =
        pct <= 0 ? '#E5E7EB' : pct <= 30 ? '#FEE2E2' : pct <= 60 ? '#FEF3C7' : 'rgba(255,249,238,0.95)';
      tr.badgeEl.style.color = pct <= 30 && pct > 0 ? '#B91C1C' : '#2B1810';
      tr.badgeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    for (const c of this.callouts) {
      const [sx, sy] = this.projectToScreen(c.x, c.y, c.z);
      const t = c.life / c.maxLife;
      const pop = t < 0.16 ? 0.5 + (t / 0.16) * 0.65 : t < 0.3 ? 1.15 - ((t - 0.16) / 0.14) * 0.15 : 1;
      const alpha = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
      c.el.style.opacity = alpha.toFixed(2);
      c.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${c.rot.toFixed(1)}deg) scale(${pop.toFixed(2)})`;
    }
  }

  // ---------------- CAMERA & RESIZE ----------------
  private resizeObserver: ResizeObserver | null = null;

  /** Orientation changes report their final size a moment later on many mobile browsers. */
  private handleOrientation = () => {
    this.handleResize();
    window.setTimeout(this.handleResize, 120);
    window.setTimeout(this.handleResize, 400);
  };

  private handleResize = () => {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(100, rect.width || window.innerWidth);
    this.height = Math.max(100, rect.height || window.innerHeight);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.updateCameraFraming();
  };

  private updateCameraFraming() {
    const aspect = this.width / this.height;
    const isPortrait = aspect < 0.9;
    const fov = isPortrait ? 46 : 40;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();

    const vRad = THREE.MathUtils.degToRad(fov / 2);
    const hRad = Math.atan(Math.tan(vRad) * aspect);

    // Fit full tabletop width + slight margin, and depth + HUD padding
    const needW = (TABLE_W + (isPortrait ? 0.55 : 1.4)) / 2;
    const needH = (TABLE_D + (isPortrait ? 2.6 : 2.1)) / 2;
    const pitch = THREE.MathUtils.degToRad(isPortrait ? 47 : 45);
    const distForW = needW / Math.tan(hRad);
    const distForH = (needH * Math.sin(pitch) + 1.1) / Math.tan(vRad);
    // Short landscape screens (phones on their side): the top bar and the tool dock cover a big
    // share of the height, so pull the camera back a little and lift the table above the dock.
    const shortLandscape = !isPortrait && this.height < 520;
    const dist = Math.max(distForW, distForH, 12.6) * (shortLandscape ? 1.2 : 1);

    // Keep fog strictly behind the playable tabletop at every viewport aspect ratio!
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = dist + 10;
      this.scene.fog.far = dist + 44;
    }

    this.camTarget.set(0, 0.25, isPortrait ? 0.35 : shortLandscape ? 1.1 : 0.28);
    this.camBasePos.set(
      0,
      this.camTarget.y + Math.sin(pitch) * dist,
      this.camTarget.z + Math.cos(pitch) * dist
    );
  }

  private updateCamera(dt: number) {
    let ox = 0;
    let oy = 0;
    if (this.shakeAmp > 0.001) {
      ox = (Math.random() - 0.5) * 2 * this.shakeAmp;
      oy = (Math.random() - 0.5) * 2 * this.shakeAmp;
      this.shakeAmp *= Math.exp(-14 * dt);
    } else {
      this.shakeAmp = 0;
    }

    if (this.phase === 'title') {
      const isPortrait = this.width / this.height < 0.9;
      const zoom = isPortrait ? 0.62 : 0.82;
      const sway = Math.sin(this.elapsed * 0.42) * 1.05;
      this.camera.position.set(
        this.camBasePos.x + sway,
        this.camBasePos.y * zoom,
        this.camBasePos.z * (zoom + 0.04)
      );
      this.camera.lookAt(0, 0.45, isPortrait ? 0.95 : 0.55);
    } else {
      this.camera.position.set(this.camBasePos.x + ox, this.camBasePos.y + oy, this.camBasePos.z);
      this.camera.lookAt(this.camTarget);
    }
  }

  private emitHud() {
    const totalHp = this.treats.reduce((s, t) => s + Math.max(0, t.hp), 0);
    const totalMax = this.treats.reduce((s, t) => s + t.maxHp, 0) || 1;
    let worstMood: TreatMood = 'happy';
    for (const t of this.treats) {
      if (MOOD_RANK[t.mood] > MOOD_RANK[worstMood]) worstMood = t.mood;
    }

    const bossBug = this.bugs.find((b) => b.isBoss && b.hp > 0);
    let selectedTrap: HudSnapshot['selectedTrap'] = null;
    if (this.selectedTrapEntityId !== null) {
      const tr = this.traps.find((t) => t.id === this.selectedTrapEntityId);
      if (tr) {
        const def = TRAPS[tr.kind];
        const [sx, sy] = this.projectToScreen(tr.x, 1.35, tr.z);
        selectedTrap = {
          id: tr.id,
          trapId: tr.kind,
          name: def.name,
          tier: tr.tier,
          upgradeCost: tr.tier < 3 ? def.upgradeCostsInMatch[tr.tier - 1] : null,
          sellValue: this.trapSellValue(tr),
          durPct: Math.max(0, Math.round((tr.dur / tr.maxDur) * 100)),
          repairCost: this.trapRepairCost(tr),
          screenX: Math.max(96, Math.min(this.width - 96, sx)),
          screenY: Math.max(90, Math.min(this.height - 135, sy)),
        };
      }
    }

    const rushLvl = this.save.empireLvls.sugarRush || 0;
    const maxComboTime = 2.6 + rushLvl * 0.35;
    const maxRushTime = 6.0 + rushLvl * 1.2;

    let hint: string | null = null;
    if (this.phase === 'playing' && this.level.id === 1) {
      if (this.selectedTrapToBuild) hint = 'TAP A GLOWING + PAD!';
      else if (this.inPrep && !this.placedAnyTrapEver && this.coins >= TRAPS.glue.cost) hint = 'PICK GLUE BELOW & PLANT A TRAP!';
      else if (!this.inPrep && !this.swattedAnyBugEver && this.bugs.length > 0) hint = 'TAP BUGS TO SWAT!';
    } else if (this.phase === 'playing' && this.selectedTrapToBuild) {
      hint = 'TAP A + PAD TO PLACE';
    }

    const cdFrac = {} as Record<WeaponId, number>;
    for (const id of WEAPON_ORDER) {
      const maxCd = this.getWeaponStats(id).cooldown || 0.1;
      cdFrac[id] = Math.min(1, this.weaponCd[id] / maxCd);
    }
    const chargeFrac = {} as Record<WeaponId, number>;
    const refill = {} as Record<WeaponId, number>;
    for (const id of WEAPON_ORDER) {
      chargeFrac[id] = UNLIMITED_WEAPONS ? 1 : Math.max(0, Math.min(1, this.weaponCharge[id] / this.weaponMax(id)));
      refill[id] = UNLIMITED_WEAPONS ? 0 : this.weaponRefillCost(id);
    }

    const placedTraps: HudSnapshot['placedTraps'] = {};
    for (const tr of this.traps) {
      const pct = Math.max(0, Math.round((tr.dur / tr.maxDur) * 100));
      const cur = placedTraps[tr.kind];
      if (cur) {
        cur.n++;
        cur.minPct = Math.min(cur.minPct, pct);
      } else {
        placedTraps[tr.kind] = { n: 1, minPct: pct };
      }
    }
    const repairAll = this.repairAllCost();

    this.cb.onHud({
      phase: this.phase,
      levelId: this.level.id,
      levelName: this.level.name,
      endless: !!this.level.endless,
      wave: this.waveIndex + 1,
      totalWaves: this.level.waves.length,
      inPrep: this.inPrep,
      prepTimer: Math.max(0, this.prepTimer),
      earlyBonus: this.getEarlyBonus(),
      coins: this.coins,
      totalHpPct: Math.ceil((totalHp / totalMax) * 100),
      treatsAlive: this.treats.filter((t) => t.hp > 0).length,
      treatsTotal: this.treats.length,
      worstMood,
      combo: this.combo,
      comboTimerPct: Math.max(0, Math.min(1, this.comboTimer / maxComboTime)),
      sugarRush: this.sugarRushTimer > 0,
      sugarRushPct: Math.max(0, Math.min(1, this.sugarRushTimer / maxRushTime)),
      activeWeapon: this.activeWeapon,
      selectedTrapToBuild: this.selectedTrapToBuild,
      weaponCooldowns: cdFrac,
      sprayFuel: this.sprayFuel,
      domeCooldown: this.domeCd,
      domeActive: this.domeTimer > 0,
      domeCost: DOME_GADGET.cost,
      weaponCharge: chargeFrac,
      weaponRefill: refill,
      activeFx: { ...this.fx },
      silenced: this.deafT,
      windy: this.wind ? this.wind.t : 0,
      refrostCost: this.getRefrostCost(),
      canRefrost: this.canRefrost(),
      boss: bossBug && bossBug.bossDef
        ? {
            name: bossBug.bossDef.name,
            title: bossBug.bossDef.title,
            hp: Math.max(0, Math.ceil(bossBug.hp)),
            maxHp: bossBug.maxHp,
            style: bossBug.rt?.kit.style ?? '',
            tip: bossBug.rt?.kit.tip ?? '',
            move: bossBug.rt?.act && bossBug.rt.act.phase === 'wind' ? bossBug.rt.act.spec.shout : null,
            enraged: !!bossBug.rt?.enraged,
            shield: bossBug.rt && bossBug.rt.shieldHp > 0 ? bossBug.rt.shieldHp / Math.max(1, bossBug.rt.shieldMax) : 0,
          }
        : null,
      selectedTrap,
      damageFlash: this.damageFlash,
      kills: this.kills,
      hint,
      banner: this.banner,
      trapCounts: this.traps.length,
      placedTraps,
      repairAllCost: repairAll.cost,
      repairAllCount: repairAll.count,
      padCount: this.pads.length,
      bugsRemaining: this.bugs.filter((b) => b.kind !== 'golden').length + this.spawnQueue.filter((q) => q.kind !== 'golden').length,
      timeLeft: this.timeLeft,
      timeTotal: this.timeTotal,
      hurry: this.isHurry(),
    });
  }

  public dispose() {
    this.walletDirty = true;
    this.flushWallet();
    window.removeEventListener('pagehide', this.flushWallet);
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    el.removeEventListener('contextmenu', this.onContextMenu);
    el.removeEventListener('webglcontextlost', this.onContextLostEvt);
    el.removeEventListener('webglcontextrestored', this.onContextRestoredEvt);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientation);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('visibilitychange', this.onVisibility);

    this.clearStage();
    this.shadowTex.dispose();
    this.splatTex.dispose();
    this.padTex.dispose();
    this.sharedSphereGeo.dispose();
    this.sharedBoxGeo.dispose();
    this.sharedCoinGeo.dispose();
    this.sharedCoinMat.dispose();
    this.sharedRingGeo.dispose();
    this.sharedSplatGeo.dispose();
    this.renderer.dispose();
    if (el.parentElement) el.parentElement.removeChild(el);
  }
}

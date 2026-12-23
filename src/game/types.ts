export type ClassicWeaponId = 'swatter' | 'spray' | 'racket' | 'chancla' | 'golden';
/** Stages 11-30: every other stage hands out a brand-new weapon. */
export type NewWeaponId =
  | 'frostgun'
  | 'bomb'
  | 'laser'
  | 'shrink'
  | 'sniper'
  | 'storm'
  | 'horn'
  | 'timewarp'
  | 'rollpin'
  | 'scepter';
export type WeaponId = ClassicWeaponId | NewWeaponId;
export type ClassicTrapId = 'glue' | 'fan' | 'zapper' | 'coil' | 'decoy' | 'vacuum';
/** Stages 11-30: every other stage hands out a brand-new trap. */
export type NewTrapId =
  | 'poisoncake'
  | 'tesla'
  | 'syrup'
  | 'flame'
  | 'toxic'
  | 'vortex'
  | 'mine'
  | 'fountain'
  | 'turret'
  | 'phoenix';
export type TrapId = ClassicTrapId | NewTrapId;
export type GadgetId = 'dome';
export type ToolId = WeaponId | TrapId | GadgetId;
export type EmpireUpgradeId = 'richStart' | 'interest' | 'bounty' | 'frosting' | 'sugarRush';

export type BugKind =
  | 'mosquito'
  | 'fly'
  | 'ant'
  | 'fruitfly'
  | 'wasp'
  | 'beetle'
  | 'roach'
  | 'moth'
  | 'hopper'
  | 'stinkbug'
  | 'golden'
  // Signature creatures: each stage owns one (its boss + a weaker "mini" version)
  | 'worm'
  | 'snail'
  | 'silverfish'
  | 'scorpion'
  | 'centipede'
  | 'crab'
  | 'firefly'
  | 'mantis'
  | 'cicada'
  | 'ladybug'
  | 'earwig'
  | 'spider'
  | 'flea'
  | 'alien'
  | 'caterpillar'
  | 'pillbug'
  | 'octopus'
  | 'dragonfly'
  | 'cobra'
  | 'rat'
  | 'toad'
  | 'jellyfish'
  | 'invader'
  | 'salamander'
  | 'dragon'
  // Stages 26-30
  | 'rhino'
  | 'robot'
  | 'bat'
  | 'mole'
  | 'queenbee';

export type TreatKind =
  | 'shortcake'
  | 'cupcake_pink'
  | 'cupcake_mint'
  | 'donut_choco'
  | 'donut_berry'
  | 'berry_pie'
  | 'birthday_cake'
  | 'sundae'
  | 'smores_cake'
  | 'matcha_roll'
  | 'mochi_trio'
  | 'tiramisu'
  | 'cheesecake'
  | 'wedding_cake'
  | 'macaron_tower'
  // Stages 11-15
  | 'yule_log'
  | 'gingerbread_house'
  | 'candy_apple'
  | 'pumpkin_pie'
  | 'cotton_candy'
  | 'popcorn_bucket'
  | 'galaxy_cake'
  | 'rainbow_cake'
  | 'candy_castle'
  // Stages 16-25
  | 'ice_cream_cake'
  | 'milkshake'
  | 'treasure_cake'
  | 'skull_cupcake'
  | 'pineapple_cake'
  | 'fruit_tart'
  | 'pyramid_cake'
  | 'baklava'
  | 'trifle'
  | 'honey_cake'
  | 'harvest_cake'
  | 'acorn_muffin'
  | 'pearl_cake'
  | 'jelly_cake'
  | 'pixel_cake'
  | 'soda_float'
  | 'volcano_cake'
  | 'lava_cake'
  | 'cloud_cake'
  | 'angel_cake'
  // Stages 26-30
  | 'mushroom_cake'
  | 'fairy_cupcake'
  | 'block_cake'
  | 'teddy_cake'
  | 'mooncake'
  | 'lantern_cake'
  | 'geode_cake'
  | 'gem_tart'
  | 'hive_cake'
  | 'honey_pot';

export type TreatMood =
  | 'happy'
  | 'nervous'
  | 'worried'
  | 'panic'
  | 'crying'
  | 'ouch'
  | 'cheer'
  | 'ko';

export type ThemeId =
  | 'kitchen'
  | 'picnic'
  | 'bakery'
  | 'bbq'
  | 'birthday'
  | 'beach'
  | 'campfire'
  | 'matcha'
  | 'rooftop'
  | 'wedding'
  // Stages 11-15
  | 'winter'
  | 'halloween'
  | 'carnival'
  | 'space'
  | 'candy'
  // Stages 16-25
  | 'icecream'
  | 'pirate'
  | 'jungle'
  | 'desert'
  | 'medieval'
  | 'autumn'
  | 'reef'
  | 'arcade'
  | 'volcano'
  | 'cloud'
  // Stages 26-30
  | 'fairy'
  | 'toyshop'
  | 'lantern'
  | 'crystal'
  | 'hive';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'defeat';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  tag: string;
  unlockAfterLevel: number; // 0 = starter
  color: string;
  accent: string;
  baseDamage: number;
  damagePerLvl: number;
  radius: number;
  radiusPerLvl: number;
  cooldown: number; // seconds (for spray: tick interval)
  knockback: number;
  armorPierce: boolean;
  maxMetaLvl: number;
  upgradeCosts: number[];
  /** Total charge a fresh weapon holds. It only drains when the weapon actually hits bugs. */
  durability: number;
  /** Charge burned for every bug the weapon touches. */
  hitCost: number;
  /** Coins to refill an EMPTY weapon completely (partial refills are cheaper). */
  refillCost: number;
}

export interface TrapDef {
  id: TrapId;
  name: string;
  shortName: string;
  tag: string;
  unlockAfterLevel: number; // 0 = starter
  color: string;
  accent: string;
  cost: number;
  upgradeCostsInMatch: [number, number]; // Tier 1->2, 2->3
  range: number;
  basePower: number; // dmg or pull/push/hp depending on trap
  maxMetaLvl: number;
  metaCosts: number[];
  /** Total wear a fresh trap can take. It only wears down while it is interacting with bugs. */
  durability: number;
}

export interface GadgetDef {
  id: GadgetId;
  name: string;
  shortName: string;
  tag: string;
  unlockAfterLevel: number;
  color: string;
  accent: string;
  cost: number;
  cooldown: number;
  duration: number;
  healPct: number;
  maxMetaLvl: number;
  metaCosts: number[];
}

export interface EmpireUpgradeDef {
  id: EmpireUpgradeId;
  name: string;
  tag: string;
  color: string;
  maxLvl: number;
  costs: number[];
  formatValue: (lvl: number) => string;
}

export interface BugDef {
  kind: BugKind;
  name: string;
  flying: boolean;
  hp: number;
  speed: number;
  biteDamage: number;
  biteInterval: number;
  reward: number;
  armor: number; // 0..0.65 damage reduction against non-piercing
  radius: number;
  scale: number;
  splatColor: string;
  lureWeight: number; // attraction to UV zapper
}

export interface BossDef {
  name: string;
  title: string;
  baseKind: BugKind;
  hp: number;
  speed: number;
  biteDamage: number;
  reward: number;
  scale: number;
  armor: number;
  accessory:
    | 'crown'
    | 'helmet'
    | 'monocle'
    | 'sunglasses'
    | 'horn'
    | 'headband'
    | 'royal'
    | 'halo'
    | 'stinkcrown'
    | 'visor'
    | 'santa'
    | 'witch'
    | 'ringmaster'
    | 'astro'
    | 'candycrown'
    | 'pirate'
    | 'chef'
    | 'pharaoh'
    | 'knight'
    | 'strawhat'
    | 'neon'
    | 'magma'
    | 'cloudcrown'
    | 'party'
    | 'tiara'
    | 'goggles'
    | 'leafcrown'
    | 'gearcap'
    | 'lanternhat'
    | 'minerhelmet'
    | 'queencrown';
  ability: 'dash' | 'summon' | 'boost' | 'hop' | 'empress';
  summonKind?: BugKind;
}

export interface SpawnGroup {
  kind: BugKind;
  count: number;
  interval: number;
  delay: number;
  edge?: 'top' | 'left' | 'right' | 'any';
}

export interface WaveDef {
  groups: SpawnGroup[];
  boss?: BossDef;
  goldenChance?: number;
}

export interface TreatPlacement {
  kind: TreatKind;
  x: number;
  z: number;
  hp: number;
  scale?: number;
  label?: string;
}

export interface LevelTheme {
  id: ThemeId;
  bgTop: string;
  bgBottom: string;
  fogColor: string;
  floorColor: string;
  tableEdge: string;
  ambientSky: string;
  ambientGround: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  rimColor: string;
  accentHex: string;
}

export interface LevelConfig {
  id: number; // 1..30 (31 = endless)
  name: string;
  subtitle: string;
  theme: LevelTheme;
  /** Legacy data: the single-wallet economy (see ECONOMY in config.ts) no longer reads startCoins / clearCash. */
  startCoins: number;
  clearCash: number;
  unlockTool?: ToolId;
  treats: TreatPlacement[];
  pads: [number, number][];
  waves: WaveDef[];
  hpScale: number;
  speedScale: number;
  endless?: boolean;
}

export interface SaveData {
  unlockedLevel: number; // 1..30
  endlessUnlocked: boolean;
  endlessBestWave: number;
  stars: Record<number, number>; // levelId -> 1..3
  bankCash: number;
  totalKills: number;
  weaponLvls: Record<WeaponId, number>; // 1..max
  trapLvls: Record<TrapId, number>; // 1..max
  domeLvl: number; // 1..max
  empireLvls: Record<EmpireUpgradeId, number>; // 0..max
  unlockedTools: ToolId[];
  sfxMuted: boolean;
  musicMuted: boolean;
}

export interface SelectedTrapHud {
  id: number;
  trapId: TrapId;
  name: string;
  tier: number; // 1..3
  upgradeCost: number | null;
  sellValue: number;
  durPct: number; // 0..100 remaining durability
  repairCost: number; // 0 = nothing to repair
  screenX: number;
  screenY: number;
}

export interface CakeBadgeHud {
  id: number;
  pct: number;
  mood: TreatMood;
  screenX: number;
  screenY: number;
  shielded: boolean;
}

export interface BossHud {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  /** personality line + how to beat it (from the boss kit) */
  style: string;
  tip: string;
  /** shout of the move being wound up right now (null when idle) */
  move: string | null;
  enraged: boolean;
  /** 0..1 shell health (0 = no shell) */
  shield: number;
}

export interface BannerNotice {
  id: number;
  text: string;
  sub?: string;
  tone: 'wave' | 'boss' | 'rush' | 'info' | 'interest';
}

export interface HudSnapshot {
  phase: GamePhase;
  levelId: number;
  levelName: string;
  endless: boolean;
  wave: number;
  totalWaves: number;
  inPrep: boolean;
  prepTimer: number;
  earlyBonus: number;
  coins: number;
  totalHpPct: number;
  treatsAlive: number;
  treatsTotal: number;
  worstMood: TreatMood;
  combo: number;
  comboTimerPct: number;
  sugarRush: boolean;
  sugarRushPct: number;
  activeWeapon: WeaponId;
  selectedTrapToBuild: TrapId | null;
  weaponCooldowns: Record<WeaponId, number>; // 0 = ready, 1 = full cd
  sprayFuel: number; // 0..1
  domeCooldown: number; // seconds left
  domeActive: boolean;
  weaponCharge: Record<WeaponId, number>; // 0..1 charge left
  weaponRefill: Record<WeaponId, number>; // coins needed to top the weapon up (0 = full)
  activeFx: { timeSlow: number; fear: number };
  /** seconds of boss "screech" silence left on the weapons */
  silenced: number;
  /** seconds of boss wind left (weapon hits drift sideways) */
  windy: number;
  domeCost: number;
  refrostCost: number;
  canRefrost: boolean;
  boss: BossHud | null;
  selectedTrap: SelectedTrapHud | null;
  damageFlash: number; // 0..1
  kills: number;
  hint: string | null;
  banner: BannerNotice | null;
  trapCounts: number;
  placedTraps: Partial<Record<TrapId, { n: number; minPct: number }>>; // placed traps per kind + weakest durability %
  repairAllCost: number;
  repairAllCount: number;
  padCount: number;
  bugsRemaining: number;
  timeLeft: number; // seconds left on the party clock (0 for endless)
  timeTotal: number; // 0 = no clock (endless)
  hurry: boolean; // last stretch: cakes go stale twice as fast
}

export interface LevelResult {
  victory: boolean;
  levelId: number;
  levelName: string;
  endless: boolean;
  waveReached: number;
  stars: number;
  freshnessPct: number;
  treatsAlive: number;
  treatsTotal: number;
  kills: number;
  maxCombo: number;
  /** Coins squashed bugs paid during the stage (already in the wallet, shown on the receipt). */
  cashFromKills: number;
  /** Coins from the golden bug jackpot (already in the wallet). */
  cashFromGolden: number;
  /** Coins from wave-clear payouts and early-start rushes (already in the wallet). */
  cashFromWaves: number;
  cashFromFreshness: number;
  cashFromBonus: number;
  /** Gross coins earned in this stage (what the "double coins" reward ad doubles). */
  totalCashEarned: number;
  goldenCaught: boolean;
  goldenSeen: boolean;
  /** Wallet right after the stage ended. */
  walletAfter: number;
  newlyUnlocked: ToolId | null;
  unlockedEndless: boolean;
  timeUp: boolean;
  cashFromTime: number;
}

/** Live data for the guided tutorial overlay (screen-space coordinates in CSS pixels). */
export interface TutorialInfo {
  kills: number;
  bug: { x: number; y: number } | null;
  pads: { index: number; x: number; y: number; taken: boolean }[];
  coins: number;
}

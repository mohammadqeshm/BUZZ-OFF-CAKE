export type WeaponId = 'swatter' | 'spray' | 'racket' | 'chancla' | 'golden';
export type TrapId = 'glue' | 'fan' | 'zapper' | 'coil' | 'decoy' | 'vacuum';
export type GadgetId = 'dome';
export type PowerId =
  | 'freeze'
  | 'piggy'
  | 'bomb'
  | 'timewarp'
  | 'sprinkler'
  | 'laser'
  | 'vortex'
  | 'slick'
  | 'flame'
  | 'melt'
  | 'goldrush'
  | 'storm'
  | 'shrink'
  | 'sniper'
  | 'rush'
  | 'toxic'
  | 'horn'
  | 'overdrive'
  | 'revive'
  | 'decree';
export type ToolId = WeaponId | TrapId | GadgetId | PowerId;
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

export interface PowerDef {
  id: PowerId;
  name: string;
  shortName: string;
  tag: string;
  unlockAfterLevel: number;
  color: string;
  accent: string;
  cost: number; // coins per use during a stage
  cooldown: number;
  targeted: boolean; // true = tap the table after arming
  radius: number; // preview radius for targeted powers
  hotkey: string;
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
  powerLvls: Record<PowerId, number>; // 1..max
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
  powerCd: Record<PowerId, number>; // seconds left
  powerUsable: Record<PowerId, boolean>;
  armedPower: PowerId | null;
  activeFx: { timeSlow: number; fear: number; goldRush: number; overdrive: number; regen: number };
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
  cashFromKills: number;
  cashFromFreshness: number;
  cashFromLeftover: number;
  cashFromBonus: number;
  totalCashEarned: number;
  newlyUnlocked: ToolId | null;
  unlockedEndless: boolean;
  timeUp: boolean;
  cashFromTime: number;
}

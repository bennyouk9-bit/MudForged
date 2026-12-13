import { soundEngine } from './audio';
import {
  ACHIEVEMENTS,
  AchievementId,
  loadUnlockedAchievements,
  saveUnlockedAchievement,
} from './achievements';
import {
  DIFFICULTY_CONFIGS,
  EnemySpriteDef,
  EnemySpriteId,
  EVOLUTION_STAGES,
  EvolutionStage,
  getMaxStageForPath,
  getNextStage,
  getRequiredMudForStage,
  getStageForMud,
  getStagesForPath,
  STORY_FROG_ENEMY_IDS,
} from './evolution';
import {
  EvilBossKind,
  loadCompletedChapters,
  saveCompletedChapter,
  STORY_CHAPTERS,
  StoryChapter,
} from './story';
import { ProcessedSprite, SpriteBundle } from './spriteProcessor';
import {
  DifficultyLevel,
  EnemyTraitVariant,
  EvolutionPath,
  GameMode,
  GameStatus,
  HudSnapshot,
  MinimapBlip,
  MudTier,
  PlayableCharacterId,
  SandboxBossKind,
  SandboxMapId,
} from './types';

const HIGH_SCORE_KEY = 'mudforged_highscore_v1';
const SNIPER_CHARGE_DELAY = 0.14;

type EnemyVariant = EnemyTraitVariant;

type EnemyKind = 'gnat' | 'slime' | Exclude<EnemySpriteId, 'slump_easter_boss'>;

type EnemyCombatRole = 'melee' | 'tank' | 'psionic' | 'toilet' | 'cryo' | 'gatling' | 'sniper';

interface EnemyArchetype {
  role: EnemyCombatRole;
  baseRadius: number;
  baseHp: number;
  dr: number;
  speedMult: number;
  burstColor: string;
  projColor: string;
  rimColor: string;
  chills?: boolean;
  label: string;
}

const FERAL_ENEMY_IDS = new Set<EnemyKind>([
  'mud_hopper',
  'cobalt_glaze',
  'shadow_band',
  'moss_berserker',
  'crimson_vanguard',
  'camo_stalker',
  'ridge',
  'bramble_fang',
  'inferno_berserker',
  'venom_fang',
  'shadow_maw',
  'crimson',
]);

const TANK_ENEMY_IDS = new Set<EnemyKind>([
  'clay',
  'box_titan',
  'crimson_behemoth',
  'abyssal_shade',
  'abyss_tank',
  'obsidian_dreadnought',
]);

const GATLING_ENEMY_IDS = new Set<EnemyKind>([
  'gatling',
  'vanguard_commando',
  'ironclad_gunner',
  'scorched_marauder',
  'feral_ravager',
  'volt_overloader',
  'crimson_overlord',
  'inferno_overlord',
]);

const SNIPER_ENEMY_IDS = new Set<EnemyKind>([
  'bog_sniper',
  'crimson_sniper',
  'voltstorm_sniper',
]);

const CRYO_ENEMY_IDS = new Set<EnemyKind>([
  'cryo',
  'twin_axolotl',
  'aqua_surge',
]);

function getEnemyArchetype(kind: EnemyKind, tier: number): EnemyArchetype {
  if (kind === 'gnat') {
    return {
      role: 'melee',
      baseRadius: 17,
      baseHp: 18,
      dr: 0,
      speedMult: 1.05,
      burstColor: '#F97316',
      projColor: '#F97316',
      rimColor: '#1C1917',
      label: '',
    };
  }
  if (kind === 'slime') {
    return {
      role: 'melee',
      baseRadius: 22 + tier * 4,
      baseHp: 28 + tier * 16,
      dr: 0,
      speedMult: 0.9,
      burstColor: '#84CC16',
      projColor: '#84CC16',
      rimColor: '#1C1917',
      label: '',
    };
  }
  if (GATLING_ENEMY_IDS.has(kind)) {
    const heavy = kind === 'ironclad_gunner' || kind === 'crimson_overlord' || kind === 'inferno_overlord';
    const color =
      kind === 'scorched_marauder' || kind === 'inferno_overlord'
        ? '#F97316'
        : kind === 'volt_overloader'
        ? '#22D3EE'
        : kind === 'crimson_overlord'
        ? '#EF4444'
        : kind === 'feral_ravager'
        ? '#C084FC'
        : '#FACC15';
    return {
      role: 'gatling',
      baseRadius: heavy ? 43 : 39,
      baseHp: (heavy ? 120 : 88) + tier * 20,
      dr: kind === 'ironclad_gunner' ? 0.2 : heavy ? 0.15 : 0,
      speedMult: 0.95,
      burstColor: color,
      projColor: color,
      rimColor: '#1C1917',
      label: 'Gatling',
    };
  }
  if (SNIPER_ENEMY_IDS.has(kind)) {
    const color =
      kind === 'voltstorm_sniper' ? '#38BDF8' : kind === 'crimson_sniper' ? '#F43F5E' : '#A3E635';
    return {
      role: 'sniper',
      baseRadius: 36,
      baseHp: 72 + tier * 17,
      dr: 0.05,
      speedMult: 1.05,
      burstColor: color,
      projColor: color,
      rimColor: '#FFFFFF',
      label: 'Sniper',
    };
  }
  if (kind === 'toilet') {
    return {
      role: 'toilet',
      baseRadius: 38,
      baseHp: 60 + tier * 18,
      dr: 0.08,
      speedMult: 0.75,
      burstColor: '#38BDF8',
      projColor: '#38BDF8',
      rimColor: '#F8FAFC',
      label: 'Turret',
    };
  }
  if (CRYO_ENEMY_IDS.has(kind)) {
    return {
      role: 'cryo',
      baseRadius: 36,
      baseHp: 78 + tier * 18,
      dr: 0.05,
      speedMult: 1.02,
      burstColor: '#22D3EE',
      projColor: kind === 'twin_axolotl' ? '#F472B6' : '#22D3EE',
      rimColor: '#ECFEFF',
      chills: true,
      label: 'Frost',
    };
  }
  if (TANK_ENEMY_IDS.has(kind)) {
    const isApexTank = kind === 'abyss_tank' || kind === 'obsidian_dreadnought' || kind === 'crimson_behemoth';
    return {
      role: 'tank',
      baseRadius: kind === 'clay' ? 36 + tier * 2.5 : isApexTank ? 49 : 44,
      baseHp: kind === 'clay' ? 70 + tier * 22 : isApexTank ? 360 : 210 + tier * 24,
      dr: kind === 'abyss_tank' ? 0.4 : kind === 'obsidian_dreadnought' ? 0.32 : kind === 'crimson_behemoth' ? 0.28 : 0.2,
      speedMult: 0.85,
      burstColor: kind === 'clay' ? '#B48252' : kind === 'crimson_behemoth' ? '#F43F5E' : '#A855F7',
      projColor: '#A855F7',
      rimColor: '#FEF08A',
      label: 'Tank',
    };
  }
  if (FERAL_ENEMY_IDS.has(kind)) {
    const isFast = kind === 'crimson' || kind === 'inferno_berserker' || kind === 'shadow_maw';
    const burstColor =
      kind === 'crimson' || kind === 'crimson_vanguard' || kind === 'bramble_fang'
        ? '#EF4444'
        : kind === 'inferno_berserker'
        ? '#F97316'
        : kind === 'venom_fang'
        ? '#A855F7'
        : '#84CC16';
    return {
      role: 'melee',
      baseRadius: 32 + tier * 1.8,
      baseHp: (isFast ? 90 : 52) + tier * 19,
      dr: kind === 'cobalt_glaze' ? 0.14 : 0,
      speedMult: isFast ? 1.24 : 1.04,
      burstColor,
      projColor: burstColor,
      rimColor: '#1C1917',
      label: '',
    };
  }
  // Ranged elemental / psionic / cyclops / gilded casters
  const isBossTierEnemy =
    kind === 'crimson_cyclops' ||
    kind === 'playable_cyclops' ||
    kind === 'golden_egg' ||
    kind === 'bullion_syndicate' ||
    kind === 'cosmic_halo' ||
    kind === 'solar_sovereign';
  const color =
    kind === 'golden_egg' || kind === 'bullion_syndicate' || kind === 'solar_sovereign'
      ? '#FACC15'
      : kind === 'toxic_core'
      ? '#84CC16'
      : kind === 'volt_striker' || kind === 'volt_rift' || kind === 'drone_symbiote'
      ? '#22D3EE'
      : kind === 'crimson_cyclops' || kind === 'playable_cyclops'
      ? '#EF4444'
      : '#C084FC';
  return {
    role: 'psionic',
    baseRadius: isBossTierEnemy ? 42 : 35,
    baseHp: (isBossTierEnemy ? 145 : 58) + tier * 17,
    dr: kind === 'playable_cyclops' ? 0.22 : isBossTierEnemy ? 0.12 : 0,
    speedMult: 1.0,
    burstColor: color,
    projColor: color,
    rimColor: '#FEF08A',
    label: 'Ranged',
  };
}

interface MudBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tier: MudTier;
  value: number;
  score: number;
  radius: number;
  bobPhase: number;
  spawnScale: number;
}

interface MudMound {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  respawnTimer: number;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  variant: EnemyVariant;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  radius: number;
  hp: number;
  maxHp: number;
  damageReduction: number;
  state: 'roam' | 'windup' | 'lunge' | 'recover';
  stateTimer: number;
  burstLeft: number;
  burstCooldown: number;
  targetAngle: number;
  hitFlash: number;
  squash: number;
  ranged: boolean;
  lightTickTimer: number;
}

interface Geyser {
  x: number;
  y: number;
  radius: number;
  phase: 'idle' | 'warning' | 'erupt';
  timer: number;
  eruptedHit: boolean;
}

interface Boss {
  active: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  state: 'stalk' | 'leap_windup' | 'leap_air' | 'barrage_windup' | 'recover';
  stateTimer: number;
  leapStartX: number;
  leapStartY: number;
  leapTargetX: number;
  leapTargetY: number;
  hitFlash: number;
}

interface BogGiant {
  active: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  state: 'stalk' | 'smash_windup' | 'barrage_windup' | 'recover';
  stateTimer: number;
  hitFlash: number;
}

interface EasterEggEnemy {
  shrineX: number;
  shrineY: number;
  awakened: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  radius: number;
  hp: number;
  maxHp: number;
  state: 'stalk' | 'volley_windup' | 'blink_windup' | 'recover';
  stateTimer: number;
  blinkTargetX: number;
  blinkTargetY: number;
  hitFlash: number;
}

interface SecretBoss {
  shrineX: number;
  shrineY: number;
  summonProgress: number;
  awakened: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  state: 'stalk' | 'gaze_windup' | 'rush_windup' | 'rush' | 'nova_windup' | 'recover';
  stateTimer: number;
  rushDirX: number;
  rushDirY: number;
  hitFlash: number;
}

interface SlumpBoss {
  shrineX: number;
  shrineY: number;
  awakened: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  state:
    | 'stalk'
    | 'gloom_slam_windup'
    | 'drowsy_volley_windup'
    | 'heavy_charge_windup'
    | 'heavy_charge'
    | 'recover';
  stateTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  hitFlash: number;
}

interface EvilBoss {
  active: boolean;
  defeated: boolean;
  kind: EvilBossKind;
  name: string;
  subtitle: string;
  evilStage: number;
  evilSpriteId: EnemySpriteId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  damageReduction: number;
  accentColor: string;
  state: 'stalk' | 'windup' | 'dash' | 'beam' | 'orb_charge' | 'recover';
  stateTimer: number;
  aimAngle: number;
  beamTick: number;
  shieldTimer: number;
  hitFlash: number;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  rimColor: string;
  chills?: boolean;
}

interface PlayerBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  kind:
    | 'mud'
    | 'egg'
    | 'electric'
    | 'cyber_orb'
    | 'brain_wave'
    | 'gatling'
    | 'magma_gatling'
    | 'feral_rotary'
    | 'volt_gatling'
    | 'crimson_storm'
    | 'sniper'
    | 'crimson_sniper'
    | 'volt_sniper'
    | 'optic_laser'
    | 'golden_orb';
  rot: number;
  aoeRadius?: number;
  aoeDamage?: number;
  lifesteal?: number;
  pierceLeft?: number;
  isCrit?: boolean;
  armorBypass?: number;
  hitTargets?: Set<object>;
}

interface MeleeSlash {
  x: number;
  y: number;
  angle: number;
  arc: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  style: 'mud' | 'cobalt' | 'shadow' | 'pan';
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface ZapArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

interface RailgunBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  life: number;
  maxLife: number;
  charged: boolean;
  color: string;
}

interface TerrainFeature {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  kind: 'pool' | 'moss' | 'stone' | 'reed';
}

export class MudGameEngine {
  public readonly worldWidth = 4200;
  public readonly worldHeight = 3200;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private evolutionSprites: Map<number, ProcessedSprite> = new Map();
  private subclassEvolutionSprites: Map<number, ProcessedSprite> = new Map();
  private sniperEvolutionSprites: Map<number, ProcessedSprite> = new Map();
  private feralEvolutionSprites: Map<number, ProcessedSprite> = new Map();
  private titanEvolutionSprites: Map<number, ProcessedSprite> = new Map();
  private evilEvolutionSprites: Map<number, ProcessedSprite> = new Map();
  private enemySprites: Map<EnemySpriteDef['id'], ProcessedSprite> = new Map();
  private evilEnemySprites: Map<EnemySpriteDef['id'], ProcessedSprite> = new Map();
  private onHudUpdate: (snapshot: HudSnapshot, blips: MinimapBlip[]) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudSyncTimer = 0;

  private status: GameStatus = 'TITLE_MENU';
  private mode: GameMode = 'arena';
  private sandboxMap: SandboxMapId = 'default';
  private sandboxPreviewMap: SandboxMapId | null = null;
  private sandboxAutoSpawn = true;
  private sandboxGodMode = false;
  private sandboxInitConfig: {
    characterId: PlayableCharacterId;
    evolutionPath: EvolutionPath;
    stage: number;
  } | null = null;
  private storyChapterIndex = 0;
  private completedChapters: number[] = [];
  private difficulty: DifficultyLevel = 'easy';
  private characterId: PlayableCharacterId = 'frog';
  private evolutionPath: EvolutionPath = 'psionic';
  private hasChosenBranch = false;
  private endlessMode = false;

  // Input state
  private heldKeys = new Set<string>();
  private dashBufferTimer = 0;
  private slamBufferTimer = 0;
  private boltBufferTimer = 0;
  private boltAutoAim = false;
  private isPointerAttackHeld = false;
  private hudAttackHeld = false;
  private joystickX = 0;
  private joystickY = 0;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private aimSource: 'mouse' | 'move' = 'move';

  // Player state
  private player = {
    x: 2100,
    y: 1600,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    aimAngle: 0,
    hp: 100,
    maxHp: 100,
    shield: 0,
    maxShield: 0,
    shieldRechargeTimer: 0,
    mud: 0,
    stage: EVOLUTION_STAGES[0],
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    slamCooldown: 0,
    boltCooldown: 0,
    lastBoltCooldownMax: 0.42,
    invulnTimer: 0,
    hitFlash: 0,
    chillTimer: 0,
    squashX: 1,
    squashY: 1,
    hopPhase: 0,
    surgeTimer: 0,
    regenAccum: 0,
    isChargingOrb: false,
    cyberChargeTimer: 0,
    isChargingSniper: false,
    sniperChargeTimer: 0,
    sniperChargeSoundPlayed: false,
    sniperAutoAim: false,
    chargeSparkTimer: 0,
  };

  // Run stats
  private score = 0;
  private highScore = 0;
  private combo = 0;
  private comboTimer = 0;
  private mudCollectedCount = 0;
  private enemiesCrushed = 0;
  private elapsedSeconds = 0;
  private evolutionToast: HudSnapshot['evolutionToast'] = null;
  private achievementToast: HudSnapshot['achievementToast'] = null;
  private storyDialogue: HudSnapshot['storyDialogue'] = null;
  private unlockedAchievements: AchievementId[] = [];
  private hintedEasterEgg = false;
  private bossLightTick = 0;
  private giantLightTick = 0;
  private eeLightTick = 0;
  private sbLightTick = 0;
  private slumpLightTick = 0;
  private evilLightTick = 0;

  // Feel & Camera
  private camX = 2100;
  private camY = 1600;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private titlePanAngle = 0;

  // Entities
  private nextEntityId = 1;
  private mudBalls: MudBall[] = [];
  private mudMounds: MudMound[] = [];
  private enemies: Enemy[] = [];
  private geysers: Geyser[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private playerBolts: PlayerBolt[] = [];
  private meleeSlashes: MeleeSlash[] = [];
  private shockRings: ShockRing[] = [];
  private floatingTexts: FloatingText[] = [];
  private zapArcs: ZapArc[] = [];
  private railgunBeams: RailgunBeam[] = [];
  private particles: Particle[] = [];
  private terrain: TerrainFeature[] = [];
  private fireflies: { x: number; y: number; phase: number; speed: number }[] = [];

  private boss: Boss = {
    active: false,
    defeated: false,
    x: 1300,
    y: 350,
    vx: 0,
    vy: 0,
    radius: 82,
    hp: 3500,
    maxHp: 3500,
    state: 'stalk',
    stateTimer: 2,
    leapStartX: 0,
    leapStartY: 0,
    leapTargetX: 0,
    leapTargetY: 0,
    hitFlash: 0,
  };

  private bogGiant: BogGiant = {
    active: false,
    defeated: false,
    x: 1500,
    y: 1200,
    vx: 0,
    vy: 0,
    radius: 64,
    hp: 1500,
    maxHp: 1500,
    state: 'stalk',
    stateTimer: 1.6,
    hitFlash: 0,
  };

  private easterEgg: EasterEggEnemy = {
    shrineX: 3680,
    shrineY: 520,
    awakened: false,
    defeated: false,
    x: 3680,
    y: 520,
    vx: 0,
    vy: 0,
    facing: -1,
    radius: 56,
    hp: 1000,
    maxHp: 1000,
    state: 'stalk',
    stateTimer: 1.5,
    blinkTargetX: 3680,
    blinkTargetY: 520,
    hitFlash: 0,
  };

  private secretBoss: SecretBoss = {
    shrineX: 620,
    shrineY: 2580,
    summonProgress: 0,
    awakened: false,
    defeated: false,
    x: 620,
    y: 2580,
    vx: 0,
    vy: 0,
    facing: 1,
    radius: 74,
    hp: 3000,
    maxHp: 3000,
    damage: 90,
    state: 'stalk',
    stateTimer: 1.4,
    rushDirX: 1,
    rushDirY: 0,
    hitFlash: 0,
  };

  private slumpBoss: SlumpBoss = {
    shrineX: 560,
    shrineY: 560,
    awakened: false,
    defeated: false,
    x: 560,
    y: 560,
    vx: 0,
    vy: 0,
    facing: 1,
    radius: 84,
    hp: 10000,
    maxHp: 10000,
    damage: 210,
    state: 'stalk',
    stateTimer: 1.5,
    chargeDirX: 1,
    chargeDirY: 0,
    hitFlash: 0,
  };

  private evilBoss: EvilBoss = {
    active: false,
    defeated: false,
    kind: 'dread_hopper',
    name: 'Dread Hopper',
    subtitle: 'Evil Mud Hopper',
    evilStage: 1,
    evilSpriteId: 'mud_hopper',
    x: 2100,
    y: 1200,
    vx: 0,
    vy: 0,
    facing: -1,
    radius: 56,
    hp: 520,
    maxHp: 520,
    damage: 18,
    damageReduction: 0,
    accentColor: '#DC2626',
    state: 'stalk',
    stateTimer: 1.4,
    aimAngle: 0,
    beamTick: 0,
    shieldTimer: 0,
    hitFlash: 0,
  };

  private mudSpawnTimer = 0;
  private enemySpawnTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot, blips: MinimapBlip[]) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = parseInt(saved, 10) || 0;
    } catch {
      this.highScore = 0;
    }
    this.unlockedAchievements = loadUnlockedAchievements();
    this.completedChapters = loadCompletedChapters();

    for (let i = 0; i < 280; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#6B4F35',
        alpha: 1,
        life: 0,
        maxLife: 0.5,
        gravity: 0,
      });
    }

    this.generateTerrain();
    this.resetWorld('TITLE_MENU');
    this.attachEvents();
  }

  public setSprites(bundle: SpriteBundle): void {
    this.evolutionSprites = bundle.evolution;
    this.subclassEvolutionSprites = bundle.subclassEvolution;
    this.sniperEvolutionSprites = bundle.sniperEvolution;
    this.feralEvolutionSprites = bundle.feralEvolution;
    this.titanEvolutionSprites = bundle.titanEvolution;
    this.evilEvolutionSprites = bundle.evilEvolution;
    this.enemySprites = bundle.enemies;
    this.evilEnemySprites = bundle.evilEnemies;
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.handleResize();
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachEvents();
  }

  public isCharacterUnlocked(characterId: PlayableCharacterId): boolean {
    if (characterId === 'cyborg_cyclops') {
      return this.unlockedAchievements.includes('tough_lad');
    }
    if (characterId === 'golden_gentleman') {
      return this.unlockedAchievements.includes('golden_hunter');
    }
    return true;
  }

  public setCharacter(characterId: PlayableCharacterId): void {
    this.characterId = this.isCharacterUnlocked(characterId) ? characterId : 'frog';
    if (this.status === 'TITLE_MENU') {
      const stages = getStagesForPath(this.evolutionPath, this.characterId);
      const startStage = stages[0];
      const startShield = startStage.shieldCount ?? 0;
      this.player.stage = startStage;
      this.player.maxHp = startStage.maxHp;
      this.player.hp = startStage.maxHp;
      this.player.maxShield = startShield;
      this.player.shield = startShield;
    }
    this.emitHud();
  }

  public setDifficulty(difficulty: DifficultyLevel): void {
    this.difficulty = difficulty;
    if (!this.secretBoss.awakened && !this.secretBoss.defeated) {
      const cyclopsMaxHp = Math.round(3000 * DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier);
      this.secretBoss.maxHp = cyclopsMaxHp;
      this.secretBoss.hp = cyclopsMaxHp;
    }
    this.emitHud();
  }

  public startNewGame(difficulty?: DifficultyLevel, characterId?: PlayableCharacterId): void {
    soundEngine.unlock();
    if (difficulty) {
      this.difficulty = difficulty;
    }
    if (characterId) {
      this.characterId = this.isCharacterUnlocked(characterId) ? characterId : 'frog';
    }
    this.mode = 'arena';
    this.endlessMode = false;
    this.resetWorld('PLAYING');
    this.emitHud();
  }

  public startStoryChapter(
    chapterNumber: number,
    difficulty?: DifficultyLevel,
    characterId?: PlayableCharacterId
  ): void {
    soundEngine.unlock();
    if (difficulty) {
      this.difficulty = difficulty;
    }
    if (characterId) {
      this.characterId = this.isCharacterUnlocked(characterId) ? characterId : 'frog';
    }
    this.mode = 'story';
    this.storyChapterIndex = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, chapterNumber - 1));
    this.endlessMode = false;
    this.resetWorld('PLAYING');
    this.emitHud();
  }

  public advanceStoryChapter(): void {
    const nextChapter = this.storyChapterIndex + 2;
    if (nextChapter <= STORY_CHAPTERS.length) {
      this.startStoryChapter(nextChapter, this.difficulty, this.characterId);
    } else {
      this.returnToTitle();
    }
  }

  public startSandbox(config: {
    mapId: SandboxMapId;
    difficulty?: DifficultyLevel;
    characterId?: PlayableCharacterId;
    evolutionPath?: EvolutionPath;
    stage?: number;
    autoSpawn?: boolean;
    godMode?: boolean;
  }): void {
    soundEngine.unlock();
    this.sandboxMap = config.mapId;
    this.sandboxPreviewMap = null;
    if (config.difficulty) {
      this.difficulty = config.difficulty;
    }
    this.sandboxAutoSpawn = config.autoSpawn ?? true;
    this.sandboxGodMode = config.godMode ?? false;
    const targetChar = config.characterId ?? this.characterId;
    const targetPath = config.evolutionPath ?? 'psionic';
    const stages = getStagesForPath(targetPath, targetChar);
    const desiredStageNum = config.stage ?? stages[0].stage;
    const clampedStage =
      stages.find((s) => s.stage === desiredStageNum)?.stage ?? stages[0].stage;
    this.characterId = targetChar;
    this.sandboxInitConfig = {
      characterId: targetChar,
      evolutionPath: targetPath,
      stage: clampedStage,
    };
    this.mode = 'sandbox';
    this.endlessMode = false;
    this.resetWorld('PLAYING');
    this.emitHud();
  }

  public setSandboxPreviewMap(mapId: SandboxMapId | null): void {
    this.sandboxPreviewMap = mapId;
  }

  public setSandboxMap(mapId: SandboxMapId): void {
    this.sandboxMap = mapId;
    this.emitHud();
  }

  public setSandboxEvolution(
    characterId: PlayableCharacterId,
    evolutionPath: EvolutionPath,
    stageNum: number
  ): void {
    if (this.mode !== 'sandbox') return;
    soundEngine.unlock();
    this.characterId = characterId;
    this.evolutionPath = characterId === 'frog' ? evolutionPath : 'psionic';
    this.hasChosenBranch = true;
    const stages = getStagesForPath(this.evolutionPath, this.characterId);
    const targetStage = stages.find((s) => s.stage === stageNum) ?? stages[0];
    this.player.mud = getRequiredMudForStage(targetStage, this.difficulty);
    this.applyStageEvolution(targetStage);
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.emitHud();
  }

  public sandboxSpawnEnemy(
    kind: EnemyKind | 'slump_easter_boss',
    variant: EnemyTraitVariant = 'standard',
    count = 1,
    tier?: number
  ): void {
    if (this.mode !== 'sandbox') return;
    soundEngine.unlock();
    if (kind === 'slump_easter_boss') {
      this.sandboxSpawnBoss('gloom_slumberer');
      return;
    }
    const baseTier = tier ?? Math.max(1, Math.min(12, this.player.stage.stage));
    const safeCount = Math.max(1, Math.min(20, count));
    for (let i = 0; i < safeCount; i++) {
      const ang = (Math.PI * 2 * i) / safeCount + Math.random() * 0.45;
      const dist = 250 + Math.random() * 170;
      const sx = Math.max(110, Math.min(this.worldWidth - 110, this.player.x + Math.cos(ang) * dist));
      const sy = Math.max(110, Math.min(this.worldHeight - 110, this.player.y + Math.sin(ang) * dist));
      this.spawnEnemy(kind, baseTier, variant, { x: sx, y: sy });
    }
    this.spawnBurst(this.player.x, this.player.y, 8, '#38BDF8', 160);
    this.emitHud();
  }

  public sandboxSpawnBoss(bossKind: SandboxBossKind, storyChapterNum = 1): void {
    if (this.mode !== 'sandbox') return;
    soundEngine.unlock();
    const ang = Math.random() * Math.PI * 2;
    const nearX = Math.max(200, Math.min(this.worldWidth - 200, this.player.x + Math.cos(ang) * 430));
    const nearY = Math.max(200, Math.min(this.worldHeight - 200, this.player.y + Math.sin(ang) * 430));

    if (bossKind === 'bog_giant') {
      this.bogGiant.defeated = false;
      this.bogGiant.active = false;
      this.awakenBogGiant();
    } else if (bossKind === 'bog_colossus') {
      this.boss.defeated = false;
      this.boss.active = false;
      this.awakenBoss();
    } else if (bossKind === 'golden_egg') {
      this.easterEgg.defeated = false;
      this.easterEgg.awakened = false;
      this.easterEgg.x = nearX;
      this.easterEgg.y = nearY;
      this.easterEgg.blinkTargetX = nearX;
      this.easterEgg.blinkTargetY = nearY;
      this.awakenEasterEgg();
    } else if (bossKind === 'cyborg_cyclops') {
      const hpMult = DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier;
      this.secretBoss.defeated = false;
      this.secretBoss.awakened = false;
      this.secretBoss.x = nearX;
      this.secretBoss.y = nearY;
      this.secretBoss.maxHp = Math.round(3000 * hpMult);
      this.secretBoss.hp = this.secretBoss.maxHp;
      this.awakenSecretBoss();
    } else if (bossKind === 'gloom_slumberer') {
      this.slumpBoss.defeated = false;
      this.slumpBoss.awakened = false;
      this.slumpBoss.x = nearX;
      this.slumpBoss.y = nearY;
      this.awakenSlumpBoss();
    } else if (bossKind === 'evil_boss') {
      const ch =
        STORY_CHAPTERS.find((c) => c.chapter === storyChapterNum) ??
        STORY_CHAPTERS[this.storyChapterIndex] ??
        STORY_CHAPTERS[0];
      this.evilBoss.active = false;
      this.evilBoss.defeated = false;
      this.awakenEvilBoss(ch);
    }
    this.emitHud();
  }

  public sandboxClearEnemies(): void {
    if (this.mode !== 'sandbox') return;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.boss.active = false;
    this.bogGiant.active = false;
    this.easterEgg.awakened = false;
    this.secretBoss.awakened = false;
    this.slumpBoss.awakened = false;
    this.evilBoss.active = false;
    this.spawnText(this.player.x, this.player.y - 48, 'ARENA CLEARED', '#38BDF8', 1.15);
    this.emitHud();
  }

  public sandboxToggleAutoSpawn(): void {
    if (this.mode !== 'sandbox') return;
    this.sandboxAutoSpawn = !this.sandboxAutoSpawn;
    this.spawnText(
      this.player.x,
      this.player.y - 48,
      this.sandboxAutoSpawn ? 'AUTO-SPAWN ON' : 'AUTO-SPAWN OFF',
      '#FACC15',
      1.05
    );
    this.emitHud();
  }

  public sandboxToggleGodMode(): void {
    if (this.mode !== 'sandbox') return;
    this.sandboxGodMode = !this.sandboxGodMode;
    if (this.sandboxGodMode) {
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
    }
    this.spawnText(
      this.player.x,
      this.player.y - 48,
      this.sandboxGodMode ? 'INVULNERABLE ON' : 'INVULNERABLE OFF',
      '#4ADE80',
      1.05
    );
    this.emitHud();
  }

  public sandboxHealPlayer(): void {
    if (this.mode !== 'sandbox') return;
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.player.chillTimer = 0;
    this.spawnBurst(this.player.x, this.player.y, 18, '#10B981', 220);
    this.spawnText(this.player.x, this.player.y - 48, 'FULL HEAL!', '#4ADE80', 1.15);
    this.emitHud();
  }

  public continueEndless(): void {
    soundEngine.unlock();
    this.endlessMode = true;
    this.status = 'PLAYING';
    this.boss.defeated = false;
    this.boss.active = false;
    this.bogGiant.defeated = false;
    this.bogGiant.active = false;
    this.player.hp = this.player.maxHp;
    this.spawnText(this.player.x, this.player.y - 60, 'ENDLESS APEX MODE!', '#FACC15', 1.3);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.status === 'PLAYING') {
      this.status = 'PAUSED';
      this.heldKeys.clear();
      this.isPointerAttackHeld = false;
      this.hudAttackHeld = false;
      this.player.isChargingSniper = false;
      this.player.sniperChargeTimer = 0;
      this.emitHud();
    } else if (this.status === 'PAUSED') {
      this.status = 'PLAYING';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.resetWorld('TITLE_MENU');
    this.emitHud();
  }

  public triggerDash(): void {
    if (this.status === 'PLAYING') {
      this.dashBufferTimer = 0.14;
    }
  }

  public triggerSlam(): void {
    if (this.status === 'PLAYING') {
      this.slamBufferTimer = 0.14;
    }
  }

  private isSniperActive(): boolean {
    return this.evolutionPath === 'sniper' && this.player.stage.stage >= 5;
  }

  private startSniperCharge(autoAim: boolean): void {
    const p = this.player;
    if (!this.isSniperActive() || p.boltCooldown > 0 || p.isChargingSniper) return;
    p.isChargingSniper = true;
    p.sniperChargeTimer = 0;
    p.sniperChargeSoundPlayed = false;
    p.chargeSparkTimer = 0;
    p.sniperAutoAim = autoAim;
  }

  public triggerBolt(autoAim = false): void {
    if (this.status !== 'PLAYING') return;
    if (this.isSniperActive()) {
      // If pointerDown / touch already initiated a sniper charge, let release or full charge fire it
      if (!this.player.isChargingSniper && this.player.boltCooldown <= 0) {
        this.boltBufferTimer = 0.14;
        this.boltAutoAim = autoAim;
      }
      return;
    }
    this.boltBufferTimer = 0.14;
    this.boltAutoAim = autoAim;
  }

  public setAttackHeld(held: boolean): void {
    this.hudAttackHeld = held;
    if (held && this.status === 'PLAYING') {
      if (this.isSniperActive()) {
        this.startSniperCharge(true);
      } else {
        this.boltAutoAim = true;
        this.boltBufferTimer = Math.max(this.boltBufferTimer, 0.12);
      }
    }
  }

  public chooseEvolutionBranch(path: EvolutionPath): void {
    if (this.status !== 'BRANCH_CHOICE') return;
    soundEngine.unlock();
    this.evolutionPath = path;
    this.hasChosenBranch = true;
    this.status = 'PLAYING';
    this.lastTime = performance.now();
    this.heldKeys.clear();
    this.isPointerAttackHeld = false;
    this.hudAttackHeld = false;
    const nextStage = getStageForMud(this.player.mud, this.difficulty, this.evolutionPath, this.characterId);
    this.applyStageEvolution(nextStage);
    this.emitHud();
  }

  public setJoystickInput(x: number, y: number): void {
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      this.joystickX = x / mag;
      this.joystickY = y / mag;
    } else {
      this.joystickX = x;
      this.joystickY = y;
    }
  }

  private generateTerrain(): void {
    this.terrain = [];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 56; i++) {
      this.terrain.push({
        kind: 'pool',
        x: 180 + rand() * (this.worldWidth - 360),
        y: 180 + rand() * (this.worldHeight - 360),
        rx: 75 + rand() * 115,
        ry: 50 + rand() * 78,
        rot: rand() * Math.PI,
      });
    }
    for (let i = 0; i < 85; i++) {
      this.terrain.push({
        kind: 'moss',
        x: 120 + rand() * (this.worldWidth - 240),
        y: 120 + rand() * (this.worldHeight - 240),
        rx: 55 + rand() * 82,
        ry: 40 + rand() * 62,
        rot: rand() * Math.PI,
      });
    }
    for (let i = 0; i < 95; i++) {
      this.terrain.push({
        kind: 'stone',
        x: 100 + rand() * (this.worldWidth - 200),
        y: 100 + rand() * (this.worldHeight - 200),
        rx: 14 + rand() * 22,
        ry: 10 + rand() * 15,
        rot: rand() * Math.PI,
      });
    }
    for (let i = 0; i < 120; i++) {
      this.terrain.push({
        kind: 'reed',
        x: 70 + rand() * (this.worldWidth - 140),
        y: 70 + rand() * (this.worldHeight - 140),
        rx: 18,
        ry: 18,
        rot: rand() * Math.PI * 2,
      });
    }

    this.fireflies = [];
    for (let i = 0; i < 120; i++) {
      this.fireflies.push({
        x: rand() * this.worldWidth,
        y: rand() * this.worldHeight,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.2,
      });
    }
  }

  private resetWorld(nextStatus: GameStatus): void {
    this.status = nextStatus;
    this.heldKeys.clear();
    this.dashBufferTimer = 0;
    this.slamBufferTimer = 0;
    this.boltBufferTimer = 0;
    this.boltAutoAim = false;
    this.isPointerAttackHeld = false;
    this.hudAttackHeld = false;
    this.joystickX = 0;
    this.joystickY = 0;
    this.mouseScreenX = window.innerWidth * 0.65;
    this.mouseScreenY = window.innerHeight * 0.5;
    this.aimSource = 'move';
    if (this.mode === 'sandbox' && this.sandboxInitConfig && nextStatus === 'PLAYING') {
      this.characterId = this.sandboxInitConfig.characterId;
      this.evolutionPath =
        this.characterId === 'frog' ? this.sandboxInitConfig.evolutionPath : 'psionic';
    } else {
      this.evolutionPath = 'psionic';
      if (!this.isCharacterUnlocked(this.characterId)) {
        this.characterId = 'frog';
      }
    }

    const startChapter: StoryChapter | null =
      this.mode === 'story' && nextStatus === 'PLAYING'
        ? STORY_CHAPTERS[this.storyChapterIndex] ?? STORY_CHAPTERS[0]
        : null;
    const pathStages = getStagesForPath(this.evolutionPath, this.characterId);
    const startStage =
      this.mode === 'sandbox' && this.sandboxInitConfig && nextStatus === 'PLAYING'
        ? pathStages.find((s) => s.stage === this.sandboxInitConfig!.stage) ?? pathStages[0]
        : startChapter
        ? pathStages[Math.max(0, Math.min(pathStages.length - 1, startChapter.startStage - 1))]
        : pathStages[0];
    this.hasChosenBranch =
      this.mode === 'sandbox' || this.characterId !== 'frog' || startStage.stage >= 5;
    const startMud =
      startChapter || (this.mode === 'sandbox' && nextStatus === 'PLAYING')
        ? getRequiredMudForStage(startStage, this.difficulty)
        : 0;
    const startShield = startStage.shieldCount ?? (startStage.stage >= 11 ? 2 : startStage.stage >= 3 ? 1 : 0);

    this.player = {
      x: this.worldWidth / 2,
      y: this.worldHeight / 2,
      vx: 0,
      vy: 0,
      facing: 1,
      aimAngle: 0,
      hp: startStage.maxHp,
      maxHp: startStage.maxHp,
      shield: startShield,
      maxShield: startShield,
      shieldRechargeTimer: 0,
      mud: startMud,
      stage: startStage,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      slamCooldown: 0,
      boltCooldown: 0,
      lastBoltCooldownMax: 0.42,
      invulnTimer: 0,
      hitFlash: 0,
      chillTimer: 0,
      squashX: 1,
      squashY: 1,
      hopPhase: 0,
      surgeTimer: 0,
      regenAccum: 0,
      isChargingOrb: false,
      cyberChargeTimer: 0,
      isChargingSniper: false,
      sniperChargeTimer: 0,
      sniperChargeSoundPlayed: false,
      sniperAutoAim: false,
      chargeSparkTimer: 0,
    };

    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.mudCollectedCount = 0;
    this.enemiesCrushed = 0;
    this.elapsedSeconds = 0;
    this.evolutionToast = null;
    this.storyDialogue = startChapter
      ? {
          speaker: `Chapter ${startChapter.chapter} · ${startChapter.title}`,
          text: startChapter.introLine,
          evilStage: startChapter.evilStage,
          evilSpriteId: startChapter.evilSpriteId,
          timer: 5.5,
        }
      : null;
    this.hintedEasterEgg = false;
    this.bossLightTick = 0;
    this.giantLightTick = 0;
    this.eeLightTick = 0;
    this.sbLightTick = 0;
    this.slumpLightTick = 0;
    this.evilLightTick = 0;

    this.camX = this.player.x;
    this.camY = this.player.y;
    this.shakeMag = 0;
    this.hitstopTimer = 0;

    this.mudBalls = [];
    this.mudMounds = [];
    this.enemies = [];
    this.geysers = [];
    this.enemyProjectiles = [];
    this.playerBolts = [];
    this.meleeSlashes = [];
    this.shockRings = [];
    this.floatingTexts = [];
    this.zapArcs = [];
    this.railgunBeams = [];
    for (const p of this.particles) p.active = false;

    this.boss.active = false;
    this.boss.defeated = false;
    this.boss.hp = this.boss.maxHp;

    this.bogGiant.active = false;
    this.bogGiant.defeated = false;
    this.bogGiant.hp = this.bogGiant.maxHp;

    const ebChapter = startChapter ?? STORY_CHAPTERS[0];
    const ebMaxHp = Math.round(ebChapter.baseHp * DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier);
    this.evilBoss = {
      active: false,
      defeated: false,
      kind: ebChapter.evilKind,
      name: ebChapter.evilName,
      subtitle: ebChapter.evilSubtitle,
      evilStage: ebChapter.evilStage,
      evilSpriteId: ebChapter.evilSpriteId,
      x: this.player.x,
      y: this.player.y - 420,
      vx: 0,
      vy: 0,
      facing: -1,
      radius: 52 + Math.min(20, ebChapter.evilStage * 1.4),
      hp: ebMaxHp,
      maxHp: ebMaxHp,
      damage: ebChapter.damage,
      damageReduction: 0,
      accentColor: ebChapter.accentColor,
      state: 'stalk',
      stateTimer: 1.4,
      aimAngle: 0,
      beamTick: 0,
      shieldTimer: 0,
      hitFlash: 0,
    };

    this.easterEgg = {
      shrineX: 3680,
      shrineY: 520,
      awakened: false,
      defeated: false,
      x: 3680,
      y: 520,
      vx: 0,
      vy: 0,
      facing: -1,
      radius: 56,
      hp: 1000,
      maxHp: 1000,
      state: 'stalk',
      stateTimer: 1.5,
      blinkTargetX: 3680,
      blinkTargetY: 520,
      hitFlash: 0,
    };

    const cyclopsMaxHp = Math.round(3000 * DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier);
    this.secretBoss = {
      shrineX: 620,
      shrineY: 2580,
      summonProgress: 0,
      awakened: false,
      defeated: false,
      x: 620,
      y: 2580,
      vx: 0,
      vy: 0,
      facing: 1,
      radius: 74,
      hp: cyclopsMaxHp,
      maxHp: cyclopsMaxHp,
      damage: 90,
      state: 'stalk',
      stateTimer: 1.4,
      rushDirX: 1,
      rushDirY: 0,
      hitFlash: 0,
    };

    this.slumpBoss = {
      shrineX: 560,
      shrineY: 560,
      awakened: false,
      defeated: false,
      x: 560,
      y: 560,
      vx: 0,
      vy: 0,
      facing: 1,
      radius: 84,
      hp: 10000,
      maxHp: 10000,
      damage: 210,
      state: 'stalk',
      stateTimer: 1.5,
      chargeDirX: 1,
      chargeDirY: 0,
      hitFlash: 0,
    };

    // Spread mud evenly across the entire 4200x3200 arena via a 14x10 jittered grid
    const mudCols = 14;
    const mudRows = 10;
    const mudMargin = 130;
    const cellW = (this.worldWidth - mudMargin * 2) / mudCols;
    const cellH = (this.worldHeight - mudMargin * 2) / mudRows;
    let mudIdx = 0;
    for (let row = 0; row < mudRows; row++) {
      for (let col = 0; col < mudCols; col++) {
        const tier: MudTier = mudIdx % 13 === 0 ? 'golden' : mudIdx % 4 === 0 ? 'rich' : 'small';
        const x = mudMargin + col * cellW + (0.15 + Math.random() * 0.7) * cellW;
        const y = mudMargin + row * cellH + (0.15 + Math.random() * 0.7) * cellH;
        this.spawnMudBall(x, y, tier, false);
        mudIdx++;
      }
    }

    // Wide starter ring around center spawn so early progression feels smooth without clumping
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const dist = 200 + Math.random() * 140;
      const tier: MudTier = i % 4 === 0 ? 'rich' : 'small';
      this.spawnMudBall(
        this.player.x + Math.cos(ang) * dist,
        this.player.y + Math.sin(ang) * dist,
        tier,
        false
      );
    }

    // Spread breakable mud mounds evenly across a 6x6 sector grid
    const moundCols = 6;
    const moundRows = 6;
    const moundMargin = 200;
    const mCellW = (this.worldWidth - moundMargin * 2) / moundCols;
    const mCellH = (this.worldHeight - moundMargin * 2) / moundRows;
    for (let row = 0; row < moundRows; row++) {
      for (let col = 0; col < moundCols; col++) {
        this.mudMounds.push({
          id: this.nextEntityId++,
          x: moundMargin + col * mCellW + (0.2 + Math.random() * 0.6) * mCellW,
          y: moundMargin + row * mCellH + (0.2 + Math.random() * 0.6) * mCellH,
          radius: 28,
          hp: 2,
          maxHp: 2,
          hitFlash: 0,
          respawnTimer: 0,
        });
      }
    }

    for (let i = 0; i < 18; i++) {
      this.geysers.push({
        x: 240 + Math.random() * (this.worldWidth - 480),
        y: 240 + Math.random() * (this.worldHeight - 480),
        radius: 62,
        phase: 'idle',
        timer: 2 + Math.random() * 5,
        eruptedHit: false,
      });
    }

    // Seed varied starting enemies across the expanded arena (respect auto-spawn toggle in Sandbox)
    if (this.mode !== 'sandbox' || this.sandboxAutoSpawn) {
      const starterKinds: EnemyKind[] =
        startChapter
          ? Array.from({ length: 22 }, (_, i) =>
              i < startChapter.enemyPool.length
                ? (startChapter.enemyPool[i] as EnemyKind)
                : (STORY_FROG_ENEMY_IDS[
                    (this.storyChapterIndex * 7 + i) % STORY_FROG_ENEMY_IDS.length
                  ] as EnemyKind)
            )
          : [
              'gnat',
              'slime',
              'ridge',
              'cryo',
              'psionic',
              'crimson',
              'clay',
              'gatling',
              'toilet',
              'abyss_tank',
              'ridge',
              'cryo',
              'crimson',
              'gatling',
              'psionic',
              'slime',
              'gnat',
              'abyss_tank',
            ];
      starterKinds.forEach((kind, i) => {
        const baseTier =
          this.mode === 'story' || this.mode === 'sandbox'
            ? Math.max(1, Math.min(12, this.player.stage.stage - 1 + (i % 3)))
            : 1 + (i % 3);
        this.spawnEnemy(kind, baseTier);
      });
    }

    this.emitHud();
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Escape') {
      if (this.status === 'PLAYING' || this.status === 'PAUSED') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.status !== 'PLAYING') return;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.dashBufferTimer = 0.14;
      }
      if (code === 'KeyE') {
        this.slamBufferTimer = 0.14;
      }
      if (code === 'KeyF' || code === 'KeyJ') {
        if (this.isSniperActive()) {
          this.startSniperCharge(true);
        } else {
          this.boltBufferTimer = 0.14;
          this.boltAutoAim = true;
        }
      }
    }

    this.heldKeys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.isPointerAttackHeld = false;
    this.hudAttackHeld = false;
    this.player.isChargingSniper = false;
    this.player.sniperChargeTimer = 0;
    this.player.sniperChargeSoundPlayed = false;
    this.joystickX = 0;
    this.joystickY = 0;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.status !== 'PLAYING') return;
    if (e.target !== this.canvas) return;
    soundEngine.unlock();
    this.mouseScreenX = e.clientX;
    this.mouseScreenY = e.clientY;
    this.aimSource = e.pointerType === 'mouse' ? 'mouse' : 'move';
    if (e.button === 0 || e.pointerType !== 'mouse') {
      const autoAim = e.pointerType !== 'mouse';
      this.isPointerAttackHeld = true;
      if (this.isSniperActive()) {
        this.startSniperCharge(autoAim);
      } else {
        this.boltBufferTimer = 0.14;
        this.boltAutoAim = autoAim;
      }
    }
  };

  private handlePointerUp = (): void => {
    this.isPointerAttackHeld = false;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') {
      this.mouseScreenX = e.clientX;
      this.mouseScreenY = e.clientY;
      this.aimSource = 'mouse';
    }
  };

  private attachEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('pointermove', this.handlePointerMove);
  }

  private detachEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('pointermove', this.handlePointerMove);
  }

  private update(dt: number): void {
    if (this.status === 'PAUSED' || this.status === 'BRANCH_CHOICE') return;

    if (this.status !== 'PLAYING') {
      this.titlePanAngle += dt * 0.22;
      if (this.status === 'TITLE_MENU') {
        this.camX = this.worldWidth / 2 + Math.cos(this.titlePanAngle) * 260;
        this.camY = this.worldHeight / 2 + Math.sin(this.titlePanAngle * 0.8) * 160;
        this.player.hopPhase += dt * 3.6;
        for (const mb of this.mudBalls) {
          mb.bobPhase += dt * 3;
        }
      }
      this.updateParticles(dt);
      this.updateShockRings(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
      this.updateShockRings(dt);
      return;
    }

    this.elapsedSeconds += dt;
    this.shakeMag = Math.max(0, this.shakeMag - dt * 34);

    if (this.evolutionToast) {
      this.evolutionToast.timer -= dt;
      if (this.evolutionToast.timer <= 0) {
        this.evolutionToast = null;
      }
    }

    if (this.achievementToast) {
      this.achievementToast.timer -= dt;
      if (this.achievementToast.timer <= 0) {
        this.achievementToast = null;
      }
    }

    if (this.storyDialogue) {
      this.storyDialogue.timer -= dt;
      if (this.storyDialogue.timer <= 0) {
        this.storyDialogue = null;
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    this.updatePlayer(dt);
    this.updatePlayerBolts(dt);
    this.updateMudBalls(dt);
    this.updateMudMounds(dt);
    this.updateGeysers(dt);
    this.updateEnemies(dt);
    this.updateEasterEgg(dt);
    this.updateSecretBoss(dt);
    this.updateSlumpBoss(dt);
    this.updateEvilBoss(dt);
    this.updateBogGiant(dt);
    this.updateBoss(dt);
    this.updateEnemyProjectiles(dt);
    this.updateParticles(dt);
    this.updateShockRings(dt);
    this.updateFloatingTexts(dt);
    this.updateZapArcs(dt);
    this.updateRailgunBeams(dt);

    // Spread-out mud ball spawner (fills sparse regions of the map)
    this.mudSpawnTimer += dt;
    if (this.mudSpawnTimer >= 0.42) {
      this.mudSpawnTimer = 0;
      if (this.mudBalls.length < 180) {
        const r = Math.random();
        const tier: MudTier = r < 0.12 ? 'golden' : r < 0.4 ? 'rich' : 'small';
        const spot = this.pickSpreadOutMudSpot();
        this.spawnMudBall(spot.x, spot.y, tier, true);
      }
    }

    // Enemy spawner: in Story Mode pulls from Chapter Pool + all 49 frog forms; Sandbox honors sandboxAutoSpawn
    this.enemySpawnTimer += dt;
    const maxEnemies = 22 + Math.min(18, this.player.stage.stage);
    if ((this.mode !== 'sandbox' || this.sandboxAutoSpawn) && this.enemySpawnTimer >= 1.45) {
      this.enemySpawnTimer = 0;
      if (this.enemies.length < maxEnemies) {
        let kind: EnemyKind;
        if (this.mode === 'story') {
          const ch = STORY_CHAPTERS[this.storyChapterIndex] ?? STORY_CHAPTERS[0];
          if (Math.random() < 0.72) {
            kind = ch.enemyPool[Math.floor(Math.random() * ch.enemyPool.length)] as EnemyKind;
          } else {
            kind = STORY_FROG_ENEMY_IDS[
              Math.floor(Math.random() * STORY_FROG_ENEMY_IDS.length)
            ] as EnemyKind;
          }
        } else {
          const classicPool: EnemyKind[] =
            this.player.stage.stage <= 2
              ? ['gnat', 'slime', 'ridge', 'psionic', 'cryo', 'crimson', 'gatling']
              : [
                  'gnat',
                  'slime',
                  'ridge',
                  'clay',
                  'psionic',
                  'toilet',
                  'cryo',
                  'crimson',
                  'gatling',
                  'gatling',
                  'abyss_tank',
                ];
          kind =
            Math.random() < 0.35
              ? (STORY_FROG_ENEMY_IDS[
                  Math.floor(Math.random() * STORY_FROG_ENEMY_IDS.length)
                ] as EnemyKind)
              : classicPool[Math.floor(Math.random() * classicPool.length)];
        }
        const minTier = Math.max(1, this.player.stage.stage - 2);
        const maxTier = Math.min(12, this.player.stage.stage + 1);
        const tier = minTier + Math.floor(Math.random() * (maxTier - minTier + 1));
        this.spawnEnemy(kind, tier);
      }
    }

    const lerp = 1 - Math.exp(-9.5 * dt);
    this.camX += (this.player.x - this.camX) * lerp;
    this.camY += (this.player.y - this.camY) * lerp;

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.065) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.slamCooldown = Math.max(0, p.slamCooldown - dt);
    p.boltCooldown = Math.max(0, p.boltCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.chillTimer = Math.max(0, p.chillTimer - dt);
    this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
    this.slamBufferTimer = Math.max(0, this.slamBufferTimer - dt);
    this.boltBufferTimer = Math.max(0, this.boltBufferTimer - dt);

    // Stage 9+ Swamp Medic (Psionic path) passive regeneration
    if (this.evolutionPath === 'psionic' && p.stage.stage >= 9 && p.hp < p.maxHp) {
      p.regenAccum += dt * 4.5;
      if (p.regenAccum >= 1) {
        const heal = Math.floor(p.regenAccum);
        p.regenAccum -= heal;
        p.hp = Math.min(p.maxHp, p.hp + heal);
      }
    }

    // Shield recharge for Stage 3+ (Double shield at Stage 11+)
    if (p.maxShield > 0 && p.shield < p.maxShield) {
      p.shieldRechargeTimer -= dt;
      if (p.shieldRechargeTimer <= 0) {
        p.shield = Math.min(p.maxShield, p.shield + 1);
        p.shieldRechargeTimer = 6.5;
        this.spawnText(p.x, p.y - p.stage.radius - 12, 'SHIELD READY', '#60A5FA', 0.9);
      }
    }

    // Surge Punk (Stage 6+) electric zap aura
    if (p.stage.surgeAura) {
      p.surgeTimer -= dt;
      if (p.surgeTimer <= 0) {
        p.surgeTimer = 1.55;
        let zapped = false;
        const zapRange = 240 + p.stage.stage * 8;
        const zapDmg = 22 + p.stage.stage * 4;
        for (let idx = this.enemies.length - 1; idx >= 0; idx--) {
          const e = this.enemies[idx];
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < zapRange) {
            this.zapArcs.push({ x1: p.x, y1: p.y - 10, x2: e.x, y2: e.y, life: 0.18 });
            if (e.variant !== 'relentless') {
              e.state = 'recover';
              e.stateTimer = 0.35;
            }
            zapped = true;
            this.applyDamageToEnemy(e, zapDmg, '#22D3EE');
          }
        }
        if (this.easterEgg.awakened && !this.easterEgg.defeated) {
          const d = Math.hypot(this.easterEgg.x - p.x, this.easterEgg.y - p.y);
          if (d < zapRange + this.easterEgg.radius) {
            this.zapArcs.push({
              x1: p.x,
              y1: p.y - 10,
              x2: this.easterEgg.x,
              y2: this.easterEgg.y,
              life: 0.18,
            });
            this.damageEasterEgg(zapDmg);
            zapped = true;
          }
        }
        if (this.bogGiant.active && !this.bogGiant.defeated) {
          const d = Math.hypot(this.bogGiant.x - p.x, this.bogGiant.y - p.y);
          if (d < zapRange + this.bogGiant.radius) {
            this.zapArcs.push({
              x1: p.x,
              y1: p.y - 10,
              x2: this.bogGiant.x,
              y2: this.bogGiant.y,
              life: 0.18,
            });
            this.damageBogGiant(zapDmg);
            zapped = true;
          }
        }
        if (this.boss.active && !this.boss.defeated) {
          const d = Math.hypot(this.boss.x - p.x, this.boss.y - p.y);
          if (d < zapRange + this.boss.radius) {
            this.zapArcs.push({ x1: p.x, y1: p.y - 10, x2: this.boss.x, y2: this.boss.y, life: 0.18 });
            this.damageBoss(zapDmg);
            zapped = true;
          }
        }
        if (this.secretBoss.awakened && !this.secretBoss.defeated) {
          const d = Math.hypot(this.secretBoss.x - p.x, this.secretBoss.y - p.y);
          if (d < zapRange + this.secretBoss.radius) {
            this.zapArcs.push({
              x1: p.x,
              y1: p.y - 10,
              x2: this.secretBoss.x,
              y2: this.secretBoss.y,
              life: 0.18,
            });
            this.damageSecretBoss(zapDmg);
            zapped = true;
          }
        }
        if (this.slumpBoss.awakened && !this.slumpBoss.defeated) {
          const d = Math.hypot(this.slumpBoss.x - p.x, this.slumpBoss.y - p.y);
          if (d < zapRange + this.slumpBoss.radius) {
            this.zapArcs.push({
              x1: p.x,
              y1: p.y - 10,
              x2: this.slumpBoss.x,
              y2: this.slumpBoss.y,
              life: 0.18,
            });
            this.damageSlumpBoss(zapDmg);
            zapped = true;
          }
        }
        if (this.evilBoss.active && !this.evilBoss.defeated) {
          const d = Math.hypot(this.evilBoss.x - p.x, this.evilBoss.y - p.y);
          if (d < zapRange + this.evilBoss.radius) {
            this.zapArcs.push({
              x1: p.x,
              y1: p.y - 10,
              x2: this.evilBoss.x,
              y2: this.evilBoss.y,
              life: 0.18,
            });
            this.damageEvilBoss(zapDmg);
            zapped = true;
          }
        }
        if (zapped) {
          soundEngine.playZap();
        }
      }
    }

    let ix = 0;
    let iy = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;

    const joyMag = Math.hypot(this.joystickX, this.joystickY);
    if (ix === 0 && iy === 0 && joyMag > 0.08) {
      ix = this.joystickX;
      iy = this.joystickY;
    }

    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }
    if (len > 0.01) {
      if (Math.abs(ix) > 0.12) {
        p.facing = ix >= 0 ? 1 : -1;
      }
      if (joyMag > 0.12 || this.aimSource === 'move') {
        p.aimAngle = Math.atan2(iy, ix);
      }
    }

    if (this.aimSource === 'mouse') {
      const worldTargetX = this.camX + (this.mouseScreenX - window.innerWidth / 2);
      const worldTargetY = this.camY + (this.mouseScreenY - window.innerHeight / 2);
      if (Math.hypot(worldTargetX - p.x, worldTargetY - p.y) >= 12) {
        p.aimAngle = Math.atan2(worldTargetY - p.y, worldTargetX - p.x);
        p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
      }
    }

    // Lamp Scout (Frog Stage 2) headlamp beam deals 1 DPS in a cone
    if (this.characterId === 'frog' && p.stage.stage === 2) {
      this.updateLampLightBeam(dt);
    }

    // Cyber Visor (Frog Psionic Stage 12) 2-second charge orb handling
    if (this.characterId === 'frog' && this.evolutionPath === 'psionic' && p.stage.stage === 12 && p.isChargingOrb) {
      p.cyberChargeTimer += dt;
      p.chargeSparkTimer -= dt;
      if (this.aimSource !== 'mouse') {
        p.aimAngle = this.resolveAimAngle(true);
        p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
      }
      if (p.chargeSparkTimer <= 0) {
        p.chargeSparkTimer = 0.1;
        const orbX = p.x + Math.cos(p.aimAngle) * (p.stage.radius + 18);
        const orbY = p.y + Math.sin(p.aimAngle) * (p.stage.radius + 18);
        this.spawnBurst(orbX, orbY, 3, Math.random() < 0.5 ? '#A855F7' : '#22D3EE', 95);
      }
      if (p.cyberChargeTimer >= 2.0) {
        p.isChargingOrb = false;
        p.cyberChargeTimer = 0;
        p.boltCooldown = 0.28;
        this.fireCyberOrb(p.aimAngle);
      }
    }

    // Continuous hold-to-fire support (especially for Commando Gatling Subclass & Sniper Charge!)
    const attackHeld =
      this.isPointerAttackHeld ||
      this.hudAttackHeld ||
      this.heldKeys.has('KeyF') ||
      this.heldKeys.has('KeyJ');

    if (this.isSniperActive()) {
      const chargeTime = p.stage.sniperChargeTime ?? 0.5;
      if (attackHeld) {
        if (!p.isChargingSniper && p.boltCooldown <= 0) {
          const autoAim =
            this.hudAttackHeld ||
            this.heldKeys.has('KeyF') ||
            this.heldKeys.has('KeyJ') ||
            this.aimSource !== 'mouse';
          this.startSniperCharge(autoAim);
        }
        if (p.isChargingSniper) {
          p.sniperChargeTimer += dt;
          p.chargeSparkTimer -= dt;
          const autoAim =
            this.hudAttackHeld ||
            this.heldKeys.has('KeyF') ||
            this.heldKeys.has('KeyJ') ||
            this.aimSource !== 'mouse';
          p.sniperAutoAim = autoAim;
          p.aimAngle = this.resolveAimAngle(autoAim);
          p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;

          // Only start charging audio & sparks after tap grace window so quick normal clicks are silent
          if (p.sniperChargeTimer >= SNIPER_CHARGE_DELAY) {
            if (!p.sniperChargeSoundPlayed) {
              p.sniperChargeSoundPlayed = true;
              soundEngine.playChargeStart();
            }
            if (p.chargeSparkTimer <= 0) {
              p.chargeSparkTimer = 0.08;
              const muzzleX = p.x + Math.cos(p.aimAngle) * (p.stage.radius + 12);
              const muzzleY = p.y + Math.sin(p.aimAngle) * (p.stage.radius + 12);
              const sparkColor =
                p.stage.stage === 7 ? '#38BDF8' : p.stage.stage === 6 ? '#F43F5E' : '#A3E635';
              this.spawnBurst(muzzleX, muzzleY, 2, sparkColor, 80);
            }
          }

          if (p.sniperChargeTimer >= chargeTime) {
            p.isChargingSniper = false;
            p.sniperChargeTimer = 0;
            p.sniperChargeSoundPlayed = false;
            const cd = p.stage.sniperChargedCooldown ?? 3.0;
            p.boltCooldown = cd;
            p.lastBoltCooldownMax = cd;
            this.performSniperShot(true, p.sniperAutoAim);
          }
        }
      } else if (p.isChargingSniper) {
        // Released before full charge -> normal 300 dmg click shot with 1.5s cooldown
        p.isChargingSniper = false;
        p.sniperChargeTimer = 0;
        p.sniperChargeSoundPlayed = false;
        const cd = p.stage.sniperCooldown ?? 1.5;
        p.boltCooldown = cd;
        p.lastBoltCooldownMax = cd;
        this.performSniperShot(false, p.sniperAutoAim);
      } else if (this.boltBufferTimer > 0 && p.boltCooldown <= 0) {
        this.boltBufferTimer = 0;
        const cd = p.stage.sniperCooldown ?? 1.5;
        p.boltCooldown = cd;
        p.lastBoltCooldownMax = cd;
        this.performSniperShot(false, this.boltAutoAim);
      }
    } else {
      if (attackHeld && !(this.characterId === 'frog' && this.evolutionPath === 'psionic' && p.stage.stage === 12)) {
        this.boltBufferTimer = Math.max(this.boltBufferTimer, 0.06);
        this.boltAutoAim =
          this.hudAttackHeld ||
          this.heldKeys.has('KeyF') ||
          this.heldKeys.has('KeyJ') ||
          this.aimSource !== 'mouse';
      }

      // Primary Attack (Click / F / J / Mobile Attack button)
      const boltCdTotal =
        this.characterId === 'cyborg_cyclops'
          ? 0.34
          : this.characterId === 'golden_gentleman'
          ? 0.25
          : p.stage.gatlingCooldown !== undefined
          ? p.stage.gatlingCooldown
          : Math.max(0.24, 0.42 - p.stage.stage * 0.015);
      if (this.boltBufferTimer > 0 && p.boltCooldown <= 0) {
        this.boltBufferTimer = 0;
        if (this.characterId === 'frog' && this.evolutionPath === 'psionic' && p.stage.stage === 12) {
          if (!p.isChargingOrb) {
            p.isChargingOrb = true;
            p.cyberChargeTimer = 0;
            p.chargeSparkTimer = 0;
            soundEngine.playChargeStart();
            this.spawnText(p.x, p.y - p.stage.radius - 20, 'CHARGING ORB...', '#C084FC', 1.0);
          }
        } else {
          p.boltCooldown = boltCdTotal;
          p.lastBoltCooldownMax = boltCdTotal;
          this.performPrimaryAttack(this.boltAutoAim);
        }
      }
    }

    // Dash trigger
    const dashCdTotal = Math.max(0.45, 1.0 - p.stage.stage * 0.045);
    if (this.dashBufferTimer > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      this.dashBufferTimer = 0;
      p.dashTimer = 0.18;
      p.dashCooldown = dashCdTotal;
      p.dashDirX = len > 0.01 ? ix : p.facing;
      p.dashDirY = len > 0.01 ? iy : 0;
      p.squashX = 1.32;
      p.squashY = 0.74;
      soundEngine.playDash();
      this.spawnBurst(p.x, p.y + p.stage.radius * 0.4, 10, '#785A3A', 170);
      this.shockRings.push({
        x: p.x,
        y: p.y,
        radius: p.stage.radius * 0.5,
        maxRadius: p.stage.radius * 1.9,
        color: p.stage.accentColor,
        life: 0.22,
        maxLife: 0.22,
        lineWidth: 3,
      });
    }

    // Mud Slam trigger (Stage 4+)
    const slamCdTotal = p.stage.stage >= 7 ? 1.7 : 2.4;
    if (this.slamBufferTimer > 0 && p.stage.slamUnlocked && p.slamCooldown <= 0) {
      this.slamBufferTimer = 0;
      p.slamCooldown = slamCdTotal;
      this.performMudSlam();
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpeed = p.stage.speed * 2.55;
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;
      if (Math.random() < 0.7) {
        this.spawnBurst(p.x, p.y + 8, 2, p.stage.accentColor, 65);
      }
    } else {
      const chillMult = p.chillTimer > 0 ? 0.7 : 1;
      const targetVx = ix * p.stage.speed * chillMult;
      const targetVy = iy * p.stage.speed * chillMult;
      const accel = 1 - Math.exp(-16 * dt);
      p.vx += (targetVx - p.vx) * accel;
      p.vy += (targetVy - p.vy) * accel;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const margin = p.stage.radius + 36;
    p.x = Math.max(margin, Math.min(this.worldWidth - margin, p.x));
    p.y = Math.max(margin, Math.min(this.worldHeight - margin, p.y));

    const speedMag = Math.hypot(p.vx, p.vy);
    if (speedMag > 25) {
      p.hopPhase += dt * (8.5 + speedMag * 0.015);
    } else {
      p.hopPhase += dt * 2.4;
    }

    const sqLerp = 1 - Math.exp(-14 * dt);
    p.squashX += (1 - p.squashX) * sqLerp;
    p.squashY += (1 - p.squashY) * sqLerp;

    for (let i = this.meleeSlashes.length - 1; i >= 0; i--) {
      this.meleeSlashes[i].life -= dt;
      if (this.meleeSlashes[i].life <= 0) {
        this.meleeSlashes.splice(i, 1);
      }
    }
  }

  private normalizeAngleDiff(a: number, b: number): number {
    let diff = a - b;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff);
  }

  private updateLampLightBeam(dt: number): void {
    const p = this.player;
    const beamRange = 260;
    const halfCone = 0.5;
    const beamAngle = p.aimAngle;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= beamRange + e.radius) {
        const ang = Math.atan2(dy, dx);
        if (dist < p.stage.radius + e.radius + 14 || this.normalizeAngleDiff(ang, beamAngle) <= halfCone) {
          const dps = 1 * (1 - e.damageReduction);
          e.hp -= dps * dt;
          e.lightTickTimer += dt;
          if (e.lightTickTimer >= 1.0) {
            e.lightTickTimer -= 1.0;
            e.hitFlash = Math.max(e.hitFlash, 0.08);
            this.spawnText(e.x, e.y - e.radius - 10, '-1 LIGHT', '#FEF08A', 0.8);
          }
          if (e.hp <= 0) {
            this.crushEnemy(e);
          }
        }
      }
    }

    if (this.easterEgg.awakened && !this.easterEgg.defeated) {
      const dx = this.easterEgg.x - p.x;
      const dy = this.easterEgg.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= beamRange + this.easterEgg.radius &&
        this.normalizeAngleDiff(Math.atan2(dy, dx), beamAngle) <= halfCone
      ) {
        this.easterEgg.hp = Math.max(0, this.easterEgg.hp - 1 * dt);
        this.eeLightTick += dt;
        if (this.eeLightTick >= 1.0) {
          this.eeLightTick -= 1.0;
          this.spawnText(this.easterEgg.x, this.easterEgg.y - this.easterEgg.radius - 12, '-1 LIGHT', '#FEF08A', 0.85);
          if (this.easterEgg.hp <= 0) {
            this.damageEasterEgg(1);
          }
        }
      }
    }

    if (this.bogGiant.active && !this.bogGiant.defeated) {
      const dx = this.bogGiant.x - p.x;
      const dy = this.bogGiant.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= beamRange + this.bogGiant.radius &&
        this.normalizeAngleDiff(Math.atan2(dy, dx), beamAngle) <= halfCone
      ) {
        this.bogGiant.hp = Math.max(0, this.bogGiant.hp - 1 * dt);
        this.giantLightTick += dt;
        if (this.giantLightTick >= 1.0) {
          this.giantLightTick -= 1.0;
          this.spawnText(
            this.bogGiant.x,
            this.bogGiant.y - this.bogGiant.radius - 12,
            '-1 LIGHT',
            '#FEF08A',
            0.85
          );
          if (this.bogGiant.hp <= 0) {
            this.damageBogGiant(1);
          }
        }
      }
    }

    if (this.boss.active && !this.boss.defeated && this.boss.state !== 'leap_air') {
      const dx = this.boss.x - p.x;
      const dy = this.boss.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= beamRange + this.boss.radius &&
        this.normalizeAngleDiff(Math.atan2(dy, dx), beamAngle) <= halfCone
      ) {
        this.boss.hp = Math.max(0, this.boss.hp - 1 * dt);
        this.bossLightTick += dt;
        if (this.bossLightTick >= 1.0) {
          this.bossLightTick -= 1.0;
          this.spawnText(this.boss.x, this.boss.y - this.boss.radius - 12, '-1 LIGHT', '#FEF08A', 0.85);
          if (this.boss.hp <= 0) {
            this.damageBoss(1);
          }
        }
      }
    }

    if (this.secretBoss.awakened && !this.secretBoss.defeated) {
      const dx = this.secretBoss.x - p.x;
      const dy = this.secretBoss.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= beamRange + this.secretBoss.radius &&
        this.normalizeAngleDiff(Math.atan2(dy, dx), beamAngle) <= halfCone
      ) {
        this.secretBoss.hp = Math.max(0, this.secretBoss.hp - 1 * dt);
        this.sbLightTick += dt;
        if (this.sbLightTick >= 1.0) {
          this.sbLightTick -= 1.0;
          this.spawnText(
            this.secretBoss.x,
            this.secretBoss.y - this.secretBoss.radius - 12,
            '-1 LIGHT',
            '#FEF08A',
            0.85
          );
          if (this.secretBoss.hp <= 0) {
            this.damageSecretBoss(1);
          }
        }
      }
    }

    if (this.slumpBoss.awakened && !this.slumpBoss.defeated) {
      const dx = this.slumpBoss.x - p.x;
      const dy = this.slumpBoss.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= beamRange + this.slumpBoss.radius &&
        this.normalizeAngleDiff(Math.atan2(dy, dx), beamAngle) <= halfCone
      ) {
        this.slumpBoss.hp = Math.max(0, this.slumpBoss.hp - 1 * dt);
        this.slumpLightTick += dt;
        if (this.slumpLightTick >= 1.0) {
          this.slumpLightTick -= 1.0;
          this.spawnText(
            this.slumpBoss.x,
            this.slumpBoss.y - this.slumpBoss.radius - 12,
            '-1 LIGHT',
            '#FEF08A',
            0.85
          );
          if (this.slumpBoss.hp <= 0) {
            this.damageSlumpBoss(1);
          }
        }
      }
    }

    if (this.evilBoss.active && !this.evilBoss.defeated) {
      const dx = this.evilBoss.x - p.x;
      const dy = this.evilBoss.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= beamRange + this.evilBoss.radius &&
        this.normalizeAngleDiff(Math.atan2(dy, dx), beamAngle) <= halfCone
      ) {
        this.evilBoss.hp = Math.max(0, this.evilBoss.hp - 1 * dt);
        this.evilLightTick += dt;
        if (this.evilLightTick >= 1.0) {
          this.evilLightTick -= 1.0;
          this.spawnText(
            this.evilBoss.x,
            this.evilBoss.y - this.evilBoss.radius - 12,
            '-1 LIGHT',
            '#FEF08A',
            0.85
          );
          if (this.evilBoss.hp <= 0) {
            this.damageEvilBoss(1);
          }
        }
      }
    }
  }

  private resolveAimAngle(autoAim: boolean): number {
    const p = this.player;
    const worldTargetX = this.camX + (this.mouseScreenX - window.innerWidth / 2);
    const worldTargetY = this.camY + (this.mouseScreenY - window.innerHeight / 2);
    let baseAngle = p.facing >= 0 ? 0 : Math.PI;

    if (!autoAim && Math.hypot(worldTargetX - p.x, worldTargetY - p.y) >= 12) {
      baseAngle = Math.atan2(worldTargetY - p.y, worldTargetX - p.x);
    } else {
      let bestDist = 680;
      let foundTarget = false;

      if (this.bogGiant.active && !this.bogGiant.defeated) {
        const d = Math.hypot(this.bogGiant.x - p.x, this.bogGiant.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(this.bogGiant.y - p.y, this.bogGiant.x - p.x);
          foundTarget = true;
        }
      }

      if (this.boss.active && !this.boss.defeated) {
        const d = Math.hypot(this.boss.x - p.x, this.boss.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(this.boss.y - p.y, this.boss.x - p.x);
          foundTarget = true;
        }
      }

      if (this.secretBoss.awakened && !this.secretBoss.defeated) {
        const d = Math.hypot(this.secretBoss.x - p.x, this.secretBoss.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(this.secretBoss.y - p.y, this.secretBoss.x - p.x);
          foundTarget = true;
        }
      }

      if (this.slumpBoss.awakened && !this.slumpBoss.defeated) {
        const d = Math.hypot(this.slumpBoss.x - p.x, this.slumpBoss.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(this.slumpBoss.y - p.y, this.slumpBoss.x - p.x);
          foundTarget = true;
        }
      }

      if (this.evilBoss.active && !this.evilBoss.defeated) {
        const d = Math.hypot(this.evilBoss.x - p.x, this.evilBoss.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(this.evilBoss.y - p.y, this.evilBoss.x - p.x);
          foundTarget = true;
        }
      }

      if (this.easterEgg.awakened && !this.easterEgg.defeated) {
        const d = Math.hypot(this.easterEgg.x - p.x, this.easterEgg.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(this.easterEgg.y - p.y, this.easterEgg.x - p.x);
          foundTarget = true;
        }
      }

      for (const e of this.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          baseAngle = Math.atan2(e.y - p.y, e.x - p.x);
          foundTarget = true;
        }
      }

      if (!foundTarget && Math.hypot(this.joystickX, this.joystickY) > 0.15) {
        baseAngle = Math.atan2(this.joystickY, this.joystickX);
      }
    }

    return baseAngle;
  }

  private performMeleeStrike(
    angle: number,
    opts: {
      radius: number;
      arc: number;
      damage: number;
      knockback: number;
      color: string;
      style: MeleeSlash['style'];
    }
  ): void {
    const p = this.player;
    this.meleeSlashes.push({
      x: p.x,
      y: p.y,
      angle,
      arc: opts.arc,
      radius: opts.radius,
      life: 0.18,
      maxLife: 0.18,
      color: opts.color,
      style: opts.style,
    });

    p.facing = Math.cos(angle) >= 0 ? 1 : -1;
    p.aimAngle = angle;
    p.squashX = 1.24;
    p.squashY = 0.82;

    const halfArc = opts.arc / 2 + 0.3;

    for (const m of this.mudMounds) {
      if (m.respawnTimer > 0) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      const ang = Math.atan2(m.y - p.y, m.x - p.x);
      if (d <= opts.radius + m.radius && (d < p.stage.radius + m.radius + 16 || this.normalizeAngleDiff(ang, angle) <= halfArc)) {
        this.damageMound(m, 1);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      if (d <= opts.radius + e.radius && (d < p.stage.radius + e.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)) {
        if (e.variant !== 'relentless') {
          const kbScale = e.kind === 'abyss_tank' || e.variant === 'giant' ? 0.35 : 1;
          const nx = d > 0.1 ? dx / d : Math.cos(angle);
          const ny = d > 0.1 ? dy / d : Math.sin(angle);
          e.vx = nx * opts.knockback * kbScale;
          e.vy = ny * opts.knockback * kbScale;
          e.state = 'recover';
          e.stateTimer = Math.max(e.stateTimer, 0.35);
        }
        this.spawnBurst(e.x, e.y, 7, opts.color, 170);
        this.applyDamageToEnemy(e, opts.damage, opts.color);
      }
    }

    if (!this.easterEgg.defeated) {
      const tx = this.easterEgg.awakened ? this.easterEgg.x : this.easterEgg.shrineX;
      const ty = this.easterEgg.awakened ? this.easterEgg.y : this.easterEgg.shrineY;
      const d = Math.hypot(tx - p.x, ty - p.y);
      const ang = Math.atan2(ty - p.y, tx - p.x);
      if (d <= opts.radius + this.easterEgg.radius && (d < p.stage.radius + this.easterEgg.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)) {
        if (!this.easterEgg.awakened) {
          this.awakenEasterEgg();
        } else {
          this.damageEasterEgg(opts.damage);
        }
      }
    }

    if (!this.secretBoss.defeated) {
      const tx = this.secretBoss.awakened ? this.secretBoss.x : this.secretBoss.shrineX;
      const ty = this.secretBoss.awakened ? this.secretBoss.y : this.secretBoss.shrineY;
      const d = Math.hypot(tx - p.x, ty - p.y);
      const ang = Math.atan2(ty - p.y, tx - p.x);
      if (
        d <= opts.radius + this.secretBoss.radius &&
        (d < p.stage.radius + this.secretBoss.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)
      ) {
        if (!this.secretBoss.awakened) {
          this.awakenSecretBoss();
        } else {
          this.damageSecretBoss(opts.damage);
        }
      }
    }

    if (!this.slumpBoss.defeated) {
      const tx = this.slumpBoss.awakened ? this.slumpBoss.x : this.slumpBoss.shrineX;
      const ty = this.slumpBoss.awakened ? this.slumpBoss.y : this.slumpBoss.shrineY;
      const d = Math.hypot(tx - p.x, ty - p.y);
      const ang = Math.atan2(ty - p.y, tx - p.x);
      if (
        d <= opts.radius + this.slumpBoss.radius &&
        (d < p.stage.radius + this.slumpBoss.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)
      ) {
        if (!this.slumpBoss.awakened) {
          this.awakenSlumpBoss();
        } else {
          this.damageSlumpBoss(opts.damage);
        }
      }
    }

    if (this.bogGiant.active && !this.bogGiant.defeated) {
      const d = Math.hypot(this.bogGiant.x - p.x, this.bogGiant.y - p.y);
      const ang = Math.atan2(this.bogGiant.y - p.y, this.bogGiant.x - p.x);
      if (d <= opts.radius + this.bogGiant.radius && (d < p.stage.radius + this.bogGiant.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)) {
        this.damageBogGiant(opts.damage);
      }
    }

    if (this.boss.active && !this.boss.defeated && this.boss.state !== 'leap_air') {
      const d = Math.hypot(this.boss.x - p.x, this.boss.y - p.y);
      const ang = Math.atan2(this.boss.y - p.y, this.boss.x - p.x);
      if (d <= opts.radius + this.boss.radius && (d < p.stage.radius + this.boss.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)) {
        this.damageBoss(opts.damage);
      }
    }

    if (this.evilBoss.active && !this.evilBoss.defeated) {
      const d = Math.hypot(this.evilBoss.x - p.x, this.evilBoss.y - p.y);
      const ang = Math.atan2(this.evilBoss.y - p.y, this.evilBoss.x - p.x);
      if (d <= opts.radius + this.evilBoss.radius && (d < p.stage.radius + this.evilBoss.radius + 18 || this.normalizeAngleDiff(ang, angle) <= halfArc)) {
        this.damageEvilBoss(opts.damage);
      }
    }
  }

  private performPrimaryAttack(autoAim: boolean): void {
    const p = this.player;
    const baseAngle = this.resolveAimAngle(autoAim);
    const stageNum = p.stage.stage;

    p.facing = Math.cos(baseAngle) >= 0 ? 1 : -1;
    p.aimAngle = baseAngle;
    p.squashX = 1.18;
    p.squashY = 0.86;

    // Playable Boss 1: Cyborg Cyclops -> Piercing Crimson/Cobalt Optic Laser Spread!
    if (this.characterId === 'cyborg_cyclops') {
      const count = p.stage.boltCount;
      const spread = 0.16;
      const spd = 920;
      const muzzleX = p.x + Math.cos(baseAngle) * (p.stage.radius * 0.85);
      const muzzleY = p.y + Math.sin(baseAngle) * (p.stage.radius * 0.85);
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        this.playerBolts.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 13,
          damage: p.stage.boltDamage,
          life: 1.05,
          color: i % 2 === 0 ? '#EF4444' : '#3B82F6',
          kind: 'optic_laser',
          rot: ang,
          pierceLeft: 2,
          armorBypass: 0.75,
          hitTargets: new Set<object>(),
        });
      }
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this.spawnBurst(muzzleX, muzzleY, 6, '#EF4444', 175);
      soundEngine.playOrbBlast();
      return;
    }

    // Playable Boss 2: Golden Gentleman -> Rapid Gilded Orb Volley with Lifesteal!
    if (this.characterId === 'golden_gentleman') {
      const count = p.stage.boltCount;
      const spread = 0.17;
      const spd = 790;
      const muzzleX = p.x + Math.cos(baseAngle) * (p.stage.radius * 0.82);
      const muzzleY = p.y + Math.sin(baseAngle) * (p.stage.radius * 0.82);
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        this.playerBolts.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 11,
          damage: p.stage.boltDamage,
          life: 1.15,
          color: '#FACC15',
          kind: 'golden_orb',
          rot: ang,
          lifesteal: p.stage.lifestealPerHit,
        });
      }
      this.spawnBurst(muzzleX, muzzleY, 5, '#FACC15', 160);
      soundEngine.playShoot();
      return;
    }

    // Commando Subclass (Stages 5-12) -> Rapid-Fire Gatling & Rotary Cannon Evolution!
    if (this.evolutionPath === 'commando' && stageNum >= 5) {
      const boltKind: PlayerBolt['kind'] =
        stageNum === 8
          ? 'magma_gatling'
          : stageNum === 9
          ? 'feral_rotary'
          : stageNum === 10
          ? 'volt_gatling'
          : stageNum >= 11
          ? 'crimson_storm'
          : 'gatling';
      const color =
        stageNum === 5
          ? '#FACC15'
          : stageNum === 6
          ? '#A3E635'
          : stageNum === 7
          ? '#E2E8F0'
          : stageNum === 8
          ? '#FB923C'
          : stageNum === 9
          ? '#C084FC'
          : stageNum === 10
          ? '#22D3EE'
          : stageNum === 11
          ? '#EF4444'
          : '#F59E0B';
      const spd = 760 + (stageNum - 5) * 34;
      const count = p.stage.boltCount;
      const spread = p.stage.gatlingSpread ?? 0.08;
      const muzzleX = p.x + Math.cos(baseAngle) * (p.stage.radius * 0.85);
      const muzzleY = p.y + Math.sin(baseAngle) * (p.stage.radius * 0.85);

      for (let i = 0; i < count; i++) {
        const jitter = (Math.random() - 0.5) * 0.065;
        const ang = baseAngle + (i - (count - 1) / 2) * spread + jitter;
        this.playerBolts.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: stageNum >= 11 ? 11 : stageNum >= 9 ? 10 : stageNum >= 7 ? 9 : 8,
          damage: p.stage.boltDamage,
          life: 0.92,
          color,
          kind: boltKind,
          rot: ang,
          lifesteal: p.stage.lifestealPerHit,
        });
      }
      this.spawnBurst(muzzleX, muzzleY, 2, color, 130);
      soundEngine.playGatlingShot(stageNum);
      return;
    }

    // Sniper Subclass (Stages 5-7) -> Delegated to performSniperShot
    if (this.evolutionPath === 'sniper' && stageNum >= 5) {
      this.performSniperShot(false, autoAim);
      return;
    }

    // Feral Subclass (Stages 5-13) -> Savage Claw/Fang Cleave + Shockwave Fangs!
    if (this.evolutionPath === 'feral' && stageNum >= 5) {
      const cleaveDmg = Math.round(p.stage.boltDamage * 1.15);
      this.performMeleeStrike(baseAngle, {
        radius: 130 + (stageNum - 5) * 5,
        arc: Math.PI * 0.9,
        damage: cleaveDmg,
        knockback: 380 + (stageNum - 5) * 20,
        color: p.stage.accentColor,
        style: 'shadow',
      });
      soundEngine.playMeleeSwing();

      const count = p.stage.boltCount;
      const spread = 0.17;
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        const spd = 720 + (stageNum - 5) * 24;
        this.playerBolts.push({
          x: p.x + Math.cos(ang) * (p.stage.radius * 0.72),
          y: p.y + Math.sin(ang) * (p.stage.radius * 0.72),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 10 + Math.floor((stageNum - 5) / 2),
          damage: p.stage.boltDamage,
          life: 1.0,
          color: p.stage.accentColor,
          kind: 'mud',
          rot: ang,
          lifesteal: p.stage.lifestealPerHit,
        });
      }
      soundEngine.playShoot();
      return;
    }

    // Titan & Elemental Subclass (Stages 5-17) -> Elemental Barrage, Optic Lasers & Gilded Orbs!
    if (this.evolutionPath === 'titan' && stageNum >= 5) {
      const count = p.stage.boltCount;
      const spread = 0.15;
      const muzzleX = p.x + Math.cos(baseAngle) * (p.stage.radius * 0.8);
      const muzzleY = p.y + Math.sin(baseAngle) * (p.stage.radius * 0.8);

      if (stageNum === 14 || stageNum === 15) {
        for (let i = 0; i < count; i++) {
          const ang = baseAngle + (i - (count - 1) / 2) * spread;
          this.playerBolts.push({
            x: muzzleX,
            y: muzzleY,
            vx: Math.cos(ang) * 920,
            vy: Math.sin(ang) * 920,
            radius: 13,
            damage: p.stage.boltDamage,
            life: 1.05,
            color: stageNum === 15 && i % 2 === 1 ? '#3B82F6' : '#EF4444',
            kind: 'optic_laser',
            rot: ang,
            pierceLeft: 2,
            armorBypass: 0.75,
            lifesteal: p.stage.lifestealPerHit,
            hitTargets: new Set<object>(),
          });
        }
        soundEngine.playOrbBlast();
        return;
      }

      const boltKind: PlayerBolt['kind'] =
        stageNum >= 16
          ? 'golden_orb'
          : stageNum === 9
          ? 'electric'
          : stageNum === 5
          ? 'egg'
          : 'mud';
      const spd = stageNum >= 16 ? 800 : 720 + (stageNum - 5) * 18;
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        this.playerBolts.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 10 + Math.min(6, Math.floor(stageNum / 3)),
          damage: p.stage.boltDamage,
          life: 1.1,
          color: p.stage.accentColor,
          kind: boltKind,
          rot: ang,
          lifesteal: p.stage.lifestealPerHit,
        });
      }
      if (stageNum === 9) {
        soundEngine.playZap();
      } else {
        soundEngine.playShoot();
      }
      return;
    }

    // Stage 1 (Mud), Stage 2 (Lamp), Stage 3 (Cobalt), Stage 4 (Shadow) -> Melee attacks
    if (stageNum <= 4) {
      const style: MeleeSlash['style'] =
        stageNum === 3 ? 'cobalt' : stageNum === 4 ? 'shadow' : 'mud';
      const radius = stageNum === 1 ? 98 : stageNum === 2 ? 105 : stageNum === 3 ? 118 : 130;
      const arc = stageNum >= 3 ? Math.PI * 0.82 : Math.PI * 0.72;
      const knockback = 300 + stageNum * 25;
      this.performMeleeStrike(baseAngle, {
        radius,
        arc,
        damage: p.stage.boltDamage,
        knockback,
        color: p.stage.accentColor,
        style,
      });
      soundEngine.playMeleeSwing();
      return;
    }

    // Stage 5 (Mire Chef) -> Frying Pan melee swing + throw Eggs!
    if (stageNum === 5) {
      this.performMeleeStrike(baseAngle, {
        radius: 136,
        arc: Math.PI * 0.88,
        damage: Math.round(p.stage.boltDamage * 1.45),
        knockback: 430,
        color: '#E2E8F0',
        style: 'pan',
      });
      soundEngine.playPanSwing();
      soundEngine.playEggThrow();

      const count = 2;
      const spread = 0.2;
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        const spd = 610;
        this.playerBolts.push({
          x: p.x + Math.cos(ang) * (p.stage.radius * 0.7),
          y: p.y + Math.sin(ang) * (p.stage.radius * 0.7),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 10,
          damage: p.stage.boltDamage,
          life: 1.05,
          color: '#FEF9C3',
          kind: 'egg',
          rot: ang,
        });
      }
      return;
    }

    // Stage 6 (Surge Punk) -> Shoots Electricity bolts!
    if (stageNum === 6 || stageNum === 10) {
      const count = p.stage.boltCount;
      const spread = 0.16;
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        const spd = 760 + stageNum * 14;
        this.playerBolts.push({
          x: p.x + Math.cos(ang) * (p.stage.radius * 0.7),
          y: p.y + Math.sin(ang) * (p.stage.radius * 0.7),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 10,
          damage: p.stage.boltDamage,
          life: 1.0,
          color: stageNum === 10 ? '#FDE047' : '#22D3EE',
          kind: 'electric',
          rot: ang,
        });
      }
      soundEngine.playZap();
      return;
    }

    // Stage 13..16 (Psionic Overmind -> Cosmic Halo) -> Piercing Brain Waves!
    if (stageNum >= 13) {
      const count = p.stage.boltCount;
      const spread = count >= 5 ? 0.18 : 0.22;
      const waveColor =
        stageNum === 16
          ? '#C084FC'
          : stageNum === 15
          ? '#FACC15'
          : stageNum === 14
          ? '#22D3EE'
          : '#E879F9';
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * spread;
        const spd = 690 + (stageNum - 13) * 28;
        this.playerBolts.push({
          x: p.x + Math.cos(ang) * (p.stage.radius * 0.78),
          y: p.y + Math.sin(ang) * (p.stage.radius * 0.78),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 26 + (stageNum - 13) * 2,
          damage: p.stage.boltDamage,
          life: 1.18,
          color: waveColor,
          kind: 'brain_wave',
          rot: ang,
          lifesteal: p.stage.lifestealPerHit,
          hitTargets: new Set<object>(),
        });
      }
      this.spawnBurst(
        p.x + Math.cos(baseAngle) * (p.stage.radius + 10),
        p.y + Math.sin(baseAngle) * (p.stage.radius + 10),
        10,
        waveColor,
        180
      );
      soundEngine.playBrainWave();
      return;
    }

    // Stages 7, 8, 9, 11 -> Heavy ranged volleys
    const count = p.stage.boltCount;
    const spread = 0.16;
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + (i - (count - 1) / 2) * spread;
      const spd = 630 + stageNum * 18;
      this.playerBolts.push({
        x: p.x + Math.cos(ang) * (p.stage.radius * 0.7),
        y: p.y + Math.sin(ang) * (p.stage.radius * 0.7),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 9 + Math.min(6, Math.floor(stageNum / 2)),
        damage: p.stage.boltDamage,
        life: 1.08,
        color: p.stage.accentColor,
        kind: 'mud',
        rot: ang,
      });
    }
    soundEngine.playShoot();
  }

  private fireCyberOrb(angle: number): void {
    const p = this.player;
    const spd = 550;
    p.facing = Math.cos(angle) >= 0 ? 1 : -1;
    p.squashX = 1.3;
    p.squashY = 0.76;
    this.shakeMag = Math.max(this.shakeMag, 12);
    soundEngine.playOrbBlast();

    this.playerBolts.push({
      x: p.x + Math.cos(angle) * (p.stage.radius + 14),
      y: p.y + Math.sin(angle) * (p.stage.radius + 14),
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      radius: 34,
      damage: p.stage.boltDamage,
      life: 1.85,
      color: '#A855F7',
      kind: 'cyber_orb',
      rot: angle,
      aoeRadius: 195,
      aoeDamage: 165,
    });
  }

  private detonateCyberOrb(b: PlayerBolt): void {
    const blastRadius = b.aoeRadius ?? 190;
    const blastDamage = b.aoeDamage ?? 160;
    this.shakeMag = Math.max(this.shakeMag, 14);
    this.hitstopTimer = 0.045;
    soundEngine.playOrbBlast();

    this.shockRings.push({
      x: b.x,
      y: b.y,
      radius: 26,
      maxRadius: blastRadius,
      color: '#C084FC',
      life: 0.42,
      maxLife: 0.42,
      lineWidth: 7,
    });
    this.spawnBurst(b.x, b.y, 34, '#A855F7', 350);
    this.spawnBurst(b.x, b.y, 18, '#22D3EE', 270);

    for (const m of this.mudMounds) {
      if (m.respawnTimer > 0) continue;
      if (Math.hypot(m.x - b.x, m.y - b.y) <= blastRadius + m.radius) {
        this.damageMound(m, 2);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x - b.x, e.y - b.y) <= blastRadius + e.radius) {
        this.applyDamageToEnemy(e, blastDamage, '#C084FC');
      }
    }

    if (this.easterEgg.awakened && !this.easterEgg.defeated) {
      if (Math.hypot(this.easterEgg.x - b.x, this.easterEgg.y - b.y) <= blastRadius + this.easterEgg.radius) {
        this.damageEasterEgg(blastDamage * 0.5);
      }
    }

    if (this.secretBoss.awakened && !this.secretBoss.defeated) {
      if (Math.hypot(this.secretBoss.x - b.x, this.secretBoss.y - b.y) <= blastRadius + this.secretBoss.radius) {
        this.damageSecretBoss(blastDamage * 0.5);
      }
    }

    if (this.slumpBoss.awakened && !this.slumpBoss.defeated) {
      if (Math.hypot(this.slumpBoss.x - b.x, this.slumpBoss.y - b.y) <= blastRadius + this.slumpBoss.radius) {
        this.damageSlumpBoss(blastDamage * 0.5);
      }
    }

    if (this.bogGiant.active && !this.bogGiant.defeated) {
      if (Math.hypot(this.bogGiant.x - b.x, this.bogGiant.y - b.y) <= blastRadius + this.bogGiant.radius) {
        this.damageBogGiant(blastDamage * 0.5);
      }
    }

    if (this.boss.active && !this.boss.defeated && this.boss.state !== 'leap_air') {
      if (Math.hypot(this.boss.x - b.x, this.boss.y - b.y) <= blastRadius + this.boss.radius) {
        this.damageBoss(blastDamage * 0.5);
      }
    }

    if (this.evilBoss.active && !this.evilBoss.defeated) {
      if (Math.hypot(this.evilBoss.x - b.x, this.evilBoss.y - b.y) <= blastRadius + this.evilBoss.radius) {
        this.damageEvilBoss(blastDamage * 0.5);
      }
    }
  }

  private updatePlayerBolts(dt: number): void {
    for (let i = this.playerBolts.length - 1; i >= 0; i--) {
      const b = this.playerBolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += dt * (b.kind === 'egg' ? 12 : b.kind === 'brain_wave' ? 9 : 4);
      b.life -= dt;

      if (b.kind === 'brain_wave') {
        b.radius = Math.min(54, b.radius + dt * 24);
        if (Math.random() < 0.45) {
          this.spawnBurst(b.x, b.y, 1, Math.random() < 0.5 ? '#E879F9' : '#38BDF8', 75);
        }
      }

      if (b.kind === 'cyber_orb' && Math.random() < 0.65) {
        this.spawnBurst(b.x, b.y, 2, '#C084FC', 90);
      }

      if (
        b.life <= 0 ||
        b.x < 30 ||
        b.x > this.worldWidth - 30 ||
        b.y < 30 ||
        b.y > this.worldHeight - 30
      ) {
        if (b.kind === 'cyber_orb') {
          this.detonateCyberOrb(b);
        }
        this.playerBolts.splice(i, 1);
        continue;
      }

      if (b.kind === 'brain_wave') {
        const hitSet = b.hitTargets ?? new Set<object>();
        b.hitTargets = hitSet;

        for (const m of this.mudMounds) {
          if (m.respawnTimer > 0 || hitSet.has(m)) continue;
          if (Math.hypot(b.x - m.x, b.y - m.y) < b.radius + m.radius) {
            hitSet.add(m);
            this.damageMound(m, 1);
            this.spawnBurst(m.x, m.y, 5, '#E879F9', 140);
          }
        }

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (hitSet.has(e)) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
            hitSet.add(e);
            if (e.variant !== 'relentless') {
              const kbFactor = e.kind === 'abyss_tank' || e.variant === 'giant' ? 0.06 : 0.18;
              e.vx += b.vx * kbFactor;
              e.vy += b.vy * kbFactor;
            }
            this.spawnBurst(e.x, e.y, 8, '#E879F9', 175);
            this.applyDamageToEnemy(e, b.damage, '#E879F9');
          }
        }

        if (!this.easterEgg.defeated && !hitSet.has(this.easterEgg)) {
          const targetX = this.easterEgg.awakened ? this.easterEgg.x : this.easterEgg.shrineX;
          const targetY = this.easterEgg.awakened ? this.easterEgg.y : this.easterEgg.shrineY;
          if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.easterEgg.radius) {
            hitSet.add(this.easterEgg);
            if (!this.easterEgg.awakened) {
              this.awakenEasterEgg();
            } else {
              this.damageEasterEgg(b.damage);
            }
            this.spawnBurst(b.x, b.y, 8, '#FACC15', 160);
          }
        }

        if (!this.secretBoss.defeated && !hitSet.has(this.secretBoss)) {
          const targetX = this.secretBoss.awakened ? this.secretBoss.x : this.secretBoss.shrineX;
          const targetY = this.secretBoss.awakened ? this.secretBoss.y : this.secretBoss.shrineY;
          if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.secretBoss.radius) {
            hitSet.add(this.secretBoss);
            if (!this.secretBoss.awakened) {
              this.awakenSecretBoss();
            } else {
              this.applyBoltLifesteal(b);
              this.damageSecretBoss(b.damage);
            }
            this.spawnBurst(b.x, b.y, 8, '#E879F9', 165);
          }
        }

        if (!this.slumpBoss.defeated && !hitSet.has(this.slumpBoss)) {
          const targetX = this.slumpBoss.awakened ? this.slumpBoss.x : this.slumpBoss.shrineX;
          const targetY = this.slumpBoss.awakened ? this.slumpBoss.y : this.slumpBoss.shrineY;
          if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.slumpBoss.radius) {
            hitSet.add(this.slumpBoss);
            if (!this.slumpBoss.awakened) {
              this.awakenSlumpBoss();
            } else {
              this.applyBoltLifesteal(b);
              this.damageSlumpBoss(b.damage);
            }
            this.spawnBurst(b.x, b.y, 8, '#A3E635', 165);
          }
        }

        if (this.bogGiant.active && !this.bogGiant.defeated && !hitSet.has(this.bogGiant)) {
          if (Math.hypot(b.x - this.bogGiant.x, b.y - this.bogGiant.y) < b.radius + this.bogGiant.radius) {
            hitSet.add(this.bogGiant);
            this.applyBoltLifesteal(b);
            this.damageBogGiant(b.damage);
            this.spawnBurst(b.x, b.y, 8, '#E879F9', 170);
          }
        }

        if (this.boss.active && !this.boss.defeated && this.boss.state !== 'leap_air' && !hitSet.has(this.boss)) {
          if (Math.hypot(b.x - this.boss.x, b.y - this.boss.y) < b.radius + this.boss.radius) {
            hitSet.add(this.boss);
            this.applyBoltLifesteal(b);
            this.damageBoss(b.damage);
            this.spawnBurst(b.x, b.y, 8, '#E879F9', 170);
          }
        }

        if (this.evilBoss.active && !this.evilBoss.defeated && !hitSet.has(this.evilBoss)) {
          if (Math.hypot(b.x - this.evilBoss.x, b.y - this.evilBoss.y) < b.radius + this.evilBoss.radius) {
            hitSet.add(this.evilBoss);
            this.applyBoltLifesteal(b);
            this.damageEvilBoss(b.damage);
            this.spawnBurst(b.x, b.y, 8, '#E879F9', 170);
          }
        }
        continue;
      }

      if (
        b.kind === 'sniper' ||
        b.kind === 'crimson_sniper' ||
        b.kind === 'volt_sniper' ||
        b.kind === 'optic_laser'
      ) {
        const hitSet = b.hitTargets ?? new Set<object>();
        b.hitTargets = hitSet;
        if (b.pierceLeft === undefined) b.pierceLeft = 3;

        if (b.kind === 'volt_sniper' && Math.random() < 0.55) {
          this.spawnBurst(b.x, b.y, 1, '#38BDF8', 85);
        }

        const consumePierce = () => {
          b.pierceLeft = (b.pierceLeft ?? 1) - 1;
        };

        for (const m of this.mudMounds) {
          if (b.pierceLeft <= 0) break;
          if (m.respawnTimer > 0 || hitSet.has(m)) continue;
          if (Math.hypot(b.x - m.x, b.y - m.y) < b.radius + m.radius) {
            hitSet.add(m);
            this.damageMound(m, 2);
            this.spawnBurst(m.x, m.y, 6, b.color, 170);
            consumePierce();
          }
        }

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          if (b.pierceLeft <= 0) break;
          const e = this.enemies[j];
          if (hitSet.has(e)) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
            hitSet.add(e);
            if (e.variant !== 'relentless') {
              const kbFactor = e.kind === 'abyss_tank' || e.variant === 'giant' ? 0.03 : 0.1;
              e.vx += b.vx * kbFactor;
              e.vy += b.vy * kbFactor;
            }
            this.spawnBurst(e.x, e.y, b.isCrit ? 12 : 7, b.isCrit ? '#FACC15' : b.color, 210);
            if (b.kind === 'volt_sniper') {
              for (let k = this.enemies.length - 1; k >= 0; k--) {
                const other = this.enemies[k];
                if (other === e) continue;
                if (Math.hypot(other.x - e.x, other.y - e.y) < 185) {
                  this.zapArcs.push({ x1: e.x, y1: e.y, x2: other.x, y2: other.y, life: 0.16 });
                  this.applyDamageToEnemy(other, Math.round(b.damage * 0.42), '#38BDF8');
                  break;
                }
              }
            }
            this.applyBoltLifesteal(b);
            this.applyDamageToEnemy(e, b.damage, b.color, b.isCrit, b.armorBypass ?? 0.5);
            consumePierce();
          }
        }

        if (b.pierceLeft > 0 && !this.easterEgg.defeated && !hitSet.has(this.easterEgg)) {
          const targetX = this.easterEgg.awakened ? this.easterEgg.x : this.easterEgg.shrineX;
          const targetY = this.easterEgg.awakened ? this.easterEgg.y : this.easterEgg.shrineY;
          if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.easterEgg.radius) {
            hitSet.add(this.easterEgg);
            if (!this.easterEgg.awakened) {
              this.awakenEasterEgg();
            } else {
              this.applyBoltLifesteal(b);
              this.damageEasterEgg(b.damage);
            }
            this.spawnBurst(b.x, b.y, 9, '#FACC15', 180);
            consumePierce();
          }
        }

        if (b.pierceLeft > 0 && !this.secretBoss.defeated && !hitSet.has(this.secretBoss)) {
          const targetX = this.secretBoss.awakened ? this.secretBoss.x : this.secretBoss.shrineX;
          const targetY = this.secretBoss.awakened ? this.secretBoss.y : this.secretBoss.shrineY;
          if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.secretBoss.radius) {
            hitSet.add(this.secretBoss);
            if (!this.secretBoss.awakened) {
              this.awakenSecretBoss();
            } else {
              this.applyBoltLifesteal(b);
              this.damageSecretBoss(b.damage);
            }
            this.spawnBurst(b.x, b.y, 9, b.color, 185);
            consumePierce();
          }
        }

        if (b.pierceLeft > 0 && !this.slumpBoss.defeated && !hitSet.has(this.slumpBoss)) {
          const targetX = this.slumpBoss.awakened ? this.slumpBoss.x : this.slumpBoss.shrineX;
          const targetY = this.slumpBoss.awakened ? this.slumpBoss.y : this.slumpBoss.shrineY;
          if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.slumpBoss.radius) {
            hitSet.add(this.slumpBoss);
            if (!this.slumpBoss.awakened) {
              this.awakenSlumpBoss();
            } else {
              this.applyBoltLifesteal(b);
              this.damageSlumpBoss(b.damage);
            }
            this.spawnBurst(b.x, b.y, 9, '#A3E635', 185);
            consumePierce();
          }
        }

        if (b.pierceLeft > 0 && this.bogGiant.active && !this.bogGiant.defeated && !hitSet.has(this.bogGiant)) {
          if (Math.hypot(b.x - this.bogGiant.x, b.y - this.bogGiant.y) < b.radius + this.bogGiant.radius) {
            hitSet.add(this.bogGiant);
            this.applyBoltLifesteal(b);
            this.damageBogGiant(b.damage);
            this.spawnBurst(b.x, b.y, 9, b.color, 185);
            consumePierce();
          }
        }

        if (
          b.pierceLeft > 0 &&
          this.boss.active &&
          !this.boss.defeated &&
          this.boss.state !== 'leap_air' &&
          !hitSet.has(this.boss)
        ) {
          if (Math.hypot(b.x - this.boss.x, b.y - this.boss.y) < b.radius + this.boss.radius) {
            hitSet.add(this.boss);
            this.applyBoltLifesteal(b);
            this.damageBoss(b.damage);
            this.spawnBurst(b.x, b.y, 9, b.color, 185);
            consumePierce();
          }
        }

        if (b.pierceLeft > 0 && this.evilBoss.active && !this.evilBoss.defeated && !hitSet.has(this.evilBoss)) {
          if (Math.hypot(b.x - this.evilBoss.x, b.y - this.evilBoss.y) < b.radius + this.evilBoss.radius) {
            hitSet.add(this.evilBoss);
            this.applyBoltLifesteal(b);
            this.damageEvilBoss(b.damage);
            this.spawnBurst(b.x, b.y, 9, b.color, 185);
            consumePierce();
          }
        }

        if (b.pierceLeft <= 0) {
          this.playerBolts.splice(i, 1);
        }
        continue;
      }

      let hit = false;

      // Hit Mud Mounds
      for (const m of this.mudMounds) {
        if (m.respawnTimer > 0) continue;
        if (Math.hypot(b.x - m.x, b.y - m.y) < b.radius + m.radius) {
          this.damageMound(m, b.kind === 'cyber_orb' ? 2 : 1);
          hit = true;
          break;
        }
      }
      if (hit) {
        if (b.kind === 'cyber_orb') {
          this.detonateCyberOrb(b);
        } else if (b.kind === 'egg') {
          this.spawnBurst(b.x, b.y, 8, '#FACC15', 160);
        } else {
          this.spawnBurst(b.x, b.y, 5, b.color, 130);
        }
        this.playerBolts.splice(i, 1);
        continue;
      }

      // Hit Enemies
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
          if (e.variant !== 'relentless') {
            const kbFactor = e.kind === 'abyss_tank' || e.variant === 'giant' ? 0.04 : 0.12;
            e.vx += b.vx * kbFactor;
            e.vy += b.vy * kbFactor;
          }
          if (b.kind === 'egg') {
            this.spawnBurst(b.x, b.y, 10, '#FACC15', 180);
            this.spawnBurst(b.x, b.y, 6, '#FEFCE8', 150);
          } else {
            this.spawnBurst(b.x, b.y, 7, b.color, 160);
          }
          if (b.kind === 'electric' || b.kind === 'volt_gatling' || b.kind === 'crimson_storm') {
            const arcColor = b.kind === 'crimson_storm' ? '#EF4444' : '#22D3EE';
            if (b.kind === 'electric') {
              this.zapArcs.push({
                x1: this.player.x,
                y1: this.player.y - 8,
                x2: e.x,
                y2: e.y,
                life: 0.14,
              });
            }
            for (let k = this.enemies.length - 1; k >= 0; k--) {
              const other = this.enemies[k];
              if (other === e) continue;
              if (Math.hypot(other.x - e.x, other.y - e.y) < (b.kind === 'crimson_storm' ? 140 : 165)) {
                this.zapArcs.push({ x1: e.x, y1: e.y, x2: other.x, y2: other.y, life: 0.14 });
                this.applyDamageToEnemy(other, Math.round(b.damage * 0.45), arcColor);
                break;
              }
            }
          }
          this.applyBoltLifesteal(b);
          this.applyDamageToEnemy(e, b.damage, b.color);
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          }
          hit = true;
          break;
        }
      }
      if (hit) {
        this.playerBolts.splice(i, 1);
        continue;
      }

      // Hit Easter Egg Shrine or Enemy
      if (!this.easterEgg.defeated) {
        const targetX = this.easterEgg.awakened ? this.easterEgg.x : this.easterEgg.shrineX;
        const targetY = this.easterEgg.awakened ? this.easterEgg.y : this.easterEgg.shrineY;
        if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.easterEgg.radius) {
          if (!this.easterEgg.awakened) {
            this.awakenEasterEgg();
          } else {
            this.applyBoltLifesteal(b);
            this.damageEasterEgg(b.damage);
          }
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          } else {
            this.spawnBurst(b.x, b.y, 7, '#FACC15', 160);
          }
          this.playerBolts.splice(i, 1);
          continue;
        }
      }

      // Hit Secret Shrine or Secret Boss
      if (!this.secretBoss.defeated) {
        const targetX = this.secretBoss.awakened ? this.secretBoss.x : this.secretBoss.shrineX;
        const targetY = this.secretBoss.awakened ? this.secretBoss.y : this.secretBoss.shrineY;
        if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.secretBoss.radius) {
          if (!this.secretBoss.awakened) {
            this.awakenSecretBoss();
          } else {
            this.applyBoltLifesteal(b);
            this.damageSecretBoss(b.damage);
          }
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          } else {
            this.spawnBurst(b.x, b.y, 7, '#EF4444', 160);
          }
          this.playerBolts.splice(i, 1);
          continue;
        }
      }

      // Hit NW Slump Easter Egg Shrine or 10,000 HP Boss
      if (!this.slumpBoss.defeated) {
        const targetX = this.slumpBoss.awakened ? this.slumpBoss.x : this.slumpBoss.shrineX;
        const targetY = this.slumpBoss.awakened ? this.slumpBoss.y : this.slumpBoss.shrineY;
        if (Math.hypot(b.x - targetX, b.y - targetY) < b.radius + this.slumpBoss.radius) {
          if (!this.slumpBoss.awakened) {
            this.awakenSlumpBoss();
          } else {
            this.applyBoltLifesteal(b);
            this.damageSlumpBoss(b.damage);
          }
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          } else {
            this.spawnBurst(b.x, b.y, 7, '#A3E635', 160);
          }
          this.playerBolts.splice(i, 1);
          continue;
        }
      }

      // Hit Bog Giant
      if (this.bogGiant.active && !this.bogGiant.defeated) {
        if (Math.hypot(b.x - this.bogGiant.x, b.y - this.bogGiant.y) < b.radius + this.bogGiant.radius) {
          this.applyBoltLifesteal(b);
          this.damageBogGiant(b.damage);
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          } else {
            this.spawnBurst(b.x, b.y, 6, b.color, 150);
          }
          this.playerBolts.splice(i, 1);
          continue;
        }
      }

      // Hit Boss
      if (this.boss.active && !this.boss.defeated && this.boss.state !== 'leap_air') {
        if (Math.hypot(b.x - this.boss.x, b.y - this.boss.y) < b.radius + this.boss.radius) {
          this.applyBoltLifesteal(b);
          this.damageBoss(b.damage);
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          } else {
            this.spawnBurst(b.x, b.y, 6, b.color, 150);
          }
          this.playerBolts.splice(i, 1);
          continue;
        }
      }

      // Hit Evil Story Boss
      if (this.evilBoss.active && !this.evilBoss.defeated) {
        if (Math.hypot(b.x - this.evilBoss.x, b.y - this.evilBoss.y) < b.radius + this.evilBoss.radius) {
          this.applyBoltLifesteal(b);
          this.damageEvilBoss(b.damage);
          if (b.kind === 'cyber_orb') {
            this.detonateCyberOrb(b);
          } else {
            this.spawnBurst(b.x, b.y, 7, this.evilBoss.accentColor, 160);
          }
          this.playerBolts.splice(i, 1);
        }
      }
    }
  }

  private applyBoltLifesteal(b: PlayerBolt): void {
    if (!b.lifesteal || b.lifesteal <= 0) return;
    const p = this.player;
    if (p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + b.lifesteal);
      if (Math.random() < 0.25) {
        this.spawnText(p.x + (Math.random() - 0.5) * 20, p.y - p.stage.radius - 10, `+${b.lifesteal} HP`, '#4ADE80', 0.8);
      }
    }
  }

  private performMudSlam(): void {
    const p = this.player;

    // Golden Gentleman Special (E): Top-Hat Blink + 8-Way Golden Nova!
    if (this.characterId === 'golden_gentleman') {
      const blinkAngle = this.resolveAimAngle(this.aimSource !== 'mouse');
      const blinkDist = 230;
      this.spawnBurst(p.x, p.y, 18, '#FACC15', 240);
      p.x = Math.max(p.stage.radius + 40, Math.min(this.worldWidth - p.stage.radius - 40, p.x + Math.cos(blinkAngle) * blinkDist));
      p.y = Math.max(p.stage.radius + 40, Math.min(this.worldHeight - p.stage.radius - 40, p.y + Math.sin(blinkAngle) * blinkDist));
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);

      const novaCount = 8;
      for (let k = 0; k < novaCount; k++) {
        const ang = blinkAngle + (Math.PI * 2 * k) / novaCount;
        this.playerBolts.push({
          x: p.x + Math.cos(ang) * (p.stage.radius * 0.7),
          y: p.y + Math.sin(ang) * (p.stage.radius * 0.7),
          vx: Math.cos(ang) * 740,
          vy: Math.sin(ang) * 740,
          radius: 13,
          damage: Math.round(p.stage.boltDamage * 1.45),
          life: 1.05,
          color: '#FACC15',
          kind: 'golden_orb',
          rot: ang,
          lifesteal: p.stage.lifestealPerHit,
        });
      }
      this.spawnText(p.x, p.y - p.stage.radius - 18, 'TOP-HAT BLINK NOVA!', '#FACC15', 1.15);
    }

    // Cyborg Cyclops Special (E): 10-Way Cyber Optic Nova + Heavy Slam!
    if (this.characterId === 'cyborg_cyclops') {
      const baseAngle = this.resolveAimAngle(this.aimSource !== 'mouse');
      const novaCount = 10;
      for (let k = 0; k < novaCount; k++) {
        const ang = baseAngle + (Math.PI * 2 * k) / novaCount;
        this.playerBolts.push({
          x: p.x + Math.cos(ang) * (p.stage.radius * 0.75),
          y: p.y + Math.sin(ang) * (p.stage.radius * 0.75),
          vx: Math.cos(ang) * 840,
          vy: Math.sin(ang) * 840,
          radius: 14,
          damage: Math.round(p.stage.boltDamage * 1.35),
          life: 1.0,
          color: k % 2 === 0 ? '#EF4444' : '#3B82F6',
          kind: 'optic_laser',
          rot: ang,
          pierceLeft: 2,
          armorBypass: 0.75,
          hitTargets: new Set<object>(),
        });
      }
      this.spawnText(p.x, p.y - p.stage.radius - 18, 'CYBER OPTIC NOVA!', '#EF4444', 1.15);
    }

    const slamRadius = 160 + p.stage.stage * 18;
    const slamDamage = 40 + p.stage.strength * 0.55;

    p.squashX = 1.38;
    p.squashY = 0.66;
    this.shakeMag = Math.max(this.shakeMag, 12);
    this.hitstopTimer = 0.04;
    soundEngine.playSlam();

    this.shockRings.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: slamRadius,
      color: p.stage.accentColor,
      life: 0.36,
      maxLife: 0.36,
      lineWidth: 6,
    });
    this.spawnBurst(p.x, p.y, 26, this.characterId === 'frog' ? '#8B6542' : p.stage.accentColor, 320);

    for (const m of this.mudMounds) {
      if (m.respawnTimer > 0) continue;
      if (Math.hypot(m.x - p.x, m.y - p.y) <= slamRadius + m.radius) {
        this.damageMound(m, 2);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= slamRadius + e.radius) {
        if (e.variant !== 'relentless') {
          const nx = dist > 0.1 ? dx / dist : 1;
          const ny = dist > 0.1 ? dy / dist : 0;
          const kb = e.kind === 'abyss_tank' || e.variant === 'giant' ? 180 : 460;
          e.vx = nx * kb;
          e.vy = ny * kb;
          e.state = 'recover';
          e.stateTimer = 0.55;
        }
        if (p.stage.stage >= e.tier && e.kind !== 'abyss_tank' && e.variant !== 'giant') {
          this.crushEnemy(e);
        } else {
          this.applyDamageToEnemy(e, slamDamage, '#22D3EE');
        }
      }
    }

    if (this.easterEgg.awakened && !this.easterEgg.defeated) {
      const dist = Math.hypot(this.easterEgg.x - p.x, this.easterEgg.y - p.y);
      if (dist <= slamRadius + this.easterEgg.radius) {
        this.damageEasterEgg(slamDamage);
      }
    } else if (!this.easterEgg.defeated) {
      const dist = Math.hypot(this.easterEgg.shrineX - p.x, this.easterEgg.shrineY - p.y);
      if (dist <= slamRadius + 50) {
        this.awakenEasterEgg();
      }
    }

    if (this.secretBoss.awakened && !this.secretBoss.defeated) {
      const dist = Math.hypot(this.secretBoss.x - p.x, this.secretBoss.y - p.y);
      if (dist <= slamRadius + this.secretBoss.radius) {
        this.damageSecretBoss(slamDamage);
      }
    } else if (!this.secretBoss.defeated) {
      const dist = Math.hypot(this.secretBoss.shrineX - p.x, this.secretBoss.shrineY - p.y);
      if (dist <= slamRadius + 65) {
        this.awakenSecretBoss();
      }
    }

    if (this.slumpBoss.awakened && !this.slumpBoss.defeated) {
      const dist = Math.hypot(this.slumpBoss.x - p.x, this.slumpBoss.y - p.y);
      if (dist <= slamRadius + this.slumpBoss.radius) {
        this.damageSlumpBoss(slamDamage);
      }
    } else if (!this.slumpBoss.defeated) {
      const dist = Math.hypot(this.slumpBoss.shrineX - p.x, this.slumpBoss.shrineY - p.y);
      if (dist <= slamRadius + 75) {
        this.awakenSlumpBoss();
      }
    }

    if (this.bogGiant.active && !this.bogGiant.defeated) {
      const dist = Math.hypot(this.bogGiant.x - p.x, this.bogGiant.y - p.y);
      if (dist <= slamRadius + this.bogGiant.radius) {
        this.damageBogGiant(slamDamage);
      }
    }

    if (this.boss.active && !this.boss.defeated) {
      const dist = Math.hypot(this.boss.x - p.x, this.boss.y - p.y);
      if (dist <= slamRadius + this.boss.radius) {
        this.damageBoss(slamDamage);
      }
    }

    if (this.evilBoss.active && !this.evilBoss.defeated) {
      const dist = Math.hypot(this.evilBoss.x - p.x, this.evilBoss.y - p.y);
      if (dist <= slamRadius + this.evilBoss.radius) {
        this.damageEvilBoss(slamDamage);
      }
    }
  }

  private updateMudBalls(dt: number): void {
    const p = this.player;
    const magnet = p.stage.magnetRadius;
    const pickupDist = p.stage.radius + 14;

    for (let i = this.mudBalls.length - 1; i >= 0; i--) {
      const mb = this.mudBalls[i];
      mb.bobPhase += dt * 3.4;
      mb.spawnScale = Math.min(1, mb.spawnScale + dt * 5);

      mb.x += mb.vx * dt;
      mb.y += mb.vy * dt;
      mb.vx *= Math.exp(-6 * dt);
      mb.vy *= Math.exp(-6 * dt);

      mb.x = Math.max(60, Math.min(this.worldWidth - 60, mb.x));
      mb.y = Math.max(60, Math.min(this.worldHeight - 60, mb.y));

      const dx = p.x - mb.x;
      const dy = p.y - mb.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnet && dist > 1) {
        const pull = (1 - dist / magnet) * 640 + 190;
        mb.x += (dx / dist) * pull * dt;
        mb.y += (dy / dist) * pull * dt;
      }

      if (dist < pickupDist + mb.radius * 0.5) {
        this.collectMudBall(mb, i);
      }
    }
  }

  private collectMudBall(mb: MudBall, index: number): void {
    this.mudBalls.splice(index, 1);

    const p = this.player;
    this.combo = Math.min(12, this.combo + 1);
    this.comboTimer = 2.8;
    const mult = 1 + Math.floor(this.combo / 3) * 0.5;

    p.mud += mb.value;
    this.mudCollectedCount += 1;
    const gainedScore = Math.round(mb.score * mult);
    this.addScore(gainedScore);

    // Stage 5+ Mire Chef & Commando heal on rich/golden; Psionic Stage 9+ Swamp Medic heals on any mud
    if (this.evolutionPath === 'psionic' && p.stage.stage >= 9) {
      const heal = mb.tier === 'golden' ? 28 : mb.tier === 'rich' ? 12 : 4;
      p.hp = Math.min(p.maxHp, p.hp + heal);
    } else if (p.stage.stage >= 5 && (mb.tier === 'rich' || mb.tier === 'golden')) {
      const heal = mb.tier === 'golden' ? 22 : 10;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.spawnText(p.x + 18, p.y - 34, `+${heal} HP`, '#4ADE80', 0.9);
    }

    p.squashX = 1.18;
    p.squashY = 0.85;
    soundEngine.playCollect(mb.tier, this.combo);

    const color =
      mb.tier === 'golden' ? '#FACC15' : mb.tier === 'rich' ? '#9A6B3F' : '#785536';
    this.spawnBurst(mb.x, mb.y, mb.tier === 'golden' ? 14 : 7, color, 140);
    this.spawnText(
      mb.x,
      mb.y - 12,
      mb.tier === 'golden' ? `+${mb.value} GOLD MUD` : `+${mb.value}`,
      mb.tier === 'golden' ? '#FACC15' : '#E7D8C3',
      mb.tier === 'golden' ? 1.15 : 0.95
    );

    if (this.combo >= 12) {
      this.grantAchievement('combo_master');
    }
    if (this.mudCollectedCount >= 75) {
      this.grantAchievement('mud_collector');
    }
    if (this.mudCollectedCount >= 150) {
      this.grantAchievement('golden_hoarder');
    }

    this.checkEvolution();
  }

  private checkEvolution(): void {
    const p = this.player;
    if (
      this.mode !== 'sandbox' &&
      this.characterId === 'frog' &&
      p.stage.stage === 4 &&
      !this.hasChosenBranch
    ) {
      const stage5Threshold = getRequiredMudForStage(EVOLUTION_STAGES[4], this.difficulty);
      if (p.mud >= stage5Threshold) {
        this.status = 'BRANCH_CHOICE';
        this.heldKeys.clear();
        this.isPointerAttackHeld = false;
        this.hudAttackHeld = false;
        soundEngine.playEvolve(5);
        this.emitHud();
        return;
      }
    }

    const nextStage = getStageForMud(p.mud, this.difficulty, this.evolutionPath, this.characterId);
    if (nextStage.stage > p.stage.stage) {
      this.applyStageEvolution(nextStage);
    }
  }

  private applyStageEvolution(nextStage: EvolutionStage): void {
    const p = this.player;
    const hpBonus = nextStage.maxHp - p.maxHp;
    p.stage = nextStage;
    if (this.characterId !== 'frog' || this.evolutionPath !== 'psionic' || nextStage.stage !== 12) {
      p.isChargingOrb = false;
      p.cyberChargeTimer = 0;
    }
    p.isChargingSniper = false;
    p.sniperChargeTimer = 0;
    p.sniperChargeSoundPlayed = false;
    p.maxHp = nextStage.maxHp;
    p.hp = Math.min(p.maxHp, p.hp + Math.max(0, hpBonus) + 40);
    p.maxShield =
      nextStage.shieldCount !== undefined
        ? nextStage.shieldCount
        : nextStage.stage >= 11
        ? 2
        : nextStage.stage >= 3
        ? 1
        : 0;
    p.shield = p.maxShield;
    p.squashX = 1.45;
    p.squashY = 0.65;

    this.hitstopTimer = 0.065;
    this.shakeMag = 14;
    soundEngine.playEvolve(nextStage.stage);

    this.shockRings.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 290,
      color: nextStage.accentColor,
      life: 0.55,
      maxLife: 0.55,
      lineWidth: 7,
    });
    this.spawnBurst(p.x, p.y, 34, nextStage.accentColor, 360);
    this.spawnText(
      p.x,
      p.y - p.stage.radius - 26,
      this.characterId === 'frog'
        ? `STAGE ${nextStage.stage}: ${nextStage.name.toUpperCase()}!`
        : `${nextStage.name.toUpperCase()}!`,
      nextStage.accentColor,
      1.35
    );

    this.evolutionToast = {
      stage: nextStage.stage,
      name: nextStage.name,
      perk: nextStage.perk,
      timer: 3.6,
    };

    for (const e of this.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (e.variant !== 'relentless' && d < 290 && d > 1) {
        e.vx = (dx / d) * 500;
        e.vy = (dy / d) * 500;
        e.state = 'recover';
        e.stateTimer = 0.7;
      }
    }

    if (nextStage.stage >= 3 && !this.hintedEasterEgg && !this.easterEgg.awakened && !this.easterEgg.defeated) {
      this.hintedEasterEgg = true;
      this.spawnText(p.x, p.y - 95, 'SECRET SHRINES GLOW IN NW, NE & SW CORNERS...', '#FACC15', 1.15);
    }

    if (this.characterId === 'frog') {
      if (this.evolutionPath === 'psionic' && nextStage.stage >= 12) {
        this.grantAchievement('apex_cyber');
      }
      if (this.evolutionPath === 'psionic' && nextStage.stage >= 16) {
        this.grantAchievement('psionic_max');
      } else if (this.evolutionPath === 'commando' && nextStage.stage >= 12) {
        this.grantAchievement('commando_max');
      } else if (this.evolutionPath === 'sniper' && nextStage.stage >= 7) {
        this.grantAchievement('sniper_max');
      } else if (this.evolutionPath === 'feral' && nextStage.stage >= 13) {
        this.grantAchievement('feral_max');
      } else if (this.evolutionPath === 'titan' && nextStage.stage >= 17) {
        this.grantAchievement('titan_max');
      }
    }

    if (this.mode === 'story') {
      const chapter = STORY_CHAPTERS[this.storyChapterIndex];
      const effectiveTarget = chapter
        ? Math.min(chapter.targetStage, getMaxStageForPath(this.evolutionPath, this.characterId))
        : 99;
      if (chapter && nextStage.stage >= effectiveTarget && !this.evilBoss.active && !this.evilBoss.defeated) {
        this.awakenEvilBoss(chapter);
      }
    } else if (this.mode === 'arena') {
      if (nextStage.stage >= 5 && !this.bogGiant.active && !this.bogGiant.defeated && !this.endlessMode) {
        this.awakenBogGiant();
      }
      if (
        nextStage.stage >= getMaxStageForPath(this.evolutionPath, this.characterId) &&
        !this.boss.active &&
        !this.boss.defeated &&
        !this.endlessMode
      ) {
        this.awakenBoss();
      }
    }

    this.emitHud();
  }

  private awakenBogGiant(): void {
    const hpMult = DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier;
    this.bogGiant.active = true;
    this.bogGiant.defeated = false;
    this.bogGiant.maxHp = Math.round(1500 * hpMult);
    this.bogGiant.hp = this.bogGiant.maxHp;
    const angle = Math.random() * Math.PI * 2;
    this.bogGiant.x = Math.max(180, Math.min(this.worldWidth - 180, this.player.x + Math.cos(angle) * 480));
    this.bogGiant.y = Math.max(180, Math.min(this.worldHeight - 180, this.player.y + Math.sin(angle) * 480));
    this.bogGiant.state = 'stalk';
    this.bogGiant.stateTimer = 1.6;
    this.shakeMag = Math.max(this.shakeMag, 12);
    soundEngine.playSlam();
    this.spawnText(this.player.x, this.player.y - 90, 'THE BOG GIANT AWAKENS!', '#84CC16', 1.35);
  }

  private awakenBoss(): void {
    const hpMult = DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier;
    this.boss.active = true;
    this.boss.defeated = false;
    this.boss.maxHp = Math.round(3500 * hpMult);
    this.boss.hp = this.boss.maxHp;
    const angle = Math.random() * Math.PI * 2;
    this.boss.x = Math.max(180, Math.min(this.worldWidth - 180, this.player.x + Math.cos(angle) * 520));
    this.boss.y = Math.max(180, Math.min(this.worldHeight - 180, this.player.y + Math.sin(angle) * 520));
    this.boss.state = 'stalk';
    this.boss.stateTimer = 2.0;
    this.shakeMag = 16;
    this.spawnText(this.player.x, this.player.y - 95, 'THE BOG COLOSSUS AWAKENS!', '#F87171', 1.4);
  }

  private awakenEasterEgg(): void {
    const ee = this.easterEgg;
    if (ee.awakened || ee.defeated) return;
    ee.awakened = true;
    ee.hp = 1000;
    ee.maxHp = 1000;
    ee.state = 'stalk';
    ee.stateTimer = 1.1;
    this.shakeMag = 15;
    soundEngine.playEasterEgg();
    this.shockRings.push({
      x: ee.x,
      y: ee.y,
      radius: 20,
      maxRadius: 260,
      color: '#FACC15',
      life: 0.6,
      maxLife: 0.6,
      lineWidth: 6,
    });
    this.spawnBurst(ee.x, ee.y, 32, '#FACC15', 320);
    this.spawnText(ee.x, ee.y - 80, 'SECRET ENEMY: GOLDEN GENTLEMAN (1000 HP)!', '#FACC15', 1.3);
    this.emitHud();
  }

  private updateEasterEgg(dt: number): void {
    const ee = this.easterEgg;
    if (ee.defeated) return;

    const p = this.player;
    if (!ee.awakened) {
      const dist = Math.hypot(p.x - ee.shrineX, p.y - ee.shrineY);
      if (dist < 220) {
        this.awakenEasterEgg();
      }
      return;
    }

    ee.hitFlash = Math.max(0, ee.hitFlash - dt);
    ee.stateTimer -= dt;

    const dx = p.x - ee.x;
    const dy = p.y - ee.y;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 10) {
      ee.facing = dx >= 0 ? 1 : -1;
    }

    if (ee.state === 'stalk') {
      const ang = Math.atan2(dy, dx);
      ee.vx = Math.cos(ang) * 145;
      ee.vy = Math.sin(ang) * 145;
      ee.x += ee.vx * dt;
      ee.y += ee.vy * dt;

      if (ee.stateTimer <= 0) {
        if (Math.random() < 0.55) {
          ee.state = 'volley_windup';
          ee.stateTimer = 0.65;
        } else {
          ee.state = 'blink_windup';
          ee.stateTimer = 0.72;
          const bAng = Math.random() * Math.PI * 2;
          ee.blinkTargetX = Math.max(120, Math.min(this.worldWidth - 120, p.x + Math.cos(bAng) * 185));
          ee.blinkTargetY = Math.max(120, Math.min(this.worldHeight - 120, p.y + Math.sin(bAng) * 185));
        }
      }
    } else if (ee.state === 'volley_windup') {
      if (ee.stateTimer <= 0) {
        const count = 8;
        const base = Math.atan2(dy, dx);
        for (let k = 0; k < count; k++) {
          const ang = base + (Math.PI * 2 * k) / count;
          this.enemyProjectiles.push({
            x: ee.x + Math.cos(ang) * ee.radius * 0.7,
            y: ee.y + Math.sin(ang) * ee.radius * 0.7,
            vx: Math.cos(ang) * 285,
            vy: Math.sin(ang) * 285,
            radius: 12,
            damage: 22,
            life: 2.5,
            color: '#FACC15',
            rimColor: '#422006',
          });
        }
        soundEngine.playShoot();
        ee.state = 'recover';
        ee.stateTimer = 1.05;
      }
    } else if (ee.state === 'blink_windup') {
      if (ee.stateTimer <= 0) {
        this.spawnBurst(ee.x, ee.y, 18, '#FACC15', 220);
        ee.x = ee.blinkTargetX;
        ee.y = ee.blinkTargetY;
        this.spawnBurst(ee.x, ee.y, 20, '#FACC15', 240);
        this.shockRings.push({
          x: ee.x,
          y: ee.y,
          radius: 18,
          maxRadius: 145,
          color: '#FACC15',
          life: 0.35,
          maxLife: 0.35,
          lineWidth: 4,
        });
        soundEngine.playSlam();
        if (Math.hypot(p.x - ee.x, p.y - ee.y) < 130 + p.stage.radius) {
          this.hurtPlayer(26, ee.x, ee.y);
        }
        ee.state = 'recover';
        ee.stateTimer = 0.9;
      }
    } else if (ee.state === 'recover') {
      if (ee.stateTimer <= 0) {
        ee.state = 'stalk';
        ee.stateTimer = 1.7;
      }
    }

    ee.x = Math.max(80, Math.min(this.worldWidth - 80, ee.x));
    ee.y = Math.max(80, Math.min(this.worldHeight - 80, ee.y));

    if (dist < p.stage.radius + ee.radius) {
      if (p.dashTimer > 0) {
        this.damageEasterEgg(35 + p.stage.strength * 0.45);
        p.dashTimer = 0;
        const nx = (p.x - ee.x) / (dist || 1);
        const ny = (p.y - ee.y) / (dist || 1);
        p.vx = nx * 350;
        p.vy = ny * 350;
        p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      } else {
        this.hurtPlayer(24, ee.x, ee.y);
      }
    }
  }

  private damageEasterEgg(dmg: number): void {
    const ee = this.easterEgg;
    if (!ee.awakened || ee.defeated) return;
    ee.hp = Math.max(0, ee.hp - dmg);
    ee.hitFlash = 0.16;
    this.shakeMag = Math.max(this.shakeMag, 8);
    soundEngine.playCrush();
    this.spawnBurst(ee.x, ee.y, 12, '#FACC15', 220);
    this.spawnText(ee.x, ee.y - ee.radius - 14, `-${Math.round(dmg)}`, '#FACC15', 1.15);

    if (Math.random() < 0.38) {
      const mb = this.spawnMudBall(ee.x, ee.y, 'golden', true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 230;
      mb.vy = Math.sin(ang) * 230;
    }

    if (ee.hp <= 0) {
      ee.defeated = true;
      ee.awakened = false;
      this.enemiesCrushed += 1;
      this.addScore(3000);
      this.hitstopTimer = 0.08;
      this.shakeMag = 18;
      soundEngine.playVictory();
      this.spawnBurst(ee.x, ee.y, 50, '#FACC15', 430);
      this.shockRings.push({
        x: ee.x,
        y: ee.y,
        radius: 24,
        maxRadius: 360,
        color: '#FACC15',
        life: 0.75,
        maxLife: 0.75,
        lineWidth: 8,
      });
      this.spawnText(ee.x, ee.y - 46, 'EASTER EGG DEFEATED! +3000', '#FACC15', 1.4);

      for (let k = 0; k < 12; k++) {
        const mb = this.spawnMudBall(ee.x, ee.y, 'golden', true);
        const ang = (Math.PI * 2 * k) / 12;
        mb.vx = Math.cos(ang) * (200 + Math.random() * 140);
        mb.vy = Math.sin(ang) * (200 + Math.random() * 140);
      }
      this.grantAchievement('golden_hunter');
      this.checkCombatAchievements();
      this.checkSecretTrioAchievement();
      this.emitHud();
    }
  }

  private awakenSecretBoss(): void {
    const sb = this.secretBoss;
    if (sb.awakened || sb.defeated) return;
    const cyclopsMaxHp = Math.round(3000 * DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier);
    sb.awakened = true;
    sb.summonProgress = 0;
    sb.hp = cyclopsMaxHp;
    sb.maxHp = cyclopsMaxHp;
    sb.damage = 90;
    sb.state = 'stalk';
    sb.stateTimer = 1.1;
    this.shakeMag = 18;
    this.hitstopTimer = 0.05;
    soundEngine.playEasterEgg();
    soundEngine.playSlam();
    this.shockRings.push({
      x: sb.x,
      y: sb.y,
      radius: 26,
      maxRadius: 310,
      color: '#EF4444',
      life: 0.65,
      maxLife: 0.65,
      lineWidth: 7,
    });
    this.spawnBurst(sb.x, sb.y, 40, '#EF4444', 360);
    this.spawnBurst(sb.x, sb.y, 24, '#3B82F6', 280);
    this.spawnText(sb.x, sb.y - 92, `SECRET BOSS: CYBORG CYCLOPS (${cyclopsMaxHp} HP · 90 DMG)!`, '#EF4444', 1.35);
    this.emitHud();
  }

  private updateSecretBoss(dt: number): void {
    const sb = this.secretBoss;
    if (sb.defeated) return;

    const p = this.player;
    if (!sb.awakened) {
      const dist = Math.hypot(p.x - sb.shrineX, p.y - sb.shrineY);
      if (dist < 95) {
        sb.summonProgress += dt / 0.65;
        if (sb.summonProgress >= 1) {
          this.awakenSecretBoss();
        }
      } else {
        sb.summonProgress = Math.max(0, sb.summonProgress - dt * 1.5);
      }
      return;
    }

    sb.hitFlash = Math.max(0, sb.hitFlash - dt);
    sb.stateTimer -= dt;

    const dx = p.x - sb.x;
    const dy = p.y - sb.y;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 10) {
      sb.facing = dx >= 0 ? 1 : -1;
    }

    if (sb.state === 'stalk') {
      const ang = Math.atan2(dy, dx);
      sb.vx = Math.cos(ang) * 135;
      sb.vy = Math.sin(ang) * 135;
      sb.x += sb.vx * dt;
      sb.y += sb.vy * dt;

      if (sb.stateTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.42) {
          sb.state = 'gaze_windup';
          sb.stateTimer = 0.78;
        } else if (roll < 0.75) {
          sb.state = 'rush_windup';
          sb.stateTimer = 0.85;
          const rAng = Math.atan2(dy, dx);
          sb.rushDirX = Math.cos(rAng);
          sb.rushDirY = Math.sin(rAng);
        } else {
          sb.state = 'nova_windup';
          sb.stateTimer = 0.85;
        }
      }
    } else if (sb.state === 'gaze_windup') {
      if (sb.stateTimer <= 0) {
        const count = 5;
        const base = Math.atan2(dy, dx);
        for (let k = 0; k < count; k++) {
          const ang = base + (k - (count - 1) / 2) * 0.22;
          this.enemyProjectiles.push({
            x: sb.x + Math.cos(ang) * sb.radius * 0.75,
            y: sb.y + Math.sin(ang) * sb.radius * 0.75,
            vx: Math.cos(ang) * 335,
            vy: Math.sin(ang) * 335,
            radius: 15,
            damage: sb.damage,
            life: 2.6,
            color: '#EF4444',
            rimColor: '#3B82F6',
          });
        }
        soundEngine.playOrbBlast();
        sb.state = 'recover';
        sb.stateTimer = 1.05;
      }
    } else if (sb.state === 'rush_windup') {
      const rAng = Math.atan2(dy, dx);
      sb.rushDirX = Math.cos(rAng);
      sb.rushDirY = Math.sin(rAng);
      if (sb.stateTimer <= 0) {
        sb.state = 'rush';
        sb.stateTimer = 0.42;
        soundEngine.playDash();
      }
    } else if (sb.state === 'rush') {
      sb.vx = sb.rushDirX * 640;
      sb.vy = sb.rushDirY * 640;
      sb.x += sb.vx * dt;
      sb.y += sb.vy * dt;
      if (Math.random() < 0.75) {
        this.spawnBurst(sb.x, sb.y, 2, '#EF4444', 110);
      }
      if (sb.stateTimer <= 0) {
        this.shakeMag = Math.max(this.shakeMag, 14);
        soundEngine.playSlam();
        this.shockRings.push({
          x: sb.x,
          y: sb.y,
          radius: 24,
          maxRadius: 175,
          color: '#EF4444',
          life: 0.4,
          maxLife: 0.4,
          lineWidth: 6,
        });
        this.spawnBurst(sb.x, sb.y, 22, '#FACC15', 260);
        if (Math.hypot(p.x - sb.x, p.y - sb.y) < 155 + p.stage.radius) {
          this.hurtPlayer(sb.damage, sb.x, sb.y);
        }
        sb.state = 'recover';
        sb.stateTimer = 1.05;
      }
    } else if (sb.state === 'nova_windup') {
      if (sb.stateTimer <= 0) {
        const count = 10;
        const base = Math.atan2(dy, dx);
        for (let k = 0; k < count; k++) {
          const ang = base + (Math.PI * 2 * k) / count;
          this.enemyProjectiles.push({
            x: sb.x + Math.cos(ang) * sb.radius * 0.7,
            y: sb.y + Math.sin(ang) * sb.radius * 0.7,
            vx: Math.cos(ang) * 280,
            vy: Math.sin(ang) * 280,
            radius: 14,
            damage: sb.damage,
            life: 2.7,
            color: '#FACC15',
            rimColor: '#EF4444',
          });
        }
        soundEngine.playOrbBlast();
        sb.state = 'recover';
        sb.stateTimer = 1.1;
      }
    } else if (sb.state === 'recover') {
      if (sb.stateTimer <= 0) {
        sb.state = 'stalk';
        sb.stateTimer = 1.55;
      }
    }

    sb.x = Math.max(95, Math.min(this.worldWidth - 95, sb.x));
    sb.y = Math.max(95, Math.min(this.worldHeight - 95, sb.y));

    if (dist < p.stage.radius + sb.radius) {
      if (p.dashTimer > 0) {
        this.damageSecretBoss(40 + p.stage.strength * 0.45);
        p.dashTimer = 0;
        const nx = (p.x - sb.x) / (dist || 1);
        const ny = (p.y - sb.y) / (dist || 1);
        p.vx = nx * 360;
        p.vy = ny * 360;
        p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      } else {
        this.hurtPlayer(sb.damage, sb.x, sb.y);
      }
    }
  }

  private damageSecretBoss(dmg: number): void {
    const sb = this.secretBoss;
    if (!sb.awakened || sb.defeated) return;
    sb.hp = Math.max(0, sb.hp - dmg);
    sb.hitFlash = 0.16;
    this.shakeMag = Math.max(this.shakeMag, 9);
    soundEngine.playCrush();
    this.spawnBurst(sb.x, sb.y, 14, '#EF4444', 240);
    this.spawnText(sb.x, sb.y - sb.radius - 14, `-${Math.round(dmg)}`, '#FCA5A5', 1.2);

    if (Math.random() < 0.45) {
      const mb = this.spawnMudBall(sb.x, sb.y, 'golden', true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 240;
      mb.vy = Math.sin(ang) * 240;
    }

    if (sb.hp <= 0) {
      sb.defeated = true;
      sb.awakened = false;
      this.enemiesCrushed += 1;
      this.addScore(6000);
      this.hitstopTimer = 0.09;
      this.shakeMag = 20;
      soundEngine.playVictory();
      this.spawnBurst(sb.x, sb.y, 60, '#EF4444', 450);
      this.spawnBurst(sb.x, sb.y, 35, '#FACC15', 380);
      this.shockRings.push({
        x: sb.x,
        y: sb.y,
        radius: 30,
        maxRadius: 420,
        color: '#EF4444',
        life: 0.85,
        maxLife: 0.85,
        lineWidth: 9,
      });
      this.spawnText(sb.x, sb.y - 54, 'SECRET BOSS SLAIN! +6000', '#FACC15', 1.45);

      for (let k = 0; k < 18; k++) {
        const mb = this.spawnMudBall(sb.x, sb.y, 'golden', true);
        const ang = (Math.PI * 2 * k) / 18;
        mb.vx = Math.cos(ang) * (220 + Math.random() * 160);
        mb.vy = Math.sin(ang) * (220 + Math.random() * 160);
      }
      this.grantAchievement('tough_lad');
      this.checkCombatAchievements();
      this.checkSecretTrioAchievement();
      this.emitHud();
    }
  }

  private awakenSlumpBoss(): void {
    const sl = this.slumpBoss;
    if (sl.awakened || sl.defeated) return;
    sl.awakened = true;
    sl.hp = 10000;
    sl.maxHp = 10000;
    sl.damage = 210;
    sl.state = 'stalk';
    sl.stateTimer = 1.25;
    this.shakeMag = 20;
    this.hitstopTimer = 0.06;
    soundEngine.playEasterEgg();
    soundEngine.playSlam();
    this.shockRings.push({
      x: sl.x,
      y: sl.y,
      radius: 28,
      maxRadius: 340,
      color: '#A3E635',
      life: 0.7,
      maxLife: 0.7,
      lineWidth: 8,
    });
    this.spawnBurst(sl.x, sl.y, 44, '#84CC16', 360);
    this.spawnBurst(sl.x, sl.y, 24, '#FACC15', 280);
    this.spawnText(sl.x, sl.y - 98, 'EASTER EGG BOSS: GLOOM SLUMBERER (10,000 HP · 210 DMG)!', '#A3E635', 1.35);
    this.emitHud();
  }

  private updateSlumpBoss(dt: number): void {
    const sl = this.slumpBoss;
    if (sl.defeated) return;

    const p = this.player;
    if (!sl.awakened) {
      const dist = Math.hypot(p.x - sl.shrineX, p.y - sl.shrineY);
      if (dist < 215) {
        this.awakenSlumpBoss();
      }
      return;
    }

    sl.hitFlash = Math.max(0, sl.hitFlash - dt);
    sl.stateTimer -= dt;

    const dx = p.x - sl.x;
    const dy = p.y - sl.y;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 10) {
      sl.facing = dx >= 0 ? 1 : -1;
    }

    if (sl.state === 'stalk') {
      const ang = Math.atan2(dy, dx);
      sl.vx = Math.cos(ang) * 118;
      sl.vy = Math.sin(ang) * 118;
      sl.x += sl.vx * dt;
      sl.y += sl.vy * dt;

      if (sl.stateTimer <= 0) {
        const roll = Math.random();
        if (dist < 230 || roll < 0.36) {
          sl.state = 'gloom_slam_windup';
          sl.stateTimer = 0.88;
        } else if (roll < 0.7) {
          sl.state = 'drowsy_volley_windup';
          sl.stateTimer = 0.78;
        } else {
          sl.state = 'heavy_charge_windup';
          sl.stateTimer = 0.88;
          const rAng = Math.atan2(dy, dx);
          sl.chargeDirX = Math.cos(rAng);
          sl.chargeDirY = Math.sin(rAng);
        }
      }
    } else if (sl.state === 'gloom_slam_windup') {
      if (sl.stateTimer <= 0) {
        this.shakeMag = Math.max(this.shakeMag, 16);
        soundEngine.playSlam();
        this.shockRings.push({
          x: sl.x,
          y: sl.y,
          radius: 26,
          maxRadius: 195,
          color: '#A3E635',
          life: 0.45,
          maxLife: 0.45,
          lineWidth: 7,
        });
        this.spawnBurst(sl.x, sl.y, 26, '#84CC16', 290);
        if (Math.hypot(p.x - sl.x, p.y - sl.y) < 185 + p.stage.radius) {
          this.hurtPlayer(sl.damage, sl.x, sl.y);
        }
        sl.state = 'recover';
        sl.stateTimer = 1.05;
      }
    } else if (sl.state === 'drowsy_volley_windup') {
      if (sl.stateTimer <= 0) {
        const count = 8;
        const base = Math.atan2(dy, dx);
        for (let k = 0; k < count; k++) {
          const ang = base + (Math.PI * 2 * k) / count;
          this.enemyProjectiles.push({
            x: sl.x + Math.cos(ang) * sl.radius * 0.75,
            y: sl.y + Math.sin(ang) * sl.radius * 0.75,
            vx: Math.cos(ang) * 295,
            vy: Math.sin(ang) * 295,
            radius: 16,
            damage: sl.damage,
            life: 2.8,
            color: '#84CC16',
            rimColor: '#FACC15',
          });
        }
        soundEngine.playOrbBlast();
        sl.state = 'recover';
        sl.stateTimer = 1.1;
      }
    } else if (sl.state === 'heavy_charge_windup') {
      const rAng = Math.atan2(dy, dx);
      sl.chargeDirX = Math.cos(rAng);
      sl.chargeDirY = Math.sin(rAng);
      if (sl.stateTimer <= 0) {
        sl.state = 'heavy_charge';
        sl.stateTimer = 0.44;
        soundEngine.playDash();
      }
    } else if (sl.state === 'heavy_charge') {
      sl.vx = sl.chargeDirX * 560;
      sl.vy = sl.chargeDirY * 560;
      sl.x += sl.vx * dt;
      sl.y += sl.vy * dt;
      if (Math.random() < 0.7) {
        this.spawnBurst(sl.x, sl.y, 2, '#A3E635', 120);
      }
      if (sl.stateTimer <= 0) {
        this.shakeMag = Math.max(this.shakeMag, 16);
        soundEngine.playSlam();
        this.shockRings.push({
          x: sl.x,
          y: sl.y,
          radius: 26,
          maxRadius: 175,
          color: '#FACC15',
          life: 0.42,
          maxLife: 0.42,
          lineWidth: 6,
        });
        if (Math.hypot(p.x - sl.x, p.y - sl.y) < 150 + p.stage.radius) {
          this.hurtPlayer(sl.damage, sl.x, sl.y);
        }
        sl.state = 'recover';
        sl.stateTimer = 1.15;
      }
    } else if (sl.state === 'recover') {
      if (sl.stateTimer <= 0) {
        sl.state = 'stalk';
        sl.stateTimer = 1.65;
      }
    }

    sl.x = Math.max(105, Math.min(this.worldWidth - 105, sl.x));
    sl.y = Math.max(105, Math.min(this.worldHeight - 105, sl.y));

    if (dist < p.stage.radius + sl.radius) {
      if (p.dashTimer > 0) {
        this.damageSlumpBoss(45 + p.stage.strength * 0.5);
        p.dashTimer = 0;
        const nx = (p.x - sl.x) / (dist || 1);
        const ny = (p.y - sl.y) / (dist || 1);
        p.vx = nx * 360;
        p.vy = ny * 360;
        p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      } else {
        this.hurtPlayer(sl.damage, sl.x, sl.y);
      }
    }
  }

  private damageSlumpBoss(dmg: number): void {
    const sl = this.slumpBoss;
    if (!sl.awakened || sl.defeated) return;
    sl.hp = Math.max(0, sl.hp - dmg);
    sl.hitFlash = 0.16;
    this.shakeMag = Math.max(this.shakeMag, 9);
    soundEngine.playCrush();
    this.spawnBurst(sl.x, sl.y, 14, '#A3E635', 230);
    this.spawnText(sl.x, sl.y - sl.radius - 14, `-${Math.round(dmg)}`, '#BEF264', 1.2);

    if (Math.random() < 0.45) {
      const mb = this.spawnMudBall(sl.x, sl.y, 'golden', true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 240;
      mb.vy = Math.sin(ang) * 240;
    }

    if (sl.hp <= 0) {
      sl.defeated = true;
      sl.awakened = false;
      this.enemiesCrushed += 1;
      this.addScore(10000);
      this.hitstopTimer = 0.095;
      this.shakeMag = 22;
      soundEngine.playVictory();
      this.spawnBurst(sl.x, sl.y, 65, '#A3E635', 460);
      this.spawnBurst(sl.x, sl.y, 38, '#FACC15', 390);
      this.shockRings.push({
        x: sl.x,
        y: sl.y,
        radius: 34,
        maxRadius: 460,
        color: '#A3E635',
        life: 0.9,
        maxLife: 0.9,
        lineWidth: 10,
      });
      this.spawnText(sl.x, sl.y - 56, 'EASTER EGG BOSS DEFEATED! +10000', '#A3E635', 1.45);

      for (let k = 0; k < 20; k++) {
        const mb = this.spawnMudBall(sl.x, sl.y, 'golden', true);
        const ang = (Math.PI * 2 * k) / 20;
        mb.vx = Math.cos(ang) * (240 + Math.random() * 170);
        mb.vy = Math.sin(ang) * (240 + Math.random() * 170);
      }
      this.grantAchievement('slumbering_ancient');
      this.checkCombatAchievements();
      this.checkSecretTrioAchievement();
      this.emitHud();
    }
  }

  private awakenEvilBoss(chapter: StoryChapter): void {
    const eb = this.evilBoss;
    if (eb.active || eb.defeated) return;
    const hpMult = DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier;
    const maxHp = Math.round(chapter.baseHp * hpMult);
    eb.active = true;
    eb.defeated = false;
    eb.kind = chapter.evilKind;
    eb.name = chapter.evilName;
    eb.subtitle = chapter.evilSubtitle;
    eb.evilStage = chapter.evilStage;
    eb.evilSpriteId = chapter.evilSpriteId;
    eb.hp = maxHp;
    eb.maxHp = maxHp;
    eb.damage = chapter.damage;
    eb.damageReduction = 0;
    eb.accentColor = chapter.accentColor;
    eb.state = 'stalk';
    eb.stateTimer = 1.3;
    eb.beamTick = 0;
    eb.shieldTimer = 0;

    const ang = Math.random() * Math.PI * 2;
    eb.x = Math.max(180, Math.min(this.worldWidth - 180, this.player.x + Math.cos(ang) * 440));
    eb.y = Math.max(180, Math.min(this.worldHeight - 180, this.player.y + Math.sin(ang) * 440));
    eb.aimAngle = Math.atan2(this.player.y - eb.y, this.player.x - eb.x);

    this.shakeMag = 16;
    this.hitstopTimer = 0.05;
    soundEngine.playEvilAppear();

    this.shockRings.push({
      x: eb.x,
      y: eb.y,
      radius: 24,
      maxRadius: 300,
      color: eb.accentColor,
      life: 0.65,
      maxLife: 0.65,
      lineWidth: 7,
    });
    this.spawnBurst(eb.x, eb.y, 38, eb.accentColor, 340);
    this.spawnText(this.player.x, this.player.y - 95, `${eb.name.toUpperCase()} CHALLENGES YOU!`, eb.accentColor, 1.35);

    this.storyDialogue = {
      speaker: `${eb.name} · ${eb.subtitle}`,
      text: chapter.bossLine,
      evilStage: chapter.evilStage,
      evilSpriteId: chapter.evilSpriteId,
      timer: 5.5,
    };
    this.emitHud();
  }

  private updateEvilBoss(dt: number): void {
    const eb = this.evilBoss;
    if (!eb.active || eb.defeated) return;

    eb.hitFlash = Math.max(0, eb.hitFlash - dt);
    eb.stateTimer -= dt;
    if (eb.shieldTimer > 0) {
      eb.shieldTimer = Math.max(0, eb.shieldTimer - dt);
      if (eb.shieldTimer <= 0) {
        eb.damageReduction = 0;
      }
    }

    const p = this.player;
    const dx = p.x - eb.x;
    const dy = p.y - eb.y;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 10) {
      eb.facing = dx >= 0 ? 1 : -1;
    }

    const baseSpeed =
      eb.kind === 'malice_visor' ||
      eb.kind === 'cosmic_eclipse' ||
      eb.kind === 'solar_fallen' ||
      eb.kind === 'omega_abyss'
        ? 212
        : eb.kind === 'crimson_crosshair' || eb.kind === 'volt_railgunner'
        ? 192
        : eb.kind === 'dread_hopper' || eb.kind === 'crimson_leviathan' || eb.kind === 'gilded_tyrant'
        ? 188
        : eb.kind === 'inferno_gunner' || eb.kind === 'frost_tyrant' || eb.kind === 'plague_core'
        ? 174
        : eb.kind === 'blight_lamp' || eb.kind === 'obsidian_dread'
        ? 162
        : eb.kind === 'rot_chef'
        ? 155
        : 135;

    if (eb.state === 'stalk') {
      const ang = Math.atan2(dy, dx);
      eb.aimAngle = ang;
      eb.vx = Math.cos(ang) * baseSpeed;
      eb.vy = Math.sin(ang) * baseSpeed;
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;

      if (eb.stateTimer <= 0) {
        const roll = Math.random();
        if (eb.kind === 'blight_lamp' && roll < 0.55) {
          eb.state = 'beam';
          eb.stateTimer = 2.1;
          eb.beamTick = 0;
          eb.aimAngle = Math.atan2(dy, dx) - 0.55;
        } else if (
          (eb.kind === 'malice_visor' ||
            eb.kind === 'cosmic_eclipse' ||
            eb.kind === 'solar_fallen' ||
            eb.kind === 'omega_abyss') &&
          roll < 0.45
        ) {
          eb.state = 'orb_charge';
          eb.stateTimer = 1.9;
          soundEngine.playChargeStart();
        } else if (
          (eb.kind === 'abyss_cobalt' ||
            eb.kind === 'obsidian_dread' ||
            eb.kind === 'omega_abyss') &&
          roll < 0.42 &&
          eb.shieldTimer <= 0
        ) {
          eb.shieldTimer = 4.0;
          eb.damageReduction = eb.kind === 'obsidian_dread' ? 0.35 : eb.kind === 'omega_abyss' ? 0.38 : 0.42;
          this.spawnText(
            eb.x,
            eb.y - eb.radius - 20,
            eb.kind === 'obsidian_dread'
              ? 'OBSIDIAN ARMOR!'
              : eb.kind === 'omega_abyss'
              ? 'OMEGA AEGIS!'
              : 'VOID SHIELD!',
            eb.accentColor,
            1.1
          );
          eb.state = 'windup';
          eb.stateTimer = 0.65;
          eb.aimAngle = Math.atan2(dy, dx);
        } else {
          eb.state = 'windup';
          eb.stateTimer =
            eb.kind === 'malice_visor' ||
            eb.kind === 'cosmic_eclipse' ||
            eb.kind === 'inferno_gunner' ||
            eb.kind === 'solar_fallen' ||
            eb.kind === 'omega_abyss'
              ? 0.52
              : eb.kind === 'crimson_crosshair' || eb.kind === 'volt_railgunner'
              ? 0.65
              : 0.72;
          eb.aimAngle = Math.atan2(dy, dx);
        }
      }
    } else if (eb.state === 'beam') {
      // Blight Lamp sweeping crimson searchlight cone
      const desired = Math.atan2(dy, dx);
      let diff = desired - eb.aimAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      eb.aimAngle += Math.max(-1.35 * dt, Math.min(1.35 * dt, diff));

      eb.beamTick -= dt;
      const beamLen = 330;
      const halfCone = 0.42;
      if (dist <= beamLen + p.stage.radius && this.normalizeAngleDiff(Math.atan2(dy, dx), eb.aimAngle) <= halfCone) {
        if (eb.beamTick <= 0) {
          eb.beamTick = 0.48;
          this.hurtPlayer(Math.round(eb.damage * 0.65), eb.x, eb.y);
        }
      }

      if (eb.stateTimer <= 0) {
        eb.state = 'recover';
        eb.stateTimer = 0.9;
      }
    } else if (eb.state === 'orb_charge') {
      eb.aimAngle = Math.atan2(dy, dx);
      if (Math.random() < 0.45) {
        const ox = eb.x + Math.cos(eb.aimAngle) * (eb.radius + 18);
        const oy = eb.y + Math.sin(eb.aimAngle) * (eb.radius + 18);
        this.spawnBurst(ox, oy, 2, eb.accentColor, 95);
      }
      if (eb.stateTimer <= 0) {
        const fan =
          eb.kind === 'cosmic_eclipse' || eb.kind === 'solar_fallen' || eb.kind === 'omega_abyss'
            ? 2
            : 1;
        for (let k = -fan; k <= fan; k++) {
          const ang = eb.aimAngle + k * 0.22;
          this.enemyProjectiles.push({
            x: eb.x + Math.cos(ang) * eb.radius * 0.75,
            y: eb.y + Math.sin(ang) * eb.radius * 0.75,
            vx: Math.cos(ang) * 430,
            vy: Math.sin(ang) * 430,
            radius: 18,
            damage: eb.damage,
            life: 2.5,
            color:
              eb.kind === 'solar_fallen'
                ? '#FB923C'
                : eb.kind === 'omega_abyss'
                ? '#C084FC'
                : eb.kind === 'cosmic_eclipse'
                ? '#E879F9'
                : '#A855F7',
            rimColor: eb.kind === 'cosmic_eclipse' || eb.kind === 'solar_fallen' ? '#FACC15' : '#EF4444',
          });
        }
        soundEngine.playOrbBlast();
        eb.state = 'recover';
        eb.stateTimer = 1.0;
      }
    } else if (eb.state === 'windup') {
      eb.aimAngle = Math.atan2(dy, dx);
      if (eb.stateTimer <= 0) {
        if (Math.random() < 0.45 && dist < 440) {
          eb.state = 'dash';
          eb.stateTimer = 0.36;
          soundEngine.playDash();
        } else {
          if (eb.kind === 'dread_hopper') {
            for (let k = -1; k <= 1; k++) {
              const ang = eb.aimAngle + k * 0.22;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 320,
                vy: Math.sin(ang) * 320,
                radius: 12,
                damage: eb.damage,
                life: 2.3,
                color: '#DC2626',
                rimColor: '#450A0A',
              });
            }
            soundEngine.playShoot();
          } else if (eb.kind === 'blight_lamp') {
            for (let k = -2; k <= 2; k++) {
              const ang = eb.aimAngle + k * 0.19;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 340,
                vy: Math.sin(ang) * 340,
                radius: 11,
                damage: eb.damage,
                life: 2.4,
                color: '#F97316',
                rimColor: '#FEF08A',
              });
            }
            soundEngine.playZap();
          } else if (eb.kind === 'abyss_cobalt') {
            for (let k = 0; k < 8; k++) {
              const ang = eb.aimAngle + (Math.PI * 2 * k) / 8;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 290,
                vy: Math.sin(ang) * 290,
                radius: 13,
                damage: eb.damage,
                life: 2.5,
                color: '#6366F1',
                rimColor: '#E0E7FF',
              });
            }
            soundEngine.playSlam();
          } else if (eb.kind === 'rot_chef') {
            for (let k = -2; k <= 2; k++) {
              const ang = eb.aimAngle + k * 0.2;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 355,
                vy: Math.sin(ang) * 355,
                radius: 13,
                damage: eb.damage,
                life: 2.4,
                color: '#84CC16',
                rimColor: '#1A2E05',
              });
            }
            soundEngine.playEggThrow();
          } else if (eb.kind === 'inferno_gunner') {
            for (let k = -3; k <= 3; k++) {
              const ang = eb.aimAngle + k * 0.14;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * (410 + Math.abs(k) * 14),
                vy: Math.sin(ang) * (410 + Math.abs(k) * 14),
                radius: 11,
                damage: eb.damage,
                life: 2.4,
                color: '#F59E0B',
                rimColor: '#EF4444',
              });
            }
            soundEngine.playGatlingShot(12);
          } else if (eb.kind === 'obsidian_dread') {
            for (let k = 0; k < 12; k++) {
              const ang = eb.aimAngle + (Math.PI * 2 * k) / 12;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 330,
                vy: Math.sin(ang) * 330,
                radius: 14,
                damage: eb.damage,
                life: 2.6,
                color: '#94A3B8',
                rimColor: '#F8FAFC',
              });
            }
            soundEngine.playSlam();
          } else if (eb.kind === 'crimson_crosshair' || eb.kind === 'volt_railgunner') {
            const fan = eb.kind === 'volt_railgunner' ? 2 : 1;
            for (let k = -fan; k <= fan; k++) {
              const ang = eb.aimAngle + k * 0.12;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * (eb.kind === 'volt_railgunner' ? 600 : 540),
                vy: Math.sin(ang) * (eb.kind === 'volt_railgunner' ? 600 : 540),
                radius: 12,
                damage: eb.damage,
                life: 2.2,
                color: eb.kind === 'volt_railgunner' ? '#38BDF8' : '#F43F5E',
                rimColor: '#F8FAFC',
              });
            }
            soundEngine.playSniperShot(
              eb.kind === 'volt_railgunner' ? 7 : 6,
              eb.kind === 'volt_railgunner'
            );
          } else if (eb.kind === 'frost_tyrant' || eb.kind === 'plague_core') {
            const count = 10;
            for (let k = 0; k < count; k++) {
              const ang = eb.aimAngle + (Math.PI * 2 * k) / count;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 335,
                vy: Math.sin(ang) * 335,
                radius: 13,
                damage: eb.damage,
                life: 2.6,
                color: eb.kind === 'frost_tyrant' ? '#22D3EE' : '#84CC16',
                rimColor: eb.kind === 'frost_tyrant' ? '#E0F2FE' : '#14532D',
              });
            }
            soundEngine.playOrbBlast();
          } else if (eb.kind === 'crimson_leviathan' || eb.kind === 'gilded_tyrant') {
            for (let k = -3; k <= 3; k++) {
              const ang = eb.aimAngle + k * 0.16;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 405,
                vy: Math.sin(ang) * 405,
                radius: 13,
                damage: eb.damage,
                life: 2.4,
                color: eb.kind === 'gilded_tyrant' ? '#FACC15' : '#EF4444',
                rimColor: eb.kind === 'gilded_tyrant' ? '#78350F' : '#FCA5A5',
              });
            }
            soundEngine.playSlam();
          } else {
            const count =
              eb.kind === 'omega_abyss'
                ? 16
                : eb.kind === 'solar_fallen'
                ? 14
                : eb.kind === 'cosmic_eclipse'
                ? 12
                : 10;
            for (let k = 0; k < count; k++) {
              const ang = eb.aimAngle + (Math.PI * 2 * k) / count;
              this.enemyProjectiles.push({
                x: eb.x + Math.cos(ang) * eb.radius * 0.7,
                y: eb.y + Math.sin(ang) * eb.radius * 0.7,
                vx: Math.cos(ang) * 375,
                vy: Math.sin(ang) * 375,
                radius: 13,
                damage: eb.damage,
                life: 2.7,
                color:
                  eb.kind === 'solar_fallen'
                    ? '#FB923C'
                    : eb.kind === 'omega_abyss'
                    ? '#C084FC'
                    : eb.kind === 'cosmic_eclipse'
                    ? '#E879F9'
                    : '#C084FC',
                rimColor:
                  eb.kind === 'cosmic_eclipse' || eb.kind === 'solar_fallen' ? '#FACC15' : '#EF4444',
              });
            }
            soundEngine.playZap();
          }
          eb.state = 'recover';
          eb.stateTimer = 0.95;
        }
      }
    } else if (eb.state === 'dash') {
      const dashSpd =
        eb.kind === 'malice_visor' ||
        eb.kind === 'cosmic_eclipse' ||
        eb.kind === 'solar_fallen' ||
        eb.kind === 'omega_abyss'
          ? 680
          : 560;
      eb.vx = Math.cos(eb.aimAngle) * dashSpd;
      eb.vy = Math.sin(eb.aimAngle) * dashSpd;
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      if (Math.random() < 0.7) {
        this.spawnBurst(eb.x, eb.y, 2, eb.accentColor, 120);
      }
      if (eb.stateTimer <= 0) {
        this.shockRings.push({
          x: eb.x,
          y: eb.y,
          radius: 18,
          maxRadius: 150,
          color: eb.accentColor,
          life: 0.36,
          maxLife: 0.36,
          lineWidth: 5,
        });
        soundEngine.playSlam();
        if (Math.hypot(p.x - eb.x, p.y - eb.y) < 130 + p.stage.radius) {
          this.hurtPlayer(eb.damage, eb.x, eb.y);
        }
        eb.state = 'recover';
        eb.stateTimer = 0.9;
      }
    } else if (eb.state === 'recover') {
      if (eb.stateTimer <= 0) {
        eb.state = 'stalk';
        eb.stateTimer = 1.25;
      }
    }

    eb.x = Math.max(90, Math.min(this.worldWidth - 90, eb.x));
    eb.y = Math.max(90, Math.min(this.worldHeight - 90, eb.y));

    if (dist < p.stage.radius + eb.radius) {
      if (p.dashTimer > 0) {
        this.damageEvilBoss(36 + p.stage.strength * 0.45);
        p.dashTimer = 0;
        const nx = (p.x - eb.x) / (dist || 1);
        const ny = (p.y - eb.y) / (dist || 1);
        p.vx = nx * 350;
        p.vy = ny * 350;
        p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      } else {
        this.hurtPlayer(eb.damage, eb.x, eb.y);
      }
    }
  }

  private damageEvilBoss(rawDamage: number): void {
    const eb = this.evilBoss;
    if (!eb.active || eb.defeated) return;
    const dmg = Math.max(1, Math.round(rawDamage * (1 - eb.damageReduction)));
    eb.hp = Math.max(0, eb.hp - dmg);
    eb.hitFlash = 0.16;
    this.shakeMag = Math.max(this.shakeMag, 8);
    soundEngine.playCrush();
    this.spawnBurst(eb.x, eb.y, 12, eb.accentColor, 220);
    this.spawnText(
      eb.x,
      eb.y - eb.radius - 14,
      eb.damageReduction > 0 ? `-${dmg} SHIELD` : `-${dmg}`,
      eb.accentColor,
      1.15
    );

    if (Math.random() < 0.42) {
      const mb = this.spawnMudBall(eb.x, eb.y, 'golden', true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 220;
      mb.vy = Math.sin(ang) * 220;
    }

    if (eb.hp <= 0) {
      eb.defeated = true;
      eb.active = false;
      this.enemiesCrushed += 1;
      const chapter = STORY_CHAPTERS[this.storyChapterIndex] ?? STORY_CHAPTERS[0];
      this.addScore(1500 + chapter.chapter * 750);
      this.hitstopTimer = 0.08;
      this.shakeMag = 18;
      soundEngine.playVictory();
      this.spawnBurst(eb.x, eb.y, 48, eb.accentColor, 420);
      this.shockRings.push({
        x: eb.x,
        y: eb.y,
        radius: 26,
        maxRadius: 360,
        color: eb.accentColor,
        life: 0.75,
        maxLife: 0.75,
        lineWidth: 8,
      });

      if (this.mode === 'sandbox') {
        this.spawnText(eb.x, eb.y - 36, `${eb.name.toUpperCase()} DEFEATED!`, eb.accentColor, 1.3);
        this.emitHud();
        return;
      }

      this.completedChapters = saveCompletedChapter(chapter.chapter);
      if (chapter.chapter >= 8) {
        this.grantAchievement('story_halfway');
      }
      if (this.completedChapters.length >= STORY_CHAPTERS.length) {
        this.grantAchievement('story_slayer');
      }
      if (chapter.chapter >= STORY_CHAPTERS.length) {
        this.checkVictoryAchievements();
      } else if (this.difficulty === 'extreme') {
        this.grantAchievement('relentless');
      }
      this.checkCombatAchievements();

      this.status = chapter.chapter >= STORY_CHAPTERS.length ? 'VICTORY' : 'CHAPTER_CLEAR';
      this.emitHud();
    }
  }

  private updateMudMounds(dt: number): void {
    const p = this.player;
    for (const m of this.mudMounds) {
      if (m.respawnTimer > 0) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.hp = m.maxHp;
          const spot = this.pickSpreadOutMudSpot();
          m.x = spot.x;
          m.y = spot.y;
        }
        continue;
      }
      m.hitFlash = Math.max(0, m.hitFlash - dt);

      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < p.stage.radius + m.radius) {
        if (p.dashTimer > 0 || p.stage.stage >= 7) {
          this.damageMound(m, 2);
        } else {
          const nx = (p.x - m.x) / (d || 1);
          const ny = (p.y - m.y) / (d || 1);
          p.x = m.x + nx * (p.stage.radius + m.radius + 1);
          p.y = m.y + ny * (p.stage.radius + m.radius + 1);
        }
      }
    }
  }

  private damageMound(m: MudMound, amount: number): void {
    m.hp -= amount;
    m.hitFlash = 0.14;
    if (m.hp <= 0) {
      m.respawnTimer = 14;
      soundEngine.playCrush();
      this.spawnBurst(m.x, m.y, 16, '#6B4F35', 220);
      const count = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const tier: MudTier = i === 0 && Math.random() < 0.38 ? 'golden' : i % 2 === 0 ? 'rich' : 'small';
        const mb = this.spawnMudBall(m.x, m.y, tier, true);
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        mb.vx = Math.cos(ang) * (180 + Math.random() * 140);
        mb.vy = Math.sin(ang) * (180 + Math.random() * 140);
      }
    }
  }

  private updateGeysers(dt: number): void {
    const p = this.player;
    for (const g of this.geysers) {
      g.timer -= dt;
      if (g.phase === 'idle' && g.timer <= 0) {
        g.phase = 'warning';
        g.timer = 1.25;
        g.eruptedHit = false;
      } else if (g.phase === 'warning' && g.timer <= 0) {
        g.phase = 'erupt';
        g.timer = 0.55;
        this.spawnBurst(g.x, g.y, 18, '#A16207', 260);
        this.shockRings.push({
          x: g.x,
          y: g.y,
          radius: 12,
          maxRadius: g.radius * 1.15,
          color: '#F59E0B',
          life: 0.35,
          maxLife: 0.35,
          lineWidth: 4,
        });
        for (let k = 0; k < 2; k++) {
          const ang = Math.random() * Math.PI * 2;
          const mb = this.spawnMudBall(g.x, g.y, Math.random() < 0.4 ? 'rich' : 'small', true);
          mb.vx = Math.cos(ang) * 210;
          mb.vy = Math.sin(ang) * 210;
        }
      } else if (g.phase === 'erupt') {
        if (!g.eruptedHit) {
          const d = Math.hypot(p.x - g.x, p.y - g.y);
          if (d < g.radius + p.stage.radius * 0.5) {
            g.eruptedHit = true;
            this.hurtPlayer(16, g.x, g.y);
          }
        }
        if (g.timer <= 0) {
          g.phase = 'idle';
          g.timer = 5 + Math.random() * 6;
        }
      }
    }
  }

  private applyDamageToEnemy(
    e: Enemy,
    rawDamage: number,
    color = '#FFFFFF',
    isCrit = false,
    armorBypass = 0
  ): void {
    const effectiveDR = e.damageReduction * (1 - Math.max(0, Math.min(1, armorBypass)));
    const actual = Math.max(1, Math.round(rawDamage * (1 - effectiveDR)));
    e.hp -= actual;
    e.hitFlash = 0.16;
    const label = isCrit
      ? `CRIT -${actual}!`
      : effectiveDR > 0.05
      ? `-${actual} ARMOR`
      : `-${actual}`;
    this.spawnText(
      e.x,
      e.y - e.radius - 10,
      label,
      isCrit ? '#FACC15' : effectiveDR > 0.05 ? '#C084FC' : color,
      isCrit ? 1.15 : 0.92
    );
    if (e.hp <= 0) {
      this.crushEnemy(e);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.squash += (1 - e.squash) * (1 - Math.exp(-10 * dt));

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > 8) {
        e.facing = dx >= 0 ? 1 : -1;
      }

      e.stateTimer -= dt;

      const vSpeedMult =
        e.variant === 'swift'
          ? 1.36
          : e.variant === 'armored'
          ? 0.86
          : e.variant === 'alpha'
          ? 1.15
          : e.variant === 'relentless'
          ? 1.08
          : e.variant === 'giant'
          ? 0.58
          : 1;
      const vWindupMult =
        e.variant === 'swift'
          ? 0.78
          : e.variant === 'alpha'
          ? 0.88
          : e.variant === 'relentless'
          ? 0.84
          : e.variant === 'giant'
          ? 1.22
          : 1;

      const arch = getEnemyArchetype(e.kind, e.tier);

      if (e.ranged) {
        // Ranged enemy AI: Psionic, Turret, Cryo, Gatling & Sniper
        const desiredMin =
          arch.role === 'gatling'
            ? 270
            : arch.role === 'sniper'
            ? 350
            : arch.role === 'toilet'
            ? 270
            : 250;
        const desiredMax =
          arch.role === 'gatling'
            ? 470
            : arch.role === 'sniper'
            ? 580
            : arch.role === 'toilet'
            ? 420
            : 395;

        if (e.state === 'roam') {
          if (dist < 640) {
            const ang = Math.atan2(dy, dx);
            const moveDir = dist < desiredMin ? -1 : dist > desiredMax ? 1 : 0;
            const moveSpd =
              (arch.role === 'toilet'
                ? 45
                : arch.role === 'gatling'
                ? 92
                : arch.role === 'sniper'
                ? 96
                : arch.role === 'cryo'
                ? 115
                : 105) *
              arch.speedMult *
              vSpeedMult;
            e.vx += (Math.cos(ang) * moveSpd * moveDir - e.vx) * 5 * dt;
            e.vy += (Math.sin(ang) * moveSpd * moveDir - e.vy) * 5 * dt;

            if (e.stateTimer <= 0 && dist < 590) {
              e.state = 'windup';
              e.stateTimer =
                (arch.role === 'gatling'
                  ? 0.45
                  : arch.role === 'sniper'
                  ? 0.8
                  : arch.role === 'toilet'
                  ? 0.78
                  : 0.62) * vWindupMult;
              e.targetAngle = ang;
              e.squash = 0.76;
            }
          } else {
            if (e.stateTimer <= 0) {
              e.targetAngle += (Math.random() - 0.5) * 2;
              e.stateTimer = 1.5 + Math.random();
            }
            e.vx += (Math.cos(e.targetAngle) * 45 * vSpeedMult - e.vx) * 3 * dt;
            e.vy += (Math.sin(e.targetAngle) * 45 * vSpeedMult - e.vy) * 3 * dt;
          }
        } else if (e.state === 'windup') {
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          e.targetAngle = Math.atan2(dy, dx);
          if (e.stateTimer <= 0) {
            if (arch.role === 'gatling') {
              // Super-fast gatling stream burst
              e.state = 'lunge';
              e.burstLeft = e.variant === 'alpha' ? 13 : e.variant === 'swift' ? 7 : 9;
              e.burstCooldown = 0;
              e.stateTimer = e.variant === 'alpha' ? 1.55 : 1.25;
            } else {
              const projSpeedMult =
                e.variant === 'swift'
                  ? 1.2
                  : e.variant === 'alpha'
                  ? 1.12
                  : e.variant === 'giant'
                  ? 0.92
                  : 1;
              const extraDmg = e.variant === 'alpha' ? 5 : e.variant === 'armored' ? 3 : 0;
              const giantDmgMult = e.variant === 'giant' ? 2.5 : 1;
              const giantRadAdd = e.variant === 'giant' ? 4 : 0;
              if (arch.role === 'sniper') {
                this.enemyProjectiles.push({
                  x: e.x + Math.cos(e.targetAngle) * e.radius * 0.7,
                  y: e.y + Math.sin(e.targetAngle) * e.radius * 0.7,
                  vx: Math.cos(e.targetAngle) * 540 * projSpeedMult,
                  vy: Math.sin(e.targetAngle) * 540 * projSpeedMult,
                  radius: (e.variant === 'armored' ? 11 : 9) + giantRadAdd,
                  damage: Math.round((20 + e.tier * 2.4 + extraDmg) * giantDmgMult),
                  life: 2.3,
                  color: arch.projColor,
                  rimColor: arch.rimColor,
                });
                soundEngine.playShoot();
              } else if (arch.role === 'toilet') {
                const fanHalf = e.variant === 'alpha' ? 2 : 1;
                for (let k = -fanHalf; k <= fanHalf; k++) {
                  const ang = e.targetAngle + k * 0.26;
                  this.enemyProjectiles.push({
                    x: e.x + Math.cos(ang) * e.radius * 0.6,
                    y: e.y + Math.sin(ang) * e.radius * 0.6,
                    vx: Math.cos(ang) * 255 * projSpeedMult,
                    vy: Math.sin(ang) * 255 * projSpeedMult,
                    radius: (e.variant === 'armored' ? 12 : 10) + giantRadAdd,
                    damage: Math.round((14 + e.tier * 2 + extraDmg) * giantDmgMult),
                    life: 2.2,
                    color: arch.projColor,
                    rimColor: arch.rimColor,
                  });
                }
              } else if (arch.role === 'cryo') {
                const count = e.variant === 'alpha' ? 3 : 2;
                for (let k = 0; k < count; k++) {
                  const ang = e.targetAngle + (k - (count - 1) / 2) * 0.17;
                  this.enemyProjectiles.push({
                    x: e.x + Math.cos(ang) * e.radius * 0.6,
                    y: e.y + Math.sin(ang) * e.radius * 0.6,
                    vx: Math.cos(ang) * 315 * projSpeedMult,
                    vy: Math.sin(ang) * 315 * projSpeedMult,
                    radius: (e.variant === 'armored' ? 12 : 10) + giantRadAdd,
                    damage: Math.round((14 + e.tier * 2 + extraDmg) * giantDmgMult),
                    life: 2.35,
                    color: arch.projColor,
                    rimColor: arch.rimColor,
                    chills: true,
                  });
                }
              } else {
                const count = e.variant === 'alpha' ? (e.tier >= 4 ? 3 : 2) : e.tier >= 5 ? 2 : 1;
                for (let k = 0; k < count; k++) {
                  const ang = e.targetAngle + (k - (count - 1) / 2) * 0.16;
                  this.enemyProjectiles.push({
                    x: e.x + Math.cos(ang) * e.radius * 0.6,
                    y: e.y + Math.sin(ang) * e.radius * 0.6,
                    vx: Math.cos(ang) * 320 * projSpeedMult,
                    vy: Math.sin(ang) * 320 * projSpeedMult,
                    radius: (e.variant === 'armored' ? 13 : 11) + giantRadAdd,
                    damage: Math.round((16 + e.tier * 2 + extraDmg) * giantDmgMult),
                    life: 2.3,
                    color: arch.projColor,
                    rimColor: arch.rimColor,
                  });
                }
              }
              e.squash = 1.24;
              e.state = 'recover';
              e.stateTimer =
                (arch.role === 'toilet' ? 1.55 : arch.role === 'sniper' ? 1.65 : 1.35) *
                (e.variant === 'swift' ? 0.85 : 1);
            }
          }
        } else if (e.state === 'lunge') {
          e.vx *= Math.exp(-8 * dt);
          e.vy *= Math.exp(-8 * dt);
          const aim = Math.atan2(dy, dx);
          e.targetAngle = aim;
          e.burstCooldown -= dt;
          if (e.burstLeft > 0 && e.burstCooldown <= 0) {
            const ang = aim + (Math.random() - 0.5) * 0.14;
            const muzzleX = e.x + Math.cos(ang) * e.radius * 0.75;
            const muzzleY = e.y + Math.sin(ang) * e.radius * 0.75;
            this.enemyProjectiles.push({
              x: muzzleX,
              y: muzzleY,
              vx: Math.cos(ang) * (e.variant === 'swift' ? 530 : 475),
              vy: Math.sin(ang) * (e.variant === 'swift' ? 530 : 475),
              radius: e.variant === 'armored' ? 9 : e.variant === 'giant' ? 11 : 7,
              damage: Math.round(
                (7 + Math.floor(e.tier * 0.7) + (e.variant === 'alpha' ? 2 : 0)) *
                  (e.variant === 'giant' ? 2.3 : 1)
              ),
              life: 2.0,
              color:
                e.variant === 'alpha'
                  ? '#F87171'
                  : e.variant === 'giant'
                  ? '#84CC16'
                  : arch.projColor,
              rimColor: '#1C1917',
            });
            this.spawnBurst(muzzleX, muzzleY, 2, '#FEF08A', 110);
            if (e.burstLeft % 3 === 1) {
              soundEngine.playShoot();
            }
            e.squash = 1.1;
            e.burstLeft -= 1;
            e.burstCooldown = e.variant === 'swift' ? 0.068 : 0.085;
          }
          if (e.burstLeft <= 0 || e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 1.3;
          }
        } else if (e.state === 'recover') {
          e.vx *= Math.exp(-8 * dt);
          e.vy *= Math.exp(-8 * dt);
          if (e.stateTimer <= 0) {
            e.state = 'roam';
            e.stateTimer = 0.75 + Math.random() * 0.65;
          }
        }
      } else {
        // Melee & Tank AI: gnat, slime, feral bruisers, and armored juggernauts
        if (e.state === 'roam') {
          if (dist < 460) {
            e.targetAngle = Math.atan2(dy, dx);
            const chaseSpeed =
              (e.kind === 'gnat'
                ? 118
                : arch.role === 'tank'
                ? (78 + e.tier * 4) * arch.speedMult
                : (118 + e.tier * 8) * arch.speedMult) * vSpeedMult;
            const flee =
              p.stage.stage > e.tier &&
              dist < 195 &&
              arch.role !== 'tank' &&
              arch.speedMult < 1.15 &&
              e.variant !== 'alpha' &&
              e.variant !== 'relentless' &&
              e.variant !== 'giant'
                ? -1
                : 1;
            e.vx += (Math.cos(e.targetAngle) * chaseSpeed * flee - e.vx) * 4.5 * dt;
            e.vy += (Math.sin(e.targetAngle) * chaseSpeed * flee - e.vy) * 4.5 * dt;

            if (flee === 1 && dist < 245 && e.stateTimer <= 0) {
              e.state = 'windup';
              e.stateTimer =
                (e.kind === 'gnat'
                  ? 0.44
                  : arch.role === 'tank'
                  ? 0.72
                  : arch.speedMult > 1.1
                  ? 0.39
                  : 0.54) * vWindupMult;
              e.targetAngle = Math.atan2(dy, dx);
              e.squash = 0.72;
            }
          } else {
            if (e.stateTimer <= 0) {
              e.targetAngle += (Math.random() - 0.5) * 2.2;
              e.stateTimer = 1.4 + Math.random() * 1.5;
            }
            e.vx += (Math.cos(e.targetAngle) * 65 * vSpeedMult - e.vx) * 3 * dt;
            e.vy += (Math.sin(e.targetAngle) * 65 * vSpeedMult - e.vy) * 3 * dt;
          }
        } else if (e.state === 'windup') {
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          if (e.stateTimer <= 0) {
            e.state = 'lunge';
            e.stateTimer = 0.35;
            const lungeSpeed =
              (e.kind === 'gnat'
                ? 420
                : arch.role === 'tank'
                ? 300 + e.tier * 8
                : (360 + e.tier * 14) * arch.speedMult) * vSpeedMult;
            e.vx = Math.cos(e.targetAngle) * lungeSpeed;
            e.vy = Math.sin(e.targetAngle) * lungeSpeed;
            e.squash = 1.28;
          }
        } else if (e.state === 'lunge') {
          if (e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 0.75;
          }
        } else if (e.state === 'recover') {
          e.vx *= Math.exp(-7 * dt);
          e.vy *= Math.exp(-7 * dt);
          if (e.stateTimer <= 0) {
            e.state = 'roam';
            e.stateTimer = 0.9;
          }
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.x = Math.max(60, Math.min(this.worldWidth - 60, e.x));
      e.y = Math.max(60, Math.min(this.worldHeight - 60, e.y));

      if (e.kind === 'slime' && e.state === 'roam') {
        for (let m = this.mudBalls.length - 1; m >= 0; m--) {
          const mb = this.mudBalls[m];
          if (mb.tier === 'small' && Math.hypot(mb.x - e.x, mb.y - e.y) < e.radius + mb.radius) {
            this.mudBalls.splice(m, 1);
            e.squash = 1.2;
            break;
          }
        }
      }

      if (dist < p.stage.radius + e.radius - 4) {
        const contactBonus =
          e.variant === 'alpha' ? 6 : e.variant === 'armored' ? 4 : e.variant === 'relentless' ? 5 : 0;
        const giantDmgMult = e.variant === 'giant' ? 2.6 : 1;
        if (arch.role === 'tank') {
          if (p.dashTimer > 0) {
            p.dashTimer = 0;
            const nx = (p.x - e.x) / (dist || 1);
            const ny = (p.y - e.y) / (dist || 1);
            p.vx = nx * 290;
            p.vy = ny * 290;
            p.invulnTimer = Math.max(p.invulnTimer, 0.32);
            soundEngine.playCrush();
            this.applyDamageToEnemy(e, 48 + p.stage.strength * 0.45, arch.burstColor);
          } else {
            this.hurtPlayer(Math.round((16 + e.tier * 2.5 + contactBonus) * giantDmgMult), e.x, e.y);
            if (e.variant !== 'relentless') {
              const nx = dist > 0.1 ? -dx / dist : 1;
              const ny = dist > 0.1 ? -dy / dist : 0;
              e.vx = nx * 160;
              e.vy = ny * 160;
              e.state = 'recover';
              e.stateTimer = 0.6;
            }
          }
          continue;
        }

        const canCrush =
          p.dashTimer > 0 ||
          (e.variant !== 'giant' && p.stage.stage > e.tier) ||
          (e.kind === 'gnat' && e.variant !== 'giant' && p.stage.stage >= 2);

        if (canCrush) {
          if ((e.variant === 'giant' && e.hp > 65) || (e.hp > 55 && p.stage.stage <= e.tier)) {
            p.dashTimer = 0;
            const nx = (p.x - e.x) / (dist || 1);
            const ny = (p.y - e.y) / (dist || 1);
            p.vx = nx * 260;
            p.vy = ny * 260;
            p.invulnTimer = Math.max(p.invulnTimer, 0.3);
            soundEngine.playCrush();
            this.applyDamageToEnemy(
              e,
              45 + p.stage.strength * 0.4,
              e.variant === 'giant' ? '#84CC16' : '#FDE047'
            );
          } else {
            this.crushEnemy(e);
          }
        } else {
          this.hurtPlayer(Math.round((12 + e.tier * 2.5 + contactBonus) * giantDmgMult), e.x, e.y);
          if (e.variant !== 'relentless') {
            const nx = dist > 0.1 ? -dx / dist : 1;
            const ny = dist > 0.1 ? -dy / dist : 0;
            e.vx = nx * 240;
            e.vy = ny * 240;
            e.state = 'recover';
            e.stateTimer = 0.7;
          }
        }
      }
    }
  }

  private crushEnemy(e: Enemy): void {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const arch = getEnemyArchetype(e.kind, e.tier);
    this.enemiesCrushed += 1;
    const baseBonus =
      arch.role === 'tank'
        ? 320
        : arch.role === 'gatling'
        ? 220
        : arch.role === 'sniper'
        ? 190
        : arch.role === 'cryo' || arch.speedMult > 1.1
        ? 145
        : 55;
    const variantScoreMult =
      e.variant === 'giant'
        ? 2.2
        : e.variant === 'relentless'
        ? 1.65
        : e.variant === 'alpha'
        ? 1.6
        : e.variant === 'armored'
        ? 1.45
        : e.variant === 'swift'
        ? 1.25
        : 1;
    this.addScore(Math.round((baseBonus + e.tier * 28) * variantScoreMult));
    this.hitstopTimer =
      arch.role === 'tank' || e.variant === 'alpha' || e.variant === 'giant' || e.variant === 'relentless'
        ? 0.055
        : 0.035;
    this.shakeMag = Math.max(this.shakeMag, arch.role === 'tank' || e.variant === 'giant' ? 12 : 7);
    soundEngine.playCrush();

    this.spawnBurst(e.x, e.y, arch.role === 'tank' || e.variant === 'giant' ? 26 : 16, arch.burstColor, 240);
    const crushLabel =
      arch.role === 'tank'
        ? 'JUGGERNAUT CRUSHED!'
        : e.variant === 'giant'
        ? 'GIANT SLAIN!'
        : e.variant === 'relentless'
        ? 'RELENTLESS CRUSH!'
        : e.variant === 'alpha'
        ? 'ALPHA CRUSH!'
        : e.variant === 'armored'
        ? 'ARMORED CRUSH!'
        : e.variant === 'swift'
        ? 'SWIFT CRUSH!'
        : 'CRUSH!';
    this.spawnText(
      e.x,
      e.y - 16,
      crushLabel,
      e.variant === 'giant'
        ? '#84CC16'
        : e.variant === 'relentless'
        ? '#F97316'
        : e.variant === 'alpha'
        ? '#FACC15'
        : e.variant === 'armored'
        ? '#CBD5E1'
        : e.variant === 'swift'
        ? '#22D3EE'
        : arch.role === 'tank'
        ? '#E9D5FF'
        : '#4ADE80',
      arch.role === 'tank' || e.variant === 'alpha' || e.variant === 'giant' ? 1.2 : 1.05
    );

    const dropCount =
      (e.kind === 'gnat'
        ? 1
        : arch.role === 'tank'
        ? 6
        : arch.role === 'gatling' || arch.role === 'sniper'
        ? 4
        : 2 + Math.floor(e.tier / 2)) +
      (e.variant === 'giant' ? 4 : e.variant === 'armored' || e.variant === 'alpha' || e.variant === 'relentless' ? 2 : 0);
    for (let k = 0; k < dropCount; k++) {
      const tier: MudTier =
        (arch.role === 'tank' && k < 2) ||
        ((e.variant === 'alpha' || e.variant === 'giant' || e.variant === 'relentless') && k === 0)
          ? 'golden'
          : k === 0 &&
            (e.tier >= 3 ||
              e.ranged ||
              arch.speedMult > 1.1 ||
              e.variant === 'armored' ||
              e.variant === 'giant')
          ? 'rich'
          : 'small';
      const mb = this.spawnMudBall(e.x, e.y, tier, true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 185;
      mb.vy = Math.sin(ang) * 185;
    }
    this.checkCombatAchievements();
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b.active || b.defeated) return;

    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.stateTimer -= dt;

    const p = this.player;
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const dist = Math.hypot(dx, dy);

    if (b.state === 'stalk') {
      const ang = Math.atan2(dy, dx);
      b.vx = Math.cos(ang) * 125;
      b.vy = Math.sin(ang) * 125;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.stateTimer <= 0) {
        if (Math.random() < 0.55) {
          b.state = 'leap_windup';
          b.stateTimer = 0.95;
          b.leapStartX = b.x;
          b.leapStartY = b.y;
          b.leapTargetX = Math.max(120, Math.min(this.worldWidth - 120, p.x));
          b.leapTargetY = Math.max(120, Math.min(this.worldHeight - 120, p.y));
        } else {
          b.state = 'barrage_windup';
          b.stateTimer = 0.75;
        }
      }
    } else if (b.state === 'leap_windup') {
      if (b.stateTimer <= 0) {
        b.state = 'leap_air';
        b.stateTimer = 0.45;
      }
    } else if (b.state === 'leap_air') {
      const t = 1 - Math.max(0, b.stateTimer) / 0.45;
      b.x = b.leapStartX + (b.leapTargetX - b.leapStartX) * t;
      b.y = b.leapStartY + (b.leapTargetY - b.leapStartY) * t;
      if (b.stateTimer <= 0) {
        this.shakeMag = 16;
        soundEngine.playSlam();
        this.shockRings.push({
          x: b.x,
          y: b.y,
          radius: 25,
          maxRadius: 195,
          color: '#EF4444',
          life: 0.42,
          maxLife: 0.42,
          lineWidth: 6,
        });
        this.spawnBurst(b.x, b.y, 26, '#78350F', 300);
        if (Math.hypot(p.x - b.x, p.y - b.y) < 160 + p.stage.radius) {
          this.hurtPlayer(30, b.x, b.y);
        }
        b.state = 'recover';
        b.stateTimer = 1.2;
      }
    } else if (b.state === 'barrage_windup') {
      if (b.stateTimer <= 0) {
        const count = 7;
        const baseAng = Math.atan2(dy, dx);
        for (let k = 0; k < count; k++) {
          const ang = baseAng + (k - (count - 1) / 2) * 0.3;
          this.enemyProjectiles.push({
            x: b.x + Math.cos(ang) * b.radius * 0.7,
            y: b.y + Math.sin(ang) * b.radius * 0.7,
            vx: Math.cos(ang) * 300,
            vy: Math.sin(ang) * 300,
            radius: 14,
            damage: 22,
            life: 2.6,
            color: '#991B1B',
            rimColor: '#FEF08A',
          });
        }
        soundEngine.playDash();
        b.state = 'recover';
        b.stateTimer = 1.05;
      }
    } else if (b.state === 'recover') {
      if (b.stateTimer <= 0) {
        b.state = 'stalk';
        b.stateTimer = 1.9;
      }
    }

    if (b.state !== 'leap_air' && dist < p.stage.radius + b.radius) {
      if (p.dashTimer > 0) {
        this.damageBoss(35 + p.stage.strength * 0.45);
        p.dashTimer = 0;
        const nx = (p.x - b.x) / (dist || 1);
        const ny = (p.y - b.y) / (dist || 1);
        p.vx = nx * 360;
        p.vy = ny * 360;
        p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      } else {
        this.hurtPlayer(24, b.x, b.y);
      }
    }
  }

  private damageBoss(dmg: number): void {
    const b = this.boss;
    if (!b.active || b.defeated) return;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 0.16;
    this.hitstopTimer = 0.04;
    this.shakeMag = Math.max(this.shakeMag, 9);
    soundEngine.playCrush();
    this.spawnBurst(b.x, b.y, 14, '#FACC15', 220);
    this.spawnText(b.x, b.y - b.radius - 14, `-${Math.round(dmg)}`, '#FACC15', 1.2);

    if (Math.random() < 0.65) {
      const mb = this.spawnMudBall(b.x, b.y, Math.random() < 0.5 ? 'golden' : 'rich', true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 240;
      mb.vy = Math.sin(ang) * 240;
    }

    if (b.hp <= 0) {
      b.defeated = true;
      b.active = false;
      this.addScore(1800);
      this.enemiesCrushed += 1;
      this.spawnBurst(b.x, b.y, 48, '#FACC15', 420);
      this.shockRings.push({
        x: b.x,
        y: b.y,
        radius: 30,
        maxRadius: 360,
        color: '#FACC15',
        life: 0.7,
        maxLife: 0.7,
        lineWidth: 8,
      });

      if (this.mode === 'sandbox') {
        this.spawnText(b.x, b.y - 40, 'BOG COLOSSUS DEFEATED!', '#FACC15', 1.35);
        this.emitHud();
      } else if (this.player.stage.stage >= getMaxStageForPath(this.evolutionPath, this.characterId)) {
        this.grantAchievement('bog_breaker');
        this.checkVictoryAchievements();
        this.checkCombatAchievements();
        this.status = 'VICTORY';
        soundEngine.playVictory();
        this.emitHud();
      } else {
        for (let k = 0; k < 12; k++) {
          const mb = this.spawnMudBall(b.x, b.y, 'golden', true);
          const ang = (Math.PI * 2 * k) / 12;
          mb.vx = Math.cos(ang) * 240;
          mb.vy = Math.sin(ang) * 240;
        }
        this.spawnText(b.x, b.y - 40, 'COLOSSUS DEFEATED! REACH MAX STAGE!', '#FACC15', 1.3);
      }
    }
  }

  private updateBogGiant(dt: number): void {
    const g = this.bogGiant;
    if (!g.active || g.defeated) return;

    g.hitFlash = Math.max(0, g.hitFlash - dt);
    g.stateTimer -= dt;

    const p = this.player;
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    const dist = Math.hypot(dx, dy);

    if (g.state === 'stalk') {
      const ang = Math.atan2(dy, dx);
      g.vx = Math.cos(ang) * 112;
      g.vy = Math.sin(ang) * 112;
      g.x = Math.max(100, Math.min(this.worldWidth - 100, g.x + g.vx * dt));
      g.y = Math.max(100, Math.min(this.worldHeight - 100, g.y + g.vy * dt));

      if (g.stateTimer <= 0) {
        if (dist < 220 || Math.random() < 0.5) {
          g.state = 'smash_windup';
          g.stateTimer = 0.85;
        } else {
          g.state = 'barrage_windup';
          g.stateTimer = 0.7;
        }
      }
    } else if (g.state === 'smash_windup') {
      if (g.stateTimer <= 0) {
        this.shakeMag = Math.max(this.shakeMag, 12);
        soundEngine.playSlam();
        this.shockRings.push({
          x: g.x,
          y: g.y,
          radius: 20,
          maxRadius: 165,
          color: '#84CC16',
          life: 0.36,
          maxLife: 0.36,
          lineWidth: 5,
        });
        this.spawnBurst(g.x, g.y, 18, '#65A30D', 240);
        if (dist < 155 + p.stage.radius) {
          this.hurtPlayer(22, g.x, g.y);
        }
        g.state = 'recover';
        g.stateTimer = 1.05;
      }
    } else if (g.state === 'barrage_windup') {
      if (g.stateTimer <= 0) {
        const count = 5;
        const baseAng = Math.atan2(dy, dx);
        for (let k = 0; k < count; k++) {
          const ang = baseAng + (k - (count - 1) / 2) * 0.28;
          this.enemyProjectiles.push({
            x: g.x + Math.cos(ang) * g.radius * 0.7,
            y: g.y + Math.sin(ang) * g.radius * 0.7,
            vx: Math.cos(ang) * 280,
            vy: Math.sin(ang) * 280,
            radius: 13,
            damage: 18,
            life: 2.3,
            color: '#65A30D',
            rimColor: '#FEF08A',
          });
        }
        soundEngine.playShoot();
        g.state = 'recover';
        g.stateTimer = 1.0;
      }
    } else if (g.state === 'recover') {
      if (g.stateTimer <= 0) {
        g.state = 'stalk';
        g.stateTimer = 1.8;
      }
    }

    if (dist < p.stage.radius + g.radius) {
      if (p.dashTimer > 0) {
        this.damageBogGiant(35 + p.stage.strength * 0.45);
        p.dashTimer = 0;
        const nx = (p.x - g.x) / (dist || 1);
        const ny = (p.y - g.y) / (dist || 1);
        p.vx = nx * 340;
        p.vy = ny * 340;
        p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      } else {
        this.hurtPlayer(20, g.x, g.y);
      }
    }
  }

  private damageBogGiant(dmg: number): void {
    const g = this.bogGiant;
    if (!g.active || g.defeated) return;
    g.hp = Math.max(0, g.hp - dmg);
    g.hitFlash = 0.14;
    this.hitstopTimer = 0.035;
    this.shakeMag = Math.max(this.shakeMag, 8);
    soundEngine.playCrush();
    this.spawnBurst(g.x, g.y, 12, '#84CC16', 200);
    this.spawnText(g.x, g.y - g.radius - 12, `-${Math.round(dmg)}`, '#BEF264', 1.15);

    if (Math.random() < 0.5) {
      const mb = this.spawnMudBall(g.x, g.y, Math.random() < 0.45 ? 'golden' : 'rich', true);
      const ang = Math.random() * Math.PI * 2;
      mb.vx = Math.cos(ang) * 220;
      mb.vy = Math.sin(ang) * 220;
    }

    if (g.hp <= 0) {
      g.defeated = true;
      g.active = false;
      this.addScore(950);
      this.enemiesCrushed += 1;
      this.spawnBurst(g.x, g.y, 38, '#84CC16', 360);
      this.shockRings.push({
        x: g.x,
        y: g.y,
        radius: 24,
        maxRadius: 280,
        color: '#84CC16',
        life: 0.6,
        maxLife: 0.6,
        lineWidth: 7,
      });
      for (let k = 0; k < 8; k++) {
        const mb = this.spawnMudBall(g.x, g.y, k % 2 === 0 ? 'golden' : 'rich', true);
        const ang = (Math.PI * 2 * k) / 8;
        mb.vx = Math.cos(ang) * 230;
        mb.vy = Math.sin(ang) * 230;
      }
      this.spawnText(g.x, g.y - 36, 'BOG GIANT DEFEATED!', '#BEF264', 1.3);
      this.grantAchievement('bog_killer');
      this.checkCombatAchievements();
      this.emitHud();
    }
  }

  private updateEnemyProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(p.x - pr.x, p.y - pr.y) < p.stage.radius + pr.radius) {
        this.enemyProjectiles.splice(i, 1);
        if (pr.chills && p.invulnTimer <= 0 && p.dashTimer <= 0) {
          p.chillTimer = 1.35;
          this.spawnText(p.x, p.y - p.stage.radius - 28, 'CHILLED!', '#22D3EE', 0.9);
        }
        this.hurtPlayer(pr.damage, pr.x, pr.y);
      }
    }
  }

  private hurtPlayer(damage: number, srcX: number, srcY: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || p.dashTimer > 0) return;
    if (this.mode === 'sandbox' && this.sandboxGodMode) return;

    p.invulnTimer = 0.75;
    p.hitFlash = 0.25;
    this.shakeMag = Math.max(this.shakeMag, 10);
    soundEngine.playHit();

    const dx = p.x - srcX;
    const dy = p.y - srcY;
    const d = Math.hypot(dx, dy) || 1;
    p.vx = (dx / d) * 320;
    p.vy = (dy / d) * 320;

    if (p.shield > 0) {
      p.shield -= 1;
      p.shieldRechargeTimer = 6.5;
      this.spawnText(p.x, p.y - p.stage.radius - 16, 'SHIELD BLOCKED!', '#60A5FA', 1.05);
      this.spawnBurst(p.x, p.y, 14, '#60A5FA', 200);
      this.emitHud();
      return;
    }

    const dr = p.stage.damageReduction ?? 0;
    const finalDmg = Math.max(1, Math.round(damage * (1 - dr)));
    p.hp = Math.max(0, p.hp - finalDmg);
    this.combo = 0;
    this.spawnBurst(p.x, p.y, 12, '#EF4444', 190);
    this.spawnText(
      p.x,
      p.y - p.stage.radius - 14,
      dr > 0 ? `-${finalDmg} ARMOR` : `-${finalDmg}`,
      dr > 0 ? '#CBD5E1' : '#F87171',
      1.05
    );

    if (p.hp <= 0) {
      this.status = 'GAME_OVER';
      soundEngine.playGameOver();
    }
    this.emitHud();
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.mode === 'sandbox') return;
    if (this.score >= 25000) {
      this.grantAchievement('score_legend');
    }
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // Ignore storage errors
      }
    }
  }

  private pickSpreadOutMudSpot(): { x: number; y: number } {
    const margin = 120;
    let bestX = margin + Math.random() * (this.worldWidth - margin * 2);
    let bestY = margin + Math.random() * (this.worldHeight - margin * 2);
    let bestMinDistSq = -1;

    for (let c = 0; c < 12; c++) {
      const cx = margin + Math.random() * (this.worldWidth - margin * 2);
      const cy = margin + Math.random() * (this.worldHeight - margin * 2);
      let nearestSq = Infinity;
      for (const mb of this.mudBalls) {
        const dx = mb.x - cx;
        const dy = mb.y - cy;
        const dSq = dx * dx + dy * dy;
        if (dSq < nearestSq) nearestSq = dSq;
      }
      if (nearestSq > bestMinDistSq) {
        bestMinDistSq = nearestSq;
        bestX = cx;
        bestY = cy;
      }
    }
    return { x: bestX, y: bestY };
  }

  private spawnMudBall(x: number, y: number, tier: MudTier, pop: boolean): MudBall {
    const mb: MudBall = {
      id: this.nextEntityId++,
      x: Math.max(70, Math.min(this.worldWidth - 70, x)),
      y: Math.max(70, Math.min(this.worldHeight - 70, y)),
      vx: 0,
      vy: 0,
      tier,
      value: tier === 'golden' ? 85 : tier === 'rich' ? 35 : 14,
      score: tier === 'golden' ? 120 : tier === 'rich' ? 45 : 16,
      radius: tier === 'golden' ? 20 : tier === 'rich' ? 15 : 11,
      bobPhase: Math.random() * Math.PI * 2,
      spawnScale: pop ? 0.2 : 1,
    };
    this.mudBalls.push(mb);
    return mb;
  }

  private spawnEnemy(
    kind: EnemyKind,
    tier: number,
    forcedVariant?: EnemyVariant,
    forcedPos?: { x: number; y: number }
  ): void {
    let x = forcedPos ? forcedPos.x : 100 + Math.random() * (this.worldWidth - 200);
    let y = forcedPos ? forcedPos.y : 100 + Math.random() * (this.worldHeight - 200);
    if (!forcedPos && Math.hypot(x - this.player.x, y - this.player.y) < 420) {
      x = ((this.player.x + 820) % (this.worldWidth - 200)) + 100;
      y = ((this.player.y + 640) % (this.worldHeight - 200)) + 100;
    }

    const roll = Math.random();
    const variant: EnemyVariant =
      forcedVariant ??
      (roll < 0.36
        ? 'standard'
        : roll < 0.52
        ? 'swift'
        : roll < 0.66
        ? 'armored'
        : roll < 0.78
        ? 'alpha'
        : roll < 0.89
        ? 'relentless'
        : 'giant');

    const rawArch = getEnemyArchetype(kind, tier);
    const effectiveTier = rawArch.role === 'tank' ? Math.max(tier, 5) : tier;
    const arch = getEnemyArchetype(kind, effectiveTier);
    const ranged = arch.role !== 'melee' && arch.role !== 'tank';
    const radius = Math.round(
      arch.baseRadius *
        (variant === 'swift'
          ? 0.88
          : variant === 'armored'
          ? 1.18
          : variant === 'alpha'
          ? 1.1
          : variant === 'relentless'
          ? 1.08
          : variant === 'giant'
          ? 1.52
          : 1)
    );

    const variantHpMult =
      variant === 'swift'
        ? 0.85
        : variant === 'armored'
        ? 1.45
        : variant === 'alpha'
        ? 1.3
        : variant === 'relentless'
        ? 1.45
        : variant === 'giant'
        ? 3.8
        : 1;
    const hp = Math.round(arch.baseHp * variantHpMult * DIFFICULTY_CONFIGS[this.difficulty].enemyHpMultiplier);
    const damageReduction =
      variant === 'armored' ? Math.min(0.65, arch.dr + 0.2) : arch.dr;

    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      variant,
      tier: effectiveTier,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      radius,
      hp,
      maxHp: hp,
      damageReduction,
      state: 'roam',
      stateTimer: 1 + Math.random() * 2,
      burstLeft: 0,
      burstCooldown: 0,
      targetAngle: Math.random() * Math.PI * 2,
      hitFlash: 0,
      squash: 1,
      ranged,
      lightTickTimer: 0.85,
    });
  }

  private grantAchievement(id: AchievementId): void {
    if (this.mode === 'sandbox') return;
    const { list, newlyUnlocked } = saveUnlockedAchievement(id);
    this.unlockedAchievements = list;
    if (newlyUnlocked) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        this.achievementToast = {
          id: def.id,
          name: def.name,
          description: def.description,
          timer: 4.2,
        };
        this.spawnText(
          this.player.x,
          this.player.y - this.player.stage.radius - 48,
          `ACHIEVEMENT: ${def.name.toUpperCase()}!`,
          def.accentColor,
          1.25
        );
      }
      this.emitHud();
    }
  }

  private checkCombatAchievements(): void {
    if (this.enemiesCrushed >= 25) {
      this.grantAchievement('first_crush');
    }
    if (this.enemiesCrushed >= 100) {
      this.grantAchievement('bog_warlord');
    }
  }

  private checkSecretTrioAchievement(): void {
    if (this.easterEgg.defeated && this.secretBoss.defeated && this.slumpBoss.defeated) {
      this.grantAchievement('triple_crown');
    }
  }

  private checkVictoryAchievements(): void {
    if (this.characterId === 'cyborg_cyclops') {
      this.grantAchievement('cyclops_champion');
    } else if (this.characterId === 'golden_gentleman') {
      this.grantAchievement('golden_champion');
    }
    if (this.difficulty === 'insane' || this.difficulty === 'extreme') {
      this.grantAchievement('insane_victor');
    }
    if (this.difficulty === 'extreme') {
      this.grantAchievement('relentless');
    }
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.75);
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.vx = Math.cos(ang) * spd;
        pt.vy = Math.sin(ang) * spd;
        pt.size = 3 + Math.random() * 5;
        pt.color = color;
        pt.life = 0.28 + Math.random() * 0.34;
        pt.maxLife = pt.life;
        pt.alpha = 1;
        pt.gravity = 180;
        spawned++;
      }
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      scale,
    });
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.vx *= Math.exp(-3 * dt);
      pt.alpha = pt.life / pt.maxLife;
    }
  }

  private updateShockRings(dt: number): void {
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.shockRings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.radius = r.maxRadius * (0.15 + 0.85 * (1 - Math.pow(1 - prog, 3)));
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 36 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private updateZapArcs(dt: number): void {
    for (let i = this.zapArcs.length - 1; i >= 0; i--) {
      this.zapArcs[i].life -= dt;
      if (this.zapArcs[i].life <= 0) {
        this.zapArcs.splice(i, 1);
      }
    }
  }

  private updateRailgunBeams(dt: number): void {
    for (let i = this.railgunBeams.length - 1; i >= 0; i--) {
      this.railgunBeams[i].life -= dt;
      if (this.railgunBeams[i].life <= 0) {
        this.railgunBeams.splice(i, 1);
      }
    }
  }

  private performSniperShot(charged: boolean, autoAim: boolean): void {
    const p = this.player;
    const baseAngle = this.resolveAimAngle(autoAim);
    const stageNum = p.stage.stage;

    p.facing = Math.cos(baseAngle) >= 0 ? 1 : -1;
    p.aimAngle = baseAngle;
    p.squashX = charged ? 1.3 : 1.18;
    p.squashY = charged ? 0.78 : 0.86;

    if (p.stage.sniperIsRailgun) {
      this.fireVoltRailgun(baseAngle, charged);
      return;
    }

    const boltKind: PlayerBolt['kind'] = stageNum === 6 ? 'crimson_sniper' : 'sniper';
    const color = stageNum === 6 ? '#F43F5E' : '#A3E635';
    const dmg = charged ? (p.stage.sniperChargedDamage ?? 600) : p.stage.boltDamage;
    const spd = (p.stage.sniperSpeed ?? 1450) * (charged ? 1.16 : 1);
    const muzzleX = p.x + Math.cos(baseAngle) * (p.stage.radius * 0.9);
    const muzzleY = p.y + Math.sin(baseAngle) * (p.stage.radius * 0.9);

    this.playerBolts.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(baseAngle) * spd,
      vy: Math.sin(baseAngle) * spd,
      radius: charged ? 14 : 10,
      damage: dmg,
      life: 1.5,
      color: charged ? '#FACC15' : color,
      kind: boltKind,
      rot: baseAngle,
      lifesteal: p.stage.lifestealPerHit,
      pierceLeft: (p.stage.sniperPierce ?? 4) + (charged ? 3 : 0),
      isCrit: charged,
      armorBypass: 1,
      hitTargets: new Set<object>(),
    });

    this.shakeMag = Math.max(this.shakeMag, charged ? 9 : 4);
    this.spawnBurst(muzzleX, muzzleY, charged ? 10 : 5, charged ? '#FACC15' : color, 220);
    soundEngine.playSniperShot(stageNum, charged);
  }

  private fireVoltRailgun(angle: number, charged: boolean): void {
    const p = this.player;
    const dmg = charged ? (p.stage.sniperChargedDamage ?? 750) : p.stage.boltDamage;
    const muzzleDist = p.stage.radius * 0.9;
    const x1 = p.x + Math.cos(angle) * muzzleDist;
    const y1 = p.y + Math.sin(angle) * muzzleDist;
    const beamLen = 1350;
    const x2 = x1 + Math.cos(angle) * beamLen;
    const y2 = y1 + Math.sin(angle) * beamLen;
    const beamHalfWidth = charged ? 28 : 16;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const segLenSq = dx * dx + dy * dy;
    const distToBeam = (px: number, py: number): number => {
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / segLenSq));
      const projX = x1 + t * dx;
      const projY = y1 + t * dy;
      return Math.hypot(px - projX, py - projY);
    };

    const healFromHit = () => {
      const ls = p.stage.lifestealPerHit ?? 0;
      if (ls > 0 && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + ls);
      }
    };

    for (const m of this.mudMounds) {
      if (m.respawnTimer > 0) continue;
      if (distToBeam(m.x, m.y) <= beamHalfWidth + m.radius) {
        this.damageMound(m, charged ? 3 : 2);
        this.spawnBurst(m.x, m.y, 7, '#38BDF8', 190);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (distToBeam(e.x, e.y) <= beamHalfWidth + e.radius) {
        if (e.variant !== 'relentless') {
          const kb = e.kind === 'abyss_tank' || e.variant === 'giant' ? 85 : 220;
          e.vx += Math.cos(angle) * kb;
          e.vy += Math.sin(angle) * kb;
        }
        this.spawnBurst(e.x, e.y, charged ? 12 : 7, '#38BDF8', 230);
        this.zapArcs.push({ x1: e.x, y1: e.y, x2: e.x + (Math.random() - 0.5) * 40, y2: e.y - 24, life: 0.16 });
        healFromHit();
        this.applyDamageToEnemy(e, dmg, '#38BDF8', charged, 1);
      }
    }

    if (!this.easterEgg.defeated) {
      const tx = this.easterEgg.awakened ? this.easterEgg.x : this.easterEgg.shrineX;
      const ty = this.easterEgg.awakened ? this.easterEgg.y : this.easterEgg.shrineY;
      if (distToBeam(tx, ty) <= beamHalfWidth + this.easterEgg.radius) {
        if (!this.easterEgg.awakened) {
          this.awakenEasterEgg();
        } else {
          healFromHit();
          this.damageEasterEgg(dmg);
        }
        this.spawnBurst(tx, ty, 10, '#FACC15', 200);
      }
    }

    if (!this.secretBoss.defeated) {
      const tx = this.secretBoss.awakened ? this.secretBoss.x : this.secretBoss.shrineX;
      const ty = this.secretBoss.awakened ? this.secretBoss.y : this.secretBoss.shrineY;
      if (distToBeam(tx, ty) <= beamHalfWidth + this.secretBoss.radius) {
        if (!this.secretBoss.awakened) {
          this.awakenSecretBoss();
        } else {
          healFromHit();
          this.damageSecretBoss(dmg);
        }
        this.spawnBurst(tx, ty, 10, '#38BDF8', 200);
      }
    }

    if (!this.slumpBoss.defeated) {
      const tx = this.slumpBoss.awakened ? this.slumpBoss.x : this.slumpBoss.shrineX;
      const ty = this.slumpBoss.awakened ? this.slumpBoss.y : this.slumpBoss.shrineY;
      if (distToBeam(tx, ty) <= beamHalfWidth + this.slumpBoss.radius) {
        if (!this.slumpBoss.awakened) {
          this.awakenSlumpBoss();
        } else {
          healFromHit();
          this.damageSlumpBoss(dmg);
        }
        this.spawnBurst(tx, ty, 10, '#84CC16', 200);
      }
    }

    if (this.bogGiant.active && !this.bogGiant.defeated) {
      if (distToBeam(this.bogGiant.x, this.bogGiant.y) <= beamHalfWidth + this.bogGiant.radius) {
        healFromHit();
        this.damageBogGiant(dmg);
        this.spawnBurst(this.bogGiant.x, this.bogGiant.y, 10, '#38BDF8', 200);
      }
    }

    if (this.boss.active && !this.boss.defeated && this.boss.state !== 'leap_air') {
      if (distToBeam(this.boss.x, this.boss.y) <= beamHalfWidth + this.boss.radius) {
        healFromHit();
        this.damageBoss(dmg);
        this.spawnBurst(this.boss.x, this.boss.y, 10, '#38BDF8', 200);
      }
    }

    if (this.evilBoss.active && !this.evilBoss.defeated) {
      if (distToBeam(this.evilBoss.x, this.evilBoss.y) <= beamHalfWidth + this.evilBoss.radius) {
        healFromHit();
        this.damageEvilBoss(dmg);
        this.spawnBurst(this.evilBoss.x, this.evilBoss.y, 10, '#38BDF8', 200);
      }
    }

    const life = charged ? 0.36 : 0.22;
    this.railgunBeams.push({
      x1,
      y1,
      x2,
      y2,
      width: beamHalfWidth,
      life,
      maxLife: life,
      charged,
      color: '#38BDF8',
    });

    this.shakeMag = Math.max(this.shakeMag, charged ? 12 : 6);
    this.spawnBurst(x1, y1, charged ? 12 : 6, '#38BDF8', 240);
    if (charged) {
      this.spawnText(p.x, p.y - p.stage.radius - 20, 'VOLT RAILGUN!', '#38BDF8', 1.15);
    }
    soundEngine.playRailgunShot(charged);
  }

  private emitHud(): void {
    const p = this.player;
    const next = getNextStage(p.stage.stage, this.evolutionPath, this.characterId);
    const dashCdTotal = Math.max(0.45, 1.0 - p.stage.stage * 0.045);
    const slamCdTotal = p.stage.stage >= 7 ? 1.7 : 2.4;
    const boltCdTotal =
      p.lastBoltCooldownMax > 0
        ? p.lastBoltCooldownMax
        : this.characterId === 'cyborg_cyclops'
        ? 0.34
        : this.characterId === 'golden_gentleman'
        ? 0.25
        : p.stage.sniperCooldown !== undefined
        ? p.stage.sniperCooldown
        : p.stage.gatlingCooldown !== undefined
        ? p.stage.gatlingCooldown
        : Math.max(0.24, 0.42 - p.stage.stage * 0.015);

    const blips: MinimapBlip[] = [
      { nx: p.x / this.worldWidth, ny: p.y / this.worldHeight, kind: 'player' },
    ];
    for (const mb of this.mudBalls) {
      if (mb.tier === 'golden') {
        blips.push({ nx: mb.x / this.worldWidth, ny: mb.y / this.worldHeight, kind: 'golden' });
      }
    }
    for (const e of this.enemies) {
      if (e.tier > p.stage.stage || e.ranged) {
        blips.push({ nx: e.x / this.worldWidth, ny: e.y / this.worldHeight, kind: 'threat' });
      }
    }
    if (!this.easterEgg.defeated) {
      const ex = this.easterEgg.awakened ? this.easterEgg.x : this.easterEgg.shrineX;
      const ey = this.easterEgg.awakened ? this.easterEgg.y : this.easterEgg.shrineY;
      blips.push({ nx: ex / this.worldWidth, ny: ey / this.worldHeight, kind: 'easter_egg' });
    }
    if (!this.secretBoss.defeated) {
      const sx = this.secretBoss.awakened ? this.secretBoss.x : this.secretBoss.shrineX;
      const sy = this.secretBoss.awakened ? this.secretBoss.y : this.secretBoss.shrineY;
      blips.push({ nx: sx / this.worldWidth, ny: sy / this.worldHeight, kind: 'secret_shrine' });
    }
    if (!this.slumpBoss.defeated) {
      const slx = this.slumpBoss.awakened ? this.slumpBoss.x : this.slumpBoss.shrineX;
      const sly = this.slumpBoss.awakened ? this.slumpBoss.y : this.slumpBoss.shrineY;
      blips.push({ nx: slx / this.worldWidth, ny: sly / this.worldHeight, kind: 'slump_boss' });
    }
    if (this.bogGiant.active && !this.bogGiant.defeated) {
      blips.push({
        nx: this.bogGiant.x / this.worldWidth,
        ny: this.bogGiant.y / this.worldHeight,
        kind: 'giant',
      });
    }
    if (this.boss.active && !this.boss.defeated) {
      blips.push({ nx: this.boss.x / this.worldWidth, ny: this.boss.y / this.worldHeight, kind: 'boss' });
    }
    if (this.evilBoss.active && !this.evilBoss.defeated) {
      blips.push({
        nx: this.evilBoss.x / this.worldWidth,
        ny: this.evilBoss.y / this.worldHeight,
        kind: 'evil_boss',
      });
    }

    const attackLabel =
      this.characterId === 'cyborg_cyclops'
        ? 'Optic Laser'
        : this.characterId === 'golden_gentleman'
        ? 'Gilded Volley'
        : this.evolutionPath === 'sniper' && p.stage.stage >= 5
        ? p.stage.stage === 5
          ? 'Sniper Rifle'
          : p.stage.stage === 6
          ? 'Crimson Rifle'
          : 'Volt Railgun'
        : this.evolutionPath === 'commando' && p.stage.stage >= 5
        ? p.stage.stage === 5
          ? 'Gatling'
          : p.stage.stage === 6
          ? 'Iron Gatling'
          : p.stage.stage === 7
          ? 'Magma Gatling'
          : p.stage.stage === 8
          ? 'Feral Rotary'
          : p.stage.stage === 9
          ? 'Volt Gatling'
          : p.stage.stage === 12
          ? 'Inferno Storm'
          : 'Crimson Storm'
        : this.evolutionPath === 'feral' && p.stage.stage >= 5
        ? p.stage.stage >= 11
          ? 'Void Shockwave'
          : p.stage.stage >= 8
          ? 'Feral Cleave'
          : 'Feral Slash'
        : this.evolutionPath === 'titan' && p.stage.stage >= 5
        ? p.stage.stage >= 16
          ? 'Syndicate Orbs'
          : p.stage.stage >= 14
          ? 'Cyclops Optic'
          : p.stage.stage === 6
          ? 'Frost Shards'
          : p.stage.stage === 5
          ? 'Splash Volley'
          : 'Titan Volley'
        : p.stage.stage === 1
        ? 'Melee'
        : p.stage.stage === 2
        ? 'Light + Swipe'
        : p.stage.stage === 3
        ? 'Cobalt Melee'
        : p.stage.stage === 4
        ? 'Shadow Slash'
        : p.stage.stage === 5
        ? 'Pan & Eggs'
        : p.stage.stage === 6
        ? 'Electricity'
        : p.stage.stage === 12
        ? 'Charge Orb'
        : p.stage.stage >= 13
        ? 'Brain Waves'
        : 'Volley';

    const activeChapter = STORY_CHAPTERS[this.storyChapterIndex] ?? STORY_CHAPTERS[0];
    const effectiveStoryTarget = Math.min(
      activeChapter.targetStage,
      getMaxStageForPath(this.evolutionPath, this.characterId)
    );
    const storyObjective =
      this.mode === 'story'
        ? this.evilBoss.active
          ? `Defeat ${this.evilBoss.name}!`
          : `Reach Stage ${effectiveStoryTarget} to summon ${activeChapter.evilName}`
        : '';

    this.onHudUpdate(
      {
        status: this.status,
        mode: this.mode,
        sandboxMap: this.sandboxMap,
        sandboxAutoSpawn: this.sandboxAutoSpawn,
        sandboxGodMode: this.sandboxGodMode,
        difficulty: this.difficulty,
        characterId: this.characterId,
        evolutionPath: this.evolutionPath,
        stage: p.stage.stage,
        maxStage: getMaxStageForPath(this.evolutionPath, this.characterId),
        stageName: p.stage.name,
        stagePerk: p.stage.perk,
        accentColor: p.stage.accentColor,
        hp: Math.ceil(p.hp),
        maxHp: p.maxHp,
        shield: p.shield,
        maxShield: p.maxShield,
        playerDamageReduction: p.stage.damageReduction ?? 0,
        mud: p.mud,
        nextStageMud: next ? getRequiredMudForStage(next, this.difficulty) : null,
        prevStageMud: getRequiredMudForStage(p.stage, this.difficulty),
        strength: p.stage.strength,
        score: this.score,
        highScore: this.highScore,
        combo: this.combo,
        mudCollectedCount: this.mudCollectedCount,
        enemiesCrushed: this.enemiesCrushed,
        dashCooldownRatio: Math.min(1, p.dashCooldown / dashCdTotal),
        slamCooldownRatio: Math.min(1, p.slamCooldown / slamCdTotal),
        boltCooldownRatio: Math.min(1, p.boltCooldown / boltCdTotal),
        attackChargeRatio:
          this.characterId === 'frog' && this.evolutionPath === 'psionic' && p.isChargingOrb
            ? Math.min(1, p.cyberChargeTimer / 2.0)
            : this.isSniperActive() && p.isChargingSniper && p.sniperChargeTimer >= SNIPER_CHARGE_DELAY
            ? Math.min(
                1,
                (p.sniperChargeTimer - SNIPER_CHARGE_DELAY) /
                  Math.max(0.15, (p.stage.sniperChargeTime ?? 0.5) - SNIPER_CHARGE_DELAY)
              )
            : 0,
        attackLabel,
        slamUnlocked: p.stage.slamUnlocked,
        bossActive: this.boss.active && !this.boss.defeated,
        bossHp: Math.ceil(this.boss.hp),
        bossMaxHp: this.boss.maxHp,
        bossName: 'Bog Colossus',
        giantActive: this.bogGiant.active && !this.bogGiant.defeated,
        giantHp: Math.ceil(this.bogGiant.hp),
        giantMaxHp: this.bogGiant.maxHp,
        giantName: 'Bog Giant',
        easterEggActive: this.easterEgg.awakened && !this.easterEgg.defeated,
        easterEggDefeated: this.easterEgg.defeated,
        easterEggHp: Math.ceil(this.easterEgg.hp),
        easterEggMaxHp: this.easterEgg.maxHp,
        easterEggName: 'Golden Gentleman',
        secretBossActive: this.secretBoss.awakened && !this.secretBoss.defeated,
        secretBossDefeated: this.secretBoss.defeated,
        secretBossHp: Math.ceil(this.secretBoss.hp),
        secretBossMaxHp: this.secretBoss.maxHp,
        secretBossName: 'Cyborg Cyclops',
        slumpBossActive: this.slumpBoss.awakened && !this.slumpBoss.defeated,
        slumpBossDefeated: this.slumpBoss.defeated,
        slumpBossHp: Math.ceil(this.slumpBoss.hp),
        slumpBossMaxHp: this.slumpBoss.maxHp,
        slumpBossName: 'Gloom Slumberer',
        storyChapter: activeChapter.chapter,
        storyTotalChapters: STORY_CHAPTERS.length,
        storyChapterTitle: activeChapter.title,
        storyObjective,
        storyEvilBossActive: this.evilBoss.active && !this.evilBoss.defeated,
        storyEvilBossName: this.evilBoss.name,
        storyEvilBossSubtitle: this.evilBoss.subtitle,
        storyEvilBossStage: this.evilBoss.evilStage,
        storyEvilBossSpriteId: this.evilBoss.evilSpriteId,
        storyEvilBossHp: Math.ceil(this.evilBoss.hp),
        storyEvilBossMaxHp: this.evilBoss.maxHp,
        storyVictoryLine: activeChapter.victoryLine,
        storyDialogue: this.storyDialogue ? { ...this.storyDialogue } : null,
        completedChapters: [...this.completedChapters],
        endlessMode: this.endlessMode,
        elapsedSeconds: Math.floor(this.elapsedSeconds),
        unlockedAchievements: [...this.unlockedAchievements],
        achievementToast: this.achievementToast ? { ...this.achievementToast } : null,
        evolutionToast: this.evolutionToast ? { ...this.evolutionToast } : null,
      },
      blips
    );
  }

  private getActiveMap(): SandboxMapId {
    if (this.status === 'TITLE_MENU' && this.sandboxPreviewMap) {
      return this.sandboxPreviewMap;
    }
    return this.mode === 'sandbox' ? this.sandboxMap : 'default';
  }

  private render(): void {
    const ctx = this.ctx;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const activeMap = this.getActiveMap();

    ctx.fillStyle =
      activeMap === 'white' ? '#F8FAFC' : activeMap === 'city' ? '#1B2029' : '#1D1812';
    ctx.fillRect(0, 0, vw, vh);

    const shakeX = (Math.random() - 0.5) * this.shakeMag * 2;
    const shakeY = (Math.random() - 0.5) * this.shakeMag * 2;

    const offsetX = vw / 2 - this.camX + shakeX;
    const offsetY = vh / 2 - this.camY + shakeY;

    ctx.save();
    ctx.translate(offsetX, offsetY);

    this.renderTerrain(ctx, vw, vh, activeMap);
    this.renderGeysers(ctx);
    this.renderMudMounds(ctx);
    this.renderMudBalls(ctx);
    this.renderShockRings(ctx);
    this.renderEnemies(ctx);
    this.renderEasterEgg(ctx);
    this.renderSecretBoss(ctx);
    this.renderSlumpBoss(ctx);
    this.renderEvilBoss(ctx);
    this.renderBogGiant(ctx);
    this.renderBoss(ctx);
    this.renderPlayer(ctx);
    this.renderMeleeSlashes(ctx);
    this.renderPlayerBolts(ctx);
    this.renderRailgunBeams(ctx);
    this.renderEnemyProjectiles(ctx);
    this.renderZapArcs(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);
    this.renderWorldBorder(ctx, activeMap);

    ctx.restore();

    if (activeMap !== 'white') {
      const time = performance.now() * 0.001;
      ctx.save();
      ctx.translate(offsetX, offsetY);
      for (const f of this.fireflies) {
        const fx = f.x + Math.sin(time * f.speed + f.phase) * 28;
        const fy = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 22;
        if (fx < this.camX - vw / 2 - 40 || fx > this.camX + vw / 2 + 40) continue;
        if (fy < this.camY - vh / 2 - 40 || fy > this.camY + vh / 2 + 40) continue;
        const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3 + f.phase));
        ctx.fillStyle =
          activeMap === 'city'
            ? `rgba(125, 211, 252, ${glow * 0.65})`
            : `rgba(250, 204, 21, ${glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, activeMap === 'city' ? 2 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderTerrain(
    ctx: CanvasRenderingContext2D,
    vw: number,
    vh: number,
    activeMap: SandboxMapId
  ): void {
    const left = this.camX - vw / 2 - 220;
    const right = this.camX + vw / 2 + 220;
    const top = this.camY - vh / 2 - 220;
    const bottom = this.camY + vh / 2 + 220;

    if (activeMap === 'white') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.07)';
      ctx.lineWidth = 1;
      const step = 160;
      const startX = Math.max(0, Math.floor(left / step) * step);
      const startY = Math.max(0, Math.floor(top / step) * step);
      ctx.beginPath();
      for (let x = startX; x <= Math.min(this.worldWidth, right); x += step) {
        ctx.moveTo(x, Math.max(0, top));
        ctx.lineTo(x, Math.min(this.worldHeight, bottom));
      }
      for (let y = startY; y <= Math.min(this.worldHeight, bottom); y += step) {
        ctx.moveTo(Math.max(0, left), y);
        ctx.lineTo(Math.min(this.worldWidth, right), y);
      }
      ctx.stroke();

      // Major studio calibration lines & center training ring
      const majorStep = 640;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = Math.max(0, Math.floor(left / majorStep) * majorStep); x <= Math.min(this.worldWidth, right); x += majorStep) {
        ctx.moveTo(x, Math.max(0, top));
        ctx.lineTo(x, Math.min(this.worldHeight, bottom));
      }
      for (let y = Math.max(0, Math.floor(top / majorStep) * majorStep); y <= Math.min(this.worldHeight, bottom); y += majorStep) {
        ctx.moveTo(Math.max(0, left), y);
        ctx.lineTo(Math.min(this.worldWidth, right), y);
      }
      ctx.stroke();

      // Center arena calibration circle
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.worldWidth / 2, this.worldHeight / 2, 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.worldWidth / 2, this.worldHeight / 2, 520, 0, Math.PI * 2);
      ctx.stroke();

      for (const tf of this.terrain) {
        if (tf.x + tf.rx < left || tf.x - tf.rx > right || tf.y + tf.ry < top || tf.y - tf.ry > bottom) {
          continue;
        }
        if (tf.kind === 'pool') {
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.ellipse(tf.x, tf.y, tf.rx * 0.82, tf.ry * 0.82, tf.rot, 0, Math.PI * 2);
          ctx.fill();
        } else if (tf.kind === 'stone') {
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tf.x, tf.y, Math.max(10, tf.rx * 0.7), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      return;
    }

    if (activeMap === 'city') {
      const cellSize = 560;
      const roadW = 148;
      const startCol = Math.max(0, Math.floor(left / cellSize));
      const endCol = Math.min(Math.ceil(this.worldWidth / cellSize), Math.ceil(right / cellSize));
      const startRow = Math.max(0, Math.floor(top / cellSize));
      const endRow = Math.min(Math.ceil(this.worldHeight / cellSize), Math.ceil(bottom / cellSize));

      // City blocks (sidewalks, rooftops, urban parks)
      for (let row = startRow; row < endRow; row++) {
        for (let col = startCol; col < endCol; col++) {
          const bx = col * cellSize + roadW / 2;
          const by = row * cellSize + roadW / 2;
          const bw = cellSize - roadW;
          const bh = cellSize - roadW;
          if (bx > this.worldWidth - 40 || by > this.worldHeight - 40) continue;

          // Concrete sidewalk curb
          ctx.fillStyle = '#363E4B';
          ctx.strokeStyle = '#4B5565';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 18);
          ctx.fill();
          ctx.stroke();

          const blockKind = (row * 7 + col * 13) % 4;
          const pad = 26;
          if (blockKind === 0) {
            // Urban green plaza with fountain
            ctx.fillStyle = '#1E3829';
            ctx.beginPath();
            ctx.roundRect(bx + pad, by + pad, bw - pad * 2, bh - pad * 2, 12);
            ctx.fill();

            ctx.fillStyle = '#29303B';
            ctx.fillRect(bx + pad, by + bh / 2 - 14, bw - pad * 2, 28);
            ctx.fillRect(bx + bw / 2 - 14, by + pad, 28, bh - pad * 2);

            ctx.fillStyle = '#164E63';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(bx + bw / 2, by + bh / 2, 42, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (blockKind === 1) {
            // Rooftop plaza with helipad
            ctx.fillStyle = '#262C37';
            ctx.strokeStyle = '#3F4858';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(bx + pad, by + pad, bw - pad * 2, bh - pad * 2, 10);
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(bx + bw / 2, by + bh / 2, 62, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
            ctx.font = 'bold 46px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('H', bx + bw / 2, by + bh / 2 + 2);
            ctx.textBaseline = 'alphabetic';
          } else if (blockKind === 2) {
            // Twin rooftop towers & solar strips
            ctx.fillStyle = '#252B36';
            ctx.fillRect(bx + pad, by + pad, bw / 2 - pad - 10, bh - pad * 2);
            ctx.fillStyle = '#2B323F';
            ctx.fillRect(bx + bw / 2 + 10, by + pad, bw / 2 - pad - 10, bh - pad * 2);

            ctx.fillStyle = '#1D4ED8';
            for (let s = 0; s < 3; s++) {
              ctx.fillRect(bx + pad + 18, by + pad + 24 + s * 64, 96, 36);
            }
            ctx.fillStyle = '#334155';
            ctx.fillRect(bx + bw / 2 + 34, by + pad + 26, 70, 70);
          } else {
            // Parking lot & neon court
            ctx.fillStyle = '#1F242D';
            ctx.beginPath();
            ctx.roundRect(bx + pad, by + pad, bw - pad * 2, bh - pad * 2, 10);
            ctx.fill();

            ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
            ctx.lineWidth = 2;
            for (let pIdx = 0; pIdx < 4; pIdx++) {
              const px = bx + pad + 32 + pIdx * 78;
              ctx.strokeRect(px, by + pad + 24, 54, 86);
              ctx.strokeRect(px, by + bh - pad - 110, 54, 86);
            }
          }

          // Warm corner streetlamp glow
          ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
          ctx.beginPath();
          ctx.arc(bx + 12, by + 12, 24, 0, Math.PI * 2);
          ctx.arc(bx + bw - 12, by + 12, 24, 0, Math.PI * 2);
          ctx.arc(bx + 12, by + bh - 12, 24, 0, Math.PI * 2);
          ctx.arc(bx + bw - 12, by + bh - 12, 24, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Dashed amber centerlines & crosswalk stripes along avenues
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([28, 24]);
      ctx.beginPath();
      for (let col = startCol; col <= endCol; col++) {
        const ax = col * cellSize;
        if (ax < 0 || ax > this.worldWidth) continue;
        ctx.moveTo(ax, Math.max(0, top));
        ctx.lineTo(ax, Math.min(this.worldHeight, bottom));
      }
      for (let row = startRow; row <= endRow; row++) {
        const ay = row * cellSize;
        if (ay < 0 || ay > this.worldHeight) continue;
        ctx.moveTo(Math.max(0, left), ay);
        ctx.lineTo(Math.min(this.worldWidth, right), ay);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // White pedestrian crosswalk bars near intersections
      ctx.fillStyle = 'rgba(241, 245, 249, 0.42)';
      for (let row = startRow; row <= endRow; row++) {
        const ay = row * cellSize;
        if (ay < 0 || ay > this.worldHeight) continue;
        for (let col = startCol; col <= endCol; col++) {
          const ax = col * cellSize;
          if (ax < 0 || ax > this.worldWidth) continue;
          for (let s = -2; s <= 2; s++) {
            ctx.fillRect(ax + s * 22 - 6, ay - roadW / 2 - 26, 12, 22);
            ctx.fillRect(ax + s * 22 - 6, ay + roadW / 2 + 4, 12, 22);
          }
        }
      }
      return;
    }

    // Default Swamp Map
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.03)';
    ctx.lineWidth = 1;
    const step = 160;
    const startX = Math.max(0, Math.floor(left / step) * step);
    const startY = Math.max(0, Math.floor(top / step) * step);
    ctx.beginPath();
    for (let x = startX; x <= Math.min(this.worldWidth, right); x += step) {
      ctx.moveTo(x, Math.max(0, top));
      ctx.lineTo(x, Math.min(this.worldHeight, bottom));
    }
    for (let y = startY; y <= Math.min(this.worldHeight, bottom); y += step) {
      ctx.moveTo(Math.max(0, left), y);
      ctx.lineTo(Math.min(this.worldWidth, right), y);
    }
    ctx.stroke();

    for (const tf of this.terrain) {
      if (tf.x + tf.rx < left || tf.x - tf.rx > right || tf.y + tf.ry < top || tf.y - tf.ry > bottom) {
        continue;
      }
      ctx.save();
      ctx.translate(tf.x, tf.y);
      ctx.rotate(tf.rot);
      if (tf.kind === 'pool') {
        ctx.fillStyle = '#292218';
        ctx.beginPath();
        ctx.ellipse(0, 0, tf.rx + 8, tf.ry + 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#151F19';
        ctx.beginPath();
        ctx.ellipse(0, 0, tf.rx, tf.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (tf.kind === 'moss') {
        ctx.fillStyle = 'rgba(46, 74, 44, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 0, tf.rx, tf.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (tf.kind === 'stone') {
        ctx.fillStyle = '#3B342B';
        ctx.beginPath();
        ctx.ellipse(0, 0, tf.rx, tf.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4E463B';
        ctx.beginPath();
        ctx.ellipse(-2, -2, tf.rx * 0.65, tf.ry * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (tf.kind === 'reed') {
        ctx.strokeStyle = '#3E5A36';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(b * 5, 6);
          ctx.quadraticCurveTo(b * 9, -8, b * 12, -16);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private renderWorldBorder(ctx: CanvasRenderingContext2D, activeMap: SandboxMapId): void {
    ctx.strokeStyle =
      activeMap === 'white' ? '#0F172A' : activeMap === 'city' ? '#EAB308' : '#4A3826';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, this.worldWidth - 36, this.worldHeight - 36);
    ctx.strokeStyle =
      activeMap === 'white'
        ? 'rgba(59, 130, 246, 0.4)'
        : activeMap === 'city'
        ? 'rgba(15, 23, 42, 0.8)'
        : 'rgba(245, 158, 11, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, this.worldWidth - 52, this.worldHeight - 52);
  }

  private renderGeysers(ctx: CanvasRenderingContext2D): void {
    const time = performance.now() * 0.001;
    for (const g of this.geysers) {
      ctx.save();
      ctx.translate(g.x, g.y);

      ctx.fillStyle = '#2B2219';
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = g.phase === 'erupt' ? '#D97706' : '#3C2D1E';
      ctx.beginPath();
      ctx.arc(0, 0, g.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();

      if (g.phase === 'warning') {
        const prog = 1 - Math.max(0, g.timer) / 1.25;
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.45 + prog * 0.55})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius * (0.25 + prog * 0.75), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FBBF24';
        for (let b = 0; b < 4; b++) {
          const ang = time * 4 + b * 1.57;
          const r = 14 + Math.sin(time * 8 + b) * 6;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (g.phase === 'erupt') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, g.radius * 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderMudMounds(ctx: CanvasRenderingContext2D): void {
    for (const m of this.mudMounds) {
      if (m.respawnTimer > 0) continue;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 12, m.radius * 1.05, m.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = m.hitFlash > 0 ? '#FEF3C7' : '#57412B';
      ctx.strokeStyle = '#291D12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, Math.PI, 0);
      ctx.quadraticCurveTo(m.radius, 12, 0, 12);
      ctx.quadraticCurveTo(-m.radius, 12, -m.radius, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8C6239';
      ctx.beginPath();
      ctx.arc(-6, -8, 6, 0, Math.PI * 2);
      ctx.arc(8, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderMudBalls(ctx: CanvasRenderingContext2D): void {
    for (const mb of this.mudBalls) {
      const bob = Math.sin(mb.bobPhase) * 3;
      ctx.save();
      ctx.translate(mb.x, mb.y);
      ctx.scale(mb.spawnScale, mb.spawnScale);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, mb.radius * 0.85, mb.radius * 0.85, mb.radius * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      if (mb.tier === 'golden') {
        const pulse = 1 + Math.sin(mb.bobPhase * 1.6) * 0.14;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.beginPath();
        ctx.arc(0, bob, mb.radius * 1.55 * pulse, 0, Math.PI * 2);
        ctx.fill();
      } else if (mb.tier === 'rich') {
        ctx.fillStyle = 'rgba(161, 98, 7, 0.22)';
        ctx.beginPath();
        ctx.arc(0, bob, mb.radius * 1.32, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle =
        mb.tier === 'golden' ? '#CA8A04' : mb.tier === 'rich' ? '#6D4C2F' : '#563D27';
      ctx.strokeStyle = '#1E160E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, bob, mb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle =
        mb.tier === 'golden' ? '#FEF08A' : mb.tier === 'rich' ? '#B48252' : '#8A6542';
      ctx.beginPath();
      ctx.ellipse(-mb.radius * 0.3, bob - mb.radius * 0.32, mb.radius * 0.34, mb.radius * 0.2, -0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private renderEnemies(ctx: CanvasRenderingContext2D): void {
    const pStage = this.player.stage.stage;
    for (const e of this.enemies) {
      const arch = getEnemyArchetype(e.kind, e.tier);
      ctx.save();
      ctx.translate(e.x, e.y);

      if (arch.role === 'tank') {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (e.variant === 'swift') {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (e.variant === 'armored') {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.variant === 'alpha') {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.variant === 'relentless') {
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (e.variant === 'giant') {
        ctx.strokeStyle = 'rgba(132, 204, 22, 0.9)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (e.state === 'windup' || (arch.role === 'gatling' && e.state === 'lunge')) {
        ctx.strokeStyle =
          arch.role === 'gatling'
            ? 'rgba(250, 204, 21, 0.85)'
            : arch.role === 'sniper'
            ? 'rgba(56, 189, 248, 0.88)'
            : arch.role === 'cryo'
            ? 'rgba(34, 211, 238, 0.85)'
            : e.ranged
            ? 'rgba(192, 132, 252, 0.8)'
            : 'rgba(239, 68, 68, 0.72)';
        ctx.lineWidth = arch.role === 'gatling' ? 2.2 : 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
          Math.cos(e.targetAngle) * (e.ranged ? 250 : 150),
          Math.sin(e.targetAngle) * (e.ranged ? 250 : 150)
        );
        ctx.stroke();
        ctx.setLineDash([]);

        if (e.ranged) {
          ctx.strokeStyle = arch.projColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 9, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, e.radius * 0.8, e.radius * 0.9, e.radius * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(e.facing * e.squash, 2 - e.squash);

      const sprite =
        e.kind !== 'gnat' && e.kind !== 'slime' ? this.enemySprites.get(e.kind) : undefined;

      if (sprite) {
        const drawSize = e.radius * 2.5;
        ctx.drawImage(sprite.canvas, -drawSize / 2, -drawSize + e.radius * 0.82, drawSize, drawSize);
        if (e.variant !== 'standard' && e.hitFlash <= 0) {
          ctx.globalAlpha = 0.16;
          ctx.fillStyle =
            e.variant === 'swift'
              ? '#22D3EE'
              : e.variant === 'armored'
              ? '#94A3B8'
              : e.variant === 'relentless'
              ? '#F97316'
              : e.variant === 'giant'
              ? '#84CC16'
              : '#FACC15';
          ctx.beginPath();
          ctx.arc(0, -e.radius * 0.15, e.radius * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (e.hitFlash > 0) {
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.95, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.kind === 'gnat') {
        ctx.fillStyle =
          e.hitFlash > 0
            ? '#FFFFFF'
            : e.variant === 'swift'
            ? '#06B6D4'
            : e.variant === 'alpha'
            ? '#FACC15'
            : e.variant === 'relentless'
            ? '#EA580C'
            : e.variant === 'giant'
            ? '#65A30D'
            : '#EA580C';
        ctx.strokeStyle = '#1C1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const flap = Math.sin(performance.now() * 0.04) * 5;
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-10, -8 + flap, 9, 4, -0.4, 0, Math.PI * 2);
        ctx.ellipse(10, -8 - flap, 9, 4, 0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(-5, -2, 3.5, 0, Math.PI * 2);
        ctx.arc(5, -2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const threat = e.tier > pStage;
        const bodyColor =
          e.hitFlash > 0
            ? '#FFFFFF'
            : e.variant === 'swift'
            ? '#0E7490'
            : e.variant === 'armored'
            ? '#475569'
            : e.variant === 'alpha'
            ? '#B45309'
            : e.variant === 'relentless'
            ? '#9A3412'
            : e.variant === 'giant'
            ? '#3F6212'
            : threat
            ? '#991B1B'
            : '#4D7C0F';
        ctx.fillStyle = bodyColor;
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 2.5;

        ctx.beginPath();
        ctx.arc(0, 2, e.radius, Math.PI, 0);
        ctx.quadraticCurveTo(e.radius, e.radius * 0.78, 0, e.radius * 0.78);
        ctx.quadraticCurveTo(-e.radius, e.radius * 0.78, -e.radius, 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = threat ? '#FCA5A5' : '#ECFCCB';
        ctx.beginPath();
        ctx.arc(-e.radius * 0.32, -e.radius * 0.15, 4.5, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.32, -e.radius * 0.15, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();

      // Label + mini HP bar
      ctx.save();
      ctx.translate(e.x, e.y - e.radius - 12);
      if (e.state === 'windup') {
        ctx.fillStyle = arch.role === 'gatling' || arch.role === 'sniper' ? arch.projColor : e.ranged ? '#C084FC' : '#EF4444';
        ctx.font = 'bold 16px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(arch.role === 'gatling' ? '!!' : '!', 0, -2);
      } else if (e.kind !== 'gnat' || e.variant !== 'standard') {
        const threat = e.tier > pStage;
        ctx.fillStyle =
          e.variant === 'alpha'
            ? '#FACC15'
            : e.variant === 'swift'
            ? '#67E8F9'
            : e.variant === 'armored'
            ? '#E2E8F0'
            : e.variant === 'relentless'
            ? '#FB923C'
            : e.variant === 'giant'
            ? '#BEF264'
            : e.ranged || arch.role === 'tank'
            ? arch.burstColor
            : threat
            ? '#FCA5A5'
            : '#BEF264';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        const vPrefix =
          e.variant === 'swift'
            ? 'Swift '
            : e.variant === 'armored'
            ? 'Armored '
            : e.variant === 'alpha'
            ? 'Alpha '
            : e.variant === 'relentless'
            ? 'Relentless '
            : e.variant === 'giant'
            ? 'Giant '
            : '';
        const tag =
          arch.role === 'tank'
            ? `${vPrefix}${Math.ceil(e.hp)} HP · -${Math.round(e.damageReduction * 100)}%`
            : arch.label
            ? `${vPrefix}Lv.${e.tier} ${arch.label}`
            : `${vPrefix}Lv.${e.tier}`;
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0F172A';
        ctx.strokeText(tag, 0, 0);
        ctx.fillText(tag, 0, 0);
      }

      if (e.hp < e.maxHp || arch.role === 'tank' || e.variant !== 'standard') {
        const bw = e.variant === 'giant' ? 68 : arch.role === 'tank' || e.variant === 'armored' ? 56 : 36;
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(-bw / 2, 4, bw, arch.role === 'tank' || e.variant === 'giant' ? 5 : 4);
        ctx.fillStyle =
          e.variant === 'giant'
            ? '#84CC16'
            : e.variant === 'relentless'
            ? '#F97316'
            : arch.role === 'tank'
            ? '#A855F7'
            : e.variant === 'alpha'
            ? '#FACC15'
            : e.variant === 'swift'
            ? '#22D3EE'
            : e.variant === 'armored'
            ? '#94A3B8'
            : '#EF4444';
        ctx.fillRect(
          -bw / 2,
          4,
          bw * Math.max(0, e.hp / Math.max(1, e.maxHp)),
          arch.role === 'tank' || e.variant === 'giant' ? 5 : 4
        );
      }
      ctx.restore();
    }
  }

  private renderEasterEgg(ctx: CanvasRenderingContext2D): void {
    const ee = this.easterEgg;
    if (ee.defeated) return;

    const sprite = this.enemySprites.get('golden_egg');
    const time = performance.now() * 0.001;

    if (!ee.awakened) {
      // Render mysterious Golden Top-Hat Shrine
      ctx.save();
      ctx.translate(ee.shrineX, ee.shrineY);

      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 62 + Math.sin(time * 2.5) * 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2A2116';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 12, 42, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (sprite) {
        ctx.globalAlpha = 0.72 + Math.sin(time * 3) * 0.15;
        ctx.drawImage(sprite.canvas, -42, -74, 84, 84);
      }

      ctx.globalAlpha = 1;
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FACC15';
      ctx.fillText('??? · 1000 HP', 0, -80);
      ctx.restore();
      return;
    }

    // Blink telegraph ghost
    if (ee.state === 'blink_windup') {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(ee.blinkTargetX, ee.blinkTargetY, 125, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(ee.x, ee.y);

    // Golden aura
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, ee.radius + 10 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, ee.radius * 0.78, ee.radius * 0.9, ee.radius * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(ee.facing, 1);
    if (sprite) {
      const sz = ee.radius * 2.6;
      ctx.drawImage(sprite.canvas, -sz / 2, -sz + ee.radius * 0.85, sz, sz);
    } else {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, ee.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (ee.hitFlash > 0) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, ee.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderSecretBoss(ctx: CanvasRenderingContext2D): void {
    const sb = this.secretBoss;
    if (sb.defeated) return;

    const sprite = this.enemySprites.get('crimson_cyclops');
    const time = performance.now() * 0.001;

    if (!sb.awakened) {
      ctx.save();
      ctx.translate(sb.shrineX, sb.shrineY);

      // Outer crimson/blue summoning circle
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, 86 + Math.sin(time * 2.5) * 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(59, 130, 246, 0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 86, time * 0.5, time * 0.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Summoning progress ring when player stands on the shrine
      if (sb.summonProgress > 0.02) {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          92,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(1, sb.summonProgress)
        );
        ctx.stroke();
      }

      // Stone altar pedestal
      ctx.fillStyle = '#1E1B24';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 14, 54, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Third-Eye sigil & holographic statue preview
      if (sprite) {
        ctx.globalAlpha = 0.72 + Math.sin(time * 3.2) * 0.14;
        ctx.drawImage(sprite.canvas, -52, -96, 104, 104);
      }

      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(`SECRET SHRINE · ${sb.maxHp} HP · 90 DMG`, 0, -104);
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = sb.summonProgress > 0.02 ? '#FACC15' : '#93C5FD';
      ctx.fillText(
        sb.summonProgress > 0.02 ? 'SUMMONING BOSS...' : 'STEP IN OR HIT TO SUMMON',
        0,
        58
      );
      ctx.restore();
      return;
    }

    // Rush telegraph line
    if (sb.state === 'rush_windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(sb.x, sb.y);
      ctx.lineTo(sb.x + sb.rushDirX * 310, sb.y + sb.rushDirY * 310);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sb.x, sb.y);

    // Nova / Gaze telegraph aura
    if (sb.state === 'nova_windup' || sb.state === 'gaze_windup') {
      ctx.strokeStyle = sb.state === 'nova_windup' ? '#FACC15' : '#3B82F6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius + 16 + Math.sin(time * 12) * 5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius + 10 + Math.sin(time * 5) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, sb.radius * 0.78, sb.radius * 0.95, sb.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.scale(sb.facing, 1);
    if (sprite) {
      const sz = sb.radius * 2.65;
      ctx.drawImage(sprite.canvas, -sz / 2, -sz + sb.radius * 0.86, sz, sz);
    } else {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sb.hitFlash > 0) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Floating HP bar above secret boss
    const bw = 96;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(-bw / 2, -sb.radius - 22, bw, 7);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(
      -bw / 2,
      -sb.radius - 22,
      bw * Math.max(0, sb.hp / Math.max(1, sb.maxHp)),
      7
    );

    ctx.restore();
  }

  private renderSlumpBoss(ctx: CanvasRenderingContext2D): void {
    const sl = this.slumpBoss;
    if (sl.defeated) return;

    const sprite = this.enemySprites.get('slump_easter_boss');
    const time = performance.now() * 0.001;

    if (!sl.awakened) {
      ctx.save();
      ctx.translate(sl.shrineX, sl.shrineY);

      ctx.fillStyle = 'rgba(132, 204, 22, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, 92 + Math.sin(time * 2.2) * 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 92, -time * 0.45, -time * 0.45 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#1B2214';
      ctx.strokeStyle = '#84CC16';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 16, 58, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (sprite) {
        ctx.globalAlpha = 0.74 + Math.sin(time * 2.8) * 0.14;
        ctx.drawImage(sprite.canvas, -58, -104, 116, 116);
      }

      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillStyle = '#BEF264';
      ctx.fillText('??? · 10,000 HP · 210 DMG', 0, -112);
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText('EASTER EGG SHRINE · APPROACH OR HIT', 0, 64);
      ctx.restore();
      return;
    }

    if (sl.state === 'heavy_charge_windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x + sl.chargeDirX * 320, sl.y + sl.chargeDirY * 320);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sl.x, sl.y);

    if (sl.state === 'gloom_slam_windup') {
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
      ctx.fillStyle = 'rgba(132, 204, 22, 0.14)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 185, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (sl.state === 'drowsy_volley_windup') {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius + 16 + Math.sin(time * 10) * 5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.58)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius + 12 + Math.sin(time * 4.5) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, sl.radius * 0.78, sl.radius * 0.95, sl.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.scale(sl.facing, 1);
    if (sprite) {
      const sz = sl.radius * 2.65;
      ctx.drawImage(sprite.canvas, -sz / 2, -sz + sl.radius * 0.86, sz, sz);
    } else {
      ctx.fillStyle = '#84CC16';
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    if (sl.hitFlash > 0) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#BEF264';
    ctx.fillText('GLOOM SLUMBERER · 210 DMG', 0, -sl.radius - 26);

    const bw = 112;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(-bw / 2, -sl.radius - 18, bw, 8);
    ctx.fillStyle = '#84CC16';
    ctx.fillRect(
      -bw / 2,
      -sl.radius - 18,
      bw * Math.max(0, sl.hp / Math.max(1, sl.maxHp)),
      8
    );

    ctx.restore();
  }

  private renderBoss(ctx: CanvasRenderingContext2D): void {
    const b = this.boss;
    if (!b.active || b.defeated) return;

    if (b.state === 'leap_windup' || b.state === 'leap_air') {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.leapTargetX, b.leapTargetY, 160, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const airLift = b.state === 'leap_air' ? Math.sin((1 - b.stateTimer / 0.45) * Math.PI) * 110 : 0;

    ctx.save();
    ctx.translate(b.x, b.y);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, b.radius * 0.72, b.radius * 0.95, b.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -airLift);

    if (b.state === 'barrage_windup') {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : '#451A03';
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    for (let k = -2; k <= 2; k++) {
      ctx.moveTo(k * 18 - 10, -b.radius + 10);
      ctx.lineTo(k * 18, -b.radius - 16);
      ctx.lineTo(k * 18 + 10, -b.radius + 10);
    }
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-24, -14, 11, 0, Math.PI * 2);
    ctx.arc(24, -14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-22, -14, 4, 0, Math.PI * 2);
    ctx.arc(26, -14, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderBogGiant(ctx: CanvasRenderingContext2D): void {
    const g = this.bogGiant;
    if (!g.active || g.defeated) return;

    if (g.state === 'smash_windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.85)';
      ctx.fillStyle = 'rgba(132, 204, 22, 0.16)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 155, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(g.x, g.y);

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, g.radius * 0.72, g.radius * 0.95, g.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (g.state === 'barrage_windup') {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, g.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = g.hitFlash > 0 ? '#FFFFFF' : '#3F2E18';
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mossy ridge plates
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    for (let k = -2; k <= 2; k++) {
      ctx.moveTo(k * 14 - 8, -g.radius + 9);
      ctx.lineTo(k * 14, -g.radius - 11);
      ctx.lineTo(k * 14 + 8, -g.radius + 9);
    }
    ctx.fill();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(-18, -11, 9, 0, Math.PI * 2);
    ctx.arc(18, -11, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(-16, -11, 3.5, 0, Math.PI * 2);
    ctx.arc(20, -11, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderEvilBoss(ctx: CanvasRenderingContext2D): void {
    const eb = this.evilBoss;
    if (!eb.active || eb.defeated) return;

    const sprite =
      this.evilEnemySprites.get(eb.evilSpriteId) ??
      this.evilEvolutionSprites.get(eb.evilStage) ??
      this.evolutionSprites.get(eb.evilStage);
    const time = performance.now() * 0.001;

    if (eb.state === 'windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(eb.x, eb.y);
      ctx.lineTo(eb.x + Math.cos(eb.aimAngle) * 240, eb.y + Math.sin(eb.aimAngle) * 240);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(eb.x, eb.y);

    if (eb.kind === 'blight_lamp' && eb.state === 'beam') {
      ctx.save();
      ctx.rotate(eb.aimAngle);
      const beamLen = 330;
      const halfCone = 0.42;
      const grad = ctx.createRadialGradient(14, 0, 10, 14, 0, beamLen);
      grad.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
      grad.addColorStop(0.6, 'rgba(249, 115, 22, 0.24)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.arc(12, 0, beamLen, -halfCone, halfCone);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = eb.shieldTimer > 0 ? '#818CF8' : eb.accentColor;
    ctx.lineWidth = eb.shieldTimer > 0 ? 5 : 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, eb.radius + 11 + Math.sin(time * 7) * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(220, 38, 38, 0.38)';
    for (let s = 0; s < 6; s++) {
      const ang = time * 1.4 + (Math.PI * 2 * s) / 6;
      const rx = Math.cos(ang) * (eb.radius + 12);
      const ry = Math.sin(ang) * (eb.radius + 12);
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, eb.radius * 0.78, eb.radius * 0.95, eb.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.scale(eb.facing, 1);
    const sz = eb.radius * 2.6;
    if (sprite) {
      ctx.drawImage(sprite.canvas, -sz / 2, -sz + eb.radius * 0.86, sz, sz);
    } else {
      ctx.fillStyle = eb.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, eb.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    if (eb.hitFlash > 0) {
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, eb.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (
      (eb.kind === 'malice_visor' ||
        eb.kind === 'cosmic_eclipse' ||
        eb.kind === 'solar_fallen' ||
        eb.kind === 'omega_abyss') &&
      eb.state === 'orb_charge'
    ) {
      const prog = Math.max(0, Math.min(1, 1 - eb.stateTimer / 2.0));
      const ox = Math.cos(eb.aimAngle) * (eb.radius + 22);
      const oy = Math.sin(eb.aimAngle) * (eb.radius + 22);
      const orbR = 9 + prog * 24;
      ctx.fillStyle = 'rgba(168, 85, 247, 0.42)';
      ctx.beginPath();
      ctx.arc(ox, oy, orbR * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText(`EVIL · ${eb.name.toUpperCase()}`, 0, -eb.radius - 26);

    const bw = 96;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(-bw / 2, -eb.radius - 18, bw, 7);
    ctx.fillStyle = eb.accentColor;
    ctx.fillRect(
      -bw / 2,
      -eb.radius - 18,
      bw * Math.max(0, eb.hp / Math.max(1, eb.maxHp)),
      7
    );

    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const sprite =
      this.characterId === 'cyborg_cyclops'
        ? this.enemySprites.get('playable_cyclops') ?? this.enemySprites.get('crimson_cyclops')
        : this.characterId === 'golden_gentleman'
        ? this.enemySprites.get('golden_egg')
        : this.evolutionPath === 'commando' && p.stage.stage >= 5
        ? this.subclassEvolutionSprites.get(p.stage.stage)
        : this.evolutionPath === 'sniper' && p.stage.stage >= 5
        ? this.sniperEvolutionSprites.get(p.stage.stage)
        : this.evolutionPath === 'feral' && p.stage.stage >= 5
        ? this.feralEvolutionSprites.get(p.stage.stage)
        : this.evolutionPath === 'titan' && p.stage.stage >= 5
        ? this.titanEvolutionSprites.get(p.stage.stage)
        : this.evolutionSprites.get(p.stage.stage);
    const speedMag = Math.hypot(p.vx, p.vy);
    const hopOffset = speedMag > 20 ? Math.abs(Math.sin(p.hopPhase)) * 8 : Math.sin(p.hopPhase) * 2;
    const r = p.stage.radius;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (this.isSniperActive()) {
      // Tactical Sniper Laser Sightline (intensifies & pulses once past tap grace delay!)
      const isVisiblyCharging = p.isChargingSniper && p.sniperChargeTimer >= SNIPER_CHARGE_DELAY;
      const chargeProg = isVisiblyCharging
        ? Math.min(
            1,
            (p.sniperChargeTimer - SNIPER_CHARGE_DELAY) /
              Math.max(0.15, (p.stage.sniperChargeTime ?? 0.5) - SNIPER_CHARGE_DELAY)
          )
        : 0;
      ctx.save();
      ctx.rotate(p.aimAngle);
      const sightLen = p.stage.sniperIsRailgun ? (isVisiblyCharging ? 1200 : 760) : isVisiblyCharging ? 880 : 580;
      const grad = ctx.createLinearGradient(r, 0, sightLen, 0);
      const laserRgb =
        p.stage.stage === 7
          ? '56, 189, 248'
          : p.stage.stage === 6
          ? '244, 63, 94'
          : '163, 230, 53';
      grad.addColorStop(0, `rgba(${laserRgb}, ${0.58 + chargeProg * 0.38})`);
      grad.addColorStop(0.65, `rgba(${laserRgb}, ${0.22 + chargeProg * 0.45})`);
      grad.addColorStop(1, `rgba(${laserRgb}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = (p.stage.stage === 7 ? 2.6 : 2) + chargeProg * (p.stage.sniperIsRailgun ? 8 : 5);
      if (!isVisiblyCharging) {
        ctx.setLineDash([12, 8]);
      }
      ctx.beginPath();
      ctx.moveTo(r * 0.9, 0);
      ctx.lineTo(sightLen, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      if (isVisiblyCharging) {
        const muzzleR = 6 + chargeProg * 14;
        ctx.fillStyle = `rgba(${laserRgb}, ${0.35 + chargeProg * 0.45})`;
        ctx.beginPath();
        ctx.arc(r * 0.9, 0, muzzleR * 1.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(r * 0.9, 0, muzzleR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeProg);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.characterId === 'frog' && p.stage.stage === 2) {
      // Lamp Scout directional 1 DPS light beam cone
      ctx.save();
      ctx.rotate(p.aimAngle);
      const beamLen = 260;
      const halfCone = 0.5;
      const grad = ctx.createRadialGradient(12, 0, 8, 12, 0, beamLen);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
      grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.16)');
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.arc(10, 0, beamLen, -halfCone, halfCone);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(10 + Math.cos(-halfCone) * beamLen, Math.sin(-halfCone) * beamLen);
      ctx.moveTo(10, 0);
      ctx.lineTo(10 + Math.cos(halfCone) * beamLen, Math.sin(halfCone) * beamLen);
      ctx.stroke();
      ctx.restore();
    }

    if (
      this.characterId !== 'frog' ||
      p.stage.stage >= 8 ||
      p.stage.stage >= getMaxStageForPath(this.evolutionPath, this.characterId)
    ) {
      ctx.strokeStyle = p.stage.accentColor;
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 14 + Math.sin(performance.now() * 0.006) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.7)';
      ctx.lineWidth = p.shield >= 2 ? 4.5 : 3;
      ctx.beginPath();
      ctx.arc(0, -4, r + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.chillTimer > 0) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -4, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.78, r * 0.92, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    ctx.save();
    ctx.translate(0, -hopOffset);
    ctx.scale(p.facing * p.squashX, p.squashY);

    const drawSize = r * 2.55;
    if (sprite) {
      ctx.drawImage(sprite.canvas, -drawSize / 2, -drawSize + r * 0.85, drawSize, drawSize);
    } else {
      ctx.fillStyle = p.stage.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.hitFlash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.fillRect(-drawSize, -drawSize, drawSize * 2, drawSize * 2);
    }
    ctx.restore();

    // Cyber Visor 2s Charge Orb visual in front of frog
    if (this.evolutionPath === 'psionic' && p.stage.stage === 12 && p.isChargingOrb) {
      const prog = Math.min(1, p.cyberChargeTimer / 2.0);
      const orbDist = r + 20;
      const ox = Math.cos(p.aimAngle) * orbDist;
      const oy = Math.sin(p.aimAngle) * orbDist - hopOffset * 0.5;
      const orbR = 8 + prog * 26;

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      ctx.stroke();

      ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
      ctx.beginPath();
      ctx.arc(ox, oy, orbR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#A855F7';
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F0FDFA';
      ctx.beginPath();
      ctx.arc(ox, oy, orbR * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderMeleeSlashes(ctx: CanvasRenderingContext2D): void {
    for (const s of this.meleeSlashes) {
      const prog = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = alpha;

      const startAng = s.angle - s.arc / 2;
      const endAng = s.angle + s.arc / 2;

      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s.radius, startAng, endAng);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.style === 'pan' ? '#F8FAFC' : s.color;
      ctx.lineWidth = s.style === 'pan' ? 10 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.92, startAng, endAng);
      ctx.stroke();

      // Draw swinging cast-iron frying pan for Mire Chef
      if (s.style === 'pan') {
        const panAng = startAng + s.arc * prog;
        ctx.save();
        ctx.rotate(panAng);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(28, 0);
        ctx.lineTo(s.radius * 0.68, 0);
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.radius * 0.78, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(s.radius * 0.78, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  private renderPlayerBolts(ctx: CanvasRenderingContext2D): void {
    for (const b of this.playerBolts) {
      if (b.kind === 'egg') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = '#FEFCE8';
        ctx.strokeStyle = '#A16207';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.radius * 1.15, b.radius * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(-2, -1, b.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.kind === 'electric') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 1.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#ECFEFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Jagged lightning spark prongs
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        const j1 = Math.sin(b.rot * 3) * 5;
        ctx.beginPath();
        ctx.moveTo(-b.radius - 5, j1);
        ctx.lineTo(0, -4);
        ctx.lineTo(b.radius + 5, -j1);
        ctx.stroke();
        ctx.restore();
      } else if (b.kind === 'cyber_orb') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 1.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#9333EA';
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F0FDFA';
        ctx.beginPath();
        ctx.arc(-b.radius * 0.2, -b.radius * 0.2, b.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.kind === 'brain_wave') {
        const travelAngle = Math.atan2(b.vy, b.vx);
        const waveR = b.radius;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(travelAngle);

        // Soft psychic aura behind wave
        ctx.fillStyle = 'rgba(232, 121, 249, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, waveR * 1.15, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.fill();

        // Outer magenta psionic crescent
        ctx.strokeStyle = '#E879F9';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-waveR * 0.28, 0, waveR, -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();

        // Trailing violet resonance arc
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.78)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(-waveR * 0.62, 0, waveR * 0.76, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.stroke();

        // Oscillating neural brainwave crest
        ctx.strokeStyle = '#FDF4FF';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          const t = -0.4 + (s / steps) * 0.8;
          const arcAng = t * Math.PI;
          const ripple = Math.sin(s * 1.9 + b.rot) * 4.5;
          const wx = -waveR * 0.28 + Math.cos(arcAng) * (waveR + ripple);
          const wy = Math.sin(arcAng) * (waveR + ripple);
          if (s === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
        ctx.restore();
      } else if (
        b.kind === 'gatling' ||
        b.kind === 'magma_gatling' ||
        b.kind === 'feral_rotary' ||
        b.kind === 'volt_gatling' ||
        b.kind === 'crimson_storm'
      ) {
        const travelAngle = Math.atan2(b.vy, b.vx);
        const len =
          b.kind === 'crimson_storm' ? 28 : b.kind === 'volt_gatling' || b.kind === 'feral_rotary' ? 24 : 20;
        const thick = b.radius * 0.65;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(travelAngle);

        ctx.fillStyle =
          b.kind === 'crimson_storm'
            ? 'rgba(239, 68, 68, 0.34)'
            : b.kind === 'volt_gatling'
            ? 'rgba(34, 211, 238, 0.32)'
            : b.kind === 'feral_rotary'
            ? 'rgba(192, 132, 252, 0.3)'
            : b.kind === 'magma_gatling'
            ? 'rgba(249, 115, 22, 0.32)'
            : 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.9, thick * 1.65, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.color;
        ctx.strokeStyle =
          b.kind === 'crimson_storm'
            ? '#FEE2E2'
            : b.kind === 'volt_gatling'
            ? '#ECFEFF'
            : b.kind === 'feral_rotary'
            ? '#F3E8FF'
            : '#1C1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-len * 0.5, -thick * 0.6, len, thick * 1.2, thick * 0.6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(len * 0.18, 0, len * 0.22, thick * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (
        b.kind === 'sniper' ||
        b.kind === 'crimson_sniper' ||
        b.kind === 'volt_sniper'
      ) {
        const travelAngle = Math.atan2(b.vy, b.vx);
        const len = b.kind === 'volt_sniper' ? 58 : b.kind === 'crimson_sniper' ? 48 : 42;
        const thick = b.isCrit ? 8 : 6;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(travelAngle);

        // Long glowing supersonic contrail
        ctx.fillStyle =
          b.kind === 'volt_sniper'
            ? 'rgba(56, 189, 248, 0.32)'
            : b.kind === 'crimson_sniper'
            ? 'rgba(244, 63, 94, 0.32)'
            : 'rgba(163, 230, 53, 0.3)';
        ctx.beginPath();
        ctx.ellipse(-len * 0.25, 0, len * 1.15, thick * 1.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Razor-sharp armor-piercing slug/rail
        ctx.fillStyle = b.color;
        ctx.strokeStyle = b.isCrit ? '#FEF08A' : '#FFFFFF';
        ctx.lineWidth = b.isCrit ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(len * 0.62, 0);
        ctx.lineTo(-len * 0.45, -thick * 0.55);
        ctx.lineTo(-len * 0.55, 0);
        ctx.lineTo(-len * 0.45, thick * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bright tracer core
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(len * 0.14, 0, len * 0.28, thick * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.kind === 'optic_laser') {
        const travelAngle = Math.atan2(b.vy, b.vx);
        const len = 36;
        const thick = b.radius * 0.52;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(travelAngle);

        ctx.fillStyle = b.color === '#3B82F6' ? 'rgba(59, 130, 246, 0.32)' : 'rgba(239, 68, 68, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.85, thick * 1.65, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-len * 0.5, -thick * 0.55, len, thick * 1.1, thick * 0.55);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(len * 0.14, 0, len * 0.24, thick * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.kind === 'golden_orb') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#422006';
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#161410';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(b.x - 2, b.y - 2, b.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderEnemyProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const pr of this.enemyProjectiles) {
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = pr.rimColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private renderRailgunBeams(ctx: CanvasRenderingContext2D): void {
    for (const beam of this.railgunBeams) {
      const alpha = Math.max(0, beam.life / beam.maxLife);
      const dx = beam.x2 - beam.x1;
      const dy = beam.y2 - beam.y1;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(beam.x1, beam.y1);
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;

      // Outer electric Railgun shock envelope
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.lineWidth = beam.width * (1.35 + (1 - alpha) * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Main plasma rail core
      ctx.strokeStyle = beam.charged ? '#38BDF8' : '#7DD3FC';
      ctx.lineWidth = beam.width * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Inner white-hot laser core
      ctx.strokeStyle = '#F0F9FF';
      ctx.lineWidth = Math.max(3, beam.width * 0.26);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Crackling electric helix along the straight beam
      if (beam.charged) {
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const segs = 22;
        for (let s = 0; s <= segs; s++) {
          const bx = (s / segs) * len;
          const by = s === 0 || s === segs ? 0 : (Math.random() - 0.5) * beam.width * 1.1;
          if (s === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
      }

      // Muzzle burst flash
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(0, 0, beam.width * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private renderZapArcs(ctx: CanvasRenderingContext2D): void {
    for (const z of this.zapArcs) {
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(z.x1, z.y1);
      const midX = (z.x1 + z.x2) / 2 + (Math.random() - 0.5) * 26;
      const midY = (z.y1 + z.y2) / 2 + (Math.random() - 0.5) * 26;
      ctx.lineTo(midX, midY);
      ctx.lineTo(z.x2, z.y2);
      ctx.stroke();
    }
  }

  private renderShockRings(ctx: CanvasRenderingContext2D): void {
    for (const r of this.shockRings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(14 * ft.scale)}px "Bricolage Grotesque", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#161410';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}

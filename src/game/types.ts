import type { EnemySpriteId } from './evolution';

export type GameStatus =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'BRANCH_CHOICE'
  | 'CHAPTER_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type GameMode = 'arena' | 'story' | 'sandbox';

export type SandboxMapId = 'default' | 'white' | 'city';

export type EnemyTraitVariant =
  | 'standard'
  | 'swift'
  | 'armored'
  | 'alpha'
  | 'relentless'
  | 'giant';

export type SandboxBossKind =
  | 'bog_giant'
  | 'bog_colossus'
  | 'golden_egg'
  | 'cyborg_cyclops'
  | 'gloom_slumberer'
  | 'evil_boss';

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'insane' | 'extreme';

export type EvolutionPath = 'psionic' | 'commando' | 'sniper' | 'feral' | 'titan';

export type PlayableCharacterId = 'frog' | 'cyborg_cyclops' | 'golden_gentleman';

export type MudTier = 'small' | 'rich' | 'golden';

export interface HudSnapshot {
  status: GameStatus;
  mode: GameMode;
  sandboxMap: SandboxMapId;
  sandboxAutoSpawn: boolean;
  sandboxGodMode: boolean;
  difficulty: DifficultyLevel;
  characterId: PlayableCharacterId;
  evolutionPath: EvolutionPath;
  stage: number;
  maxStage: number;
  stageName: string;
  stagePerk: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  playerDamageReduction: number;
  mud: number;
  nextStageMud: number | null;
  prevStageMud: number;
  strength: number;
  score: number;
  highScore: number;
  combo: number;
  mudCollectedCount: number;
  enemiesCrushed: number;
  dashCooldownRatio: number;
  slamCooldownRatio: number;
  boltCooldownRatio: number;
  attackChargeRatio: number;
  attackLabel: string;
  slamUnlocked: boolean;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossName: string;
  giantActive: boolean;
  giantHp: number;
  giantMaxHp: number;
  giantName: string;
  easterEggActive: boolean;
  easterEggDefeated: boolean;
  easterEggHp: number;
  easterEggMaxHp: number;
  easterEggName: string;
  secretBossActive: boolean;
  secretBossDefeated: boolean;
  secretBossHp: number;
  secretBossMaxHp: number;
  secretBossName: string;
  slumpBossActive: boolean;
  slumpBossDefeated: boolean;
  slumpBossHp: number;
  slumpBossMaxHp: number;
  slumpBossName: string;
  storyChapter: number;
  storyTotalChapters: number;
  storyChapterTitle: string;
  storyObjective: string;
  storyEvilBossActive: boolean;
  storyEvilBossName: string;
  storyEvilBossSubtitle: string;
  storyEvilBossStage: number;
  storyEvilBossSpriteId?: EnemySpriteId;
  storyEvilBossHp: number;
  storyEvilBossMaxHp: number;
  storyVictoryLine: string;
  storyDialogue: {
    speaker: string;
    text: string;
    evilStage: number;
    evilSpriteId?: EnemySpriteId;
    timer: number;
  } | null;
  completedChapters: number[];
  endlessMode: boolean;
  elapsedSeconds: number;
  unlockedAchievements: string[];
  achievementToast: {
    id: string;
    name: string;
    description: string;
    timer: number;
  } | null;
  evolutionToast: {
    stage: number;
    name: string;
    perk: string;
    timer: number;
  } | null;
}

export interface MinimapBlip {
  nx: number;
  ny: number;
  kind:
    | 'player'
    | 'golden'
    | 'boss'
    | 'giant'
    | 'threat'
    | 'easter_egg'
    | 'secret_shrine'
    | 'slump_boss'
    | 'evil_boss';
}

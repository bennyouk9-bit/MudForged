import { useCallback, useEffect, useRef, useState } from 'react';
import { BranchChoiceModal } from './components/BranchChoiceModal';
import { GameHud } from './components/GameHud';
import { GameModal } from './components/GameModal';
import { SandboxSpawnableKind } from './components/SandboxDrawer';
import { TitleScreen } from './components/TitleScreen';
import { loadUnlockedAchievements } from './game/achievements';
import { soundEngine } from './game/audio';
import { MudGameEngine } from './game/engine';
import { EnemySpriteDef, EVOLUTION_STAGES } from './game/evolution';
import { loadAllSprites, ProcessedSprite } from './game/spriteProcessor';
import { loadCompletedChapters, STORY_CHAPTERS } from './game/story';
import {
  DifficultyLevel,
  EnemyTraitVariant,
  EvolutionPath,
  HudSnapshot,
  MinimapBlip,
  PlayableCharacterId,
  SandboxBossKind,
  SandboxMapId,
} from './game/types';

const DIFFICULTY_STORAGE_KEY = 'mudforged_difficulty_v1';
const CHARACTER_STORAGE_KEY = 'mudforged_character_v1';

const INITIAL_HUD: HudSnapshot = {
  status: 'TITLE_MENU',
  mode: 'arena',
  sandboxMap: 'default',
  sandboxAutoSpawn: true,
  sandboxGodMode: false,
  characterId: 'frog',
  difficulty: 'easy',
  evolutionPath: 'psionic',
  stage: 1,
  maxStage: EVOLUTION_STAGES.length,
  stageName: EVOLUTION_STAGES[0].name,
  stagePerk: EVOLUTION_STAGES[0].perk,
  accentColor: EVOLUTION_STAGES[0].accentColor,
  hp: EVOLUTION_STAGES[0].maxHp,
  maxHp: EVOLUTION_STAGES[0].maxHp,
  shield: 0,
  maxShield: 0,
  playerDamageReduction: 0,
  mud: 0,
  nextStageMud: EVOLUTION_STAGES[1].requiredMud,
  prevStageMud: 0,
  strength: EVOLUTION_STAGES[0].strength,
  score: 0,
  highScore: 0,
  combo: 0,
  mudCollectedCount: 0,
  enemiesCrushed: 0,
  dashCooldownRatio: 0,
  slamCooldownRatio: 0,
  boltCooldownRatio: 0,
  attackChargeRatio: 0,
  attackLabel: 'Melee',
  slamUnlocked: false,
  bossActive: false,
  bossHp: 0,
  bossMaxHp: 3500,
  bossName: 'Bog Colossus',
  giantActive: false,
  giantHp: 0,
  giantMaxHp: 1500,
  giantName: 'Bog Giant',
  easterEggActive: false,
  easterEggDefeated: false,
  easterEggHp: 1000,
  easterEggMaxHp: 1000,
  easterEggName: 'Golden Gentleman',
  secretBossActive: false,
  secretBossDefeated: false,
  secretBossHp: 3000,
  secretBossMaxHp: 3000,
  secretBossName: 'Cyborg Cyclops',
  slumpBossActive: false,
  slumpBossDefeated: false,
  slumpBossHp: 10000,
  slumpBossMaxHp: 10000,
  slumpBossName: 'Gloom Slumberer',
  storyChapter: 1,
  storyTotalChapters: STORY_CHAPTERS.length,
  storyChapterTitle: STORY_CHAPTERS[0].title,
  storyObjective: '',
  storyEvilBossActive: false,
  storyEvilBossName: STORY_CHAPTERS[0].evilName,
  storyEvilBossSubtitle: STORY_CHAPTERS[0].evilSubtitle,
  storyEvilBossStage: STORY_CHAPTERS[0].evilStage,
  storyEvilBossSpriteId: STORY_CHAPTERS[0].evilSpriteId,
  storyEvilBossHp: STORY_CHAPTERS[0].baseHp,
  storyEvilBossMaxHp: STORY_CHAPTERS[0].baseHp,
  storyVictoryLine: STORY_CHAPTERS[0].victoryLine,
  storyDialogue: null,
  completedChapters: [],
  endlessMode: false,
  elapsedSeconds: 0,
  unlockedAchievements: [],
  achievementToast: null,
  evolutionToast: null,
};

function validateCharacterId(
  id: PlayableCharacterId,
  unlockedAchievements: string[]
): PlayableCharacterId {
  if (id === 'cyborg_cyclops' && unlockedAchievements.includes('tough_lad')) {
    return 'cyborg_cyclops';
  }
  if (id === 'golden_gentleman' && unlockedAchievements.includes('golden_hunter')) {
    return 'golden_gentleman';
  }
  return 'frog';
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MudGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [blips, setBlips] = useState<MinimapBlip[]>([]);
  const [sprites, setSprites] = useState<Map<number, ProcessedSprite>>(() => new Map());
  const [subclassSprites, setSubclassSprites] = useState<Map<number, ProcessedSprite>>(
    () => new Map()
  );
  const [sniperSprites, setSniperSprites] = useState<Map<number, ProcessedSprite>>(
    () => new Map()
  );
  const [feralSprites, setFeralSprites] = useState<Map<number, ProcessedSprite>>(
    () => new Map()
  );
  const [titanSprites, setTitanSprites] = useState<Map<number, ProcessedSprite>>(
    () => new Map()
  );
  const [evilSprites, setEvilSprites] = useState<Map<number, ProcessedSprite>>(() => new Map());
  const [enemySprites, setEnemySprites] = useState<Map<EnemySpriteDef['id'], ProcessedSprite>>(
    () => new Map()
  );
  const [evilEnemySprites, setEvilEnemySprites] = useState<
    Map<EnemySpriteDef['id'], ProcessedSprite>
  >(() => new Map());
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(() => {
    try {
      const saved = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
      if (
        saved === 'easy' ||
        saved === 'normal' ||
        saved === 'hard' ||
        saved === 'insane' ||
        saved === 'extreme'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    return 'easy';
  });
  const [characterId, setCharacterId] = useState<PlayableCharacterId>(() => {
    try {
      const saved = localStorage.getItem(CHARACTER_STORAGE_KEY);
      if (saved === 'frog' || saved === 'cyborg_cyclops' || saved === 'golden_gentleman') {
        return validateCharacterId(saved, loadUnlockedAchievements());
      }
    } catch {
      // Ignore storage error
    }
    return 'frog';
  });

  const unlockedAchievementsList =
    hud.unlockedAchievements.length > 0 ? hud.unlockedAchievements : loadUnlockedAchievements();
  const validCharacterId = validateCharacterId(characterId, unlockedAchievementsList);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new MudGameEngine(canvas, (snapshot, nextBlips) => {
      setHud(snapshot);
      setBlips(nextBlips);
    });
    engine.setCharacter(validCharacterId);
    engineRef.current = engine;
    engine.startLoop();

    void loadAllSprites().then((bundle) => {
      if (cancelled) return;
      setSprites(bundle.evolution);
      setSubclassSprites(bundle.subclassEvolution);
      setSniperSprites(bundle.sniperEvolution);
      setFeralSprites(bundle.feralEvolution);
      setTitanSprites(bundle.titanEvolution);
      setEvilSprites(bundle.evilEvolution);
      setEnemySprites(bundle.enemies);
      setEvilEnemySprites(bundle.evilEnemies);
      engine.setSprites(bundle);
    });

    return () => {
      cancelled = true;
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setCharacter(validCharacterId);
  }, [validCharacterId]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleChangeDifficulty = useCallback((nextDiff: DifficultyLevel) => {
    setDifficulty(nextDiff);
    try {
      localStorage.setItem(DIFFICULTY_STORAGE_KEY, nextDiff);
    } catch {
      // Ignore storage error
    }
    engineRef.current?.setDifficulty(nextDiff);
  }, []);

  const handleChangeCharacter = useCallback(
    (nextCharacter: PlayableCharacterId) => {
      const validated = validateCharacterId(nextCharacter, unlockedAchievementsList);
      setCharacterId(validated);
      try {
        localStorage.setItem(CHARACTER_STORAGE_KEY, validated);
      } catch {
        // Ignore storage error
      }
      engineRef.current?.setCharacter(validated);
    },
    [unlockedAchievementsList]
  );

  const handleStart = useCallback(() => {
    engineRef.current?.startNewGame(difficulty, validCharacterId);
  }, [difficulty, validCharacterId]);

  const handleStartStory = useCallback(
    (chapterNumber: number) => {
      engineRef.current?.startStoryChapter(chapterNumber, difficulty, validCharacterId);
    },
    [difficulty, validCharacterId]
  );

  const handleStartSandbox = useCallback(
    (config: {
      mapId: SandboxMapId;
      characterId: PlayableCharacterId;
      evolutionPath: EvolutionPath;
      stage: number;
      autoSpawn: boolean;
      godMode: boolean;
    }) => {
      engineRef.current?.startSandbox({
        ...config,
        difficulty,
      });
    },
    [difficulty]
  );

  const handleSandboxPreviewMap = useCallback((mapId: SandboxMapId | null) => {
    engineRef.current?.setSandboxPreviewMap(mapId);
  }, []);

  const handleSandboxSetMap = useCallback((mapId: SandboxMapId) => {
    engineRef.current?.setSandboxMap(mapId);
  }, []);

  const handleSandboxSetEvolution = useCallback(
    (nextChar: PlayableCharacterId, path: EvolutionPath, stage: number) => {
      engineRef.current?.setSandboxEvolution(nextChar, path, stage);
    },
    []
  );

  const handleSandboxSpawnEnemy = useCallback(
    (kind: SandboxSpawnableKind, variant: EnemyTraitVariant, count: number) => {
      engineRef.current?.sandboxSpawnEnemy(kind, variant, count);
    },
    []
  );

  const handleSandboxSpawnBoss = useCallback(
    (bossKind: SandboxBossKind, storyChapterNum?: number) => {
      engineRef.current?.sandboxSpawnBoss(bossKind, storyChapterNum);
    },
    []
  );

  const handleSandboxClearEnemies = useCallback(() => {
    engineRef.current?.sandboxClearEnemies();
  }, []);

  const handleSandboxToggleAutoSpawn = useCallback(() => {
    engineRef.current?.sandboxToggleAutoSpawn();
  }, []);

  const handleSandboxToggleGodMode = useCallback(() => {
    engineRef.current?.sandboxToggleGodMode();
  }, []);

  const handleSandboxHealPlayer = useCallback(() => {
    engineRef.current?.sandboxHealPlayer();
  }, []);

  const handleNextChapter = useCallback(() => {
    engineRef.current?.advanceStoryChapter();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleRestart = useCallback(() => {
    if (hud.mode === 'story') {
      engineRef.current?.startStoryChapter(hud.storyChapter, difficulty, validCharacterId);
    } else if (hud.mode === 'sandbox') {
      engineRef.current?.startSandbox({
        mapId: hud.sandboxMap,
        difficulty,
        characterId: hud.characterId,
        evolutionPath: hud.evolutionPath,
        stage: hud.stage,
        autoSpawn: hud.sandboxAutoSpawn,
        godMode: hud.sandboxGodMode,
      });
    } else {
      engineRef.current?.startNewGame(difficulty, validCharacterId);
    }
  }, [
    difficulty,
    hud.characterId,
    hud.evolutionPath,
    hud.mode,
    hud.sandboxAutoSpawn,
    hud.sandboxGodMode,
    hud.sandboxMap,
    hud.stage,
    hud.storyChapter,
    validCharacterId,
  ]);

  const handleContinueEndless = useCallback(() => {
    engineRef.current?.continueEndless();
  }, []);

  const handleReturnTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleSlam = useCallback(() => {
    engineRef.current?.triggerSlam();
  }, []);

  const handleBolt = useCallback(() => {
    engineRef.current?.triggerBolt(true);
  }, []);

  const handleAttackHoldChange = useCallback((held: boolean) => {
    engineRef.current?.setAttackHeld(held);
  }, []);

  const handleChooseBranch = useCallback((path: EvolutionPath) => {
    engineRef.current?.chooseEvolutionBranch(path);
  }, []);

  const handleJoystickChange = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystickInput(x, y);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#161410]">
      <canvas ref={canvasRef} className="block w-full h-full touch-none" />

      {hud.status === 'TITLE_MENU' && (
        <TitleScreen
          sprites={sprites}
          subclassSprites={subclassSprites}
          sniperSprites={sniperSprites}
          feralSprites={feralSprites}
          titanSprites={titanSprites}
          evilSprites={evilSprites}
          enemySprites={enemySprites}
          evilEnemySprites={evilEnemySprites}
          difficulty={difficulty}
          onChangeDifficulty={handleChangeDifficulty}
          characterId={validCharacterId}
          onChangeCharacter={handleChangeCharacter}
          highScore={hud.highScore}
          unlockedAchievements={unlockedAchievementsList}
          completedChapters={
            hud.completedChapters.length > 0 ? hud.completedChapters : loadCompletedChapters()
          }
          muted={muted}
          onToggleMute={handleToggleMute}
          onStart={handleStart}
          onStartStory={handleStartStory}
          onStartSandbox={handleStartSandbox}
          onSandboxPreviewMap={handleSandboxPreviewMap}
        />
      )}

      {hud.status !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          blips={blips}
          sprites={sprites}
          subclassSprites={subclassSprites}
          sniperSprites={sniperSprites}
          feralSprites={feralSprites}
          titanSprites={titanSprites}
          evilSprites={evilSprites}
          enemySprites={enemySprites}
          evilEnemySprites={evilEnemySprites}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onDash={handleDash}
          onSlam={handleSlam}
          onBolt={handleBolt}
          onAttackHoldChange={handleAttackHoldChange}
          onJoystickChange={handleJoystickChange}
          onSandboxSetMap={handleSandboxSetMap}
          onSandboxSetEvolution={handleSandboxSetEvolution}
          onSandboxSpawnEnemy={handleSandboxSpawnEnemy}
          onSandboxSpawnBoss={handleSandboxSpawnBoss}
          onSandboxClearEnemies={handleSandboxClearEnemies}
          onSandboxToggleAutoSpawn={handleSandboxToggleAutoSpawn}
          onSandboxToggleGodMode={handleSandboxToggleGodMode}
          onSandboxHealPlayer={handleSandboxHealPlayer}
        />
      )}

      <BranchChoiceModal
        hud={hud}
        sprites={sprites}
        subclassSprites={subclassSprites}
        sniperSprites={sniperSprites}
        feralSprites={feralSprites}
        titanSprites={titanSprites}
        onChoose={handleChooseBranch}
      />

      <GameModal
        hud={hud}
        sprites={sprites}
        subclassSprites={subclassSprites}
        sniperSprites={sniperSprites}
        feralSprites={feralSprites}
        titanSprites={titanSprites}
        evilSprites={evilSprites}
        enemySprites={enemySprites}
        evilEnemySprites={evilEnemySprites}
        onResume={handlePause}
        onRestart={handleRestart}
        onContinueEndless={handleContinueEndless}
        onNextChapter={handleNextChapter}
        onReturnTitle={handleReturnTitle}
      />
    </main>
  );
}

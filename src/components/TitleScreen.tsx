import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  FlaskConical,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievements';
import {
  COMMANDO_SUBCLASS_STAGES,
  CYBORG_CYCLOPS_STAGES,
  DIFFICULTY_CONFIGS,
  ENEMY_SPRITES,
  EnemySpriteDef,
  EVOLUTION_STAGES,
  FERAL_SUBCLASS_STAGES,
  GOLDEN_GENTLEMAN_STAGES,
  PLAYABLE_CHARACTERS,
  SNIPER_SUBCLASS_STAGES,
  TITAN_SUBCLASS_STAGES,
} from '../game/evolution';
import { ProcessedSprite } from '../game/spriteProcessor';
import { STORY_CHAPTERS } from '../game/story';
import {
  DifficultyLevel,
  EvolutionPath,
  PlayableCharacterId,
  SandboxMapId,
} from '../game/types';

interface TitleScreenProps {
  sprites: Map<number, ProcessedSprite>;
  subclassSprites: Map<number, ProcessedSprite>;
  sniperSprites: Map<number, ProcessedSprite>;
  feralSprites: Map<number, ProcessedSprite>;
  titanSprites: Map<number, ProcessedSprite>;
  evilSprites: Map<number, ProcessedSprite>;
  enemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  evilEnemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (difficulty: DifficultyLevel) => void;
  characterId: PlayableCharacterId;
  onChangeCharacter: (id: PlayableCharacterId) => void;
  highScore: number;
  unlockedAchievements: string[];
  completedChapters: number[];
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onStartStory: (chapterNumber: number) => void;
  onStartSandbox: (config: {
    mapId: SandboxMapId;
    characterId: PlayableCharacterId;
    evolutionPath: EvolutionPath;
    stage: number;
    autoSpawn: boolean;
    godMode: boolean;
  }) => void;
  onSandboxPreviewMap: (mapId: SandboxMapId | null) => void;
}

const DIFFICULTY_ORDER: DifficultyLevel[] = ['easy', 'normal', 'hard', 'insane', 'extreme'];

const SANDBOX_LINEAGES: { id: EvolutionPath; label: string; color: string }[] = [
  { id: 'psionic', label: 'Psionic (1–16)', color: '#E879F9' },
  { id: 'commando', label: 'Commando (5–12)', color: '#FB923C' },
  { id: 'sniper', label: 'Snipers (5–7)', color: '#38BDF8' },
  { id: 'feral', label: 'Feral (5–13)', color: '#FCA5A5' },
  { id: 'titan', label: 'Titan (5–17)', color: '#BEF264' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  sprites,
  subclassSprites,
  sniperSprites,
  feralSprites,
  titanSprites,
  evilSprites,
  enemySprites,
  evilEnemySprites,
  difficulty,
  onChangeDifficulty,
  characterId,
  onChangeCharacter,
  highScore,
  unlockedAchievements,
  completedChapters,
  muted,
  onToggleMute,
  onStart,
  onStartStory,
  onStartSandbox,
  onSandboxPreviewMap,
}) => {
  const [activeTab, setActiveTab] = useState<'play' | 'story' | 'sandbox' | 'achievement'>('play');
  const [selectedChapter, setSelectedChapter] = useState<number>(() => {
    const nextUnfinished = STORY_CHAPTERS.find((c) => !completedChapters.includes(c.chapter));
    return nextUnfinished ? nextUnfinished.chapter : 1;
  });
  const [sandboxMap, setSandboxMap] = useState<SandboxMapId>('default');
  const [sandboxChar, setSandboxChar] = useState<PlayableCharacterId>('frog');
  const [sandboxPath, setSandboxPath] = useState<EvolutionPath>('psionic');
  const [sandboxStage, setSandboxStage] = useState<number>(1);
  const [sandboxAutoSpawn, setSandboxAutoSpawn] = useState<boolean>(true);
  const [sandboxGodMode, setSandboxGodMode] = useState<boolean>(false);

  useEffect(() => {
    onSandboxPreviewMap(activeTab === 'sandbox' ? sandboxMap : null);
  }, [activeTab, sandboxMap, onSandboxPreviewMap]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab === 'achievement') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        if (document.activeElement instanceof HTMLInputElement) return;
        e.preventDefault();
        if (activeTab === 'story') {
          onStartStory(selectedChapter);
        } else if (activeTab === 'sandbox') {
          onStartSandbox({
            mapId: sandboxMap,
            characterId: sandboxChar,
            evolutionPath: sandboxPath,
            stage: sandboxStage,
            autoSpawn: sandboxAutoSpawn,
            godMode: sandboxGodMode,
          });
        } else {
          onStart();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    onStart,
    onStartStory,
    onStartSandbox,
    selectedChapter,
    sandboxMap,
    sandboxChar,
    sandboxPath,
    sandboxStage,
    sandboxAutoSpawn,
    sandboxGodMode,
  ]);

  const unlockedSet = new Set(unlockedAchievements);
  const completedSet = new Set(completedChapters);

  const diffIndex = Math.max(0, DIFFICULTY_ORDER.indexOf(difficulty));
  const diffConfig = DIFFICULTY_CONFIGS[difficulty];
  const currentStoryChapter =
    STORY_CHAPTERS.find((c) => c.chapter === selectedChapter) ?? STORY_CHAPTERS[0];

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-10 overflow-y-auto transition-colors ${
        activeTab === 'sandbox' && sandboxMap === 'white' ? 'bg-[#161410]/88' : 'bg-[#161410]/74'
      }`}
    >
      {/* Top quiet utility bar */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 text-xs text-[#C7BCAE] tracking-wide">
          <span>Swamp Arena</span>
          <span aria-hidden="true">·</span>
          <span>49 Evolution Forms · 5 Lineages</span>
          {highScore > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#FACC15]">
                Best {highScore.toLocaleString()}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#241E17] border border-[#3E3427] text-[#F4EFE6] hover:bg-[#31281E] transition-colors focus-visible:outline-2 focus-visible:outline-[#F59E0B] cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Main focal anchor over calm negative space */}
      <div className="max-w-5xl w-full my-auto py-4 space-y-5">
        <div className="space-y-2.5">
          <svg
            viewBox="0 0 540 96"
            className="w-full max-w-[400px] h-auto overflow-visible"
            role="img"
            aria-label="Mudforged"
          >
            <defs>
              <linearGradient id="mudTitleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#9A5B13" />
              </linearGradient>
            </defs>
            <text
              x="0"
              y="74"
              fill="#161410"
              stroke="#161410"
              strokeWidth="12"
              strokeLinejoin="round"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="76"
              letterSpacing="-2"
            >
              MUDFORGED
            </text>
            <text
              x="0"
              y="74"
              fill="url(#mudTitleGrad)"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="76"
              letterSpacing="-2"
            >
              MUDFORGED
            </text>
          </svg>

          <p className="max-w-xl text-sm md:text-base text-[#D9D0C1] leading-relaxed">
            Collect mud across the swamp to evolve through 49 frog forms across five lineages, confront evil rivals and all 49 frog enemies in Story Mode, or hunt the Bog Giant, Bog Colossus, and hidden shrine bosses.
          </p>
        </div>

        {/* Main Menu Tabs: Arena | Story Mode | Sandbox | Achievement */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#1F1A13]/95 border border-[#3B3124]">
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'play'
                ? 'bg-[#F59E0B] text-[#161410]'
                : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>Arena</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('story')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'story'
                ? 'bg-[#DC2626] text-[#FEF2F2]'
                : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Story Mode</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                activeTab === 'story' ? 'text-[#FEE2E2]/90' : 'text-[#F87171]'
              }`}
            >
              {completedSet.size}/{STORY_CHAPTERS.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sandbox')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'sandbox'
                ? 'bg-[#0284C7] text-[#F0F9FF]'
                : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>Sandbox</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('achievement')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'achievement'
                ? 'bg-[#F59E0B] text-[#161410]'
                : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Achievement</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                activeTab === 'achievement' ? 'text-[#161410]/80' : 'text-[#FACC15]'
              }`}
            >
              {unlockedSet.size}/{ACHIEVEMENTS.length}
            </span>
          </button>
        </div>

        {(activeTab === 'play' || activeTab === 'story') && (
          <div className="space-y-1.5 max-w-4xl">
            <div className="flex items-center justify-between text-xs text-[#A89B87]">
              <span>Playable Character</span>
              <span className="font-mono text-[#D9D0C1]">
                Defeat bosses to unlock their achievements &amp; play as them
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PLAYABLE_CHARACTERS.map((char) => {
                const unlocked = !char.requiredAchievementId || unlockedSet.has(char.requiredAchievementId);
                const selected = characterId === char.id;
                const portrait =
                  char.spriteId
                    ? enemySprites.get(char.spriteId)?.dataUrl ?? char.imagePath
                    : sprites.get(1)?.dataUrl ?? char.imagePath;

                return (
                  <button
                    key={char.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (unlocked) onChangeCharacter(char.id);
                    }}
                    className={`text-left flex items-start gap-3 rounded-lg border px-3 py-2.5 min-h-[76px] transition-colors ${
                      !unlocked
                        ? 'bg-[#18140F]/85 border-[#2C241B] opacity-75 cursor-not-allowed'
                        : selected
                        ? 'bg-[#282016]/95 cursor-pointer'
                        : 'bg-[#1E1913]/95 border-[#382E22] hover:border-[#6B5A43] cursor-pointer'
                    }`}
                    style={
                      unlocked && selected
                        ? {
                            borderColor: char.accentColor,
                            boxShadow: `0 0 0 1px ${char.accentColor}40`,
                          }
                        : undefined
                    }
                  >
                    <div
                      className="relative w-12 h-12 shrink-0 rounded-md flex items-center justify-center border bg-[#15120E]"
                      style={{ borderColor: unlocked ? char.accentColor : '#332A1F' }}
                    >
                      <img
                        src={portrait}
                        alt={char.name}
                        referrerPolicy="no-referrer"
                        className={`w-10 h-10 object-contain ${!unlocked ? 'grayscale brightness-50' : ''}`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#0E0C09]/45 rounded-md">
                          <Lock className="w-4 h-4 text-[#D9D0C1]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-display font-bold text-sm text-[#F4EFE6] truncate">
                          {char.name}
                        </span>
                        <span
                          className="text-[10px] font-mono uppercase tracking-wide shrink-0"
                          style={{
                            color: !unlocked
                              ? '#8D806C'
                              : selected
                              ? char.accentColor
                              : '#4ADE80',
                          }}
                        >
                          {!unlocked ? 'Locked' : selected ? 'Selected' : 'Ready'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#B4A792] truncate">
                        {char.title}
                      </div>
                      <p className="text-[11px] text-[#D9D0C1] leading-snug line-clamp-2">
                        {unlocked ? char.description : char.unlockHint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'play' && (
          <>
            {characterId === 'frog' ? (
              <div className="space-y-3 max-w-4xl">
                {/* 16-Stage Psionic Evolution Chain Preview */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#E879F9]">
                    Psionic &amp; Cosmic Path · Stage 1 to Stage 16
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {EVOLUTION_STAGES.map((stage) => {
                      const sprite = sprites.get(stage.stage);
                      return (
                        <div
                          key={stage.stage}
                          className="flex flex-col items-center p-1 rounded-lg bg-[#221C15]/95 border border-[#3B3124]"
                          title={`Stage ${stage.stage}: ${stage.name}`}
                        >
                          <div className="w-8 h-8 flex items-center justify-center">
                            <img
                              src={sprite?.dataUrl || stage.imagePath}
                              alt={stage.name}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 object-contain"
                            />
                          </div>
                          <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#C7BCAE] truncate w-full text-center">
                            {stage.stage}.{stage.name.split(' ')[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Stage 5 Subclasses Row 1: Commando & Snipers */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2 space-y-1.5">
                    <div className="text-xs font-medium text-[#FB923C]">
                      Stage 5 Subclass · Commando (Stages 5–12)
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                      {COMMANDO_SUBCLASS_STAGES.map((stage) => {
                        const sprite = subclassSprites.get(stage.stage);
                        return (
                          <div
                            key={stage.stage}
                            className="flex flex-col items-center p-1 rounded-lg bg-[#241B16]/95 border border-[#7C2D12]"
                            title={`Stage ${stage.stage}: ${stage.name}`}
                          >
                            <div className="w-8 h-8 flex items-center justify-center">
                              <img
                                src={sprite?.dataUrl || stage.imagePath}
                                alt={stage.name}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 object-contain"
                              />
                            </div>
                            <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#FDBA74] truncate w-full text-center">
                              {stage.stage}.{stage.name.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#38BDF8]">
                      Stage 5 Subclass · Snipers (Stages 5–7)
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SNIPER_SUBCLASS_STAGES.map((stage) => {
                        const sprite = sniperSprites.get(stage.stage);
                        return (
                          <div
                            key={stage.stage}
                            className="flex flex-col items-center p-1 rounded-lg bg-[#151D24]/95 border border-[#0369A1]"
                            title={`Stage ${stage.stage}: ${stage.name}`}
                          >
                            <div className="w-8 h-8 flex items-center justify-center">
                              <img
                                src={sprite?.dataUrl || stage.imagePath}
                                alt={stage.name}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 object-contain"
                              />
                            </div>
                            <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#7DD3FC] truncate w-full text-center">
                              {stage.stage}.{stage.name.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stage 5 Subclasses Row 2: Feral & Titan */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className="md:col-span-2 space-y-1.5">
                    <div className="text-xs font-medium text-[#FCA5A5]">
                      Stage 5 Subclass · Feral &amp; Void (Stages 5–13)
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {FERAL_SUBCLASS_STAGES.map((stage) => {
                        const sprite = feralSprites.get(stage.stage);
                        return (
                          <div
                            key={stage.stage}
                            className="flex flex-col items-center p-1 rounded-lg bg-[#221417]/95 border border-[#991B1B]"
                            title={`Stage ${stage.stage}: ${stage.name}`}
                          >
                            <div className="w-8 h-8 flex items-center justify-center">
                              <img
                                src={sprite?.dataUrl || stage.imagePath}
                                alt={stage.name}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 object-contain"
                              />
                            </div>
                            <span className="mt-0.5 text-[9px] font-mono tabular-nums text-[#FCA5A5] truncate w-full text-center">
                              {stage.stage}.{stage.name.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="md:col-span-3 space-y-1.5">
                    <div className="text-xs font-medium text-[#BEF264]">
                      Stage 5 Subclass · Elemental &amp; Titan (Stages 5–17)
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                      {TITAN_SUBCLASS_STAGES.map((stage) => {
                        const sprite = titanSprites.get(stage.stage);
                        return (
                          <div
                            key={stage.stage}
                            className="flex flex-col items-center p-1 rounded-lg bg-[#1A2018]/95 border border-[#4D7C0F]"
                            title={`Stage ${stage.stage}: ${stage.name}`}
                          >
                            <div className="w-8 h-8 flex items-center justify-center">
                              <img
                                src={sprite?.dataUrl || stage.imagePath}
                                alt={stage.name}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 object-contain"
                              />
                            </div>
                            <span className="mt-0.5 text-[9px] font-mono tabular-nums text-[#D9F99D] truncate w-full text-center">
                              {stage.stage}.{stage.name.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              (() => {
                const activeBossChar =
                  PLAYABLE_CHARACTERS.find((c) => c.id === characterId) ?? PLAYABLE_CHARACTERS[1];
                const tiers =
                  characterId === 'cyborg_cyclops'
                    ? CYBORG_CYCLOPS_STAGES
                    : GOLDEN_GENTLEMAN_STAGES;
                const tier1 = tiers[0];
                const tier13 = tiers[tiers.length - 1];
                const portrait = activeBossChar.spriteId
                  ? enemySprites.get(activeBossChar.spriteId)?.dataUrl ?? activeBossChar.imagePath
                  : activeBossChar.imagePath;

                return (
                  <div
                    className="max-w-4xl rounded-lg bg-[#1F1A13]/95 border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-4"
                    style={{ borderColor: activeBossChar.accentColor }}
                  >
                    <div
                      className="w-16 h-16 shrink-0 rounded-lg bg-[#16120E] border flex items-center justify-center"
                      style={{ borderColor: activeBossChar.accentColor }}
                    >
                      <img
                        src={portrait}
                        alt={activeBossChar.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display font-bold text-base text-[#F4EFE6]">
                          {activeBossChar.name} · 13 Power Tiers
                        </span>
                        <span
                          className="text-xs font-mono"
                          style={{ color: activeBossChar.accentColor }}
                        >
                          {activeBossChar.title}
                        </span>
                      </div>
                      <p className="text-xs text-[#D9D0C1] leading-relaxed">
                        {activeBossChar.description}
                      </p>
                      <div className="text-[11px] font-mono tabular-nums text-[#B4A792]">
                        Tier 1: {tier1.maxHp} HP · {tier1.boltCount} Bolts ({tier1.boltDamage} DMG) · Tier 13: {tier13.maxHp} HP · {tier13.boltCount} Bolts ({tier13.boltDamage} DMG)
                      </div>
                    </div>
                  </div>
                );
              })()
            )}

            {/* Difficulty Slider (Easy -> Normal -> Hard -> Insane -> Extreme) */}
            <div className="max-w-lg rounded-lg bg-[#1F1A13]/95 border border-[#3B3124] px-4 py-3 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor="difficulty-slider" className="text-xs font-medium text-[#C7BCAE]">
                  Difficulty
                </label>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    difficulty === 'extreme'
                      ? 'text-[#EF4444]'
                      : difficulty === 'insane'
                      ? 'text-[#F97316]'
                      : 'text-[#FACC15]'
                  }`}
                >
                  {diffConfig.label} · {diffConfig.summary}
                </span>
              </div>

              <input
                id="difficulty-slider"
                type="range"
                min={0}
                max={4}
                step={1}
                value={diffIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  onChangeDifficulty(DIFFICULTY_ORDER[idx] ?? 'easy');
                }}
                className="w-full h-2 rounded-lg appearance-none bg-[#332A1F] accent-[#F59E0B] cursor-pointer"
              />

              <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-mono">
                {DIFFICULTY_ORDER.map((lvl) => {
                  const active = lvl === difficulty;
                  const activeColor =
                    lvl === 'extreme'
                      ? 'text-[#EF4444]'
                      : lvl === 'insane'
                      ? 'text-[#F97316]'
                      : 'text-[#FACC15]';
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onChangeDifficulty(lvl)}
                      className={`px-1.5 sm:px-2 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                        active ? `${activeColor} font-bold` : 'text-[#9C8F7B] hover:text-[#D9D0C1]'
                      }`}
                    >
                      {DIFFICULTY_CONFIGS[lvl].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Start CTA */}
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onStart}
                className="px-8 py-3.5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] active:scale-[0.98] text-[#161410] font-display font-bold text-lg tracking-tight transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A] cursor-pointer whitespace-nowrap"
              >
                Start Arena
              </button>
              <span className="hidden sm:inline text-xs text-[#9C8F7B]">Press Enter or Space</span>
            </div>
          </>
        )}

        {activeTab === 'story' && (
          <div className="space-y-4 max-w-5xl">
            <div className="flex items-center justify-between text-xs text-[#A89B87]">
              <span>Story Campaign · 16 Chapters · Act I & Act II</span>
              <span className="font-mono tabular-nums text-[#F87171]">
                {completedSet.size} / {STORY_CHAPTERS.length} Chapters Cleared
              </span>
            </div>

            {([1, 2] as const).map((actNum) => {
              const actChapters = STORY_CHAPTERS.filter((ch) => ch.act === actNum);
              return (
                <div key={actNum} className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#D6C7B2]">
                    <span>
                      {actNum === 1
                        ? 'Act I · The Corrupted Bog (Ch. 1–8)'
                        : 'Act II · Abyssal & Cosmic Uprising (Ch. 9–16)'}
                    </span>
                    <span className="text-[#9C8F7B]">
                      {actChapters.filter((c) => completedSet.has(c.chapter)).length} / {actChapters.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {actChapters.map((ch) => {
                      const selected = ch.chapter === selectedChapter;
                      const cleared = completedSet.has(ch.chapter);
                      const evilSprite =
                        evilEnemySprites.get(ch.evilSpriteId) ?? evilSprites.get(ch.evilStage);
                      const fallbackPath =
                        ENEMY_SPRITES.find((s) => s.id === ch.evilSpriteId)?.imagePath ??
                        EVOLUTION_STAGES[ch.evilStage - 1]?.imagePath;
                      const scaledHp = Math.round(ch.baseHp * diffConfig.enemyHpMultiplier);

                      return (
                        <button
                          key={ch.chapter}
                          type="button"
                          onClick={() => setSelectedChapter(ch.chapter)}
                          className={`text-left flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#281917]/95 border-[#EF4444]'
                              : cleared
                              ? 'bg-[#211C15]/95 border-[#574734] hover:border-[#8C7152]'
                              : 'bg-[#1C1812]/95 border-[#332A1F] hover:border-[#574734]'
                          }`}
                        >
                          <div
                            className="w-11 h-11 shrink-0 rounded-md flex items-center justify-center border bg-[#161112]"
                            style={{ borderColor: selected ? ch.accentColor : '#3B3124' }}
                          >
                            <img
                              src={evilSprite?.dataUrl || fallbackPath}
                              alt={ch.evilName}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[10px] font-mono tabular-nums text-[#FCA5A5] truncate">
                                Ch. {ch.chapter} · {ch.evilSubtitle}
                              </span>
                              {cleared && (
                                <span className="text-[10px] font-mono text-[#4ADE80] shrink-0">
                                  Cleared
                                </span>
                              )}
                            </div>
                            <div className="font-display font-bold text-xs sm:text-sm text-[#F4EFE6] truncate">
                              {ch.title}
                            </div>
                            <p className="text-[11px] text-[#C7BCAE] leading-snug line-clamp-2">
                              {ch.description}
                            </p>
                            <div className="text-[10px] font-mono tabular-nums text-[#9C8F7B] pt-0.5">
                              Stg {ch.targetStage} · {ch.evilName} ({scaledHp.toLocaleString()} HP)
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="rounded-lg bg-[#1C1712]/95 border border-[#332A1F] px-3.5 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#C7BCAE]">
                <span>Story Mode Enemy Roster</span>
                <span className="text-[#FCA5A5]">49 Frog Enemies Active</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {ENEMY_SPRITES.filter((s) => !s.isEasterEggBossOnly).map((s) => {
                  const sp = enemySprites.get(s.id);
                  return (
                    <div
                      key={s.id}
                      title={s.name}
                      className="w-7 h-7 rounded bg-[#14100D] border border-[#2F261C] flex items-center justify-center"
                    >
                      <img
                        src={sp?.dataUrl || s.imagePath}
                        alt={s.name}
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 object-contain"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#1F1A13]/95 border border-[#3B3124] px-4 py-3">
              <div className="space-y-1 max-w-md">
                <div className="font-display font-bold text-sm text-[#F4EFE6]">
                  Chapter {currentStoryChapter.chapter}: {currentStoryChapter.title} · vs{' '}
                  <span style={{ color: currentStoryChapter.accentColor }}>
                    {currentStoryChapter.evilName}
                  </span>
                </div>
                <div className="text-xs text-[#C7BCAE]">{currentStoryChapter.introLine}</div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs font-mono">
                  <span className="text-[#9C8F7B]">Difficulty:</span>
                  {DIFFICULTY_ORDER.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onChangeDifficulty(lvl)}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                        lvl === difficulty
                          ? 'bg-[#332718] text-[#FACC15] font-bold'
                          : 'text-[#9C8F7B] hover:text-[#F4EFE6]'
                      }`}
                    >
                      {DIFFICULTY_CONFIGS[lvl].label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartStory(selectedChapter)}
                className="px-7 py-3 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] active:scale-[0.98] text-[#FEF2F2] font-display font-bold text-base tracking-tight transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCA5A5] cursor-pointer whitespace-nowrap"
              >
                Play Chapter {selectedChapter}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'sandbox' && (() => {
          const pathStages =
            sandboxPath === 'commando'
              ? COMMANDO_SUBCLASS_STAGES
              : sandboxPath === 'sniper'
              ? SNIPER_SUBCLASS_STAGES
              : sandboxPath === 'feral'
              ? FERAL_SUBCLASS_STAGES
              : sandboxPath === 'titan'
              ? TITAN_SUBCLASS_STAGES
              : EVOLUTION_STAGES;

          const getSandboxSprite = (path: EvolutionPath, stageNum: number) => {
            if (path === 'commando' && stageNum >= 5) {
              return subclassSprites.get(stageNum) ?? sprites.get(stageNum);
            }
            if (path === 'sniper' && stageNum >= 5) {
              return sniperSprites.get(stageNum) ?? sprites.get(stageNum);
            }
            if (path === 'feral' && stageNum >= 5) {
              return feralSprites.get(stageNum) ?? sprites.get(stageNum);
            }
            if (path === 'titan' && stageNum >= 5) {
              return titanSprites.get(stageNum) ?? sprites.get(stageNum);
            }
            return sprites.get(stageNum);
          };

          const bossTiers =
            sandboxChar === 'cyborg_cyclops' ? CYBORG_CYCLOPS_STAGES : GOLDEN_GENTLEMAN_STAGES;

          return (
            <div className="space-y-4 max-w-5xl">
              {/* 1. Map Selection */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#A89B87]">
                  <span>1 · Choose Sandbox Map</span>
                  <span className="font-mono text-[#7DD3FC]">
                    Switch maps, evolutions &amp; enemies anytime in-game via Sandbox Lab
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSandboxMap('default')}
                    className={`text-left flex items-center gap-3 rounded-lg border p-3 transition-colors cursor-pointer ${
                      sandboxMap === 'default'
                        ? 'bg-[#282015]/95 border-[#F59E0B]'
                        : 'bg-[#1C1812]/95 border-[#332A1F] hover:border-[#574734]'
                    }`}
                  >
                    <div className="w-14 h-12 shrink-0 rounded-md border border-[#4A3826] bg-[#1D1812] flex items-center justify-center overflow-hidden relative">
                      <svg viewBox="0 0 56 48" className="w-full h-full">
                        <rect width="56" height="48" fill="#1D1812" />
                        <ellipse cx="18" cy="20" rx="12" ry="8" fill="#151F19" stroke="#292218" strokeWidth="2" />
                        <ellipse cx="42" cy="34" rx="10" ry="7" fill="#2E4A2C" opacity="0.55" />
                        <circle cx="38" cy="14" r="2" fill="#FACC15" />
                        <circle cx="14" cy="36" r="1.5" fill="#FACC15" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#F4EFE6]">
                        <Trees className="w-3.5 h-3.5 text-[#84CC16]" />
                        <span>Default Swamp</span>
                      </div>
                      <p className="text-[11px] text-[#C7BCAE] leading-snug">
                        Classic mire terrain with mud pools, moss, and fireflies.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSandboxMap('white')}
                    className={`text-left flex items-center gap-3 rounded-lg border p-3 transition-colors cursor-pointer ${
                      sandboxMap === 'white'
                        ? 'bg-[#1D2532]/95 border-[#38BDF8]'
                        : 'bg-[#1C1812]/95 border-[#332A1F] hover:border-[#574734]'
                    }`}
                  >
                    <div className="w-14 h-12 shrink-0 rounded-md border border-[#94A3B8] bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
                      <svg viewBox="0 0 56 48" className="w-full h-full">
                        <rect width="56" height="48" fill="#F8FAFC" />
                        <path d="M14 0V48M28 0V48M42 0V48M0 16H56M0 32H56" stroke="#CBD5E1" strokeWidth="1" />
                        <circle cx="28" cy="24" r="12" fill="none" stroke="#3B82F6" strokeWidth="1.5" opacity="0.55" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#F4EFE6]">
                        <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>White Map</span>
                      </div>
                      <p className="text-[11px] text-[#C7BCAE] leading-snug">
                        Bright white training studio with clean calibration grid.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSandboxMap('city')}
                    className={`text-left flex items-center gap-3 rounded-lg border p-3 transition-colors cursor-pointer ${
                      sandboxMap === 'city'
                        ? 'bg-[#1E242E]/95 border-[#FACC15]'
                        : 'bg-[#1C1812]/95 border-[#332A1F] hover:border-[#574734]'
                    }`}
                  >
                    <div className="w-14 h-12 shrink-0 rounded-md border border-[#4B5565] bg-[#1B2029] flex items-center justify-center overflow-hidden">
                      <svg viewBox="0 0 56 48" className="w-full h-full">
                        <rect width="56" height="48" fill="#1B2029" />
                        <rect x="4" y="4" width="20" height="16" rx="2" fill="#363E4B" />
                        <rect x="32" y="4" width="20" height="16" rx="2" fill="#252B36" />
                        <rect x="4" y="28" width="20" height="16" rx="2" fill="#1E3829" />
                        <rect x="32" y="28" width="20" height="16" rx="2" fill="#363E4B" />
                        <path d="M28 0V48M0 24H56" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3 3" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#F4EFE6]">
                        <Building2 className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>City Map</span>
                      </div>
                      <p className="text-[11px] text-[#C7BCAE] leading-snug">
                        Urban streets, crosswalks, rooftop pads, and plaza parks.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. Starting Evolution (All Unlocked) */}
              <div className="rounded-lg bg-[#1A1611]/95 border border-[#3B3124] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#F4EFE6]">
                    2 · Starting Character &amp; Evolution (All Unlocked)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYABLE_CHARACTERS.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setSandboxChar(ch.id);
                          setSandboxStage(1);
                        }}
                        className={`px-2.5 py-1 rounded-md border text-xs font-display font-bold transition-colors cursor-pointer ${
                          sandboxChar === ch.id
                            ? 'bg-[#332718] border-[#F59E0B] text-[#FACC15]'
                            : 'bg-[#16130F] border-[#332A1F] text-[#B4A792] hover:text-[#F4EFE6]'
                        }`}
                      >
                        {ch.name}
                      </button>
                    ))}
                  </div>
                </div>

                {sandboxChar === 'frog' ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {SANDBOX_LINEAGES.map((ln) => (
                        <button
                          key={ln.id}
                          type="button"
                          onClick={() => {
                            setSandboxPath(ln.id);
                            setSandboxStage(ln.id === 'psionic' ? 1 : 5);
                          }}
                          className={`px-2.5 py-1 rounded-md border font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                            sandboxPath === ln.id
                              ? 'bg-[#282016]'
                              : 'bg-[#15120E] border-[#2E251B] text-[#9C8F7B] hover:text-[#F4EFE6]'
                          }`}
                          style={
                            sandboxPath === ln.id
                              ? { borderColor: ln.color, color: ln.color }
                              : undefined
                          }
                        >
                          {ln.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                      {pathStages.map((st) => {
                        const sp = getSandboxSprite(sandboxPath, st.stage);
                        const active = sandboxStage === st.stage;
                        return (
                          <button
                            key={`${sandboxPath}-${st.stage}`}
                            type="button"
                            onClick={() => setSandboxStage(st.stage)}
                            title={`Stage ${st.stage}: ${st.name}`}
                            className={`flex flex-col items-center p-1 rounded-lg border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#332718] border-[#F59E0B]'
                                : 'bg-[#201A13] border-[#332A1F] hover:border-[#6B5A43]'
                            }`}
                          >
                            <img
                              src={sp?.dataUrl || st.imagePath}
                              alt={st.name}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 object-contain"
                            />
                            <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#D9D0C1] truncate w-full text-center">
                              {st.stage}.{st.name.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                    {bossTiers.map((st) => (
                      <button
                        key={st.stage}
                        type="button"
                        onClick={() => setSandboxStage(st.stage)}
                        className={`py-2 px-2 rounded-lg border font-mono text-xs transition-colors cursor-pointer ${
                          sandboxStage === st.stage
                            ? 'bg-[#332718] border-[#F59E0B] text-[#FACC15] font-bold'
                            : 'bg-[#201A13] border-[#332A1F] text-[#D9D0C1] hover:border-[#6B5A43]'
                        }`}
                      >
                        Tier {st.stage}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Sandbox Rules & Launch */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#1F1A13]/95 border border-[#3B3124] px-4 py-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSandboxAutoSpawn((v) => !v)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs cursor-pointer ${
                        sandboxAutoSpawn
                          ? 'bg-[#292115] border-[#F59E0B] text-[#FACC15]'
                          : 'bg-[#17130E] border-[#332A1F] text-[#A89B87]'
                      }`}
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Auto-Spawn Enemies: {sandboxAutoSpawn ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSandboxGodMode((v) => !v)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs cursor-pointer ${
                        sandboxGodMode
                          ? 'bg-[#12261B] border-[#10B981] text-[#6EE7B7]'
                          : 'bg-[#17130E] border-[#332A1F] text-[#A89B87]'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Invulnerable: {sandboxGodMode ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                    <span className="text-[#9C8F7B]">Enemy HP Scale:</span>
                    {DIFFICULTY_ORDER.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onChangeDifficulty(lvl)}
                        className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                          lvl === difficulty
                            ? 'bg-[#332718] text-[#FACC15] font-bold'
                            : 'text-[#9C8F7B] hover:text-[#F4EFE6]'
                        }`}
                      >
                        {DIFFICULTY_CONFIGS[lvl].label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onStartSandbox({
                      mapId: sandboxMap,
                      characterId: sandboxChar,
                      evolutionPath: sandboxChar === 'frog' ? sandboxPath : 'psionic',
                      stage: sandboxStage,
                      autoSpawn: sandboxAutoSpawn,
                      godMode: sandboxGodMode,
                    })
                  }
                  className="px-7 py-3 rounded-lg bg-[#0284C7] hover:bg-[#0EA5E9] active:scale-[0.98] text-[#F0F9FF] font-display font-bold text-base tracking-tight transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7DD3FC] cursor-pointer whitespace-nowrap"
                >
                  Launch Sandbox
                </button>
              </div>
            </div>
          );
        })()}

        {activeTab === 'achievement' && (
          <div className="max-w-5xl space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#A89B87]">
              <span>Swamp Achievements</span>
              <span className="font-mono tabular-nums text-[#FACC15]">
                {unlockedSet.size} / {ACHIEVEMENTS.length} Unlocked
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
                      unlocked
                        ? 'bg-[#251E15]/95 border-[#CA8A04]'
                        : 'bg-[#1C1812]/90 border-[#332A1F] opacity-80'
                    }`}
                  >
                    <div
                      className="w-9 h-9 shrink-0 rounded-md flex items-center justify-center border"
                      style={{
                        backgroundColor: unlocked ? 'rgba(250, 204, 21, 0.14)' : '#241E17',
                        borderColor: unlocked ? ach.accentColor : '#3B3124',
                        color: unlocked ? ach.accentColor : '#7D715F',
                      }}
                    >
                      {unlocked ? <CheckCircle2 className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-[#F4EFE6] truncate">
                          {ach.name}
                        </span>
                        <span
                          className={`text-[10px] font-mono uppercase tracking-wide shrink-0 ${
                            unlocked ? 'text-[#4ADE80]' : 'text-[#8D806C]'
                          }`}
                        >
                          {unlocked ? 'Unlocked' : 'Locked'}
                        </span>
                      </div>
                      <p className="text-xs text-[#D9D0C1] leading-snug">{ach.description}</p>
                      <div className="text-[10px] font-mono text-[#9C8F7B]">{ach.badgeText}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Single flat control-hint line */}
      <div className="text-xs md:text-sm text-[#A89B87] font-mono tracking-tight shrink-0 pt-2">
        WASD / Joystick Move · Click / Bolt Shoot · Space Dash · E / Slam · Esc Pause
      </div>
    </div>
  );
};

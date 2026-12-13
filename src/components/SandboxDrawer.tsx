import React, { useMemo, useState } from 'react';
import {
  Building2,
  FlaskConical,
  Heart,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Trees,
  X,
} from 'lucide-react';
import {
  COMMANDO_SUBCLASS_STAGES,
  CYBORG_CYCLOPS_STAGES,
  ENEMY_SPRITES,
  EnemySpriteDef,
  EnemySpriteId,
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
  EnemyTraitVariant,
  EvolutionPath,
  HudSnapshot,
  PlayableCharacterId,
  SandboxBossKind,
  SandboxMapId,
} from '../game/types';

export type SandboxSpawnableKind = 'gnat' | 'slime' | EnemySpriteId;

interface SandboxDrawerProps {
  hud: HudSnapshot;
  sprites: Map<number, ProcessedSprite>;
  subclassSprites: Map<number, ProcessedSprite>;
  sniperSprites: Map<number, ProcessedSprite>;
  feralSprites: Map<number, ProcessedSprite>;
  titanSprites: Map<number, ProcessedSprite>;
  enemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  onSetMap: (mapId: SandboxMapId) => void;
  onSetEvolution: (
    characterId: PlayableCharacterId,
    evolutionPath: EvolutionPath,
    stage: number
  ) => void;
  onSpawnEnemy: (
    kind: SandboxSpawnableKind,
    variant: EnemyTraitVariant,
    count: number
  ) => void;
  onSpawnBoss: (bossKind: SandboxBossKind, storyChapterNum?: number) => void;
  onClearEnemies: () => void;
  onToggleAutoSpawn: () => void;
  onToggleGodMode: () => void;
  onHealPlayer: () => void;
}

const TRAIT_VARIANTS: { id: EnemyTraitVariant; label: string; color: string }[] = [
  { id: 'standard', label: 'Standard', color: '#D9D0C1' },
  { id: 'swift', label: 'Swift', color: '#22D3EE' },
  { id: 'armored', label: 'Armored', color: '#94A3B8' },
  { id: 'alpha', label: 'Alpha', color: '#FACC15' },
  { id: 'relentless', label: 'Relentless', color: '#FB923C' },
  { id: 'giant', label: 'Giant', color: '#84CC16' },
];

const LINEAGES: { id: EvolutionPath; label: string; color: string }[] = [
  { id: 'psionic', label: 'Psionic (1–16)', color: '#E879F9' },
  { id: 'commando', label: 'Commando (5–12)', color: '#FB923C' },
  { id: 'sniper', label: 'Snipers (5–7)', color: '#38BDF8' },
  { id: 'feral', label: 'Feral (5–13)', color: '#FCA5A5' },
  { id: 'titan', label: 'Titan (5–17)', color: '#BEF264' },
];

export const SandboxDrawer: React.FC<SandboxDrawerProps> = ({
  hud,
  sprites,
  subclassSprites,
  sniperSprites,
  feralSprites,
  titanSprites,
  enemySprites,
  onSetMap,
  onSetEvolution,
  onSpawnEnemy,
  onSpawnBoss,
  onClearEnemies,
  onToggleAutoSpawn,
  onToggleGodMode,
  onHealPlayer,
}) => {
  const [open, setOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<'map' | 'evo' | 'spawn'>('evo');
  const [inspectPath, setInspectPath] = useState<EvolutionPath>(hud.evolutionPath);
  const [selectedVariant, setSelectedVariant] = useState<EnemyTraitVariant>('standard');
  const [spawnCount, setSpawnCount] = useState<number>(1);
  const [enemyFilter, setEnemyFilter] = useState<string>('');
  const [selectedEvilChapter, setSelectedEvilChapter] = useState<number>(1);

  const filteredEnemies = useMemo(() => {
    const q = enemyFilter.trim().toLowerCase();
    const list: { kind: SandboxSpawnableKind; name: string; imagePath?: string }[] = [
      { kind: 'gnat', name: 'Swamp Gnat' },
      { kind: 'slime', name: 'Mud Slime' },
      ...ENEMY_SPRITES.map((s) => ({
        kind: s.id as SandboxSpawnableKind,
        name: s.name,
        imagePath: s.imagePath,
      })),
    ];
    if (!q) return list;
    return list.filter((e) => e.name.toLowerCase().includes(q));
  }, [enemyFilter]);

  const activeLineageStages = useMemo(() => {
    if (inspectPath === 'commando') return COMMANDO_SUBCLASS_STAGES;
    if (inspectPath === 'sniper') return SNIPER_SUBCLASS_STAGES;
    if (inspectPath === 'feral') return FERAL_SUBCLASS_STAGES;
    if (inspectPath === 'titan') return TITAN_SUBCLASS_STAGES;
    return EVOLUTION_STAGES;
  }, [inspectPath]);

  const getSpriteForStage = (path: EvolutionPath, stageNum: number) => {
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

  return (
    <div className="relative pointer-events-auto">
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`flex items-center gap-1.5 px-3 h-10 sm:h-11 rounded-lg border font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
          open
            ? 'bg-[#0284C7] border-[#38BDF8] text-[#F0F9FF]'
            : 'bg-[#1A1611]/92 border-[#0284C7] text-[#7DD3FC] hover:bg-[#1E293B]'
        }`}
      >
        <FlaskConical className="w-4 h-4 shrink-0" />
        <span>Sandbox Lab</span>
      </button>

      {open && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="fixed right-3 top-16 sm:right-5 sm:top-20 z-30 w-[calc(100vw-1.5rem)] sm:w-[410px] max-h-[72vh] flex flex-col rounded-xl bg-[#16130F]/96 border border-[#3B3124] shadow-2xl overflow-hidden"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#2E261C] bg-[#1C1812]">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#38BDF8]" />
              <span className="font-display font-bold text-sm text-[#F4EFE6]">
                Sandbox Controls
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Sandbox Lab"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#A89B87] hover:text-[#F4EFE6] hover:bg-[#2B241B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1.5 bg-[#120F0C] border-b border-[#2E261C]">
            <button
              type="button"
              onClick={() => setPanelTab('evo')}
              className={`py-1.5 rounded-md font-display font-bold text-xs transition-colors cursor-pointer whitespace-nowrap ${
                panelTab === 'evo'
                  ? 'bg-[#F59E0B] text-[#161410]'
                  : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
              }`}
            >
              Evolutions
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('spawn')}
              className={`py-1.5 rounded-md font-display font-bold text-xs transition-colors cursor-pointer whitespace-nowrap ${
                panelTab === 'spawn'
                  ? 'bg-[#EF4444] text-[#FEF2F2]'
                  : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
              }`}
            >
              Spawn Enemies
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('map')}
              className={`py-1.5 rounded-md font-display font-bold text-xs transition-colors cursor-pointer whitespace-nowrap ${
                panelTab === 'map'
                  ? 'bg-[#38BDF8] text-[#082F49]'
                  : 'text-[#C7BCAE] hover:text-[#F4EFE6]'
              }`}
            >
              Map &amp; Tools
            </button>
          </div>

          {/* Drawer Body */}
          <div className="p-3.5 overflow-y-auto space-y-3.5 text-xs">
            {panelTab === 'map' && (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                    Switch Arena Map
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onSetMap('default')}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        hud.sandboxMap === 'default'
                          ? 'bg-[#2B2217] border-[#F59E0B] text-[#FDE68A]'
                          : 'bg-[#1D1812] border-[#332A1F] text-[#C7BCAE] hover:border-[#574734]'
                      }`}
                    >
                      <Trees className="w-5 h-5" />
                      <span className="font-display font-bold text-xs">Default</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetMap('white')}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        hud.sandboxMap === 'white'
                          ? 'bg-[#E2E8F0] border-[#3B82F6] text-[#0F172A]'
                          : 'bg-[#1D1812] border-[#332A1F] text-[#C7BCAE] hover:border-[#574734]'
                      }`}
                    >
                      <Sparkles className="w-5 h-5" />
                      <span className="font-display font-bold text-xs">White</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetMap('city')}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        hud.sandboxMap === 'city'
                          ? 'bg-[#1E293B] border-[#FACC15] text-[#F8FAFC]'
                          : 'bg-[#1D1812] border-[#332A1F] text-[#C7BCAE] hover:border-[#574734]'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                      <span className="font-display font-bold text-xs">City</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                    Sandbox Utilities
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onToggleAutoSpawn}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border font-mono text-xs cursor-pointer ${
                        hud.sandboxAutoSpawn
                          ? 'bg-[#292115] border-[#F59E0B] text-[#FACC15]'
                          : 'bg-[#1C1712] border-[#332A1F] text-[#A89B87]'
                      }`}
                    >
                      <Swords className="w-4 h-4 shrink-0" />
                      <span>Auto-Spawn: {hud.sandboxAutoSpawn ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleGodMode}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border font-mono text-xs cursor-pointer ${
                        hud.sandboxGodMode
                          ? 'bg-[#12261B] border-[#10B981] text-[#6EE7B7]'
                          : 'bg-[#1C1712] border-[#332A1F] text-[#A89B87]'
                      }`}
                    >
                      <Shield className="w-4 h-4 shrink-0" />
                      <span>God Mode: {hud.sandboxGodMode ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onHealPlayer}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border bg-[#16231C] border-[#10B981] text-[#A7F3D0] hover:bg-[#1C2E24] font-mono text-xs cursor-pointer"
                    >
                      <Heart className="w-4 h-4 shrink-0" />
                      <span>Full Heal</span>
                    </button>

                    <button
                      type="button"
                      onClick={onClearEnemies}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border bg-[#291717] border-[#DC2626] text-[#FECACA] hover:bg-[#3A1E1E] font-mono text-xs cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                      <span>Clear Arena</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {panelTab === 'evo' && (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                    Character (All Unlocked)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PLAYABLE_CHARACTERS.map((ch) => {
                      const active = hud.characterId === ch.id;
                      const icon = ch.spriteId
                        ? enemySprites.get(ch.spriteId)?.dataUrl ?? ch.imagePath
                        : sprites.get(1)?.dataUrl ?? ch.imagePath;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() =>
                            onSetEvolution(ch.id, ch.id === 'frog' ? inspectPath : 'psionic', 1)
                          }
                          className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2B2217] border-[#F59E0B] text-[#F4EFE6]'
                              : 'bg-[#1C1812] border-[#332A1F] text-[#B4A792] hover:border-[#574734]'
                          }`}
                        >
                          <img
                            src={icon}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 object-contain"
                          />
                          <span className="font-display font-bold text-[11px] truncate w-full text-center">
                            {ch.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {hud.characterId === 'frog' ? (
                  <>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                        Frog Lineage
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {LINEAGES.map((ln) => {
                          const active = inspectPath === ln.id;
                          return (
                            <button
                              key={ln.id}
                              type="button"
                              onClick={() => setInspectPath(ln.id)}
                              className={`px-2.5 py-1.5 rounded-md border font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-[#2B2319] text-[#F4EFE6]'
                                  : 'bg-[#1A1611] border-[#332A1F] text-[#A89B87] hover:text-[#F4EFE6]'
                              }`}
                              style={active ? { borderColor: ln.color, color: ln.color } : undefined}
                            >
                              {ln.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                        Click Any Form to Morph
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {activeLineageStages.map((st) => {
                          const sp = getSpriteForStage(inspectPath, st.stage);
                          const isCurrent =
                            hud.characterId === 'frog' &&
                            hud.stage === st.stage &&
                            (st.stage < 5 || hud.evolutionPath === inspectPath);
                          return (
                            <button
                              key={`${inspectPath}-${st.stage}`}
                              type="button"
                              onClick={() =>
                                onSetEvolution(
                                  'frog',
                                  st.stage >= 5 ? inspectPath : 'psionic',
                                  st.stage
                                )
                              }
                              title={`Stage ${st.stage}: ${st.name}`}
                              className={`flex flex-col items-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#332718] border-[#F59E0B]'
                                  : 'bg-[#1D1812] border-[#332A1F] hover:border-[#6B5A43]'
                              }`}
                            >
                              <img
                                src={sp?.dataUrl || st.imagePath}
                                alt={st.name}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 object-contain"
                              />
                              <span className="mt-1 text-[10px] font-mono text-[#D9D0C1] truncate w-full text-center">
                                {st.stage}.{st.name.split(' ')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                      Select Power Tier (1–13)
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(hud.characterId === 'cyborg_cyclops'
                        ? CYBORG_CYCLOPS_STAGES
                        : GOLDEN_GENTLEMAN_STAGES
                      ).map((st) => {
                        const active = hud.stage === st.stage;
                        return (
                          <button
                            key={st.stage}
                            type="button"
                            onClick={() =>
                              onSetEvolution(hud.characterId, 'psionic', st.stage)
                            }
                            className={`py-2 px-1.5 rounded-lg border font-mono text-[11px] transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#332718] border-[#F59E0B] text-[#FACC15] font-bold'
                                : 'bg-[#1D1812] border-[#332A1F] text-[#D9D0C1] hover:border-[#6B5A43]'
                            }`}
                          >
                            Tier {st.stage}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {panelTab === 'spawn' && (
              <>
                {/* Boss Spawners */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wide text-[#FCA5A5]">
                    <span>Spawn Bosses</span>
                    <Skull className="w-3.5 h-3.5" />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSpawnBoss('bog_giant')}
                      className="px-2.5 py-2 rounded-lg border border-[#4D7C0F] bg-[#1D2414] text-[#BEF264] hover:bg-[#27311B] font-display font-bold text-xs cursor-pointer text-left"
                    >
                      Bog Giant (1.5K)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSpawnBoss('bog_colossus')}
                      className="px-2.5 py-2 rounded-lg border border-[#991B1B] bg-[#281515] text-[#FCA5A5] hover:bg-[#371C1C] font-display font-bold text-xs cursor-pointer text-left"
                    >
                      Bog Colossus (3.5K)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSpawnBoss('golden_egg')}
                      className="px-2.5 py-2 rounded-lg border border-[#CA8A04] bg-[#272011] text-[#FACC15] hover:bg-[#352B17] font-display font-bold text-xs cursor-pointer text-left"
                    >
                      Golden Gentleman
                    </button>
                    <button
                      type="button"
                      onClick={() => onSpawnBoss('cyborg_cyclops')}
                      className="px-2.5 py-2 rounded-lg border border-[#2563EB] bg-[#151D2B] text-[#93C5FD] hover:bg-[#1C273B] font-display font-bold text-xs cursor-pointer text-left"
                    >
                      Cyborg Cyclops
                    </button>
                    <button
                      type="button"
                      onClick={() => onSpawnBoss('gloom_slumberer')}
                      className="col-span-2 px-2.5 py-2 rounded-lg border border-[#65A30D] bg-[#182213] text-[#D9F99D] hover:bg-[#22301B] font-display font-bold text-xs cursor-pointer text-left"
                    >
                      Gloom Slumberer · Easter Egg Boss (10,000 HP)
                    </button>
                  </div>

                  {/* Story Evil Rival Boss Selector */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <select
                      aria-label="Select Story Rival Boss"
                      value={selectedEvilChapter}
                      onChange={(e) => setSelectedEvilChapter(Number(e.target.value))}
                      className="flex-1 min-w-0 h-9 rounded-lg bg-[#1D1812] border border-[#3B3124] px-2 text-xs font-mono text-[#F4EFE6]"
                    >
                      {STORY_CHAPTERS.map((ch) => (
                        <option key={ch.chapter} value={ch.chapter}>
                          Ch.{ch.chapter}: {ch.evilName} ({ch.baseHp} HP)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onSpawnBoss('evil_boss', selectedEvilChapter)}
                      className="h-9 px-3 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-[#FEF2F2] font-display font-bold text-xs cursor-pointer whitespace-nowrap"
                    >
                      Spawn Rival
                    </button>
                  </div>
                </div>

                {/* Trait & Count Selector */}
                <div className="space-y-1.5 pt-1 border-t border-[#2E261C]">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wide text-[#A89B87]">
                    <span>Enemy Trait &amp; Batch</span>
                    <div className="flex items-center gap-1">
                      {[1, 3, 5].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSpawnCount(cnt)}
                          className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
                            spawnCount === cnt
                              ? 'bg-[#F59E0B] text-[#161410] font-bold'
                              : 'bg-[#241E17] text-[#C7BCAE]'
                          }`}
                        >
                          x{cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {TRAIT_VARIANTS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v.id)}
                        className={`px-2 py-1 rounded border font-mono text-[11px] cursor-pointer ${
                          selectedVariant === v.id
                            ? 'bg-[#282016]'
                            : 'bg-[#191510] border-[#332A1F] text-[#9C8F7B]'
                        }`}
                        style={
                          selectedVariant === v.id
                            ? { borderColor: v.color, color: v.color }
                            : undefined
                        }
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Enemy Roster Grid */}
                <div className="space-y-1.5 pt-1 border-t border-[#2E261C]">
                  <input
                    type="text"
                    value={enemyFilter}
                    onChange={(e) => setEnemyFilter(e.target.value)}
                    placeholder="Filter 51 enemies (e.g. sniper, abyss, volt)..."
                    className="w-full h-9 rounded-lg bg-[#120F0C] border border-[#3B3124] px-2.5 text-xs text-[#F4EFE6] placeholder:text-[#7D715F]"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {filteredEnemies.map((item) => {
                      const sp =
                        item.kind !== 'gnat' && item.kind !== 'slime'
                          ? enemySprites.get(item.kind)
                          : undefined;
                      return (
                        <button
                          key={item.kind}
                          type="button"
                          onClick={() => onSpawnEnemy(item.kind, selectedVariant, spawnCount)}
                          title={`Spawn ${item.name} (${selectedVariant} x${spawnCount})`}
                          className="flex flex-col items-center p-1.5 rounded-lg bg-[#1D1812] border border-[#332A1F] hover:border-[#F59E0B] transition-colors cursor-pointer"
                        >
                          <div className="w-8 h-8 flex items-center justify-center">
                            {sp?.dataUrl || item.imagePath ? (
                              <img
                                src={sp?.dataUrl || item.imagePath}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 object-contain"
                              />
                            ) : (
                              <span
                                className={`w-5 h-5 rounded-full border border-[#161410] ${
                                  item.kind === 'gnat' ? 'bg-[#EA580C]' : 'bg-[#65A30D]'
                                }`}
                              />
                            )}
                          </div>
                          <span className="mt-0.5 text-[10px] font-mono text-[#D9D0C1] truncate w-full text-center">
                            {item.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Gamepad2, Pause, Volume2, VolumeX } from 'lucide-react';
import { EnemySpriteDef, getStagesForPath } from '../game/evolution';
import { ProcessedSprite } from '../game/spriteProcessor';
import {
  EnemyTraitVariant,
  EvolutionPath,
  HudSnapshot,
  MinimapBlip,
  PlayableCharacterId,
  SandboxBossKind,
  SandboxMapId,
} from '../game/types';
import { SandboxDrawer, SandboxSpawnableKind } from './SandboxDrawer';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHudProps {
  hud: HudSnapshot;
  blips: MinimapBlip[];
  sprites: Map<number, ProcessedSprite>;
  subclassSprites: Map<number, ProcessedSprite>;
  sniperSprites: Map<number, ProcessedSprite>;
  feralSprites: Map<number, ProcessedSprite>;
  titanSprites: Map<number, ProcessedSprite>;
  evilSprites: Map<number, ProcessedSprite>;
  enemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  evilEnemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onDash: () => void;
  onSlam: () => void;
  onBolt: () => void;
  onAttackHoldChange?: (held: boolean) => void;
  onJoystickChange: (x: number, y: number) => void;
  onSandboxSetMap?: (mapId: SandboxMapId) => void;
  onSandboxSetEvolution?: (
    characterId: PlayableCharacterId,
    evolutionPath: EvolutionPath,
    stage: number
  ) => void;
  onSandboxSpawnEnemy?: (
    kind: SandboxSpawnableKind,
    variant: EnemyTraitVariant,
    count: number
  ) => void;
  onSandboxSpawnBoss?: (bossKind: SandboxBossKind, storyChapterNum?: number) => void;
  onSandboxClearEnemies?: () => void;
  onSandboxToggleAutoSpawn?: () => void;
  onSandboxToggleGodMode?: () => void;
  onSandboxHealPlayer?: () => void;
}

function detectTouchInitial(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth < 900
  );
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  blips,
  sprites,
  subclassSprites,
  sniperSprites,
  feralSprites,
  titanSprites,
  evilSprites,
  enemySprites,
  evilEnemySprites,
  muted,
  onToggleMute,
  onPause,
  onDash,
  onSlam,
  onBolt,
  onAttackHoldChange,
  onJoystickChange,
  onSandboxSetMap,
  onSandboxSetEvolution,
  onSandboxSpawnEnemy,
  onSandboxSpawnBoss,
  onSandboxClearEnemies,
  onSandboxToggleAutoSpawn,
  onSandboxToggleGodMode,
  onSandboxHealPlayer,
}) => {
  const [touchMode, setTouchMode] = useState<boolean>(detectTouchInitial);

  useEffect(() => {
    const onTouch = () => setTouchMode(true);
    window.addEventListener('touchstart', onTouch, { passive: true, once: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  const currentSprite =
    hud.characterId === 'cyborg_cyclops'
      ? enemySprites.get('playable_cyclops') ?? enemySprites.get('crimson_cyclops')
      : hud.characterId === 'golden_gentleman'
      ? enemySprites.get('golden_egg')
      : hud.evolutionPath === 'commando' && hud.stage >= 5
      ? subclassSprites.get(hud.stage) ?? sprites.get(hud.stage)
      : hud.evolutionPath === 'sniper' && hud.stage >= 5
      ? sniperSprites.get(hud.stage) ?? sprites.get(hud.stage)
      : hud.evolutionPath === 'feral' && hud.stage >= 5
      ? feralSprites.get(hud.stage) ?? sprites.get(hud.stage)
      : hud.evolutionPath === 'titan' && hud.stage >= 5
      ? titanSprites.get(hud.stage) ?? sprites.get(hud.stage)
      : sprites.get(hud.stage);
  const pathStages = getStagesForPath(hud.evolutionPath, hud.characterId);
  const evilBossSprite =
    (hud.storyEvilBossSpriteId ? evilEnemySprites.get(hud.storyEvilBossSpriteId) : undefined) ??
    evilSprites.get(hud.storyEvilBossStage);
  const dialogueBossSprite =
    (hud.storyDialogue?.evilSpriteId
      ? evilEnemySprites.get(hud.storyDialogue.evilSpriteId)
      : undefined) ??
    (hud.storyDialogue ? evilSprites.get(hud.storyDialogue.evilStage) : undefined);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));

  let evoPct = 100;
  let evoRemainingLabel = 'Max Evolution';
  if (hud.nextStageMud !== null) {
    const span = Math.max(1, hud.nextStageMud - hud.prevStageMud);
    const done = Math.max(0, hud.mud - hud.prevStageMud);
    evoPct = Math.max(0, Math.min(100, (done / span) * 100));
    evoRemainingLabel = `${hud.mud} / ${hud.nextStageMud} Mud`;
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4 md:p-5">
      {/* Top Section */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left: Frog Form, HP & Evolution Progress */}
          <div className="flex items-center gap-2.5 sm:gap-3 bg-[#1A1611]/90 border border-[#3B3124] rounded-lg px-2.5 py-2 sm:px-3.5 sm:py-2.5 min-w-[185px] sm:min-w-[250px] max-w-[240px] sm:max-w-[330px]">
            <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-md bg-[#262018] border border-[#473B2B] flex items-center justify-center overflow-hidden">
              {currentSprite?.dataUrl ? (
                <img
                  src={currentSprite.dataUrl}
                  alt={hud.stageName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 sm:w-11 sm:h-11 object-contain"
                />
              ) : null}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-baseline justify-between gap-1.5">
                <span className="font-display font-bold text-xs sm:text-sm text-[#F4EFE6] truncate">
                  {hud.stageName}
                </span>
                <span className="font-mono text-[11px] sm:text-xs tabular-nums text-[#FACC15] shrink-0">
                  STR {hud.strength}
                </span>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono tabular-nums text-[#D9D0C1]">
                  <span>
                    HP {hud.hp}/{hud.maxHp}
                    {hud.maxShield > 0 ? ` · S${hud.shield}` : ''}
                    {hud.playerDamageReduction > 0
                      ? ` · -${Math.round(hud.playerDamageReduction * 100)}% ARM`
                      : ''}
                  </span>
                  <span>
                    {hud.stage}/{hud.maxStage}
                  </span>
                </div>
                <div className="h-1.5 sm:h-2 w-full rounded-sm bg-[#2B241B] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#10B981] transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${hpPct / 100})` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono tabular-nums text-[#B4A792]">
                  <span className="truncate">{evoRemainingLabel}</span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-[#2B241B] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#F59E0B] transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${evoPct / 100})` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Center Boss / Easter Egg / Toast */}
          <div className="hidden md:flex flex-col items-center gap-2 max-w-md w-full">
            {hud.giantActive && (
              <div className="w-full bg-[#1A1611]/92 border border-[#65A30D] rounded-lg px-4 py-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#D9F99D] mb-1">
                  <span className="font-display font-bold text-sm text-[#ECFCCB]">
                    {hud.giantName}
                  </span>
                  <span>
                    {hud.giantHp} / {hud.giantMaxHp} HP
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-[#222914] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#84CC16] origin-left"
                    style={{
                      transform: `scaleX(${Math.max(
                        0,
                        Math.min(1, hud.giantHp / Math.max(1, hud.giantMaxHp))
                      )})`,
                    }}
                  />
                </div>
              </div>
            )}

            {hud.bossActive && (
              <div className="w-full bg-[#1A1611]/92 border border-[#7F1D1D] rounded-lg px-4 py-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#FCA5A5] mb-1">
                  <span className="font-display font-bold text-sm text-[#FEE2E2]">
                    {hud.bossName}
                  </span>
                  <span>
                    {hud.bossHp} / {hud.bossMaxHp} HP
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-[#2D1616] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#EF4444] origin-left"
                    style={{
                      transform: `scaleX(${Math.max(
                        0,
                        Math.min(1, hud.bossHp / Math.max(1, hud.bossMaxHp))
                      )})`,
                    }}
                  />
                </div>
              </div>
            )}

            {hud.easterEggActive && (
              <div className="w-full bg-[#1A1611]/94 border border-[#CA8A04] rounded-lg px-4 py-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#FEF08A] mb-1">
                  <span className="font-display font-bold text-sm text-[#FACC15]">
                    ??? · {hud.easterEggName}
                  </span>
                  <span>
                    {hud.easterEggHp} / {hud.easterEggMaxHp} HP
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-[#2E2410] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#FACC15] origin-left"
                    style={{
                      transform: `scaleX(${Math.max(
                        0,
                        Math.min(1, hud.easterEggHp / Math.max(1, hud.easterEggMaxHp))
                      )})`,
                    }}
                  />
                </div>
              </div>
            )}

            {hud.secretBossActive && (
              <div className="w-full bg-[#1A1611]/95 border border-[#2563EB] rounded-lg px-4 py-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#FECACA] mb-1">
                  <span className="font-display font-bold text-sm text-[#F87171]">
                    SHRINE BOSS · {hud.secretBossName} (90 DMG)
                  </span>
                  <span>
                    {hud.secretBossHp} / {hud.secretBossMaxHp} HP
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-[#2B1418] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#EF4444] origin-left"
                    style={{
                      transform: `scaleX(${Math.max(
                        0,
                        Math.min(1, hud.secretBossHp / Math.max(1, hud.secretBossMaxHp))
                      )})`,
                    }}
                  />
                </div>
              </div>
            )}

            {hud.slumpBossActive && (
              <div className="w-full bg-[#1A1611]/95 border border-[#84CC16] rounded-lg px-4 py-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#D9F99D] mb-1">
                  <span className="font-display font-bold text-sm text-[#BEF264]">
                    ??? · {hud.slumpBossName} (210 DMG)
                  </span>
                  <span>
                    {hud.slumpBossHp.toLocaleString()} / {hud.slumpBossMaxHp.toLocaleString()} HP
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-[#222914] overflow-hidden">
                  <div
                    className="h-full w-full bg-[#84CC16] origin-left"
                    style={{
                      transform: `scaleX(${Math.max(
                        0,
                        Math.min(1, hud.slumpBossHp / Math.max(1, hud.slumpBossMaxHp))
                      )})`,
                    }}
                  />
                </div>
              </div>
            )}

            {hud.mode === 'story' && !hud.storyEvilBossActive && (
              <div className="bg-[#1A1611]/92 border border-[#7F1D1D] rounded-lg px-4 py-1.5 text-center">
                <div className="text-[11px] font-mono text-[#FCA5A5]">
                  Story Ch. {hud.storyChapter}/{hud.storyTotalChapters} · {hud.storyChapterTitle}
                </div>
                <div className="font-display font-bold text-xs text-[#F4EFE6]">
                  {hud.storyObjective}
                </div>
              </div>
            )}

            {hud.storyEvilBossActive && (
              <div className="w-full bg-[#1A1611]/95 border border-[#EF4444] rounded-lg px-4 py-2 flex items-center gap-3">
                <div className="w-10 h-10 shrink-0 rounded-md bg-[#161112] border border-[#991B1B] flex items-center justify-center overflow-hidden">
                  {evilBossSprite?.dataUrl ? (
                    <img
                      src={evilBossSprite.dataUrl}
                      alt={hud.storyEvilBossName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 object-contain"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#FECACA] mb-1">
                    <span className="font-display font-bold text-sm text-[#FCA5A5] truncate">
                      EVIL · {hud.storyEvilBossName}
                    </span>
                    <span className="shrink-0">
                      {hud.storyEvilBossHp} / {hud.storyEvilBossMaxHp} HP
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-sm bg-[#2D1616] overflow-hidden">
                    <div
                      className="h-full w-full bg-[#EF4444] origin-left"
                      style={{
                        transform: `scaleX(${Math.max(
                          0,
                          Math.min(1, hud.storyEvilBossHp / Math.max(1, hud.storyEvilBossMaxHp))
                        )})`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {hud.storyDialogue && (
              <div className="w-full bg-[#1B1413]/95 border border-[#B91C1C] rounded-lg px-3.5 py-2 flex items-center gap-3 animate-modal-enter">
                <div className="w-9 h-9 shrink-0 rounded bg-[#140F10] border border-[#7F1D1D] flex items-center justify-center overflow-hidden">
                  {dialogueBossSprite?.dataUrl ? (
                    <img
                      src={dialogueBossSprite.dataUrl}
                      alt={hud.storyDialogue.speaker}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 object-contain"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-[11px] font-mono text-[#FCA5A5] truncate">
                    {hud.storyDialogue.speaker}
                  </div>
                  <div className="text-xs text-[#F4EFE6] leading-snug">
                    {hud.storyDialogue.text}
                  </div>
                </div>
              </div>
            )}

            {hud.evolutionToast && (
              <div className="bg-[#1A1611]/95 border border-[#F59E0B] rounded-lg px-4 py-2 text-center animate-modal-enter">
                <div className="font-display font-bold text-sm text-[#FACC15]">
                  Evolved to Stage {hud.evolutionToast.stage} · {hud.evolutionToast.name}
                </div>
                <div className="text-xs text-[#D9D0C1]">{hud.evolutionToast.perk}</div>
              </div>
            )}

            {hud.achievementToast && (
              <div className="bg-[#1A1611]/95 border border-[#4ADE80] rounded-lg px-4 py-2 text-center animate-modal-enter">
                <div className="font-display font-bold text-sm text-[#4ADE80]">
                  Achievement Unlocked · {hud.achievementToast.name}
                </div>
                <div className="text-xs text-[#D9D0C1]">{hud.achievementToast.description}</div>
              </div>
            )}
          </div>

          {/* Top-Right: Sandbox Lab, Score, Touch Toggle, Mute & Pause */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {hud.mode === 'sandbox' &&
              onSandboxSetMap &&
              onSandboxSetEvolution &&
              onSandboxSpawnEnemy &&
              onSandboxSpawnBoss &&
              onSandboxClearEnemies &&
              onSandboxToggleAutoSpawn &&
              onSandboxToggleGodMode &&
              onSandboxHealPlayer && (
                <SandboxDrawer
                  hud={hud}
                  sprites={sprites}
                  subclassSprites={subclassSprites}
                  sniperSprites={sniperSprites}
                  feralSprites={feralSprites}
                  titanSprites={titanSprites}
                  enemySprites={enemySprites}
                  onSetMap={onSandboxSetMap}
                  onSetEvolution={onSandboxSetEvolution}
                  onSpawnEnemy={onSandboxSpawnEnemy}
                  onSpawnBoss={onSandboxSpawnBoss}
                  onClearEnemies={onSandboxClearEnemies}
                  onToggleAutoSpawn={onSandboxToggleAutoSpawn}
                  onToggleGodMode={onSandboxToggleGodMode}
                  onHealPlayer={onSandboxHealPlayer}
                />
              )}

            <div className="bg-[#1A1611]/90 border border-[#3B3124] rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-right">
              <div className="font-mono font-bold text-sm sm:text-lg leading-tight tabular-nums text-[#F4EFE6]">
                {hud.score.toLocaleString()}
              </div>
              <div className="text-[10px] sm:text-[11px] font-mono tabular-nums text-[#A89B87] capitalize">
                {hud.mode === 'sandbox'
                  ? `Sandbox · ${hud.sandboxMap} Map${hud.sandboxGodMode ? ' · God' : ''}`
                  : `${hud.difficulty} · Best ${hud.highScore.toLocaleString()}`}
                {hud.combo >= 3 ? ` · ${(1 + Math.floor(hud.combo / 3) * 0.5).toFixed(1)}x` : ''}
              </div>
            </div>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setTouchMode((v) => !v);
              }}
              aria-label={touchMode ? 'Hide touch joystick' : 'Show touch joystick'}
              title={touchMode ? 'Hide touch joystick' : 'Show touch joystick'}
              className={`pointer-events-auto flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg border transition-colors cursor-pointer ${
                touchMode
                  ? 'bg-[#332718] border-[#F59E0B] text-[#FACC15]'
                  : 'bg-[#1A1611]/90 border-[#3B3124] text-[#F4EFE6] hover:bg-[#2B241B]'
              }`}
            >
              <Gamepad2 className="w-5 h-5" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="pointer-events-auto flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#1A1611]/90 border border-[#3B3124] text-[#F4EFE6] hover:bg-[#2B241B] transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onPause();
              }}
              aria-label="Pause game"
              className="pointer-events-auto flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#1A1611]/90 border border-[#3B3124] text-[#F4EFE6] hover:bg-[#2B241B] transition-colors cursor-pointer"
            >
              <Pause className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Boss / Easter Egg / Evolution Toast */}
        <div className="flex md:hidden flex-col items-center gap-1.5 w-full">
          {hud.giantActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/92 border border-[#65A30D] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#D9F99D] mb-1">
                <span className="font-display font-bold text-xs text-[#ECFCCB]">
                  {hud.giantName}
                </span>
                <span>
                  {hud.giantHp} / {hud.giantMaxHp} HP
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-[#222914] overflow-hidden">
                <div
                  className="h-full w-full bg-[#84CC16] origin-left"
                  style={{
                    transform: `scaleX(${Math.max(
                      0,
                      Math.min(1, hud.giantHp / Math.max(1, hud.giantMaxHp))
                    )})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.bossActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/92 border border-[#7F1D1D] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#FCA5A5] mb-1">
                <span className="font-display font-bold text-xs text-[#FEE2E2]">
                  {hud.bossName}
                </span>
                <span>
                  {hud.bossHp} / {hud.bossMaxHp} HP
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-[#2D1616] overflow-hidden">
                <div
                  className="h-full w-full bg-[#EF4444] origin-left"
                  style={{
                    transform: `scaleX(${Math.max(
                      0,
                      Math.min(1, hud.bossHp / Math.max(1, hud.bossMaxHp))
                    )})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.easterEggActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/94 border border-[#CA8A04] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#FEF08A] mb-1">
                <span className="font-display font-bold text-xs text-[#FACC15]">
                  ??? · {hud.easterEggName}
                </span>
                <span>
                  {hud.easterEggHp} / {hud.easterEggMaxHp} HP
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-[#2E2410] overflow-hidden">
                <div
                  className="h-full w-full bg-[#FACC15] origin-left"
                  style={{
                    transform: `scaleX(${Math.max(
                      0,
                      Math.min(1, hud.easterEggHp / Math.max(1, hud.easterEggMaxHp))
                    )})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.secretBossActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/95 border border-[#2563EB] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#FECACA] mb-1">
                <span className="font-display font-bold text-xs text-[#F87171]">
                  {hud.secretBossName} · 90 DMG
                </span>
                <span>
                  {hud.secretBossHp} / {hud.secretBossMaxHp} HP
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-[#2B1418] overflow-hidden">
                <div
                  className="h-full w-full bg-[#EF4444] origin-left"
                  style={{
                    transform: `scaleX(${Math.max(
                      0,
                      Math.min(1, hud.secretBossHp / Math.max(1, hud.secretBossMaxHp))
                    )})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.slumpBossActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/95 border border-[#84CC16] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#D9F99D] mb-1">
                <span className="font-display font-bold text-xs text-[#BEF264]">
                  {hud.slumpBossName} · 210 DMG
                </span>
                <span>
                  {hud.slumpBossHp.toLocaleString()} / {hud.slumpBossMaxHp.toLocaleString()} HP
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-[#222914] overflow-hidden">
                <div
                  className="h-full w-full bg-[#84CC16] origin-left"
                  style={{
                    transform: `scaleX(${Math.max(
                      0,
                      Math.min(1, hud.slumpBossHp / Math.max(1, hud.slumpBossMaxHp))
                    )})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.mode === 'story' && !hud.storyEvilBossActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/92 border border-[#7F1D1D] rounded-lg px-3 py-1 text-center">
              <div className="text-[10px] font-mono text-[#FCA5A5]">
                Ch. {hud.storyChapter}/{hud.storyTotalChapters} · {hud.storyObjective}
              </div>
            </div>
          )}

          {hud.storyEvilBossActive && (
            <div className="w-full max-w-sm bg-[#1A1611]/95 border border-[#EF4444] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#FECACA] mb-1">
                <span className="font-display font-bold text-xs text-[#FCA5A5]">
                  EVIL · {hud.storyEvilBossName}
                </span>
                <span>
                  {hud.storyEvilBossHp} / {hud.storyEvilBossMaxHp} HP
                </span>
              </div>
              <div className="h-2 w-full rounded-sm bg-[#2D1616] overflow-hidden">
                <div
                  className="h-full w-full bg-[#EF4444] origin-left"
                  style={{
                    transform: `scaleX(${Math.max(
                      0,
                      Math.min(1, hud.storyEvilBossHp / Math.max(1, hud.storyEvilBossMaxHp))
                    )})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.storyDialogue && (
            <div className="w-full max-w-sm bg-[#1B1413]/95 border border-[#B91C1C] rounded-lg px-3 py-1.5 text-center animate-modal-enter">
              <div className="text-[10px] font-mono text-[#FCA5A5]">{hud.storyDialogue.speaker}</div>
              <div className="text-[11px] text-[#F4EFE6]">{hud.storyDialogue.text}</div>
            </div>
          )}

          {hud.evolutionToast && (
            <div className="bg-[#1A1611]/95 border border-[#F59E0B] rounded-lg px-3 py-1.5 text-center animate-modal-enter">
              <div className="font-display font-bold text-xs text-[#FACC15]">
                Stage {hud.evolutionToast.stage} · {hud.evolutionToast.name}
              </div>
              <div className="text-[11px] text-[#D9D0C1]">{hud.evolutionToast.perk}</div>
            </div>
          )}

          {hud.achievementToast && (
            <div className="bg-[#1A1611]/95 border border-[#4ADE80] rounded-lg px-3 py-1.5 text-center animate-modal-enter">
              <div className="font-display font-bold text-xs text-[#4ADE80]">
                Achievement · {hud.achievementToast.name}
              </div>
              <div className="text-[11px] text-[#D9D0C1]">{hud.achievementToast.description}</div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section: Touch Controls (when touchMode) OR Desktop Action Strip + Radar */}
      <div className="flex items-end justify-between gap-4">
        {touchMode ? (
          <>
            {/* Bottom-Left: Multi-touch Virtual Joystick */}
            <div className="pb-1 pl-1">
              <VirtualJoystick onChange={onJoystickChange} />
            </div>

            {/* Bottom-Right: Ergonomic Thumb Action Cluster */}
            <div className="flex items-end gap-2.5 pb-1 pr-1">
              <div className="flex flex-col gap-2.5 items-end">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSlam();
                  }}
                  disabled={!hud.slamUnlocked}
                  className={`pointer-events-auto touch-none relative overflow-hidden w-16 h-14 rounded-xl border-2 font-display font-bold text-xs select-none ${
                    hud.slamUnlocked
                      ? 'bg-[#1D1812]/90 border-[#22D3EE] text-[#E0F2FE] active:scale-95'
                      : 'bg-[#1A1611]/60 border-[#2D251C] text-[#7D715F]'
                  }`}
                >
                  <span className="relative z-10">
                    {hud.slamUnlocked
                      ? hud.characterId === 'cyborg_cyclops'
                        ? 'Nova'
                        : hud.characterId === 'golden_gentleman'
                        ? 'Blink'
                        : 'Slam'
                      : 'Stg 4'}
                  </span>
                  {hud.slamUnlocked && hud.slamCooldownRatio > 0.02 && (
                    <span
                      className="absolute inset-0 bg-[#22D3EE]/30 origin-bottom"
                      style={{ transform: `scaleY(${1 - hud.slamCooldownRatio})` }}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onDash();
                  }}
                  className="pointer-events-auto touch-none relative overflow-hidden w-16 h-14 rounded-xl bg-[#1D1812]/90 border-2 border-[#F59E0B] text-[#FEF3C7] font-display font-bold text-xs active:scale-95 select-none"
                >
                  <span className="relative z-10">Dash</span>
                  {hud.dashCooldownRatio > 0.02 && (
                    <span
                      className="absolute inset-0 bg-[#F59E0B]/30 origin-bottom"
                      style={{ transform: `scaleY(${1 - hud.dashCooldownRatio})` }}
                    />
                  )}
                </button>
              </div>

              {/* Primary Attack button (Melee / Pan & Eggs / Electro / Gatling / Charge Orb) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAttackHoldChange?.(true);
                  onBolt();
                }}
                onPointerUp={() => onAttackHoldChange?.(false)}
                onPointerLeave={() => onAttackHoldChange?.(false)}
                onPointerCancel={() => onAttackHoldChange?.(false)}
                className="pointer-events-auto touch-none relative overflow-hidden w-20 h-20 rounded-full bg-[#332718]/92 border-2 border-[#FACC15] text-[#FEF08A] font-display font-bold text-xs px-1 active:scale-95 select-none leading-tight"
              >
                <span className="relative z-10">
                  {hud.attackChargeRatio > 0.01
                    ? `${Math.round(hud.attackChargeRatio * 100)}%`
                    : hud.attackLabel}
                </span>
                {hud.attackChargeRatio > 0.01 ? (
                  <span
                    className={`absolute inset-0 origin-bottom ${
                      hud.evolutionPath === 'sniper' ? 'bg-[#38BDF8]/45' : 'bg-[#A855F7]/45'
                    }`}
                    style={{ transform: `scaleY(${hud.attackChargeRatio})` }}
                  />
                ) : (
                  hud.boltCooldownRatio > 0.02 && (
                    <span
                      className="absolute inset-0 bg-[#FACC15]/25 origin-bottom"
                      style={{ transform: `scaleY(${1 - hud.boltCooldownRatio})` }}
                    />
                  )
                )}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 bg-[#1A1611]/90 border border-[#3B3124] rounded-lg px-2.5 py-1.5 max-w-[660px]">
                <div className="flex flex-wrap items-center gap-1">
                  {pathStages.map((st) => {
                    const sp =
                      hud.characterId !== 'frog'
                        ? currentSprite
                        : hud.evolutionPath === 'commando' && st.stage >= 5
                        ? subclassSprites.get(st.stage)
                        : hud.evolutionPath === 'sniper' && st.stage >= 5
                        ? sniperSprites.get(st.stage)
                        : hud.evolutionPath === 'feral' && st.stage >= 5
                        ? feralSprites.get(st.stage)
                        : hud.evolutionPath === 'titan' && st.stage >= 5
                        ? titanSprites.get(st.stage)
                        : sprites.get(st.stage);
                    const unlocked = hud.stage >= st.stage;
                    const active = hud.stage === st.stage;
                    return (
                      <div
                        key={st.stage}
                        className={`w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center border ${
                          active
                            ? 'border-[#F59E0B] bg-[#332718]'
                            : unlocked
                            ? 'border-[#574734] bg-[#241E17]'
                            : 'border-[#2D251C] bg-[#16130F] opacity-35'
                        }`}
                      >
                        {sp?.dataUrl ? (
                          <img
                            src={sp.dataUrl}
                            alt={st.name}
                            referrerPolicy="no-referrer"
                            className="w-4 h-4 sm:w-5 sm:h-5 object-contain"
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <span className="hidden lg:inline text-xs text-[#C7BCAE] pl-1.5 border-l border-[#3B3124] shrink-0">
                  {hud.stagePerk}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onAttackHoldChange?.(true);
                  }}
                  onPointerUp={() => onAttackHoldChange?.(false)}
                  onPointerLeave={() => onAttackHoldChange?.(false)}
                  onPointerCancel={() => onAttackHoldChange?.(false)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onBolt();
                  }}
                  className="pointer-events-auto relative overflow-hidden px-3 py-2 rounded-lg bg-[#1A1611]/90 border border-[#3B3124] text-xs font-mono text-[#F4EFE6] cursor-pointer min-h-[40px]"
                >
                  <span className="relative z-10">
                    {hud.attackChargeRatio > 0.01
                      ? hud.evolutionPath === 'sniper'
                        ? `Charging ${hud.stage >= 7 ? 'Railgun (750)' : 'Shot (600)'} ${Math.round(hud.attackChargeRatio * 100)}%`
                        : `Charging Orb ${Math.round(hud.attackChargeRatio * 100)}%`
                      : hud.evolutionPath === 'sniper' && hud.stage >= 5
                      ? `Click (300) / Hold (${hud.stage >= 7 ? 750 : 600}) · ${hud.attackLabel} ${
                          hud.boltCooldownRatio <= 0.02 ? 'Ready' : ''
                        }`
                      : `Click / F · ${hud.attackLabel} ${hud.boltCooldownRatio <= 0.02 ? 'Ready' : ''}`}
                  </span>
                  {hud.attackChargeRatio > 0.01 ? (
                    <span
                      className={`absolute inset-0 origin-left ${
                        hud.evolutionPath === 'sniper' ? 'bg-[#38BDF8]/35' : 'bg-[#A855F7]/35'
                      }`}
                      style={{ transform: `scaleX(${hud.attackChargeRatio})` }}
                    />
                  ) : (
                    hud.boltCooldownRatio > 0.02 && (
                      <span
                        className={`absolute inset-0 origin-left ${
                          hud.evolutionPath === 'sniper' ? 'bg-[#38BDF8]/25' : 'bg-[#A855F7]/25'
                        }`}
                        style={{ transform: `scaleX(${1 - hud.boltCooldownRatio})` }}
                      />
                    )
                  )}
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDash();
                  }}
                  className="pointer-events-auto relative overflow-hidden px-3 py-2 rounded-lg bg-[#1A1611]/90 border border-[#3B3124] text-xs font-mono text-[#F4EFE6] cursor-pointer min-h-[40px]"
                >
                  <span className="relative z-10">
                    Space · Dash {hud.dashCooldownRatio <= 0.02 ? 'Ready' : ''}
                  </span>
                  {hud.dashCooldownRatio > 0.02 && (
                    <span
                      className="absolute inset-0 bg-[#F59E0B]/25 origin-left"
                      style={{ transform: `scaleX(${1 - hud.dashCooldownRatio})` }}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSlam();
                  }}
                  disabled={!hud.slamUnlocked}
                  className={`pointer-events-auto relative overflow-hidden px-3 py-2 rounded-lg border text-xs font-mono min-h-[40px] ${
                    hud.slamUnlocked
                      ? 'bg-[#1A1611]/90 border-[#3B3124] text-[#F4EFE6] cursor-pointer'
                      : 'bg-[#1A1611]/65 border-[#2C241B] text-[#7D715F] cursor-default'
                  }`}
                >
                  <span className="relative z-10">
                    {hud.slamUnlocked
                      ? `E · ${
                          hud.characterId === 'cyborg_cyclops'
                            ? 'Cyber Nova'
                            : hud.characterId === 'golden_gentleman'
                            ? 'Blink Nova'
                            : 'Slam'
                        } ${hud.slamCooldownRatio <= 0.02 ? 'Ready' : ''}`
                      : 'Slam unlocks Stage 4'}
                  </span>
                  {hud.slamUnlocked && hud.slamCooldownRatio > 0.02 && (
                    <span
                      className="absolute inset-0 bg-[#22D3EE]/25 origin-left"
                      style={{ transform: `scaleX(${1 - hud.slamCooldownRatio})` }}
                    />
                  )}
                </button>
              </div>
            </div>

            {/* Bottom-Right: Arena Radar */}
            <div className="hidden sm:block bg-[#1A1611]/90 border border-[#3B3124] rounded-lg p-1.5">
              <svg
                viewBox="0 0 120 90"
                className={`w-[120px] h-[90px] rounded ${
                  hud.mode === 'sandbox' && hud.sandboxMap === 'white'
                    ? 'bg-[#E2E8F0]'
                    : hud.mode === 'sandbox' && hud.sandboxMap === 'city'
                    ? 'bg-[#1E232B]'
                    : 'bg-[#14110D]'
                }`}
                aria-label="Arena radar"
              >
                <rect
                  x="2"
                  y="2"
                  width="116"
                  height="86"
                  fill="none"
                  stroke={hud.mode === 'sandbox' && hud.sandboxMap === 'white' ? '#64748B' : '#3B3124'}
                  strokeWidth="1"
                />
                {blips.map((b, i) => {
                  const cx = 4 + b.nx * 112;
                  const cy = 4 + b.ny * 82;
                  if (b.kind === 'player') {
                    return <circle key={i} cx={cx} cy={cy} r="4" fill="#10B981" stroke="#F4EFE6" strokeWidth="1" />;
                  }
                  if (b.kind === 'giant') {
                    return <circle key={i} cx={cx} cy={cy} r="4.5" fill="#84CC16" stroke="#FEF08A" strokeWidth="1" />;
                  }
                  if (b.kind === 'boss') {
                    return <circle key={i} cx={cx} cy={cy} r="5" fill="#EF4444" stroke="#FEF08A" strokeWidth="1" />;
                  }
                  if (b.kind === 'easter_egg') {
                    return (
                      <rect
                        key={i}
                        x={cx - 3.5}
                        y={cy - 3.5}
                        width="7"
                        height="7"
                        transform={`rotate(45 ${cx} ${cy})`}
                        fill="#FACC15"
                        stroke="#FFFFFF"
                        strokeWidth="0.8"
                      />
                    );
                  }
                  if (b.kind === 'secret_shrine') {
                    return (
                      <rect
                        key={i}
                        x={cx - 4}
                        y={cy - 4}
                        width="8"
                        height="8"
                        transform={`rotate(45 ${cx} ${cy})`}
                        fill="#EF4444"
                        stroke="#60A5FA"
                        strokeWidth="1.2"
                      />
                    );
                  }
                  if (b.kind === 'slump_boss') {
                    return (
                      <rect
                        key={i}
                        x={cx - 4.5}
                        y={cy - 4.5}
                        width="9"
                        height="9"
                        transform={`rotate(45 ${cx} ${cy})`}
                        fill="#84CC16"
                        stroke="#FEF08A"
                        strokeWidth="1.2"
                      />
                    );
                  }
                  if (b.kind === 'evil_boss') {
                    return (
                      <rect
                        key={i}
                        x={cx - 4.5}
                        y={cy - 4.5}
                        width="9"
                        height="9"
                        transform={`rotate(45 ${cx} ${cy})`}
                        fill="#DC2626"
                        stroke="#FACC15"
                        strokeWidth="1.2"
                      />
                    );
                  }
                  if (b.kind === 'golden') {
                    return <circle key={i} cx={cx} cy={cy} r="2.2" fill="#FACC15" />;
                  }
                  return <circle key={i} cx={cx} cy={cy} r="2" fill="#DC2626" opacity="0.7" />;
                })}
              </svg>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

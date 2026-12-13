import React from 'react';
import { EnemySpriteDef } from '../game/evolution';
import { ProcessedSprite } from '../game/spriteProcessor';
import { HudSnapshot } from '../game/types';

interface GameModalProps {
  hud: HudSnapshot;
  sprites: Map<number, ProcessedSprite>;
  subclassSprites: Map<number, ProcessedSprite>;
  sniperSprites: Map<number, ProcessedSprite>;
  feralSprites: Map<number, ProcessedSprite>;
  titanSprites: Map<number, ProcessedSprite>;
  evilSprites: Map<number, ProcessedSprite>;
  enemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  evilEnemySprites: Map<EnemySpriteDef['id'], ProcessedSprite>;
  onResume: () => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onNextChapter: () => void;
  onReturnTitle: () => void;
}

export const GameModal: React.FC<GameModalProps> = ({
  hud,
  sprites,
  subclassSprites,
  sniperSprites,
  feralSprites,
  titanSprites,
  evilSprites,
  enemySprites,
  evilEnemySprites,
  onResume,
  onRestart,
  onContinueEndless,
  onNextChapter,
  onReturnTitle,
}) => {
  if (
    hud.status !== 'PAUSED' &&
    hud.status !== 'CHAPTER_CLEAR' &&
    hud.status !== 'VICTORY' &&
    hud.status !== 'GAME_OVER'
  ) {
    return null;
  }

  const playerSprite =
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

  const sprite =
    hud.status === 'CHAPTER_CLEAR'
      ? (hud.storyEvilBossSpriteId ? evilEnemySprites.get(hud.storyEvilBossSpriteId) : undefined) ??
        evilSprites.get(hud.storyEvilBossStage) ??
        playerSprite
      : playerSprite;
  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = hud.elapsedSeconds % 60;
  const timeFormatted = `${mins}:${String(secs).padStart(2, '0')}`;

  const isStoryVictory = hud.mode === 'story' && hud.status === 'VICTORY';

  const title =
    hud.status === 'PAUSED'
      ? 'Game Paused'
      : hud.status === 'CHAPTER_CLEAR'
      ? `Chapter ${hud.storyChapter} Cleared`
      : isStoryVictory
      ? 'Story Mode Complete'
      : hud.status === 'VICTORY'
      ? 'Swamp Conquered'
      : 'Defeated in the Mire';

  const subtitle =
    hud.status === 'PAUSED'
      ? hud.mode === 'sandbox'
        ? `Sandbox Lab (${hud.sandboxMap} map) paused. Resume anytime to keep testing.`
        : 'Take a breather before jumping back into the bog.'
      : hud.status === 'CHAPTER_CLEAR' || isStoryVictory
      ? hud.storyVictoryLine
      : hud.status === 'VICTORY'
      ? hud.characterId === 'cyborg_cyclops'
        ? 'You reached Tier 13 as Cyborg Cyclops and pulverized the 3,500 HP Bog Colossus.'
        : hud.characterId === 'golden_gentleman'
        ? 'You reached Tier 13 as Golden Gentleman and outmaneuvered the 3,500 HP Bog Colossus.'
        : hud.evolutionPath === 'commando'
        ? 'You reached max subclass evolution as Inferno Overlord and shredded the 3,500 HP Bog Colossus.'
        : hud.evolutionPath === 'sniper'
        ? 'You reached max subclass evolution as Voltstorm Sniper and pierced the 3,500 HP Bog Colossus.'
        : hud.evolutionPath === 'feral'
        ? 'You reached max subclass evolution as Obsidian Dreadnought and crushed the 3,500 HP Bog Colossus.'
        : hud.evolutionPath === 'titan'
        ? 'You reached max subclass evolution as Bullion Syndicate and toppled the 3,500 HP Bog Colossus.'
        : 'You reached Cosmic Halo evolution and shattered the 3,500 HP Bog Colossus.'
      : 'The swamp claimed your hero. Dodge ranged volleys and use your abilities to overcome tough foes.';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0E0C09]/82">
      <div className="w-full max-w-md rounded-xl bg-[#1D1812] border border-[#443829] p-6 md:p-7 space-y-6 animate-modal-enter">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 shrink-0 rounded-lg bg-[#272017] border border-[#473B2B] flex items-center justify-center">
            {sprite?.dataUrl ? (
              <img
                src={sprite.dataUrl}
                alt={hud.stageName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 object-contain"
              />
            ) : null}
          </div>
          <div className="space-y-1">
            <h2 className="font-display font-bold text-2xl text-[#F4EFE6]">{title}</h2>
            <p className="text-sm text-[#C7BCAE] leading-snug">{subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-3 gap-x-6 py-4 border-y border-[#332A1F] text-sm">
          <div>
            <div className="text-xs text-[#9C8F7B]">Form Reached</div>
            <div className="font-display font-semibold text-[#F4EFE6]">
              Stage {hud.stage}/{hud.maxStage} · {hud.stageName}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C8F7B]">Score</div>
            <div className="font-mono font-bold tabular-nums text-[#FACC15]">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C8F7B]">Total Mud</div>
            <div className="font-mono tabular-nums text-[#F4EFE6]">
              {hud.mud.toLocaleString()} ({hud.mudCollectedCount} balls)
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C8F7B]">Peak Strength</div>
            <div className="font-mono tabular-nums text-[#F4EFE6]">
              STR {hud.strength} · {hud.enemiesCrushed} crushed
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C8F7B]">Time · Mode</div>
            <div className="font-mono tabular-nums text-[#F4EFE6] capitalize">
              {timeFormatted} ·{' '}
              {hud.mode === 'story'
                ? `Ch.${hud.storyChapter}`
                : hud.mode === 'sandbox'
                ? `Sandbox (${hud.sandboxMap})`
                : hud.difficulty}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9C8F7B]">
              {hud.mode === 'story' ? 'Rival · Best Score' : 'Secrets · Best Score'}
            </div>
            <div className="font-mono tabular-nums text-[#F4EFE6] truncate">
              {hud.mode === 'story'
                ? `${hud.storyEvilBossName} · ${hud.highScore.toLocaleString()}`
                : `${hud.easterEggDefeated ? '1K' : '—'}/${hud.secretBossDefeated ? '3K' : '—'}/${
                    hud.slumpBossDefeated ? '10K' : '—'
                  } · ${hud.highScore.toLocaleString()}`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hud.status === 'PAUSED' && (
            <button
              type="button"
              onClick={onResume}
              className="flex-1 px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#161410] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Resume
            </button>
          )}

          {hud.status === 'CHAPTER_CLEAR' && (
            <button
              type="button"
              onClick={onNextChapter}
              className="flex-1 px-5 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-[#FEF2F2] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Next Chapter
            </button>
          )}

          {hud.status === 'VICTORY' && hud.mode === 'arena' && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="flex-1 px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#34D399] text-[#0E1713] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Keep Playing
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className={`flex-1 px-5 py-2.5 rounded-lg font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
              hud.status === 'GAME_OVER' || isStoryVictory
                ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#161410]'
                : 'bg-[#2B241B] hover:bg-[#3A3125] text-[#F4EFE6] border border-[#493D2D]'
            }`}
          >
            Play Again
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="px-4 py-2.5 rounded-lg bg-transparent hover:bg-[#2B241B] text-[#C7BCAE] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Title Menu
          </button>
        </div>
      </div>
    </div>
  );
};

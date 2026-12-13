import React, { useEffect } from 'react';
import { Crosshair, Flame, Shield, Sparkles, Target } from 'lucide-react';
import {
  COMMANDO_SUBCLASS_STAGES,
  EVOLUTION_STAGES,
  FERAL_SUBCLASS_STAGES,
  SNIPER_SUBCLASS_STAGES,
  TITAN_SUBCLASS_STAGES,
} from '../game/evolution';
import { ProcessedSprite } from '../game/spriteProcessor';
import { EvolutionPath, HudSnapshot } from '../game/types';

interface BranchChoiceModalProps {
  hud: HudSnapshot;
  sprites: Map<number, ProcessedSprite>;
  subclassSprites: Map<number, ProcessedSprite>;
  sniperSprites: Map<number, ProcessedSprite>;
  feralSprites: Map<number, ProcessedSprite>;
  titanSprites: Map<number, ProcessedSprite>;
  onChoose: (path: EvolutionPath) => void;
}

export const BranchChoiceModal: React.FC<BranchChoiceModalProps> = ({
  hud,
  sprites,
  subclassSprites,
  sniperSprites,
  feralSprites,
  titanSprites,
  onChoose,
}) => {
  const isOpen = hud.status === 'BRANCH_CHOICE';

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') {
        e.preventDefault();
        onChoose('psionic');
      } else if (e.key === '2') {
        e.preventDefault();
        onChoose('commando');
      } else if (e.key === '3') {
        e.preventDefault();
        onChoose('sniper');
      } else if (e.key === '4') {
        e.preventDefault();
        onChoose('feral');
      } else if (e.key === '5') {
        e.preventDefault();
        onChoose('titan');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onChoose]);

  if (!isOpen) return null;

  const psionicMilestones = EVOLUTION_STAGES.filter((st) => st.stage >= 5);
  const psionicStart = EVOLUTION_STAGES.find((st) => st.stage === 5) ?? EVOLUTION_STAGES[4];
  const commandoStart = COMMANDO_SUBCLASS_STAGES[0];
  const sniperStart = SNIPER_SUBCLASS_STAGES[0];
  const feralStart = FERAL_SUBCLASS_STAGES[0];
  const titanStart = TITAN_SUBCLASS_STAGES[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0E0C09]/85 overflow-y-auto">
      <div className="w-full max-w-6xl rounded-xl bg-[#1D1812] border border-[#443829] p-5 sm:p-6 space-y-4 animate-modal-enter my-auto">
        <div className="space-y-1">
          <div className="text-xs font-mono uppercase tracking-wide text-[#FACC15]">
            Stage 5 Evolution Fork · 5 Lineages (49 Frog Forms)
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#F4EFE6]">
            Pick Your Stage 5 Evolution Lineage
          </h2>
          <p className="text-sm text-[#C7BCAE]">
            Choose Psionic &amp; Cosmic magic, Commando Gatlings, Snipers &amp; Railgun, Feral Berserkers, or Elemental Titans.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {/* Option 1: Psionic Path */}
          <div className="flex flex-col justify-between rounded-xl bg-[#221B24]/95 border border-[#6B21A8] p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 shrink-0 rounded-lg bg-[#161118] border border-[#9333EA]/60 flex items-center justify-center overflow-hidden">
                  <img
                    src={sprites.get(5)?.dataUrl || psionicStart.imagePath}
                    alt={psionicStart.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#E879F9]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Psionic · Stages 5–16</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#F4EFE6]">
                    {psionicStart.name} → Cosmic Halo
                  </h3>
                  <p className="text-xs text-[#D9D0C1] leading-snug">
                    16-stage mystic line: Frying Pan &amp; Eggs, 2s Charge Orb, Triple Brain Waves, and Cosmic Halo bursts.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-1">
                {psionicMilestones.map((st) => (
                  <div
                    key={st.stage}
                    className="flex flex-col items-center p-1 rounded bg-[#18131B] border border-[#3E274C]"
                    title={`Stage ${st.stage}: ${st.name}`}
                  >
                    <img
                      src={sprites.get(st.stage)?.dataUrl || st.imagePath}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 object-contain"
                    />
                    <span className="text-[9px] font-mono tabular-nums text-[#D8B4FE] truncate w-full text-center">
                      {st.stage}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChoose('psionic')}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[#9333EA] hover:bg-[#A855F7] active:scale-[0.99] text-[#FAF5FF] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Choose Psionic (1)
            </button>
          </div>

          {/* Option 2: Commando Subclass */}
          <div className="flex flex-col justify-between rounded-xl bg-[#241B16]/95 border border-[#EA580C] p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 shrink-0 rounded-lg bg-[#17120F] border border-[#F97316]/60 flex items-center justify-center overflow-hidden">
                  <img
                    src={subclassSprites.get(5)?.dataUrl || commandoStart.imagePath}
                    alt={commandoStart.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#FB923C]">
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>Commando · Stages 5–12</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#F4EFE6]">
                    {commandoStart.name} → Inferno
                  </h3>
                  <p className="text-xs text-[#D9D0C1] leading-snug">
                    Hold-to-fire rotary gatling barrage through 8 armored gunners up to the 5-stream Inferno Overlord.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {COMMANDO_SUBCLASS_STAGES.map((st) => (
                  <div
                    key={st.stage}
                    className="flex flex-col items-center p-1 rounded bg-[#181310] border border-[#4A2E20]"
                    title={`Stage ${st.stage}: ${st.name}`}
                  >
                    <img
                      src={subclassSprites.get(st.stage)?.dataUrl || st.imagePath}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain"
                    />
                    <span className="text-[9px] font-mono tabular-nums text-[#FDBA74] truncate w-full text-center">
                      {st.stage}.{st.name.split(' ')[0]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChoose('commando')}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] active:scale-[0.99] text-[#FFF7ED] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Choose Commando (2)
            </button>
          </div>

          {/* Option 3: Sniper Subclass */}
          <div className="flex flex-col justify-between rounded-xl bg-[#151D24]/95 border border-[#0284C7] p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 shrink-0 rounded-lg bg-[#0F151A] border border-[#38BDF8]/60 flex items-center justify-center overflow-hidden">
                  <img
                    src={sniperSprites.get(5)?.dataUrl || sniperStart.imagePath}
                    alt={sniperStart.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#38BDF8]">
                    <Target className="w-3.5 h-3.5" />
                    <span>Snipers · Stages 5–7</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#F4EFE6]">
                    {sniperStart.name} → Voltstorm
                  </h3>
                  <p className="text-xs text-[#D9D0C1] leading-snug">
                    Click for 300 DMG (1.5s CD), hold for 600 DMG piercing shots (3s CD), and Volt&apos;s 750 DMG straight-line Railgun.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {SNIPER_SUBCLASS_STAGES.map((st) => (
                  <div
                    key={st.stage}
                    className="flex flex-col items-center p-1.5 rounded bg-[#0F151B] border border-[#1E3A5F]"
                    title={`Stage ${st.stage}: ${st.name}`}
                  >
                    <img
                      src={sniperSprites.get(st.stage)?.dataUrl || st.imagePath}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 object-contain"
                    />
                    <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#7DD3FC] truncate w-full text-center">
                      {st.stage}.{st.name.split(' ')[0]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChoose('sniper')}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[#0284C7] hover:bg-[#0EA5E9] active:scale-[0.99] text-[#F0F9FF] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Choose Sniper (3)
            </button>
          </div>

          {/* Option 4: Feral & Void Subclass */}
          <div className="flex flex-col justify-between rounded-xl bg-[#221417]/95 border border-[#DC2626] p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 shrink-0 rounded-lg bg-[#160E10] border border-[#EF4444]/60 flex items-center justify-center overflow-hidden">
                  <img
                    src={feralSprites.get(5)?.dataUrl || feralStart.imagePath}
                    alt={feralStart.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#FCA5A5]">
                    <Flame className="w-3.5 h-3.5" />
                    <span>Feral &amp; Void · Stages 5–13</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#F4EFE6]">
                    {feralStart.name} → Dreadnought
                  </h3>
                  <p className="text-xs text-[#D9D0C1] leading-snug">
                    Savage claws, berserker lifesteal, and Obsidian Dreadnought shockwaves through 9 feral predator stages.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {FERAL_SUBCLASS_STAGES.map((st) => (
                  <div
                    key={st.stage}
                    className="flex flex-col items-center p-1 rounded bg-[#181012] border border-[#4C1D24]"
                    title={`Stage ${st.stage}: ${st.name}`}
                  >
                    <img
                      src={feralSprites.get(st.stage)?.dataUrl || st.imagePath}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 object-contain"
                    />
                    <span className="text-[9px] font-mono tabular-nums text-[#FCA5A5] truncate w-full text-center">
                      {st.stage}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChoose('feral')}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] active:scale-[0.99] text-[#FEF2F2] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Choose Feral (4)
            </button>
          </div>

          {/* Option 5: Elemental & Titan Subclass */}
          <div className="md:col-span-2 flex flex-col justify-between rounded-xl bg-[#1A2018]/95 border border-[#65A30D] p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 shrink-0 rounded-lg bg-[#111510] border border-[#84CC16]/60 flex items-center justify-center overflow-hidden">
                  <img
                    src={titanSprites.get(5)?.dataUrl || titanStart.imagePath}
                    alt={titanStart.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#BEF264]">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Elemental &amp; Titan · Stages 5–17</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#F4EFE6]">
                    {titanStart.name} → Bullion Syndicate
                  </h3>
                  <p className="text-xs text-[#D9D0C1] leading-snug">
                    Climb 13 elemental &amp; armored forms: Porcelain Turret, Cryo Hopper, Twin-Gill Axolotl, Abyss Juggernaut, Cyclopes, Golden Gentleman &amp; Bullion Syndicate.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-7 sm:grid-cols-13 gap-1">
                {TITAN_SUBCLASS_STAGES.map((st) => (
                  <div
                    key={st.stage}
                    className="flex flex-col items-center p-1 rounded bg-[#121610] border border-[#365314]"
                    title={`Stage ${st.stage}: ${st.name}`}
                  >
                    <img
                      src={titanSprites.get(st.stage)?.dataUrl || st.imagePath}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 object-contain"
                    />
                    <span className="text-[9px] font-mono tabular-nums text-[#D9F99D] truncate w-full text-center">
                      {st.stage}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChoose('titan')}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[#65A30D] hover:bg-[#84CC16] active:scale-[0.99] text-[#0F1707] font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Choose Titan (5)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


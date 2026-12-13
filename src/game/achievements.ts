export type AchievementId =
  | 'tough_lad'
  | 'golden_hunter'
  | 'slumbering_ancient'
  | 'triple_crown'
  | 'mud_collector'
  | 'golden_hoarder'
  | 'combo_master'
  | 'first_crush'
  | 'bog_warlord'
  | 'score_legend'
  | 'apex_cyber'
  | 'psionic_max'
  | 'commando_max'
  | 'sniper_max'
  | 'feral_max'
  | 'titan_max'
  | 'bog_killer'
  | 'bog_breaker'
  | 'cyclops_champion'
  | 'golden_champion'
  | 'insane_victor'
  | 'relentless'
  | 'story_halfway'
  | 'story_slayer';

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  accentColor: string;
  badgeText: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'mud_collector',
    name: 'Swamp Forager',
    description: 'Collect 75 mud balls in a single run',
    accentColor: '#A16207',
    badgeText: 'Mud Collector',
  },
  {
    id: 'golden_hoarder',
    name: 'Gilded Feast',
    description: 'Collect 150 mud balls in a single run',
    accentColor: '#F59E0B',
    badgeText: 'Master Forager',
  },
  {
    id: 'combo_master',
    name: 'Mud Frenzy',
    description: 'Reach a x12 maximum mud combo streak',
    accentColor: '#FACC15',
    badgeText: 'x12 Combo',
  },
  {
    id: 'first_crush',
    name: 'Swamp Scrapper',
    description: 'Defeat 25 enemies in a single run',
    accentColor: '#4ADE80',
    badgeText: '25 Kills',
  },
  {
    id: 'bog_warlord',
    name: 'Mire Destroyer',
    description: 'Defeat 100 enemies in a single run',
    accentColor: '#10B981',
    badgeText: '100 Kills',
  },
  {
    id: 'score_legend',
    name: 'Swamp Legend',
    description: 'Score 25,000 or more points in a single run',
    accentColor: '#38BDF8',
    badgeText: '25,000+ Score',
  },
  {
    id: 'bog_killer',
    name: 'Bog Killer',
    description: 'Defeat the Stage 5 Bog Giant',
    accentColor: '#84CC16',
    badgeText: 'Stage 5 Boss',
  },
  {
    id: 'bog_breaker',
    name: 'Bog Shatterer',
    description: 'Defeat the Bog Colossus at Max Evolution',
    accentColor: '#10B981',
    badgeText: 'Arena Boss',
  },
  {
    id: 'apex_cyber',
    name: 'Apex Evolution',
    description: 'Evolve to Stage 12 Cyber Visor',
    accentColor: '#A855F7',
    badgeText: 'Stage 12 Form',
  },
  {
    id: 'psionic_max',
    name: 'Celestial Mind',
    description: 'Reach Stage 16 Cosmic Halo on the Psionic path',
    accentColor: '#E879F9',
    badgeText: 'Psionic Max',
  },
  {
    id: 'commando_max',
    name: 'Inferno Arsenal',
    description: 'Reach Stage 12 Inferno Overlord on the Commando path',
    accentColor: '#F97316',
    badgeText: 'Commando Max',
  },
  {
    id: 'sniper_max',
    name: 'Railgun Ace',
    description: 'Reach Stage 7 Voltstorm Sniper on the Snipers path',
    accentColor: '#38BDF8',
    badgeText: 'Sniper Max',
  },
  {
    id: 'feral_max',
    name: 'Apex Predator',
    description: 'Reach Stage 13 Obsidian Dreadnought on the Feral & Void path',
    accentColor: '#EF4444',
    badgeText: 'Feral Max',
  },
  {
    id: 'titan_max',
    name: 'Cosmic Ascension',
    description: 'Reach Stage 17 Cosmic Halo on the Elemental & Titan path',
    accentColor: '#60A5FA',
    badgeText: 'Titan Max',
  },
  {
    id: 'tough_lad',
    name: 'Tough Lad',
    description: 'Defeat the Cyborg Cyclops',
    accentColor: '#EF4444',
    badgeText: '3000+ HP Shrine Boss',
  },
  {
    id: 'golden_hunter',
    name: 'Golden Hunter',
    description: 'Defeat the 1000 HP Golden Gentleman',
    accentColor: '#FACC15',
    badgeText: 'Northeast Secret',
  },
  {
    id: 'slumbering_ancient',
    name: 'Gloom Breaker',
    description: 'Defeat the 10,000 HP / 210 DMG Gloom Slumberer Easter Egg Boss',
    accentColor: '#A3E635',
    badgeText: '10,000 HP Easter Egg',
  },
  {
    id: 'triple_crown',
    name: 'Secret Slayer',
    description: 'Defeat Golden Gentleman, Cyborg Cyclops & Gloom Slumberer in one run',
    accentColor: '#FDE047',
    badgeText: 'All 3 Secrets',
  },
  {
    id: 'cyclops_champion',
    name: 'One-Eyed Sovereign',
    description: 'Win an Arena or Story Finale run as Cyborg Cyclops',
    accentColor: '#FB7185',
    badgeText: 'Boss Hero Victory',
  },
  {
    id: 'golden_champion',
    name: '24-Karat Monarch',
    description: 'Win an Arena or Story Finale run as Golden Gentleman',
    accentColor: '#FBBF24',
    badgeText: 'Boss Hero Victory',
  },
  {
    id: 'insane_victor',
    name: 'Unbreakable',
    description: 'Beat Arena or Story Finale on Insane or Extreme difficulty',
    accentColor: '#F97316',
    badgeText: 'Insane+ Victory',
  },
  {
    id: 'relentless',
    name: 'Relentless',
    description: 'Beat Extreme difficulty',
    accentColor: '#EF4444',
    badgeText: 'Extreme Victory',
  },
  {
    id: 'story_halfway',
    name: 'Act I Conqueror',
    description: 'Clear Chapter 8 Cosmic Halo Finale in Story Mode',
    accentColor: '#C084FC',
    badgeText: 'Story Act I',
  },
  {
    id: 'story_slayer',
    name: 'Mirror Breaker',
    description: 'Defeat all 16 Evil Rivals in Story Mode',
    accentColor: '#F97316',
    badgeText: 'Story Mode Finale',
  },
];

const ACHIEVEMENTS_STORAGE_KEY = 'mudforged_achievements_v1';

export function loadUnlockedAchievements(): AchievementId[] {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set<string>(ACHIEVEMENTS.map((a) => a.id));
    return parsed.filter((id): id is AchievementId => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

export function saveUnlockedAchievement(id: AchievementId): { list: AchievementId[]; newlyUnlocked: boolean } {
  const current = loadUnlockedAchievements();
  if (current.includes(id)) {
    return { list: current, newlyUnlocked: false };
  }
  const next = [...current, id];
  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  return { list: next, newlyUnlocked: true };
}

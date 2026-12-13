import { EnemySpriteId, STORY_FROG_ENEMY_IDS } from './evolution';

export type EvilBossKind =
  | 'dread_hopper'
  | 'blight_lamp'
  | 'abyss_cobalt'
  | 'rot_chef'
  | 'malice_visor'
  | 'inferno_gunner'
  | 'obsidian_dread'
  | 'cosmic_eclipse'
  | 'crimson_crosshair'
  | 'frost_tyrant'
  | 'plague_core'
  | 'volt_railgunner'
  | 'crimson_leviathan'
  | 'gilded_tyrant'
  | 'solar_fallen'
  | 'omega_abyss';

export interface StoryChapter {
  chapter: number;
  act: 1 | 2;
  title: string;
  evilKind: EvilBossKind;
  evilName: string;
  evilSubtitle: string;
  evilStage: number;
  evilSpriteId: EnemySpriteId;
  startStage: number;
  targetStage: number;
  baseHp: number;
  damage: number;
  accentColor: string;
  introLine: string;
  bossLine: string;
  victoryLine: string;
  description: string;
  enemyPool: EnemySpriteId[];
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    chapter: 1,
    act: 1,
    title: 'The Mud Mirror',
    evilKind: 'dread_hopper',
    evilName: 'Dread Hopper',
    evilSubtitle: 'Evil Mud Hopper',
    evilStage: 1,
    evilSpriteId: 'mud_hopper',
    startStage: 1,
    targetStage: 2,
    baseHp: 520,
    damage: 18,
    accentColor: '#DC2626',
    introLine: 'Corrupted frogs swarm the bog! Gather mud to reach Stage 2 and draw out Dread Hopper.',
    bossLine: 'Dread Hopper: "Why share the mud when I can swallow the whole bog?"',
    victoryLine: 'Dread Hopper melts back into the swamp, leaving behind pure golden mud.',
    description: 'Battle Mud Hoppers, Camo Stalkers, Ridge Stalkers, and Dread Hopper in the outer mire.',
    enemyPool: [
      'mud_hopper',
      'lamp_scout',
      'camo_stalker',
      'ridge',
      'clay',
      'cryo',
      'crimson',
    ],
  },
  {
    chapter: 2,
    act: 1,
    title: 'Lantern of Shadows',
    evilKind: 'blight_lamp',
    evilName: 'Blight Lamp',
    evilSubtitle: 'Evil Lamp Scout',
    evilStage: 2,
    evilSpriteId: 'lamp_scout',
    startStage: 2,
    targetStage: 4,
    baseHp: 900,
    damage: 24,
    accentColor: '#F97316',
    introLine: 'A crimson headlamp stalks the reeds alongside Porcelain & Axolotl scouts. Reach Stage 4!',
    bossLine: 'Blight Lamp: "My searchlight burns every frog foolish enough to step near!"',
    victoryLine: 'The cursed miner lantern shatters, clearing the fog from the deeper pools.',
    description: 'Evade Blight Lamp’s sweeping crimson beam while fighting Toilet Turrets, Axolotls, and Fangs.',
    enemyPool: [
      'cobalt_glaze',
      'shadow_band',
      'toilet',
      'twin_axolotl',
      'bramble_fang',
      'bog_sniper',
    ],
  },
  {
    chapter: 3,
    act: 1,
    title: 'Shattered Cobalt',
    evilKind: 'abyss_cobalt',
    evilName: 'Abyss Cobalt',
    evilSubtitle: 'Evil Cobalt Glaze',
    evilStage: 3,
    evilSpriteId: 'cobalt_glaze',
    startStage: 4,
    targetStage: 6,
    baseHp: 1450,
    damage: 30,
    accentColor: '#6366F1',
    introLine: 'Void-armored gunners and berserkers guard the bridge. Evolve to Stage 6 to face Abyss Cobalt!',
    bossLine: 'Abyss Cobalt: "My hardened shell bends for no swamp creature!"',
    victoryLine: 'Abyss Cobalt’s dark plating cracks apart, unlocking the path to the mire kitchen.',
    description: 'Break through Surge Punks, Gatling Commandos, and Inferno Berserkers to crack Abyss Cobalt.',
    enemyPool: [
      'mire_chef',
      'surge_punk',
      'moss_berserker',
      'gatling',
      'vanguard_commando',
      'inferno_berserker',
      'crimson_sniper',
    ],
  },
  {
    chapter: 4,
    act: 1,
    title: 'Banquet of Spite',
    evilKind: 'rot_chef',
    evilName: 'Rot Chef',
    evilSubtitle: 'Evil Mire Chef',
    evilStage: 5,
    evilSpriteId: 'mire_chef',
    startStage: 6,
    targetStage: 9,
    baseHp: 2150,
    damage: 38,
    accentColor: '#84CC16',
    introLine: 'Rot Chef commands armored juggernauts and toxic mutants. Reach Stage 9 to crash his feast!',
    bossLine: 'Rot Chef: "Order up! One flattened frog, served extra crispy!"',
    victoryLine: 'The cursed frying pan clatters into the mud. Deeper horrors stir ahead.',
    description: 'Survive Ironclad Gunners, Toxic Cores, Volt Rifts, and Rot Chef’s exploding eggs.',
    enemyPool: [
      'box_titan',
      'swamp_medic',
      'ironclad_gunner',
      'scorched_marauder',
      'venom_fang',
      'volt_rift',
      'toxic_core',
    ],
  },
  {
    chapter: 5,
    act: 1,
    title: 'Eclipse of the Visor',
    evilKind: 'malice_visor',
    evilName: 'Malice Visor',
    evilSubtitle: 'Evil Cyber Visor',
    evilStage: 12,
    evilSpriteId: 'cyber_visor',
    startStage: 9,
    targetStage: 12,
    baseHp: 3200,
    damage: 48,
    accentColor: '#A855F7',
    introLine: 'Volt Strikers, Crimson Behemoths, and Malice Visor guard the cyber ridge. Reach Stage 12!',
    bossLine: 'Malice Visor: "One true apex frog—and it will not be you!"',
    victoryLine: 'Malice Visor’s core overload subsides, revealing the Inferno Garrison beyond.',
    description: 'Battle Cyber Visor’s 2s Void Orb blasts alongside Volt Strikers and Voltstorm Snipers.',
    enemyPool: [
      'volt_striker',
      'crimson_vanguard',
      'cyber_visor',
      'feral_ravager',
      'aqua_surge',
      'crimson_behemoth',
      'voltstorm_sniper',
    ],
  },
  {
    chapter: 6,
    act: 1,
    title: 'Inferno Arsenal',
    evilKind: 'inferno_gunner',
    evilName: 'Inferno Overlord',
    evilSubtitle: 'Evil Rotary Sovereign',
    evilStage: 12,
    evilSpriteId: 'inferno_overlord',
    startStage: 8,
    targetStage: 11,
    baseHp: 4100,
    damage: 55,
    accentColor: '#F59E0B',
    introLine: 'The Commando Garrison opens fire! Reach Stage 11 to duel the blazing Evil Inferno Overlord!',
    bossLine: 'Inferno Overlord: "Ten thousand scorching rounds—nowhere left to hop!"',
    victoryLine: 'The blazing rotary barrels cool in the bog as the Abyssal Syndicate retreats.',
    description: 'Weave through Volt Overloaders, Crimson Overlords, Abyssal Shades, and Syndicate bosses.',
    enemyPool: [
      'volt_overloader',
      'crimson_overlord',
      'inferno_overlord',
      'abyssal_shade',
      'abyss_tank',
      'drone_symbiote',
      'shadow_maw',
    ],
  },
  {
    chapter: 7,
    act: 1,
    title: 'Obsidian Abyss',
    evilKind: 'obsidian_dread',
    evilName: 'Obsidian Dreadnought',
    evilSubtitle: 'Evil Void Behemoth',
    evilStage: 13,
    evilSpriteId: 'obsidian_dreadnought',
    startStage: 10,
    targetStage: 13,
    baseHp: 5200,
    damage: 64,
    accentColor: '#94A3B8',
    introLine: 'Cyclopes and gilded syndicate lords prowl the void rift. Reach Stage 13 to summon the Dreadnought!',
    bossLine: 'Obsidian Dreadnought: "Every titan kneels before the void spikes!"',
    victoryLine: 'Obsidian shards rain into the swamp—only the Cosmic Halo sits atop the sky.',
    description: 'Clash with Crimson & Cyborg Cyclopes, Golden Barons, and Obsidian Dreadnought.',
    enemyPool: [
      'obsidian_dreadnought',
      'crimson_cyclops',
      'playable_cyclops',
      'golden_egg',
      'bullion_syndicate',
      'psionic',
    ],
  },
  {
    chapter: 8,
    act: 1,
    title: 'Cosmic Halo Finale',
    evilKind: 'cosmic_eclipse',
    evilName: 'Eclipse Halo',
    evilSubtitle: 'Evil Cosmic Halo',
    evilStage: 16,
    evilSpriteId: 'cosmic_halo',
    startStage: 12,
    targetStage: 15,
    baseHp: 6400,
    damage: 72,
    accentColor: '#E879F9',
    introLine: 'Act I Finale! Reach Stage 15 as Solar Sovereigns & Cosmic mirrors converge to summon Eclipse Halo!',
    bossLine: 'Eclipse Halo: "Shatter the mirror? Foolish frog—Act II has already begun!"',
    victoryLine: 'Eclipse Halo cracks open a crimson rift into Act II—the Abyssal Uprising awaits!',
    description: 'Act I Finale against Solar Sovereigns, Psionic Overminds, and Eclipse Halo.',
    enemyPool: [
      'solar_sovereign',
      'cosmic_halo',
      'psionic',
      'drone_symbiote',
      'cyber_visor',
      'abyss_tank',
    ],
  },
  // Act II: Abyssal & Cosmic Uprising (Chapters 9–16)
  {
    chapter: 9,
    act: 2,
    title: 'Sniper’s Crosshair',
    evilKind: 'crimson_crosshair',
    evilName: 'Hex Vein Sniper',
    evilSubtitle: 'Evil Crimson Sniper',
    evilStage: 6,
    evilSpriteId: 'crimson_sniper',
    startStage: 5,
    targetStage: 8,
    baseHp: 5800,
    damage: 68,
    accentColor: '#F43F5E',
    introLine: 'Act II opens under laser sights! Evolve to Stage 8 in the fog to flush out Hex Vein Sniper.',
    bossLine: 'Hex Vein Sniper: "One blink inside my scope and you’re finished."',
    victoryLine: 'The crimson rifle snaps in two, exposing the frozen cryo marshes ahead.',
    description: 'Dodging piercing crimson snipers, Bramble Fangs, and Camo Stalkers across open water.',
    enemyPool: [
      'bog_sniper',
      'crimson_sniper',
      'camo_stalker',
      'bramble_fang',
      'swamp_medic',
      'box_titan',
    ],
  },
  {
    chapter: 10,
    act: 2,
    title: 'Glacial Reckoning',
    evilKind: 'frost_tyrant',
    evilName: 'Frostbite Cryo',
    evilSubtitle: 'Evil Cryo Hopper',
    evilStage: 7,
    evilSpriteId: 'cryo',
    startStage: 6,
    targetStage: 9,
    baseHp: 6500,
    damage: 74,
    accentColor: '#22D3EE',
    introLine: 'Sub-zero blizzards freeze the lilypads. Reach Stage 9 to melt Frostbite Cryo’s glacial throne!',
    bossLine: 'Frostbite Cryo: "Freeze solid in the mire like all the rest!"',
    victoryLine: 'Shattered ice melts into steaming mud pools as the Toxic Plaguelands boil nearby.',
    description: 'Outmaneuver Cryo Hoppers, Aqua Surges, Twin Axolotls, and Frostbite Cryo’s ice rings.',
    enemyPool: [
      'cryo',
      'aqua_surge',
      'twin_axolotl',
      'cobalt_glaze',
      'toilet',
      'volt_rift',
    ],
  },
  {
    chapter: 11,
    act: 2,
    title: 'Toxic Plagueheart',
    evilKind: 'plague_core',
    evilName: 'Blight Core',
    evilSubtitle: 'Evil Toxic Core',
    evilStage: 9,
    evilSpriteId: 'toxic_core',
    startStage: 7,
    targetStage: 10,
    baseHp: 7300,
    damage: 80,
    accentColor: '#84CC16',
    introLine: 'Venomous fumes seep from the core! Reach Stage 10 to purge the mutated Blight Core.',
    bossLine: 'Blight Core: "Every drop of mud here belongs to my plague!"',
    victoryLine: 'The toxic sludge purifies into golden mud as thunder crackles overhead.',
    description: 'Survive Venom Fangs, Toxic Cores, Moss Berserkers, and Blight Core’s venom storms.',
    enemyPool: [
      'toxic_core',
      'venom_fang',
      'moss_berserker',
      'mire_chef',
      'scorched_marauder',
      'drone_symbiote',
    ],
  },
  {
    chapter: 12,
    act: 2,
    title: 'Railgun Apex',
    evilKind: 'volt_railgunner',
    evilName: 'Doom Voltstorm',
    evilSubtitle: 'Evil Voltstorm Sniper',
    evilStage: 7,
    evilSpriteId: 'voltstorm_sniper',
    startStage: 8,
    targetStage: 11,
    baseHp: 8200,
    damage: 86,
    accentColor: '#38BDF8',
    introLine: 'High-voltage railgun arcs tear across the bog! Reach Stage 11 to duel Doom Voltstorm!',
    bossLine: 'Doom Voltstorm: "No armor survives a charged 750-volt railgun beam!"',
    victoryLine: 'The overcharged capacitor explodes in blue sparks—the crimson tide rises next.',
    description: 'Outrun Voltstorm Snipers, Volt Strikers, Volt Overloaders, and piercing railgun volleys.',
    enemyPool: [
      'voltstorm_sniper',
      'volt_striker',
      'volt_overloader',
      'volt_rift',
      'cyber_visor',
      'ironclad_gunner',
    ],
  },
  {
    chapter: 13,
    act: 2,
    title: 'Blood Tide Leviathan',
    evilKind: 'crimson_leviathan',
    evilName: 'Abyssal Behemoth',
    evilSubtitle: 'Evil Crimson Behemoth',
    evilStage: 11,
    evilSpriteId: 'crimson_behemoth',
    startStage: 9,
    targetStage: 13,
    baseHp: 9300,
    damage: 94,
    accentColor: '#EF4444',
    introLine: 'Crimson warbeasts stampede across the mire! Reach Stage 13 to topple Abyssal Behemoth.',
    bossLine: 'Abyssal Behemoth: "My horns split mountains—step closer if you dare!"',
    victoryLine: 'The crimson leviathan collapses with a roar that shakes the golden vaults.',
    description: 'Clash with Crimson Behemoths, Crimson Overlords, Feral Ravagers, and Inferno Berserkers.',
    enemyPool: [
      'crimson_behemoth',
      'crimson_overlord',
      'crimson_vanguard',
      'crimson',
      'feral_ravager',
      'inferno_berserker',
    ],
  },
  {
    chapter: 14,
    act: 2,
    title: 'Gilded Syndicate',
    evilKind: 'gilded_tyrant',
    evilName: 'Blood Bullion',
    evilSubtitle: 'Evil Syndicate Baron',
    evilStage: 12,
    evilSpriteId: 'bullion_syndicate',
    startStage: 10,
    targetStage: 14,
    baseHp: 10600,
    damage: 102,
    accentColor: '#FACC15',
    introLine: 'The corrupted Syndicate Barons unleash cursed gold! Reach Stage 14 to overthrow Blood Bullion!',
    bossLine: 'Blood Bullion: "Even your golden mud bows to the Syndicate treasury!"',
    victoryLine: 'Cursed bullion scatters across the reeds, lighting the ascent to the blazing sun.',
    description: 'Fight Bullion Syndicates, Golden Gentlemen, Cyborg Cyclopes, and Shadow Maws.',
    enemyPool: [
      'bullion_syndicate',
      'golden_egg',
      'playable_cyclops',
      'crimson_cyclops',
      'shadow_maw',
      'gatling',
    ],
  },
  {
    chapter: 15,
    act: 2,
    title: 'Solar Eclipse',
    evilKind: 'solar_fallen',
    evilName: 'Scorched Sovereign',
    evilSubtitle: 'Evil Solar Sovereign',
    evilStage: 15,
    evilSpriteId: 'solar_sovereign',
    startStage: 11,
    targetStage: 15,
    baseHp: 12200,
    damage: 110,
    accentColor: '#FB923C',
    introLine: 'A blazing red sun descends! Reach Stage 15 to extinguish the fallen Scorched Sovereign!',
    bossLine: 'Scorched Sovereign: "Turn to ash beneath the eclipse of the swamp sun!"',
    victoryLine: 'The eclipse dims—only the ultimate Abyssal Omega stands between you and total peace.',
    description: 'Brave Solar Sovereigns, Inferno Overlords, Psionic Overminds, and solar flare barrages.',
    enemyPool: [
      'solar_sovereign',
      'inferno_overlord',
      'psionic',
      'abyssal_shade',
      'obsidian_dreadnought',
      'drone_symbiote',
    ],
  },
  {
    chapter: 16,
    act: 2,
    title: 'Omega Abyssal Finale',
    evilKind: 'omega_abyss',
    evilName: 'Abyssal Omega',
    evilSubtitle: 'True Abyssal Overlord',
    evilStage: 17,
    evilSpriteId: 'abyss_tank',
    startStage: 12,
    targetStage: 16,
    baseHp: 14500,
    damage: 120,
    accentColor: '#C084FC',
    introLine: 'Final Story Showdown! Reach Stage 16 as all 49 frog forms unite to crush Abyssal Omega!',
    bossLine: 'Abyssal Omega: "I am the origin of every corrupted shadow—none shall leave the abyss!"',
    victoryLine: 'Abyssal Omega shatters into pure starlight! You have conquered all 16 Story Chapters!',
    description: 'Grand Campaign Finale against every corrupted frog legion and armored Abyssal Omega.',
    enemyPool: [...STORY_FROG_ENEMY_IDS],
  },
];

const STORY_PROGRESS_KEY = 'mudforged_story_completed_v1';

export function loadCompletedChapters(): number[] {
  try {
    const raw = localStorage.getItem(STORY_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is number => typeof n === 'number' && n >= 1 && n <= STORY_CHAPTERS.length
    );
  } catch {
    return [];
  }
}

export function saveCompletedChapter(chapterNum: number): number[] {
  const current = loadCompletedChapters();
  if (current.includes(chapterNum)) return current;
  const next = [...current, chapterNum].sort((a, b) => a - b);
  try {
    localStorage.setItem(STORY_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  return next;
}

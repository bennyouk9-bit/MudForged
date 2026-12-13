import { DifficultyLevel, EvolutionPath, PlayableCharacterId } from './types';

export interface EvolutionStage {
  stage: number;
  name: string;
  perk: string;
  imagePath: string;
  requiredMud: number;
  strength: number;
  maxHp: number;
  speed: number;
  radius: number;
  magnetRadius: number;
  slamUnlocked: boolean;
  surgeAura: boolean;
  boltCount: number;
  boltDamage: number;
  accentColor: string;
  path?: EvolutionPath;
  shieldCount?: number;
  damageReduction?: number;
  gatlingCooldown?: number;
  gatlingSpread?: number;
  lifestealPerHit?: number;
  sniperCooldown?: number;
  sniperChargedCooldown?: number;
  sniperChargeTime?: number;
  sniperChargedDamage?: number;
  sniperSpeed?: number;
  sniperPierce?: number;
  sniperIsRailgun?: boolean;
}

export type EnemySpriteId =
  | 'mud_hopper'
  | 'lamp_scout'
  | 'cobalt_glaze'
  | 'shadow_band'
  | 'mire_chef'
  | 'surge_punk'
  | 'moss_berserker'
  | 'box_titan'
  | 'swamp_medic'
  | 'volt_striker'
  | 'crimson_vanguard'
  | 'cyber_visor'
  | 'psionic'
  | 'drone_symbiote'
  | 'solar_sovereign'
  | 'cosmic_halo'
  | 'gatling'
  | 'vanguard_commando'
  | 'ironclad_gunner'
  | 'scorched_marauder'
  | 'feral_ravager'
  | 'volt_overloader'
  | 'crimson_overlord'
  | 'inferno_overlord'
  | 'bog_sniper'
  | 'crimson_sniper'
  | 'voltstorm_sniper'
  | 'camo_stalker'
  | 'ridge'
  | 'clay'
  | 'bramble_fang'
  | 'inferno_berserker'
  | 'venom_fang'
  | 'crimson_behemoth'
  | 'shadow_maw'
  | 'obsidian_dreadnought'
  | 'toilet'
  | 'cryo'
  | 'crimson'
  | 'twin_axolotl'
  | 'volt_rift'
  | 'toxic_core'
  | 'aqua_surge'
  | 'abyssal_shade'
  | 'abyss_tank'
  | 'crimson_cyclops'
  | 'playable_cyclops'
  | 'golden_egg'
  | 'bullion_syndicate'
  | 'slump_easter_boss';

export interface EnemySpriteDef {
  id: EnemySpriteId;
  name: string;
  imagePath: string;
  isEasterEggBossOnly?: boolean;
}

export const ENEMY_SPRITES: EnemySpriteDef[] = [
  // Psionic / Core Frogs (16)
  { id: 'mud_hopper', name: 'Mud Hopper', imagePath: '/assets/aistudio/IMG_20260514_114607_701_775fea83.png' },
  { id: 'lamp_scout', name: 'Lamp Scout', imagePath: '/assets/aistudio/Untitled59_20260511101928_69c3bfae.png' },
  { id: 'cobalt_glaze', name: 'Cobalt Glaze', imagePath: '/assets/aistudio/Untitled68_20260511123028_4cfb3e38.png' },
  { id: 'shadow_band', name: 'Shadow Band', imagePath: '/assets/aistudio/Untitled67_20260511122908_b2739276.png' },
  { id: 'mire_chef', name: 'Mire Chef', imagePath: '/assets/aistudio/Untitled69_20260511123950_8ea9e7c0.png' },
  { id: 'surge_punk', name: 'Surge Punk', imagePath: '/assets/aistudio/Untitled60_20260511102157_ea7940ff.png' },
  { id: 'moss_berserker', name: 'Moss Berserker', imagePath: '/assets/aistudio/Untitled64_20260511121900_ff62f262.png' },
  { id: 'box_titan', name: 'Box-Head Titan', imagePath: '/assets/aistudio/Untitled65_20260511122621_f42474c4.png' },
  { id: 'swamp_medic', name: 'Swamp Medic', imagePath: '/assets/aistudio/Untitled70_20260511125933_f8b0de7c.png' },
  { id: 'volt_striker', name: 'Volt Striker', imagePath: '/assets/aistudio/Untitled62_20260511121131_e4747e55.png' },
  { id: 'crimson_vanguard', name: 'Crimson Vanguard', imagePath: '/assets/aistudio/Untitled63_20260511121711_9764bbea.png' },
  { id: 'cyber_visor', name: 'Cyber Visor', imagePath: '/assets/aistudio/Untitled73_20260511151431_da99b2b1.png' },
  { id: 'psionic', name: 'Psionic Overmind', imagePath: '/assets/aistudio/Untitled71_20260511152032_43ceb607.png' },
  { id: 'drone_symbiote', name: 'Drone Symbiote', imagePath: '/assets/aistudio/Untitled123_20261011175322_360a7b75.png' },
  { id: 'solar_sovereign', name: 'Solar Sovereign', imagePath: '/assets/aistudio/Untitled121_20261011174347_b53ad424.png' },
  { id: 'cosmic_halo', name: 'Cosmic Halo', imagePath: '/assets/aistudio/Untitled116_20261011141615_a1a68ede.png' },

  // Commando Frogs (8)
  { id: 'gatling', name: 'Gatling Commando', imagePath: '/assets/aistudio/Untitled118_20261011173634_3feda547.png' },
  { id: 'vanguard_commando', name: 'Vanguard Commando', imagePath: '/assets/aistudio/Untitled118_20261011152621_d4ccc966.png' },
  { id: 'ironclad_gunner', name: 'Ironclad Gunner', imagePath: '/assets/aistudio/Untitled141_20261012165322_78191735.png' },
  { id: 'scorched_marauder', name: 'Scorched Marauder', imagePath: '/assets/aistudio/Untitled143_20261012165549_c566db65.png' },
  { id: 'feral_ravager', name: 'Feral Ravager', imagePath: '/assets/aistudio/Untitled151_20261024150448_7386f7a0.png' },
  { id: 'volt_overloader', name: 'Volt Overloader', imagePath: '/assets/aistudio/Untitled120_20261011174021_f1ca1e7c.png' },
  { id: 'crimson_overlord', name: 'Crimson Overlord', imagePath: '/assets/aistudio/Untitled130_20261011202648_13c1eb87.png' },
  { id: 'inferno_overlord', name: 'Inferno Overlord', imagePath: '/assets/aistudio/Untitled137_20261012090017_14cb6ae0.png' },

  // Sniper Frogs (3)
  { id: 'bog_sniper', name: 'Bog Sniper', imagePath: '/assets/aistudio/Untitled117_20261011152413_2ae701ae.png' },
  { id: 'crimson_sniper', name: 'Crimson Vein Sniper', imagePath: '/assets/aistudio/Untitled122_20261011174807_1d225cdd.png' },
  { id: 'voltstorm_sniper', name: 'Voltstorm Sniper', imagePath: '/assets/aistudio/Untitled136_20261011204225_554ef7c7.png' },

  // Feral & Void Frogs (9)
  { id: 'camo_stalker', name: 'Camo Stalker', imagePath: '/assets/aistudio/Untitled139_20261012165034_4953ba8b.png' },
  { id: 'ridge', name: 'Ridge Stalker', imagePath: '/assets/aistudio/Untitled84_20260514093058_a557431e.png' },
  { id: 'clay', name: 'Clay Bruiser', imagePath: '/assets/aistudio/Untitled84_20260514093123_60e6e27c.png' },
  { id: 'bramble_fang', name: 'Bramble Fang', imagePath: '/assets/aistudio/Untitled115_20261011100633_db37eb2c.png' },
  { id: 'inferno_berserker', name: 'Inferno Berserker', imagePath: '/assets/aistudio/Untitled148_20261024150156_6ad5792c.png' },
  { id: 'venom_fang', name: 'Venom Fang', imagePath: '/assets/aistudio/Untitled138_20261012090518_c0911cb5.png' },
  { id: 'crimson_behemoth', name: 'Crimson Behemoth', imagePath: '/assets/aistudio/Untitled152_20261024150535_5334472e.png' },
  { id: 'shadow_maw', name: 'Shadow Maw', imagePath: '/assets/aistudio/Untitled154_20261024150857_11ae5111.png' },
  { id: 'obsidian_dreadnought', name: 'Obsidian Dreadnought', imagePath: '/assets/aistudio/Untitled147_20261018101229_f6914ca5.png' },

  // Elemental & Titan Frogs (13)
  { id: 'toilet', name: 'Porcelain Turret', imagePath: '/assets/aistudio/Untitled74_20260511151643_586255fe.png' },
  { id: 'cryo', name: 'Cryo Hopper', imagePath: '/assets/aistudio/Untitled111_20261011095921_b9e0f5cb.png' },
  { id: 'crimson', name: 'Crimson Fury', imagePath: '/assets/aistudio/Untitled110_20261011095721_768b9a7c.png' },
  { id: 'twin_axolotl', name: 'Twin-Gill Axolotl', imagePath: '/assets/aistudio/Untitled114_20261011174200_0f58f4a9.png' },
  { id: 'volt_rift', name: 'Volt Rift', imagePath: '/assets/aistudio/Untitled133_20261011203603_40efcff6.png' },
  { id: 'toxic_core', name: 'Toxic Core', imagePath: '/assets/aistudio/Untitled134_20261011203754_dc7aa273.png' },
  { id: 'aqua_surge', name: 'Aqua Surge', imagePath: '/assets/aistudio/Untitled123_20261011175310_177b62ec.png' },
  { id: 'abyssal_shade', name: 'Abyssal Shade', imagePath: '/assets/aistudio/Untitled146_20261015114703_f3954a94.png' },
  { id: 'abyss_tank', name: 'Abyss Juggernaut', imagePath: '/assets/aistudio/Untitled113_20261011100254_0a491669.png' },
  { id: 'crimson_cyclops', name: 'Crimson Cyclops', imagePath: '/assets/aistudio/Untitled132_20261011203205_065b6760.png' },
  { id: 'playable_cyclops', name: 'Cyborg Cyclops', imagePath: '/assets/aistudio/Untitled131_20261011203018_a862de33.png' },
  { id: 'golden_egg', name: 'Golden Gentleman', imagePath: '/assets/aistudio/Untitled72_20260511131132_dc11b223.png' },
  { id: 'bullion_syndicate', name: 'Bullion Syndicate', imagePath: '/assets/aistudio/Untitled128_20261011185133_ac723681.png' },

  // Exclusive Easter Egg Boss Only (NEVER playable evolution or Story enemy)
  {
    id: 'slump_easter_boss',
    name: 'Gloom Slumberer',
    imagePath: '/assets/aistudio/Untitled76_20260511182149_3499d3bb.png',
    isEasterEggBossOnly: true,
  },
];

export const STORY_FROG_ENEMY_IDS: EnemySpriteId[] = ENEMY_SPRITES.filter(
  (s) => !s.isEasterEggBossOnly
).map((s) => s.id);

/**
 * 16-stage Psionic/Cosmic frog evolution path:
 * Stages 1-13 preserve the original sequence (including Stage 12 Cyber Visor & Stage 13 Brain Waves),
 * extended through Stage 16 Cosmic Halo.
 */
export const EVOLUTION_STAGES: EvolutionStage[] = [
  {
    stage: 1,
    name: 'Mud Hopper',
    perk: 'Melee Swipe & Dash (Space)',
    imagePath: '/assets/aistudio/IMG_20260514_114607_701_775fea83.png',
    requiredMud: 0,
    strength: 10,
    maxHp: 100,
    speed: 255,
    radius: 30,
    magnetRadius: 74,
    slamUnlocked: false,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 22,
    accentColor: '#A39B6D',
  },
  {
    stage: 2,
    name: 'Lamp Scout',
    perk: '1 DPS Headlamp Beam & Melee',
    imagePath: '/assets/aistudio/Untitled59_20260511101928_69c3bfae.png',
    requiredMud: 160,
    strength: 22,
    maxHp: 120,
    speed: 278,
    radius: 33,
    magnetRadius: 112,
    slamUnlocked: false,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 28,
    accentColor: '#EAB308',
  },
  {
    stage: 3,
    name: 'Cobalt Glaze',
    perk: 'Hardened Shield & Heavy Cobalt Melee',
    imagePath: '/assets/aistudio/Untitled68_20260511123028_4cfb3e38.png',
    requiredMud: 420,
    strength: 38,
    maxHp: 145,
    speed: 292,
    radius: 36,
    magnetRadius: 130,
    slamUnlocked: false,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 38,
    accentColor: '#3B82F6',
  },
  {
    stage: 4,
    name: 'Shadow Band',
    perk: 'Shadow Melee & Mud Slam (E)',
    imagePath: '/assets/aistudio/Untitled67_20260511122908_b2739276.png',
    requiredMud: 760,
    strength: 58,
    maxHp: 165,
    speed: 318,
    radius: 39,
    magnetRadius: 146,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 48,
    accentColor: '#D6D3D1',
  },
  {
    stage: 5,
    name: 'Mire Chef',
    perk: 'Frying Pan Bash, Egg Toss & Healing Mud',
    imagePath: '/assets/aistudio/Untitled69_20260511123950_8ea9e7c0.png',
    requiredMud: 1180,
    strength: 84,
    maxHp: 195,
    speed: 326,
    radius: 42,
    magnetRadius: 185,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 34,
    accentColor: '#F8FAFC',
  },
  {
    stage: 6,
    name: 'Surge Punk',
    perk: 'Electric Bolts & Static Arc Aura',
    imagePath: '/assets/aistudio/Untitled60_20260511102157_ea7940ff.png',
    requiredMud: 1680,
    strength: 118,
    maxHp: 225,
    speed: 348,
    radius: 45,
    magnetRadius: 205,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 2,
    boltDamage: 40,
    accentColor: '#22D3EE',
  },
  {
    stage: 7,
    name: 'Moss Berserker',
    perk: 'Heavyweight Slam & Twin Moss Bolts',
    imagePath: '/assets/aistudio/Untitled64_20260511121900_ff62f262.png',
    requiredMud: 2280,
    strength: 155,
    maxHp: 260,
    speed: 358,
    radius: 48,
    magnetRadius: 222,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 2,
    boltDamage: 48,
    accentColor: '#22C55E',
  },
  {
    stage: 8,
    name: 'Box-Head Titan',
    perk: 'Titan Aura & Twin Heavy Bolts',
    imagePath: '/assets/aistudio/Untitled65_20260511122621_f42474c4.png',
    requiredMud: 2980,
    strength: 205,
    maxHp: 300,
    speed: 368,
    radius: 52,
    magnetRadius: 245,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 2,
    boltDamage: 58,
    accentColor: '#FACC15',
  },
  {
    stage: 9,
    name: 'Swamp Medic',
    perk: 'Passive Regen & Triple Med Bolts',
    imagePath: '/assets/aistudio/Untitled70_20260511125933_f8b0de7c.png',
    requiredMud: 3800,
    strength: 255,
    maxHp: 340,
    speed: 375,
    radius: 54,
    magnetRadius: 265,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 3,
    boltDamage: 50,
    accentColor: '#38BDF8',
  },
  {
    stage: 10,
    name: 'Volt Striker',
    perk: 'Hyper Speed & Triple Volt Volley',
    imagePath: '/assets/aistudio/Untitled62_20260511121131_e4747e55.png',
    requiredMud: 4750,
    strength: 315,
    maxHp: 380,
    speed: 405,
    radius: 56,
    magnetRadius: 285,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 3,
    boltDamage: 62,
    accentColor: '#FDE047',
  },
  {
    stage: 11,
    name: 'Crimson Vanguard',
    perk: 'Double Shield & Triple Crimson Volley',
    imagePath: '/assets/aistudio/Untitled63_20260511121711_9764bbea.png',
    requiredMud: 5850,
    strength: 385,
    maxHp: 430,
    speed: 412,
    radius: 59,
    magnetRadius: 305,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 3,
    boltDamage: 74,
    accentColor: '#EF4444',
  },
  {
    stage: 12,
    name: 'Cyber Visor',
    perk: '2s Charge Orb · Explosive Mega Blast',
    imagePath: '/assets/aistudio/Untitled73_20260511151431_da99b2b1.png',
    requiredMud: 7100,
    strength: 470,
    maxHp: 500,
    speed: 425,
    radius: 63,
    magnetRadius: 335,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 1,
    boltDamage: 280,
    accentColor: '#A855F7',
  },
  {
    stage: 13,
    name: 'Psionic Overmind',
    perk: 'Triple Piercing Brain Waves · Apex Mind',
    imagePath: '/assets/aistudio/Untitled71_20260511152032_43ceb607.png',
    requiredMud: 8600,
    strength: 580,
    maxHp: 580,
    speed: 440,
    radius: 67,
    magnetRadius: 375,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 3,
    boltDamage: 120,
    accentColor: '#E879F9',
  },
  {
    stage: 14,
    name: 'Drone Symbiote',
    perk: 'Quad Brain Waves & Drone Zap Aura',
    imagePath: '/assets/aistudio/Untitled123_20261011175322_360a7b75.png',
    requiredMud: 9900,
    strength: 660,
    maxHp: 640,
    speed: 448,
    radius: 69,
    magnetRadius: 390,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 135,
    shieldCount: 2,
    damageReduction: 0.1,
    accentColor: '#22D3EE',
  },
  {
    stage: 15,
    name: 'Solar Sovereign',
    perk: 'Solar Flare Brain Waves & Regen',
    imagePath: '/assets/aistudio/Untitled121_20261011174347_b53ad424.png',
    requiredMud: 11300,
    strength: 750,
    maxHp: 710,
    speed: 455,
    radius: 71,
    magnetRadius: 410,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 155,
    shieldCount: 2,
    damageReduction: 0.15,
    lifestealPerHit: 5,
    accentColor: '#FACC15',
  },
  {
    stage: 16,
    name: 'Cosmic Halo',
    perk: '5-Way Cosmic Brain Waves · Zenith Form',
    imagePath: '/assets/aistudio/Untitled116_20261011141615_a1a68ede.png',
    requiredMud: 12800,
    strength: 860,
    maxHp: 790,
    speed: 465,
    radius: 74,
    magnetRadius: 430,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 175,
    shieldCount: 3,
    damageReduction: 0.2,
    lifestealPerHit: 6,
    accentColor: '#C084FC',
  },
];

/**
 * 8-stage Commando Subclass branching off at Stage 5 (stages 5..12):
 * Rapid-fire Gatling arsenals through Inferno Overlord.
 */
export const COMMANDO_SUBCLASS_STAGES: EvolutionStage[] = [
  {
    stage: 5,
    path: 'commando',
    name: 'Gatling Commando',
    perk: 'Rapid-Fire Triple-Barrel Gatling Stream',
    imagePath: '/assets/aistudio/Untitled118_20261011173634_3feda547.png',
    requiredMud: 1180,
    strength: 92,
    maxHp: 210,
    speed: 330,
    radius: 42,
    magnetRadius: 185,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 24,
    gatlingCooldown: 0.11,
    gatlingSpread: 0.07,
    shieldCount: 1,
    damageReduction: 0,
    accentColor: '#65A30D',
  },
  {
    stage: 6,
    path: 'commando',
    name: 'Vanguard Commando',
    perk: 'Dual-Barrel Suppressor & 10% Plating',
    imagePath: '/assets/aistudio/Untitled118_20261011152621_d4ccc966.png',
    requiredMud: 1850,
    strength: 124,
    maxHp: 250,
    speed: 334,
    radius: 44,
    magnetRadius: 198,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 20,
    gatlingCooldown: 0.105,
    gatlingSpread: 0.09,
    shieldCount: 1,
    damageReduction: 0.1,
    accentColor: '#84CC16',
  },
  {
    stage: 7,
    path: 'commando',
    name: 'Ironclad Gunner',
    perk: '15% Armor Plating & Twin Heavy Slugs',
    imagePath: '/assets/aistudio/Untitled141_20261012165322_78191735.png',
    requiredMud: 2700,
    strength: 165,
    maxHp: 300,
    speed: 340,
    radius: 47,
    magnetRadius: 215,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 27,
    gatlingCooldown: 0.1,
    gatlingSpread: 0.11,
    shieldCount: 1,
    damageReduction: 0.15,
    accentColor: '#94A3B8',
  },
  {
    stage: 8,
    path: 'commando',
    name: 'Scorched Marauder',
    perk: 'Incendiary Magma Gatling & 20% Armor',
    imagePath: '/assets/aistudio/Untitled143_20261012165549_c566db65.png',
    requiredMud: 3800,
    strength: 220,
    maxHp: 355,
    speed: 355,
    radius: 51,
    magnetRadius: 240,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 36,
    gatlingCooldown: 0.092,
    gatlingSpread: 0.12,
    shieldCount: 1,
    damageReduction: 0.2,
    accentColor: '#F97316',
  },
  {
    stage: 9,
    path: 'commando',
    name: 'Feral Ravager',
    perk: 'Triple Purple Rotary & Feral Lifesteal',
    imagePath: '/assets/aistudio/Untitled151_20261024150448_7386f7a0.png',
    requiredMud: 5200,
    strength: 300,
    maxHp: 420,
    speed: 384,
    radius: 55,
    magnetRadius: 270,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 3,
    boltDamage: 38,
    gatlingCooldown: 0.088,
    gatlingSpread: 0.18,
    shieldCount: 1,
    damageReduction: 0.2,
    lifestealPerHit: 2,
    accentColor: '#DC2626',
  },
  {
    stage: 10,
    path: 'commando',
    name: 'Volt Overloader',
    perk: 'Chain-Lightning Gatling & Static Surge Aura',
    imagePath: '/assets/aistudio/Untitled120_20261011174021_f1ca1e7c.png',
    requiredMud: 6800,
    strength: 410,
    maxHp: 500,
    speed: 406,
    radius: 59,
    magnetRadius: 305,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 3,
    boltDamage: 50,
    gatlingCooldown: 0.08,
    gatlingSpread: 0.19,
    shieldCount: 2,
    damageReduction: 0.22,
    lifestealPerHit: 2,
    accentColor: '#22D3EE',
  },
  {
    stage: 11,
    path: 'commando',
    name: 'Crimson Overlord',
    perk: 'Crimson Storm Hyper-Gatling & 25% Armor',
    imagePath: '/assets/aistudio/Untitled130_20261011202648_13c1eb87.png',
    requiredMud: 8600,
    strength: 560,
    maxHp: 600,
    speed: 432,
    radius: 64,
    magnetRadius: 355,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 62,
    gatlingCooldown: 0.072,
    gatlingSpread: 0.22,
    shieldCount: 2,
    damageReduction: 0.25,
    lifestealPerHit: 3,
    accentColor: '#EF4444',
  },
  {
    stage: 12,
    path: 'commando',
    name: 'Inferno Overlord',
    perk: '5-Stream Solar Inferno Gatling · Apex Gunner',
    imagePath: '/assets/aistudio/Untitled137_20261012090017_14cb6ae0.png',
    requiredMud: 10600,
    strength: 720,
    maxHp: 710,
    speed: 446,
    radius: 68,
    magnetRadius: 390,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 74,
    gatlingCooldown: 0.066,
    gatlingSpread: 0.25,
    shieldCount: 3,
    damageReduction: 0.28,
    lifestealPerHit: 4,
    accentColor: '#F59E0B',
  },
];

/**
 * 3-stage Sniper Subclass branching off at Stage 5 (stages 5..7):
 * Normal click 300 DMG (1.5s CD), Hold 600 DMG (3s CD), and Voltstorm 750 DMG straight-line Railgun.
 */
export const SNIPER_SUBCLASS_STAGES: EvolutionStage[] = [
  {
    stage: 5,
    path: 'sniper',
    name: 'Bog Sniper',
    perk: 'Click: 300 DMG (1.5s CD) · Hold: 600 DMG Piercing Shot (3s CD)',
    imagePath: '/assets/aistudio/Untitled117_20261011152413_2ae701ae.png',
    requiredMud: 1180,
    strength: 95,
    maxHp: 210,
    speed: 345,
    radius: 42,
    magnetRadius: 195,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 300,
    sniperCooldown: 1.5,
    sniperChargedCooldown: 3.0,
    sniperChargeTime: 0.55,
    sniperChargedDamage: 600,
    sniperSpeed: 1450,
    sniperPierce: 4,
    shieldCount: 1,
    damageReduction: 0.05,
    accentColor: '#84CC16',
  },
  {
    stage: 6,
    path: 'sniper',
    name: 'Crimson Vein Sniper',
    perk: 'Click: 300 DMG (1.5s) · Hold: 600 DMG Feral Pierce (3s) + Heal',
    imagePath: '/assets/aistudio/Untitled122_20261011174807_1d225cdd.png',
    requiredMud: 3600,
    strength: 265,
    maxHp: 365,
    speed: 385,
    radius: 53,
    magnetRadius: 260,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 1,
    boltDamage: 300,
    sniperCooldown: 1.5,
    sniperChargedCooldown: 3.0,
    sniperChargeTime: 0.5,
    sniperChargedDamage: 600,
    sniperSpeed: 1680,
    sniperPierce: 7,
    lifestealPerHit: 10,
    shieldCount: 1,
    damageReduction: 0.15,
    accentColor: '#F43F5E',
  },
  {
    stage: 7,
    path: 'sniper',
    name: 'Voltstorm Sniper',
    perk: 'Volt Railgun Straight-Line Beam · 300 Click (1.5s) / 750 Hold (3s)',
    imagePath: '/assets/aistudio/Untitled136_20261011204225_554ef7c7.png',
    requiredMud: 8400,
    strength: 575,
    maxHp: 560,
    speed: 435,
    radius: 64,
    magnetRadius: 365,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 1,
    boltDamage: 300,
    sniperCooldown: 1.5,
    sniperChargedCooldown: 3.0,
    sniperChargeTime: 0.45,
    sniperChargedDamage: 750,
    sniperSpeed: 1900,
    sniperPierce: 99,
    sniperIsRailgun: true,
    lifestealPerHit: 14,
    shieldCount: 2,
    damageReduction: 0.2,
    accentColor: '#38BDF8',
  },
];

/**
 * 9-stage Feral & Void Subclass branching off at Stage 5 (stages 5..13):
 * Savage fang/claw melee, camo speed, berserk lifesteal, and Obsidian Dreadnought shockwaves.
 */
export const FERAL_SUBCLASS_STAGES: EvolutionStage[] = [
  {
    stage: 5,
    path: 'feral',
    name: 'Camo Stalker',
    perk: 'Stealth Dash & Twin Mud Slash',
    imagePath: '/assets/aistudio/Untitled139_20261012165034_4953ba8b.png',
    requiredMud: 1180,
    strength: 94,
    maxHp: 215,
    speed: 356,
    radius: 42,
    magnetRadius: 190,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 48,
    shieldCount: 1,
    damageReduction: 0.08,
    accentColor: '#A16207',
  },
  {
    stage: 6,
    path: 'feral',
    name: 'Ridge Stalker',
    perk: 'Serrated Spine Volley & Swift Rush',
    imagePath: '/assets/aistudio/Untitled84_20260514093058_a557431e.png',
    requiredMud: 1850,
    strength: 132,
    maxHp: 260,
    speed: 374,
    radius: 46,
    magnetRadius: 210,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 62,
    shieldCount: 1,
    damageReduction: 0.12,
    accentColor: '#65A30D',
  },
  {
    stage: 7,
    path: 'feral',
    name: 'Clay Bruiser',
    perk: '20% Clay Armor & Heavy Cleave',
    imagePath: '/assets/aistudio/Untitled84_20260514093123_60e6e27c.png',
    requiredMud: 2700,
    strength: 185,
    maxHp: 335,
    speed: 368,
    radius: 51,
    magnetRadius: 230,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 2,
    boltDamage: 82,
    shieldCount: 1,
    damageReduction: 0.2,
    accentColor: '#D97706',
  },
  {
    stage: 8,
    path: 'feral',
    name: 'Bramble Fang',
    perk: 'Triple Thorn Fangs & Lifesteal',
    imagePath: '/assets/aistudio/Untitled115_20261011100633_db37eb2c.png',
    requiredMud: 3750,
    strength: 250,
    maxHp: 390,
    speed: 392,
    radius: 54,
    magnetRadius: 255,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 3,
    boltDamage: 78,
    shieldCount: 1,
    damageReduction: 0.2,
    lifestealPerHit: 4,
    accentColor: '#EF4444',
  },
  {
    stage: 9,
    path: 'feral',
    name: 'Inferno Berserker',
    perk: 'Blazing Vein Rage & Triple Flame Fangs',
    imagePath: '/assets/aistudio/Untitled148_20261024150156_6ad5792c.png',
    requiredMud: 5000,
    strength: 330,
    maxHp: 455,
    speed: 416,
    radius: 57,
    magnetRadius: 280,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 3,
    boltDamage: 98,
    shieldCount: 2,
    damageReduction: 0.22,
    lifestealPerHit: 6,
    accentColor: '#F97316',
  },
  {
    stage: 10,
    path: 'feral',
    name: 'Venom Fang',
    perk: 'Violet Spike Nova & Lifesteal Cleave',
    imagePath: '/assets/aistudio/Untitled138_20261012090518_c0911cb5.png',
    requiredMud: 6400,
    strength: 420,
    maxHp: 525,
    speed: 428,
    radius: 61,
    magnetRadius: 310,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 102,
    shieldCount: 2,
    damageReduction: 0.24,
    lifestealPerHit: 7,
    accentColor: '#A855F7',
  },
  {
    stage: 11,
    path: 'feral',
    name: 'Crimson Behemoth',
    perk: 'Colossal Bulk · 30% Armor & 4-Way Fang Smash',
    imagePath: '/assets/aistudio/Untitled152_20261024150535_5334472e.png',
    requiredMud: 7900,
    strength: 525,
    maxHp: 640,
    speed: 418,
    radius: 68,
    magnetRadius: 340,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 124,
    shieldCount: 2,
    damageReduction: 0.3,
    lifestealPerHit: 8,
    accentColor: '#F43F5E',
  },
  {
    stage: 12,
    path: 'feral',
    name: 'Shadow Maw',
    perk: 'Abyssal Jaws · 5-Way Piercing Maw',
    imagePath: '/assets/aistudio/Untitled154_20261024150857_11ae5111.png',
    requiredMud: 9500,
    strength: 645,
    maxHp: 710,
    speed: 446,
    radius: 70,
    magnetRadius: 370,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 130,
    shieldCount: 2,
    damageReduction: 0.3,
    lifestealPerHit: 10,
    accentColor: '#94A3B8',
  },
  {
    stage: 13,
    path: 'feral',
    name: 'Obsidian Dreadnought',
    perk: 'Apex Feral Terror · 5-Way Obsidian Shockwave',
    imagePath: '/assets/aistudio/Untitled147_20261018101229_f6914ca5.png',
    requiredMud: 11200,
    strength: 785,
    maxHp: 800,
    speed: 458,
    radius: 74,
    magnetRadius: 405,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 155,
    shieldCount: 3,
    damageReduction: 0.35,
    lifestealPerHit: 12,
    accentColor: '#E2E8F0',
  },
];

/**
 * 13-stage Elemental & Titan Subclass branching off at Stage 5 (stages 5..17):
 * Elemental turrets, cryo/volt/toxic anomalies, armored juggernauts, cyclopes, and gilded syndicate bosses.
 */
export const TITAN_SUBCLASS_STAGES: EvolutionStage[] = [
  {
    stage: 5,
    path: 'titan',
    name: 'Porcelain Turret',
    perk: '3-Way Splash Volley & Porcelain Shell',
    imagePath: '/assets/aistudio/Untitled74_20260511151643_586255fe.png',
    requiredMud: 1180,
    strength: 92,
    maxHp: 220,
    speed: 324,
    radius: 43,
    magnetRadius: 190,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 3,
    boltDamage: 36,
    shieldCount: 1,
    damageReduction: 0.1,
    accentColor: '#38BDF8',
  },
  {
    stage: 6,
    path: 'titan',
    name: 'Cryo Hopper',
    perk: 'Frost Shard Spread & Ice Armor',
    imagePath: '/assets/aistudio/Untitled111_20261011095921_b9e0f5cb.png',
    requiredMud: 1750,
    strength: 126,
    maxHp: 265,
    speed: 344,
    radius: 46,
    magnetRadius: 205,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 3,
    boltDamage: 46,
    shieldCount: 1,
    damageReduction: 0.14,
    accentColor: '#22D3EE',
  },
  {
    stage: 7,
    path: 'titan',
    name: 'Crimson Fury',
    perk: 'Blazing Crimson Spread & Speed Surge',
    imagePath: '/assets/aistudio/Untitled110_20261011095721_768b9a7c.png',
    requiredMud: 2450,
    strength: 168,
    maxHp: 310,
    speed: 368,
    radius: 48,
    magnetRadius: 222,
    slamUnlocked: true,
    surgeAura: false,
    boltCount: 3,
    boltDamage: 58,
    shieldCount: 1,
    damageReduction: 0.16,
    accentColor: '#EF4444',
  },
  {
    stage: 8,
    path: 'titan',
    name: 'Twin-Gill Axolotl',
    perk: 'Dual Fire-Ice Volley & Regen Gills',
    imagePath: '/assets/aistudio/Untitled114_20261011174200_0f58f4a9.png',
    requiredMud: 3250,
    strength: 215,
    maxHp: 360,
    speed: 382,
    radius: 51,
    magnetRadius: 242,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 56,
    shieldCount: 1,
    damageReduction: 0.18,
    lifestealPerHit: 4,
    accentColor: '#F472B6',
  },
  {
    stage: 9,
    path: 'titan',
    name: 'Volt Rift',
    perk: 'Chain-Lightning Overload & Static Aura',
    imagePath: '/assets/aistudio/Untitled133_20261011203603_40efcff6.png',
    requiredMud: 4150,
    strength: 270,
    maxHp: 410,
    speed: 398,
    radius: 54,
    magnetRadius: 262,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 66,
    shieldCount: 2,
    damageReduction: 0.2,
    accentColor: '#06B6D4',
  },
  {
    stage: 10,
    path: 'titan',
    name: 'Toxic Core',
    perk: 'Acid-Venom Bolts & Bio-Plating',
    imagePath: '/assets/aistudio/Untitled134_20261011203754_dc7aa273.png',
    requiredMud: 5150,
    strength: 335,
    maxHp: 465,
    speed: 406,
    radius: 57,
    magnetRadius: 282,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 78,
    shieldCount: 2,
    damageReduction: 0.22,
    lifestealPerHit: 5,
    accentColor: '#84CC16',
  },
  {
    stage: 11,
    path: 'titan',
    name: 'Aqua Surge',
    perk: 'Tidal Storm Volley & Rapid Recharge',
    imagePath: '/assets/aistudio/Untitled123_20261011175310_177b62ec.png',
    requiredMud: 6250,
    strength: 405,
    maxHp: 520,
    speed: 420,
    radius: 60,
    magnetRadius: 305,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 92,
    shieldCount: 2,
    damageReduction: 0.24,
    lifestealPerHit: 5,
    accentColor: '#00FFFF',
  },
  {
    stage: 12,
    path: 'titan',
    name: 'Abyssal Shade',
    perk: 'Phantom Piercing Bolts & Shadow Dodge',
    imagePath: '/assets/aistudio/Untitled146_20261015114703_f3954a94.png',
    requiredMud: 7450,
    strength: 485,
    maxHp: 575,
    speed: 436,
    radius: 62,
    magnetRadius: 328,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 108,
    shieldCount: 2,
    damageReduction: 0.26,
    lifestealPerHit: 6,
    accentColor: '#EF4444',
  },
  {
    stage: 13,
    path: 'titan',
    name: 'Abyss Juggernaut',
    perk: '35% Dread Armor & Heavy Siege Volley',
    imagePath: '/assets/aistudio/Untitled113_20261011100254_0a491669.png',
    requiredMud: 8750,
    strength: 575,
    maxHp: 685,
    speed: 416,
    radius: 67,
    magnetRadius: 350,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 4,
    boltDamage: 125,
    shieldCount: 3,
    damageReduction: 0.35,
    lifestealPerHit: 6,
    accentColor: '#A855F7',
  },
  {
    stage: 14,
    path: 'titan',
    name: 'Crimson Cyclops',
    perk: 'Piercing Cyclops Optic Beam Fan',
    imagePath: '/assets/aistudio/Untitled132_20261011203205_065b6760.png',
    requiredMud: 10150,
    strength: 670,
    maxHp: 750,
    speed: 432,
    radius: 69,
    magnetRadius: 375,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 132,
    shieldCount: 3,
    damageReduction: 0.32,
    lifestealPerHit: 7,
    accentColor: '#EF4444',
  },
  {
    stage: 15,
    path: 'titan',
    name: 'Cyborg Cyclops',
    perk: 'Bionic Optic Lasers & Cyber Armor',
    imagePath: '/assets/aistudio/Untitled131_20261011203018_a862de33.png',
    requiredMud: 11650,
    strength: 770,
    maxHp: 825,
    speed: 444,
    radius: 71,
    magnetRadius: 400,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 150,
    shieldCount: 3,
    damageReduction: 0.35,
    lifestealPerHit: 8,
    accentColor: '#3B82F6',
  },
  {
    stage: 16,
    path: 'titan',
    name: 'Gilded Baron',
    perk: 'Top-Hat Golden Orb Barrage & Lifesteal',
    imagePath: '/assets/aistudio/Untitled72_20260511131132_dc11b223.png',
    requiredMud: 13250,
    strength: 875,
    maxHp: 890,
    speed: 462,
    radius: 73,
    magnetRadius: 425,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 5,
    boltDamage: 168,
    shieldCount: 3,
    damageReduction: 0.35,
    lifestealPerHit: 10,
    accentColor: '#FACC15',
  },
  {
    stage: 17,
    path: 'titan',
    name: 'Bullion Syndicate',
    perk: 'Twin-Boss Golden Overlord · Zenith Titan',
    imagePath: '/assets/aistudio/Untitled128_20261011185133_ac723681.png',
    requiredMud: 14950,
    strength: 990,
    maxHp: 980,
    speed: 472,
    radius: 76,
    magnetRadius: 455,
    slamUnlocked: true,
    surgeAura: true,
    boltCount: 6,
    boltDamage: 185,
    shieldCount: 4,
    damageReduction: 0.38,
    lifestealPerHit: 12,
    accentColor: '#FDE047',
  },
];

export interface DifficultyConfig {
  id: DifficultyLevel;
  label: string;
  mudMultiplier: number;
  enemyHpMultiplier: number;
  summary: string;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    mudMultiplier: 1,
    enemyHpMultiplier: 1,
    summary: '1.0x Mud Req · 1.0x Enemy HP',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    mudMultiplier: 1.45,
    enemyHpMultiplier: 1.5,
    summary: '1.45x Mud Req · 1.5x Enemy HP',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    mudMultiplier: 1.9,
    enemyHpMultiplier: 2,
    summary: '1.9x Mud Req · 2.0x Enemy HP',
  },
  insane: {
    id: 'insane',
    label: 'Insane',
    mudMultiplier: 2.4,
    enemyHpMultiplier: 3,
    summary: '2.4x Mud Req · 3.0x Enemy HP',
  },
  extreme: {
    id: 'extreme',
    label: 'Extreme',
    mudMultiplier: 3.0,
    enemyHpMultiplier: 4.5,
    summary: '3.0x Mud Req · 4.5x Enemy HP',
  },
};

export interface PlayableCharacterDef {
  id: PlayableCharacterId;
  name: string;
  title: string;
  description: string;
  imagePath: string;
  accentColor: string;
  requiredAchievementId?: string;
  unlockHint: string;
  spriteId?: EnemySpriteId;
}

export const PLAYABLE_CHARACTERS: PlayableCharacterDef[] = [
  {
    id: 'frog',
    name: 'Mud Hopper',
    title: '49-Form Evolving Frog',
    description: 'Evolve through Psionic, Commando Gatling, Sniper Railgun, Feral, and Titan lineages.',
    imagePath: '/assets/aistudio/IMG_20260514_114607_701_775fea83.png',
    accentColor: '#F59E0B',
    unlockHint: 'Always Unlocked',
  },
  {
    id: 'cyborg_cyclops',
    name: 'Cyborg Cyclops',
    title: 'Shrine Titan · 25% Armor',
    description: 'Piercing crimson optic laser fan, Bionic Rush ram, and 10-way Cyber Nova (E).',
    imagePath: '/assets/aistudio/Untitled131_20261011203018_a862de33.png',
    accentColor: '#EF4444',
    requiredAchievementId: 'tough_lad',
    unlockHint: 'Beat Cyborg Cyclops & earn Tough Lad',
    spriteId: 'playable_cyclops',
  },
  {
    id: 'golden_gentleman',
    name: 'Golden Gentleman',
    title: 'Top-Hat Trickster · Speed & Lifesteal',
    description: 'Rapid gilded orb volley with lifesteal, Golden Blink, and Top-Hat Blink Nova (E).',
    imagePath: '/assets/aistudio/Untitled72_20260511131132_dc11b223.png',
    accentColor: '#FACC15',
    requiredAchievementId: 'golden_hunter',
    unlockHint: 'Beat Golden Gentleman & earn Golden Hunter',
    spriteId: 'golden_egg',
  },
];

export const CYBORG_CYCLOPS_STAGES: EvolutionStage[] = EVOLUTION_STAGES.slice(0, 13).map((st, idx) => {
  const tier = idx + 1;
  return {
    ...st,
    name: `Cyborg Cyclops · Tier ${tier}`,
    perk:
      tier >= 9
        ? '5-Beam Piercing Optic Fan, Dual Shields & Cyber Nova (E)'
        : tier >= 5
        ? '4-Beam Piercing Optic Fan, 25% Armor & Cyber Nova (E)'
        : '3-Beam Optic Spread, Bionic Rush & Cyber Nova (E)',
    imagePath: '/assets/aistudio/Untitled131_20261011203018_a862de33.png',
    strength: Math.round(32 + idx * 46),
    maxHp: Math.round(185 + idx * 54 + idx * idx * 1.1),
    speed: Math.round(270 + idx * 11),
    radius: Math.round(37 + idx * 2.5),
    magnetRadius: Math.round(105 + idx * 22),
    slamUnlocked: true,
    surgeAura: tier >= 7,
    boltCount: tier >= 9 ? 5 : tier >= 5 ? 4 : 3,
    boltDamage: Math.round(44 + idx * 14),
    shieldCount: tier >= 7 ? 2 : 1,
    damageReduction: tier >= 5 ? 0.25 : 0.2,
    accentColor: '#EF4444',
  };
});

export const GOLDEN_GENTLEMAN_STAGES: EvolutionStage[] = EVOLUTION_STAGES.slice(0, 13).map((st, idx) => {
  const tier = idx + 1;
  return {
    ...st,
    name: `Golden Gentleman · Tier ${tier}`,
    perk:
      tier >= 10
        ? '5-Orb Gilded Volley, Dual Shields & Top-Hat Blink Nova (E)'
        : tier >= 5
        ? '4-Orb Gilded Volley, Lifesteal & Top-Hat Blink Nova (E)'
        : '3-Orb Gilded Volley, High Speed & Top-Hat Blink Nova (E)',
    imagePath: '/assets/aistudio/Untitled72_20260511131132_dc11b223.png',
    strength: Math.round(28 + idx * 42),
    maxHp: Math.round(145 + idx * 46 + idx * idx * 0.9),
    speed: Math.round(308 + idx * 14),
    radius: Math.round(34 + idx * 2.3),
    magnetRadius: Math.round(125 + idx * 24),
    slamUnlocked: true,
    surgeAura: tier >= 8,
    boltCount: tier >= 10 ? 5 : tier >= 5 ? 4 : 3,
    boltDamage: Math.round(38 + idx * 12),
    shieldCount: tier >= 9 ? 2 : 1,
    damageReduction: tier >= 6 ? 0.1 : 0,
    lifestealPerHit: tier >= 7 ? 6 : 4,
    accentColor: '#FACC15',
  };
});

export function getStagesForPath(
  path: EvolutionPath = 'psionic',
  characterId: PlayableCharacterId = 'frog'
): EvolutionStage[] {
  if (characterId === 'cyborg_cyclops') {
    return CYBORG_CYCLOPS_STAGES;
  }
  if (characterId === 'golden_gentleman') {
    return GOLDEN_GENTLEMAN_STAGES;
  }
  if (path === 'commando') {
    return [...EVOLUTION_STAGES.slice(0, 4), ...COMMANDO_SUBCLASS_STAGES];
  }
  if (path === 'sniper') {
    return [...EVOLUTION_STAGES.slice(0, 4), ...SNIPER_SUBCLASS_STAGES];
  }
  if (path === 'feral') {
    return [...EVOLUTION_STAGES.slice(0, 4), ...FERAL_SUBCLASS_STAGES];
  }
  if (path === 'titan') {
    return [...EVOLUTION_STAGES.slice(0, 4), ...TITAN_SUBCLASS_STAGES];
  }
  return EVOLUTION_STAGES;
}

export function getMaxStageForPath(
  path: EvolutionPath = 'psionic',
  characterId: PlayableCharacterId = 'frog'
): number {
  return getStagesForPath(path, characterId).length;
}

export function getRequiredMudForStage(stage: EvolutionStage, difficulty: DifficultyLevel): number {
  const mult = DIFFICULTY_CONFIGS[difficulty].mudMultiplier;
  return Math.round(stage.requiredMud * mult);
}

export function getStageForMud(
  totalMud: number,
  difficulty: DifficultyLevel = 'easy',
  path: EvolutionPath = 'psionic',
  characterId: PlayableCharacterId = 'frog'
): EvolutionStage {
  const stages = getStagesForPath(path, characterId);
  let current = stages[0];
  for (const stage of stages) {
    if (totalMud >= getRequiredMudForStage(stage, difficulty)) {
      current = stage;
    } else {
      break;
    }
  }
  return current;
}

export function getNextStage(
  stageNum: number,
  path: EvolutionPath = 'psionic',
  characterId: PlayableCharacterId = 'frog'
): EvolutionStage | null {
  const stages = getStagesForPath(path, characterId);
  return stages.find((s) => s.stage === stageNum + 1) ?? null;
}

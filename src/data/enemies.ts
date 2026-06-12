// ─────────────────────────────────────────────────────────────
// ENEMY FACTORY & STARTER DATA — Dragon Cliff Web Clone
// Predefined enemy encounters for Phase 1 MVP.
// ─────────────────────────────────────────────────────────────

import type { IEnemy, ILootTable } from '../types/enemy.ts';
import { generateId } from '../utils/idGenerator.ts';

// ─────────────────────────────────────────────────────────────
// LOOT TABLES
// ─────────────────────────────────────────────────────────────

const SLIME_LOOT: ILootTable = {
  goldMin: 5, goldMax: 12,
  expMin: 3, expMax: 6,
  materials: [
    { type: 'MagicDust', minAmount: 1, maxAmount: 2, dropChance: 0.4 },
  ],
  equipmentDrops: [],
};

const GOBLIN_LOOT: ILootTable = {
  goldMin: 8, goldMax: 18,
  expMin: 5, expMax: 10,
  materials: [
    { type: 'IronOre', minAmount: 1, maxAmount: 3, dropChance: 0.5 },
    { type: 'Leather', minAmount: 1, maxAmount: 2, dropChance: 0.3 },
  ],
  equipmentDrops: [
    { minRarity: 'White', maxRarity: 'Green', dropChance: 0.15, minLevel: 1, maxLevel: 2 },
  ],
};

const WOLF_LOOT: ILootTable = {
  goldMin: 10, goldMax: 22,
  expMin: 6, expMax: 12,
  materials: [
    { type: 'Leather', minAmount: 1, maxAmount: 3, dropChance: 0.6 },
    { type: 'WoodPlank', minAmount: 1, maxAmount: 2, dropChance: 0.3 },
  ],
  equipmentDrops: [
    { minRarity: 'White', maxRarity: 'Blue', dropChance: 0.1, minLevel: 1, maxLevel: 3 },
  ],
};

const SKELETON_LOOT: ILootTable = {
  goldMin: 12, goldMax: 28,
  expMin: 8, expMax: 15,
  materials: [
    { type: 'BookPage', minAmount: 1, maxAmount: 2, dropChance: 0.4 },
    { type: 'IronOre', minAmount: 1, maxAmount: 2, dropChance: 0.4 },
  ],
  equipmentDrops: [
    { minRarity: 'Green', maxRarity: 'Blue', dropChance: 0.12, minLevel: 1, maxLevel: 3 },
  ],
};

const ORC_BOSS_LOOT: ILootTable = {
  goldMin: 40, goldMax: 80,
  expMin: 25, expMax: 40,
  materials: [
    { type: 'IronOre', minAmount: 2, maxAmount: 5, dropChance: 0.8 },
    { type: 'Leather', minAmount: 2, maxAmount: 4, dropChance: 0.7 },
    { type: 'DemonFragment', minAmount: 1, maxAmount: 2, dropChance: 0.3 },
  ],
  equipmentDrops: [
    { minRarity: 'Green', maxRarity: 'Purple', dropChance: 0.4, minLevel: 2, maxLevel: 4 },
  ],
};

// ─────────────────────────────────────────────────────────────
// ENEMY TEMPLATES
// ─────────────────────────────────────────────────────────────

interface EnemyTemplate {
  readonly name: string;
  readonly emoji: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly agility: number;
  readonly lootTable: ILootTable;
  readonly isBoss: boolean;
  readonly mapId: string;
  readonly classInvitationDropChance: number;
}

const ENEMY_TEMPLATES: readonly EnemyTemplate[] = [
  // ── FOREST (Map 1) ──
  { name: 'Green Slime',      emoji: '🟢', hp: 25,  atk: 4,  def: 1,  agility: 3,  lootTable: SLIME_LOOT,       isBoss: false, mapId: 'forest-1', classInvitationDropChance: 0 },
  { name: 'Blue Slime',       emoji: '🔵', hp: 35,  atk: 5,  def: 2,  agility: 4,  lootTable: SLIME_LOOT,       isBoss: false, mapId: 'forest-1', classInvitationDropChance: 0 },
  { name: 'Goblin Scout',     emoji: '👺', hp: 40,  atk: 8,  def: 3,  agility: 7,  lootTable: GOBLIN_LOOT,      isBoss: false, mapId: 'forest-1', classInvitationDropChance: 0 },
  { name: 'Forest Wolf',      emoji: '🐺', hp: 50,  atk: 10, def: 4,  agility: 9,  lootTable: WOLF_LOOT,        isBoss: false, mapId: 'forest-1', classInvitationDropChance: 0 },
  { name: 'Skeleton Warrior', emoji: '💀', hp: 55,  atk: 9,  def: 6,  agility: 5,  lootTable: SKELETON_LOOT,    isBoss: false, mapId: 'forest-1', classInvitationDropChance: 0 },
  { name: 'Orc Chieftain',    emoji: '👹', hp: 120, atk: 14, def: 8,  agility: 6,  lootTable: ORC_BOSS_LOOT,    isBoss: true,  mapId: 'forest-1', classInvitationDropChance: 0.15 },

  // ── CAVE (Map 2) ──
  { name: 'Cave Bat',         emoji: '🦇', hp: 80,  atk: 18, def: 8,  agility: 12, lootTable: WOLF_LOOT,        isBoss: false, mapId: 'cave-1', classInvitationDropChance: 0 },
  { name: 'Stone Golem',      emoji: '🪨', hp: 150, atk: 12, def: 20, agility: 4,  lootTable: SKELETON_LOOT,    isBoss: false, mapId: 'cave-1', classInvitationDropChance: 0 },
  { name: 'Dark Weaver',      emoji: '🕷️', hp: 100, atk: 22, def: 10, agility: 14, lootTable: SKELETON_LOOT,    isBoss: false, mapId: 'cave-1', classInvitationDropChance: 0 },
  { name: 'Crystal Behemoth', emoji: '💎', hp: 300, atk: 28, def: 25, agility: 8,  lootTable: ORC_BOSS_LOOT,    isBoss: true,  mapId: 'cave-1', classInvitationDropChance: 0.25 },

  // ── VOLCANO (Map 3) ──
  { name: 'Fire Sprite',      emoji: '🔥', hp: 180, atk: 35, def: 15, agility: 18, lootTable: GOBLIN_LOOT,      isBoss: false, mapId: 'volcano-1', classInvitationDropChance: 0 },
  { name: 'Lava Hound',       emoji: '🐕', hp: 220, atk: 40, def: 18, agility: 20, lootTable: WOLF_LOOT,        isBoss: false, mapId: 'volcano-1', classInvitationDropChance: 0 },
  { name: 'Flame Knight',     emoji: '⚔️', hp: 280, atk: 45, def: 30, agility: 15, lootTable: SKELETON_LOOT,    isBoss: false, mapId: 'volcano-1', classInvitationDropChance: 0 },
  { name: 'Infernal Drake',   emoji: '🐉', hp: 800, atk: 65, def: 40, agility: 22, lootTable: ORC_BOSS_LOOT,    isBoss: true,  mapId: 'volcano-1', classInvitationDropChance: 0.40 },

  // ── ABYSS (Map 4) ──
  { name: 'Void Lurker',      emoji: '👁️', hp: 500, atk: 70, def: 45, agility: 25, lootTable: SKELETON_LOOT,    isBoss: false, mapId: 'abyss-1', classInvitationDropChance: 0 },
  { name: 'Shadow Assassin',  emoji: '🥷', hp: 450, atk: 90, def: 30, agility: 35, lootTable: SKELETON_LOOT,    isBoss: false, mapId: 'abyss-1', classInvitationDropChance: 0 },
  { name: 'Abyssal Lord',     emoji: '👑', hp: 2500,atk: 120,def: 80, agility: 30, lootTable: ORC_BOSS_LOOT,    isBoss: true,  mapId: 'abyss-1', classInvitationDropChance: 0.60 },
];

/**
 * Create a live enemy instance from a template.
 */
export function createEnemyFromTemplate(template: EnemyTemplate): IEnemy {
  return {
    id: generateId('enemy'),
    name: template.name,
    emoji: template.emoji,
    hp: template.hp,
    maxHp: template.hp,
    atk: template.atk,
    def: template.def,
    agility: template.agility,
    turnProgress: 0,
    lootTable: template.lootTable,
    isBoss: template.isBoss,
    mapId: template.mapId,
    classInvitationDropChance: template.classInvitationDropChance,
  };
}

/**
 * Random integer in [min, max] inclusive.
 */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate a random encounter of enemies from a specific map.
 * Uses the dungeon definition rules for count and boss chance.
 */
export function generateRandomEncounter(
  mapId: string,
  minCount: number = 1,
  maxCount: number = 3,
  bossChance: number = 0.15
): IEnemy[] {
  const mapTemplates = ENEMY_TEMPLATES.filter((t) => t.mapId === mapId);
  const normalTemplates = mapTemplates.filter((t) => !t.isBoss);
  const bossTemplates = mapTemplates.filter((t) => t.isBoss);

  // Fallback if no enemies exist for this map
  if (normalTemplates.length === 0 && bossTemplates.length === 0) {
    const fallback = ENEMY_TEMPLATES.filter(t => t.mapId === 'forest-1' && !t.isBoss);
    return fallback.length > 0 && fallback[0] !== undefined ? [createEnemyFromTemplate(fallback[0])] : [];
  }

  const hasBoss = Math.random() < bossChance;

  if (hasBoss && bossTemplates.length > 0) {
    const bossTemplate = bossTemplates[randInt(0, bossTemplates.length - 1)];
    if (bossTemplate !== undefined) {
      return [createEnemyFromTemplate(bossTemplate)];
    }
  }

  const count = randInt(minCount, maxCount);
  const enemies: IEnemy[] = [];
  const pool = normalTemplates.length > 0 ? normalTemplates : bossTemplates;
  for (let i = 0; i < count; i++) {
    const template = pool[randInt(0, pool.length - 1)];
    if (template !== undefined) {
      enemies.push(createEnemyFromTemplate(template));
    }
  }
  return enemies;
}

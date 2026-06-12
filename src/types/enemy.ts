// ─────────────────────────────────────────────────────────────
// ENEMY TYPES — Dragon Cliff Web Clone
// Enemy data contracts including loot tables for battle rewards.
// ─────────────────────────────────────────────────────────────

import type { EquipmentRarity } from './equipment.ts';

/**
 * Materials that can drop from enemies.
 * Used as keys in the global materials hashmap.
 */
export type MaterialType =
  | 'IronOre'
  | 'WoodPlank'
  | 'Leather'
  | 'MagicDust'
  | 'DemonFragment'
  | 'BookPage'
  | 'InfusedPowder'
  | 'DragonScale';

/**
 * Display names for each material type.
 */
export const MATERIAL_DISPLAY_NAMES: Readonly<Record<MaterialType, string>> = {
  IronOre:        'Iron Ore',
  WoodPlank:      'Wood Plank',
  Leather:        'Leather',
  MagicDust:      'Magic Dust',
  DemonFragment:  'Demon Fragment',
  BookPage:        'Book Page',
  InfusedPowder:  'Infused Powder',
  DragonScale:    'Dragon Scale',
} as const;

/**
 * A single material drop entry in a loot table.
 */
export interface MaterialDrop {
  readonly type: MaterialType;
  readonly minAmount: number;
  readonly maxAmount: number;
  /** Drop chance as a value between 0 and 1 (e.g. 0.3 = 30%). */
  readonly dropChance: number;
}

/**
 * Possible equipment drop from an enemy.
 */
export interface EquipmentDrop {
  /** Minimum rarity of the dropped equipment. */
  readonly minRarity: EquipmentRarity;
  /** Maximum rarity of the dropped equipment. */
  readonly maxRarity: EquipmentRarity;
  /** Drop chance as a value between 0 and 1. */
  readonly dropChance: number;
  /** Equipment level range. */
  readonly minLevel: number;
  readonly maxLevel: number;
}

/**
 * Loot table defining what an enemy drops on defeat.
 */
export interface ILootTable {
  readonly goldMin: number;
  readonly goldMax: number;
  readonly expMin: number;
  readonly expMax: number;
  readonly materials: readonly MaterialDrop[];
  readonly equipmentDrops: readonly EquipmentDrop[];
}

/**
 * A single enemy encountered in combat.
 *
 * - `turnProgress`: 0..100, fills based on `agility` each combatTick()
 * - `isBoss`: Bosses have higher stats, better loot, and may drop Class Invitations
 * - `mapId`: Which dungeon/map this enemy belongs to
 */
export interface IEnemy {
  readonly id: string;
  readonly name: string;
  readonly emoji: string;
  readonly hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  readonly agility: number;
  readonly turnProgress: number;
  readonly lootTable: ILootTable;
  readonly isBoss: boolean;
  readonly mapId: string;
  /** Chance to drop a Class Invitation (bosses only). 0..1 */
  readonly classInvitationDropChance: number;
}

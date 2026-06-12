// ─────────────────────────────────────────────────────────────
// EQUIPMENT TYPES — Dragon Cliff Web Clone
// Gear data contracts: weapons, armor, accessories with
// rarity tiers, gem slots, and enchantment effects.
// ─────────────────────────────────────────────────────────────

import type { IGem } from './gem.ts';

/**
 * Equipment category — determines which character slot it occupies.
 */
export type EquipmentType = 'Weapon' | 'Armor' | 'Accessory';

/**
 * Rarity tiers from Dragon Cliff, ordered lowest to highest.
 * Combining 3 items of the same rarity produces 1 item of the next tier.
 *
 * White → Green → Blue → Purple → Orange
 */
export type EquipmentRarity = 'White' | 'Green' | 'Blue' | 'Purple' | 'Orange';

/**
 * Numeric ordering for rarity comparison and combine validation.
 */
export const RARITY_ORDER: Readonly<Record<EquipmentRarity, number>> = {
  White: 0,
  Green: 1,
  Blue: 2,
  Purple: 3,
  Orange: 4,
} as const;

/**
 * Display configuration per rarity tier.
 */
export const RARITY_CONFIG: Readonly<Record<EquipmentRarity, {
  readonly label: string;
  readonly color: string;
  readonly bgColor: string;
  readonly borderColor: string;
}>> = {
  White:  { label: 'Common',    color: '#b0b0b0', bgColor: '#2a2a2a', borderColor: '#555' },
  Green:  { label: 'Uncommon',  color: '#44c77e', bgColor: '#1a2e22', borderColor: '#2d9b63' },
  Blue:   { label: 'Epic',      color: '#44b0e0', bgColor: '#1a2535', borderColor: '#2d87b8' },
  Purple: { label: 'Legendary', color: '#a07ee0', bgColor: '#251a35', borderColor: '#7c5cbf' },
  Orange: { label: 'Ancient',   color: '#f0a830', bgColor: '#352a1a', borderColor: '#c88a0a' },
} as const;

/**
 * The next rarity tier after combining. Orange (max) returns null.
 */
export function getNextRarity(rarity: EquipmentRarity): EquipmentRarity | null {
  const order: readonly EquipmentRarity[] = ['White', 'Green', 'Blue', 'Purple', 'Orange'];
  const idx = order.indexOf(rarity);
  if (idx < 0 || idx >= order.length - 1) return null;
  return order[idx + 1] ?? null;
}

/**
 * Stat bonuses provided by a piece of equipment.
 * All fields are always present (default 0) — no optional ambiguity.
 */
export interface EquipmentStats {
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly agility: number;
}

/**
 * A single piece of equipment (weapon, armor, or accessory).
 *
 * - `level`: Gear level, gated by dungeon progress
 * - `gemSlots`: Array of gems socketed into this item (max controlled by MAX_GEM_SLOTS)
 * - `enchantments`: String array describing enchant effects (e.g. "ATK +5%", "Stun on Hit")
 * - `isEquipped`: Whether currently worn by a character
 * - `equippedBy`: ID of the character wearing this, or null if unequipped
 */
export interface IEquipment {
  readonly id: string;
  readonly name: string;
  readonly type: EquipmentType;
  readonly rarity: EquipmentRarity;
  readonly level: number;
  readonly stats: EquipmentStats;
  readonly gemSlots: readonly IGem[];
  readonly maxGemSlots: number;
  readonly enchantments: readonly string[];
  readonly isEquipped: boolean;
  readonly equippedBy: string | null;
}

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────

/** Maximum gem slots per equipment piece. Heroes can have up to 8 total across all gear. */
export const MAX_GEM_SLOTS_PER_ITEM = 3;

/** Maximum total gems across all equipped items per character. */
export const MAX_GEMS_PER_CHARACTER = 8;

/** Items required for a single combine operation at the Furnace. */
export const COMBINE_ITEM_COUNT = 3;

/** Gold cost for combining Level 8+ equipment. */
export const COMBINE_HIGH_LEVEL_GOLD_COST = 50_000;

/** Threshold level at which combining incurs gold cost. */
export const COMBINE_COST_LEVEL_THRESHOLD = 8;

/**
 * Create a zero-stat equipment stats object.
 */
export function createEmptyStats(): EquipmentStats {
  return { hp: 0, atk: 0, def: 0, agility: 0 };
}

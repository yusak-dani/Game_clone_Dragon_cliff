// ─────────────────────────────────────────────────────────────
// CHARACTER TYPES — Dragon Cliff Web Clone
// Adventurer data contracts with strict null equipment slots.
// ─────────────────────────────────────────────────────────────

import type { IEquipment } from './equipment.ts';

/**
 * The 5 core adventurer classes from Dragon Cliff.
 * Each class has different base stat distributions and playstyles.
 */
export type CharacterClass =
  | 'Assassin'   // High damage, low defense
  | 'Tank'       // High defense, taunt mechanics
  | 'Balanced'   // Versatile, decent at everything
  | 'Healer'     // Restoration & support healing
  | 'Support';   // Utility buffs, crowd control

/**
 * Core combat statistics for a character.
 * All values are integers ≥ 0.
 */
export interface CharacterStats {
  readonly hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  readonly agility: number;
}

/**
 * Equipment slots that a character can wear.
 * CRITICAL: Every slot is explicitly nullable — this is the cornerstone
 * of safe equipment handling. All consumers MUST perform null checks
 * before accessing equipped item properties.
 *
 * @example
 * ```ts
 * // ✅ Correct — null guard before access
 * const weaponAtk = character.equipment.weapon?.stats.atk ?? 0;
 *
 * // ❌ Compile error with strictNullChecks — cannot access without guard
 * const weaponAtk = character.equipment.weapon.stats.atk;
 * ```
 */
export interface EquipmentSlots {
  readonly weapon: IEquipment | null;
  readonly armor: IEquipment | null;
  readonly accessory: IEquipment | null;
}

/**
 * A single adventurer in the player's roster.
 *
 * - `id`: Globally unique identifier (e.g. "char-1", "char-2")
 * - `practicePoints`: Currency used to level up this character
 * - `rage` / `maxRage`: Accumulates during combat; triggers Tactics at max
 * - `turnProgress`: 0..100 bar filled based on `stats.agility` during combat
 * - `talentPoints`: Unspent points for talent tree upgrades
 * - `isAlive`: Derived flag for battle state (hp > 0)
 */
export interface ICharacter {
  readonly id: string;
  readonly name: string;
  readonly characterClass: CharacterClass;
  readonly level: number;
  readonly practicePoints: number;
  readonly practicePointsToNextLevel: number;
  readonly stats: CharacterStats;
  readonly baseStats: CharacterStats;
  readonly equipment: EquipmentSlots;
  readonly rage: number;
  readonly maxRage: number;
  readonly turnProgress: number;
  readonly talentPoints: number;
  readonly isAlive: boolean;
}

// ─────────────────────────────────────────────────────────────
// BASE STAT TABLES — per class at level 1
// ─────────────────────────────────────────────────────────────

export const BASE_STATS_BY_CLASS: Readonly<Record<CharacterClass, CharacterStats>> = {
  Assassin:  { hp: 60,  maxHp: 60,  atk: 18, def: 4,  agility: 16 },
  Tank:      { hp: 120, maxHp: 120, atk: 8,  def: 16, agility: 6  },
  Balanced:  { hp: 90,  maxHp: 90,  atk: 12, def: 10, agility: 10 },
  Healer:    { hp: 70,  maxHp: 70,  atk: 6,  def: 8,  agility: 12 },
  Support:   { hp: 80,  maxHp: 80,  atk: 7,  def: 9,  agility: 11 },
} as const;

/**
 * Stat growth per level by class.
 * Applied additively on each level-up.
 */
export const STAT_GROWTH_BY_CLASS: Readonly<Record<CharacterClass, Omit<CharacterStats, 'hp'>>> = {
  Assassin:  { maxHp: 5,  atk: 3, def: 1, agility: 2 },
  Tank:      { maxHp: 12, atk: 1, def: 3, agility: 1 },
  Balanced:  { maxHp: 8,  atk: 2, def: 2, agility: 1 },
  Healer:    { maxHp: 6,  atk: 1, def: 1, agility: 2 },
  Support:   { maxHp: 7,  atk: 1, def: 2, agility: 1 },
} as const;

/**
 * Practice points required to reach the next level.
 * Formula: base * level^exponent (rounded up).
 */
export const LEVEL_UP_BASE_COST = 10;
export const LEVEL_UP_EXPONENT = 1.5;
export const MAX_CHARACTER_LEVEL = 100;
export const MAX_RAGE = 100;

export const ACTIVE_TEAM_MAX_SIZE = 5;

/**
 * Calculate practice points needed to reach the NEXT level.
 */
export function practicePointsForLevel(currentLevel: number): number {
  return Math.ceil(LEVEL_UP_BASE_COST * Math.pow(currentLevel, LEVEL_UP_EXPONENT));
}

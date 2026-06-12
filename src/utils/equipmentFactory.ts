// ─────────────────────────────────────────────────────────────
// EQUIPMENT FACTORY — Dragon Cliff Web Clone
// Creates new IEquipment instances with randomized stats.
// ─────────────────────────────────────────────────────────────

import type { EquipmentType, EquipmentRarity, IEquipment, EquipmentStats } from '../types/equipment.ts';
import { generateId } from './idGenerator.ts';

/**
 * Stat multiplier per rarity tier.
 * Higher rarity = stronger base stat rolls.
 */
const RARITY_STAT_MULTIPLIER: Readonly<Record<EquipmentRarity, number>> = {
  White: 1.0,
  Green: 1.3,
  Blue: 1.7,
  Purple: 2.2,
  Orange: 3.0,
};

/**
 * Base stat range per equipment type at level 1.
 * Actual values = base * level * rarity multiplier + random variance.
 */
const TYPE_STAT_WEIGHTS: Readonly<Record<EquipmentType, { hp: number; atk: number; def: number; agility: number }>> = {
  Weapon:    { hp: 0,  atk: 5, def: 0, agility: 1 },
  Armor:     { hp: 5,  atk: 0, def: 5, agility: 0 },
  Accessory: { hp: 2,  atk: 1, def: 1, agility: 3 },
};

/**
 * Random integer in [min, max] inclusive.
 */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate randomized equipment stats based on type, level, and rarity.
 */
function rollStats(
  type: EquipmentType,
  level: number,
  rarity: EquipmentRarity,
): EquipmentStats {
  const weights = TYPE_STAT_WEIGHTS[type];
  const multiplier = RARITY_STAT_MULTIPLIER[rarity];
  const variance = 0.3; // ±30% randomness

  const roll = (base: number): number => {
    if (base === 0) return 0;
    const scaled = base * level * multiplier;
    const min = Math.max(1, Math.floor(scaled * (1 - variance)));
    const max = Math.ceil(scaled * (1 + variance));
    return randInt(min, max);
  };

  return {
    hp: roll(weights.hp),
    atk: roll(weights.atk),
    def: roll(weights.def),
    agility: roll(weights.agility),
  };
}

/**
 * Name prefixes by rarity for flavor.
 */
const RARITY_NAME_PREFIX: Readonly<Record<EquipmentRarity, string>> = {
  White: '',
  Green: 'Fine ',
  Blue: 'Superior ',
  Purple: 'Legendary ',
  Orange: 'Ancient ',
};

const WEAPON_NAMES = ['Sword', 'Dagger', 'Staff', 'Bow', 'Axe', 'Spear', 'Mace'];
const ARMOR_NAMES = ['Plate Mail', 'Chain Mail', 'Robe', 'Leather Armor', 'Shield Vest'];
const ACCESSORY_NAMES = ['Ring', 'Amulet', 'Scroll', 'Bracelet', 'Talisman'];

function randomName(type: EquipmentType, rarity: EquipmentRarity): string {
  const pool = type === 'Weapon' ? WEAPON_NAMES
    : type === 'Armor' ? ARMOR_NAMES
    : ACCESSORY_NAMES;
  const base = pool[randInt(0, pool.length - 1)] ?? pool[0] ?? 'Item';
  return `${RARITY_NAME_PREFIX[rarity]}${base}`;
}

/**
 * Create a new piece of equipment with randomized stats.
 *
 * @param type - Weapon, Armor, or Accessory
 * @param rarity - White through Orange
 * @param level - Gear level (gated by dungeon progress)
 */
export function createEquipment(
  type: EquipmentType,
  rarity: EquipmentRarity,
  level: number,
): IEquipment {
  const maxGemSlots = rarity === 'Orange' ? 3
    : rarity === 'Purple' ? 2
    : rarity === 'Blue' ? 1
    : 0;

  return {
    id: generateId('equip'),
    name: randomName(type, rarity),
    type,
    rarity,
    level,
    stats: rollStats(type, level, rarity),
    gemSlots: [],
    maxGemSlots,
    enchantments: [],
    isEquipped: false,
    equippedBy: null,
  };
}

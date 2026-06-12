// ─────────────────────────────────────────────────────────────
// GEM TYPES — Dragon Cliff Web Clone
// Gems are socketed into equipment for bonus stats and set effects.
// ─────────────────────────────────────────────────────────────

/**
 * Gem categories — determines which stat the gem primarily boosts.
 */
export type GemType =
  | 'Ruby'      // ATK boost
  | 'Sapphire'  // DEF boost
  | 'Emerald'   // HP boost
  | 'Topaz'     // Agility boost
  | 'Diamond';  // All-stat boost (rare)

/**
 * Stat bonus provided by a gem.
 * Always fully defined — no optional fields.
 */
export interface GemStatBonus {
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly agility: number;
}

/**
 * Set group identifiers for gem set bonuses.
 * Socketing 2 gems of the same set → tier 1 bonus.
 * Socketing 4 gems of the same set → tier 2 bonus.
 */
export type GemSetGroup =
  | 'Fury'        // ATK-oriented set
  | 'Guardian'    // DEF-oriented set
  | 'Vitality'    // HP-oriented set
  | 'Swift'       // Agility-oriented set
  | 'Arcane'      // Balanced set
  | 'None';       // No set affiliation

/**
 * A single gem that can be socketed into equipment.
 *
 * - `level`: Gem power level, gated by dungeon progress
 * - `setGroup`: Which set this gem belongs to for set bonus calculation
 * - `isSocketed`: Whether this gem is currently in an equipment piece
 * - `socketedIn`: Equipment ID this gem is socketed into, or null
 */
export interface IGem {
  readonly id: string;
  readonly name: string;
  readonly type: GemType;
  readonly level: number;
  readonly statBonus: GemStatBonus;
  readonly setGroup: GemSetGroup;
  readonly isSocketed: boolean;
  readonly socketedIn: string | null;
}

// ─────────────────────────────────────────────────────────────
// GEM SET BONUS DEFINITIONS
// ─────────────────────────────────────────────────────────────

export interface GemSetBonusTier {
  readonly requiredCount: number;
  readonly description: string;
  readonly bonus: GemStatBonus;
}

export interface GemSetDefinition {
  readonly name: string;
  readonly tiers: readonly [GemSetBonusTier, GemSetBonusTier]; // [2-piece, 4-piece]
}

/**
 * Set bonus definitions. Each set provides bonuses at 2 and 4 gem thresholds.
 */
export const GEM_SET_DEFINITIONS: Readonly<Record<Exclude<GemSetGroup, 'None'>, GemSetDefinition>> = {
  Fury: {
    name: 'Fury',
    tiers: [
      { requiredCount: 2, description: 'ATK +8',  bonus: { hp: 0, atk: 8, def: 0, agility: 0 } },
      { requiredCount: 4, description: 'ATK +20', bonus: { hp: 0, atk: 20, def: 0, agility: 0 } },
    ],
  },
  Guardian: {
    name: 'Guardian',
    tiers: [
      { requiredCount: 2, description: 'DEF +8',  bonus: { hp: 0, atk: 0, def: 8, agility: 0 } },
      { requiredCount: 4, description: 'DEF +20', bonus: { hp: 0, atk: 0, def: 20, agility: 0 } },
    ],
  },
  Vitality: {
    name: 'Vitality',
    tiers: [
      { requiredCount: 2, description: 'HP +30',  bonus: { hp: 30, atk: 0, def: 0, agility: 0 } },
      { requiredCount: 4, description: 'HP +80',  bonus: { hp: 80, atk: 0, def: 0, agility: 0 } },
    ],
  },
  Swift: {
    name: 'Swift',
    tiers: [
      { requiredCount: 2, description: 'AGI +5',  bonus: { hp: 0, atk: 0, def: 0, agility: 5 } },
      { requiredCount: 4, description: 'AGI +12', bonus: { hp: 0, atk: 0, def: 0, agility: 12 } },
    ],
  },
  Arcane: {
    name: 'Arcane',
    tiers: [
      { requiredCount: 2, description: 'All +3',  bonus: { hp: 10, atk: 3, def: 3, agility: 3 } },
      { requiredCount: 4, description: 'All +8',  bonus: { hp: 30, atk: 8, def: 8, agility: 8 } },
    ],
  },
} as const;

/**
 * Create a zero gem stat bonus.
 */
export function createEmptyGemBonus(): GemStatBonus {
  return { hp: 0, atk: 0, def: 0, agility: 0 };
}

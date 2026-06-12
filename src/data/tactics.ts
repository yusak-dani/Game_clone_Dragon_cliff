// ─────────────────────────────────────────────────────────────
// TACTICS (CLASS SKILLS) — Dragon Cliff Web Clone
// Defines what each class does when Rage is full.
// ─────────────────────────────────────────────────────────────

import type { CharacterClass } from '../types/character.ts';

export interface TacticsDefinition {
  readonly name: string;
  readonly emoji: string;
  readonly description: string;
  readonly rageCost: number;
}

/**
 * Each class has a unique Tactics skill triggered when Rage is full.
 * - Assassin: "Shadow Strike" — massive single-target damage (ATK × 2.5)
 * - Tank: "Iron Wall" — gain DEF +50% for 3 turns (simulated as instant self-heal)
 * - Balanced: "War Cry" — moderate AoE damage to all enemies (ATK × 1.2 each)
 * - Healer: "Divine Light" — heal all allies (restores 30% maxHP)
 * - Support: "Inspire" — buff all allies' ATK by 20% for the rest of battle
 */
export const TACTICS_BY_CLASS: Readonly<Record<CharacterClass, TacticsDefinition>> = {
  Assassin: {
    name: 'Shadow Strike',
    emoji: '🗡️',
    description: 'Deal 250% ATK damage to one target',
    rageCost: 100,
  },
  Tank: {
    name: 'Iron Wall',
    emoji: '🛡️',
    description: 'Recover 40% HP and gain DEF buff',
    rageCost: 100,
  },
  Balanced: {
    name: 'War Cry',
    emoji: '⚔️',
    description: 'Deal 120% ATK damage to ALL enemies',
    rageCost: 100,
  },
  Healer: {
    name: 'Divine Light',
    emoji: '💚',
    description: 'Heal all allies for 30% of their max HP',
    rageCost: 100,
  },
  Support: {
    name: 'Inspire',
    emoji: '✨',
    description: 'Buff all allies ATK by 20% permanently',
    rageCost: 100,
  },
};

// Rage gain constants
export const RAGE_ON_ATTACK = 15;   // Rage gained when attacking
export const RAGE_ON_HIT = 10;      // Rage gained when hit (taking damage)
export const RAGE_ON_KILL = 20;     // Bonus rage on kill

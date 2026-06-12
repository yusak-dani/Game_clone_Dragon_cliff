// ─────────────────────────────────────────────────────────────
// CHARACTER FACTORY — Dragon Cliff Web Clone
// Creates new ICharacter instances with class-appropriate stats.
// ─────────────────────────────────────────────────────────────

import type { CharacterClass, ICharacter } from '../types/character.ts';
import {
  BASE_STATS_BY_CLASS,
  MAX_RAGE,
  practicePointsForLevel,
} from '../types/character.ts';
import { generateId } from './idGenerator.ts';

/**
 * Create a new Level 1 adventurer with the given class.
 * All equipment slots start as null — enforced by strictNullChecks.
 */
export function createCharacter(
  name: string,
  characterClass: CharacterClass,
): ICharacter {
  const baseStats = { ...BASE_STATS_BY_CLASS[characterClass] };

  return {
    id: generateId('char'),
    name,
    characterClass,
    level: 1,
    practicePoints: 0,
    practicePointsToNextLevel: practicePointsForLevel(1),
    stats: { ...baseStats },
    baseStats: { ...baseStats },
    equipment: {
      weapon: null,     // ← strictly null, not undefined
      armor: null,      // ← strictly null, not undefined
      accessory: null,  // ← strictly null, not undefined
    },
    rage: 0,
    maxRage: MAX_RAGE,
    turnProgress: 0,
    talentPoints: 0,
    isAlive: true,
  };
}

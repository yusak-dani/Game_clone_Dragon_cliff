// ─────────────────────────────────────────────────────────────
// GEM FACTORY — Dragon Cliff Web Clone
// Creates new IGem instances with randomized stats.
// ─────────────────────────────────────────────────────────────

import type { GemType, GemSetGroup, IGem, GemStatBonus } from '../types/gem.ts';
import { generateId } from './idGenerator.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const GEM_TYPE_STATS: Readonly<Record<GemType, { primary: keyof GemStatBonus; base: number }>> = {
  Ruby:     { primary: 'atk',     base: 4 },
  Sapphire: { primary: 'def',     base: 4 },
  Emerald:  { primary: 'hp',      base: 15 },
  Topaz:    { primary: 'agility', base: 3 },
  Diamond:  { primary: 'atk',     base: 2 }, // all-stat
};

const GEM_TYPE_NAMES: Readonly<Record<GemType, string>> = {
  Ruby: 'Ruby', Sapphire: 'Sapphire', Emerald: 'Emerald', Topaz: 'Topaz', Diamond: 'Diamond',
};

const SET_GROUP_POOL: Readonly<Record<GemType, GemSetGroup[]>> = {
  Ruby:     ['Fury', 'Fury', 'Arcane'],
  Sapphire: ['Guardian', 'Guardian', 'Arcane'],
  Emerald:  ['Vitality', 'Vitality', 'Arcane'],
  Topaz:    ['Swift', 'Swift', 'Arcane'],
  Diamond:  ['Arcane', 'Arcane', 'Fury', 'Guardian', 'Vitality', 'Swift'],
};

export function createGem(type: GemType, level: number, setGroup?: GemSetGroup): IGem {
  const cfg = GEM_TYPE_STATS[type];
  const variance = 0.3;

  const rollPrimary = (): number => {
    const scaled = cfg.base * level;
    return randInt(Math.max(1, Math.floor(scaled * (1 - variance))), Math.ceil(scaled * (1 + variance)));
  };

  const rollSecondary = (): number => {
    if (type !== 'Diamond') return 0;
    const scaled = 2 * level;
    return randInt(Math.max(1, Math.floor(scaled * 0.5)), Math.ceil(scaled * 1.2));
  };

  const bonus: GemStatBonus = {
    hp: cfg.primary === 'hp' ? rollPrimary() : (type === 'Diamond' ? rollSecondary() * 4 : 0),
    atk: cfg.primary === 'atk' ? rollPrimary() : (type === 'Diamond' ? rollSecondary() : 0),
    def: cfg.primary === 'def' ? rollPrimary() : (type === 'Diamond' ? rollSecondary() : 0),
    agility: cfg.primary === 'agility' ? rollPrimary() : (type === 'Diamond' ? rollSecondary() : 0),
  };

  const pool = SET_GROUP_POOL[type];
  const resolvedSet = setGroup ?? pool[randInt(0, pool.length - 1)] ?? 'None';

  const qualityPrefix = level >= 5 ? 'Brilliant ' : level >= 3 ? 'Polished ' : 'Rough ';

  return {
    id: generateId('gem'),
    name: `${qualityPrefix}${GEM_TYPE_NAMES[type]}`,
    type,
    level,
    statBonus: bonus,
    setGroup: resolvedSet,
    isSocketed: false,
    socketedIn: null,
  };
}


/** Create a random gem for battle drops. Diamond is rare. */
export function createRandomGem(level: number): IGem {
  const roll = Math.random();
  const type: GemType = roll < 0.25 ? 'Ruby'
    : roll < 0.50 ? 'Sapphire'
    : roll < 0.70 ? 'Emerald'
    : roll < 0.90 ? 'Topaz'
    : 'Diamond';
  return createGem(type, level);
}

// ─────────────────────────────────────────────────────────────
// DUNGEONS — Dragon Cliff Web Clone
// Multiple dungeon definitions with difficulty progression.
// ─────────────────────────────────────────────────────────────

export interface DungeonDef {
  readonly id: string;
  readonly name: string;
  readonly emoji: string;
  readonly description: string;
  readonly requiredDay: number;
  readonly difficulty: number;    // 1-4 scale
  readonly enemyCount: [number, number]; // [min, max] enemies per encounter
  readonly bossChance: number;    // 0-1
  readonly gemDropChance: number; // chance per enemy to drop a gem
  readonly gemLevelRange: [number, number];
}

export const DUNGEONS: readonly DungeonDef[] = [
  {
    id: 'forest-1',
    name: 'Verdant Forest',
    emoji: '🌲',
    description: 'A peaceful forest hiding dangerous creatures.',
    requiredDay: 1,
    difficulty: 1,
    enemyCount: [1, 3],
    bossChance: 0.15,
    gemDropChance: 0.08,
    gemLevelRange: [1, 2],
  },
  {
    id: 'cave-1',
    name: 'Crystal Cavern',
    emoji: '💎',
    description: 'Deep caves rich with gems and fearsome beasts.',
    requiredDay: 10,
    difficulty: 2,
    enemyCount: [2, 4],
    bossChance: 0.20,
    gemDropChance: 0.15,
    gemLevelRange: [2, 3],
  },
  {
    id: 'volcano-1',
    name: 'Molten Crater',
    emoji: '🌋',
    description: 'A volcanic wasteland of fire and fury.',
    requiredDay: 25,
    difficulty: 3,
    enemyCount: [2, 4],
    bossChance: 0.25,
    gemDropChance: 0.20,
    gemLevelRange: [3, 5],
  },
  {
    id: 'abyss-1',
    name: 'Abyssal Rift',
    emoji: '🕳️',
    description: 'The end of the world. Only the strongest survive.',
    requiredDay: 50,
    difficulty: 4,
    enemyCount: [3, 5],
    bossChance: 0.30,
    gemDropChance: 0.25,
    gemLevelRange: [4, 7],
  },
];

export function getAvailableDungeons(dayCounter: number): DungeonDef[] {
  return DUNGEONS.filter((d) => dayCounter >= d.requiredDay);
}

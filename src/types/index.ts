// ─────────────────────────────────────────────────────────────
// TYPE BARREL EXPORT — Dragon Cliff Web Clone
// Single import point for all game type definitions.
// ─────────────────────────────────────────────────────────────

// Character
export type {
  CharacterClass,
  CharacterStats,
  EquipmentSlots,
  ICharacter,
} from './character.ts';

export {
  BASE_STATS_BY_CLASS,
  STAT_GROWTH_BY_CLASS,
  LEVEL_UP_BASE_COST,
  LEVEL_UP_EXPONENT,
  MAX_CHARACTER_LEVEL,
  MAX_RAGE,
  ACTIVE_TEAM_MAX_SIZE,
  practicePointsForLevel,
} from './character.ts';

// Equipment
export type {
  EquipmentType,
  EquipmentRarity,
  EquipmentStats,
  IEquipment,
} from './equipment.ts';

export {
  RARITY_ORDER,
  RARITY_CONFIG,
  MAX_GEM_SLOTS_PER_ITEM,
  MAX_GEMS_PER_CHARACTER,
  COMBINE_ITEM_COUNT,
  COMBINE_HIGH_LEVEL_GOLD_COST,
  COMBINE_COST_LEVEL_THRESHOLD,
  getNextRarity,
  createEmptyStats,
} from './equipment.ts';

// Gem
export type {
  GemType,
  GemStatBonus,
  GemSetGroup,
  IGem,
  GemSetBonusTier,
  GemSetDefinition,
} from './gem.ts';

export {
  GEM_SET_DEFINITIONS,
  createEmptyGemBonus,
} from './gem.ts';

// Enemy
export type {
  MaterialType,
  MaterialDrop,
  EquipmentDrop,
  ILootTable,
  IEnemy,
} from './enemy.ts';

export {
  MATERIAL_DISPLAY_NAMES,
} from './enemy.ts';

// Battle
export type {
  BattleDamageEntry,
  CharacterBattleStats,
  MaterialReward,
  IBattleResult,
  BattlePhase,
  BattleState,
} from './battle.ts';

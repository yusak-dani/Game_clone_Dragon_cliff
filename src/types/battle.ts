// ─────────────────────────────────────────────────────────────
// BATTLE RESULT TYPES — Dragon Cliff Web Clone
// Data contracts for combat outcomes and the battle result screen.
// ─────────────────────────────────────────────────────────────

import type { IEquipment } from './equipment.ts';
import type { IGem } from './gem.ts';
import type { MaterialType } from './enemy.ts';
import type { CharacterClass } from './character.ts';

/**
 * Damage log entry for a single action in combat.
 */
export interface BattleDamageEntry {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly targetId: string;
  readonly targetName: string;
  readonly damage: number;
  readonly isHeal: boolean;
  readonly isCritical: boolean;
  readonly skillName: string | null;
  readonly timestamp: number;
}

/**
 * Per-character statistics recorded during a battle.
 */
export interface CharacterBattleStats {
  readonly characterId: string;
  readonly characterName: string;
  readonly totalDamageDealt: number;
  readonly totalHealingDone: number;
  readonly totalDamageTaken: number;
  readonly killCount: number;
  readonly tacticsUsed: number;
  readonly turnsActed: number;
  readonly survived: boolean;
}

/**
 * Material rewards from a completed battle.
 */
export interface MaterialReward {
  readonly type: MaterialType;
  readonly amount: number;
}

/**
 * The complete result of a battle encounter.
 * Displayed in the Battle Result Screen after an adventure ends.
 *
 * - `goldEarned`: Total gold from all defeated enemies
 * - `practicePointsEarned`: XP/Practice Points gained
 * - `itemDrops`: Equipment dropped (can be empty array)
 * - `classInvitationDrop`: Class invitation if dropped by a boss (null = no drop)
 * - `battleLog`: Full chronological damage/heal log
 * - `characterStats`: Per-character performance summary
 */
export interface IBattleResult {
  readonly isWin: boolean;
  readonly goldEarned: number;
  readonly materialsEarned: readonly MaterialReward[];
  readonly practicePointsEarned: number;
  readonly itemDrops: readonly IEquipment[];
  readonly gemDrops: readonly IGem[];
  readonly classInvitationDrop: CharacterClass | null;
  readonly battleLog: readonly BattleDamageEntry[];
  readonly characterStats: readonly CharacterBattleStats[];
  readonly totalDamageDealt: number;
  readonly totalHealingDone: number;
  readonly enemiesDefeated: number;
  readonly totalTurns: number;
  readonly durationMs: number;
  readonly mapId: string;
}

/**
 * Current state of an ongoing battle (before result is finalized).
 */
export type BattlePhase = 'preparing' | 'fighting' | 'victory' | 'defeat' | 'idle';

export interface BattleState {
  readonly phase: BattlePhase;
  readonly currentEnemies: readonly string[];  // enemy IDs
  readonly turnNumber: number;
  readonly elapsedMs: number;
  readonly lastResult: IBattleResult | null;
}

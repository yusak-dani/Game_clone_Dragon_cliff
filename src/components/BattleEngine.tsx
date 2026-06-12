// ─────────────────────────────────────────────────────────────
// BATTLE ENGINE — Dragon Cliff Web Clone (Phase 3)
//
// Core combat system with:
// - combatTick() running on interval, using useRef for perf
// - Turn progress based on Agility
// - Auto-attack with basic damage calc
// - Rage system: accumulates on attack/hit, triggers Tactics
// - Class-specific Tactics (skills) on max rage
// - Win/Lose detection and IBattleResult generation
// - Battle Result Screen with loot summary
// ─────────────────────────────────────────────────────────────

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import type { ICharacter } from '../types/character.ts';
import type { IEnemy, MaterialType } from '../types/enemy.ts';
import type {
  IBattleResult,
  BattleDamageEntry,
  CharacterBattleStats,
  MaterialReward,
} from '../types/battle.ts';
import type { IEquipment, EquipmentRarity } from '../types/equipment.ts';
import { RARITY_ORDER } from '../types/equipment.ts';
import { MATERIAL_DISPLAY_NAMES } from '../types/enemy.ts';
import { useGameStore } from '../store/gameStore.ts';
import { generateRandomEncounter } from '../data/enemies.ts';
import { createEquipment } from '../utils/equipmentFactory.ts';
import type { IGem } from '../types/gem.ts';
import { createRandomGem } from '../utils/gemFactory.ts';
import { DUNGEONS, getAvailableDungeons } from '../data/dungeons.ts';
import {
  TACTICS_BY_CLASS,
  RAGE_ON_ATTACK,
  RAGE_ON_HIT,
  RAGE_ON_KILL,
} from '../data/tactics.ts';

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────

const TICK_INTERVAL_MS = 150;
const TURN_PROGRESS_SCALE = 1.0; // agility * this = progress per tick
const BASE_PRACTICE_POINTS = 5;

// ─────────────────────────────────────────────────────────────
// MUTABLE BATTLE STATE — stored in useRef for performance
// These do NOT trigger React re-renders on every tick.
// ─────────────────────────────────────────────────────────────

interface MutableCharacter {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
  baseAtk: number; // original ATK before buffs
  def: number;
  agility: number;
  turnProgress: number;
  isAlive: boolean;
  characterClass: string;
  rage: number;
  maxRage: number;
  tacticsReady: boolean; // true when rage >= maxRage
}

interface MutableEnemy {
  id: string;
  name: string;
  emoji: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  agility: number;
  turnProgress: number;
  isAlive: boolean;
  isBoss: boolean;
  lootTable: IEnemy['lootTable'];
  mapId: string;
  classInvitationDropChance: number;
}

interface BattleStats {
  damageDealt: number;
  healingDone: number;
  damageTaken: number;
  killCount: number;
  tacticsUsed: number;
  turnsActed: number;
}

interface MutableBattleState {
  allies: MutableCharacter[];
  enemies: MutableEnemy[];
  log: BattleDamageEntry[];
  stats: Map<string, BattleStats>;
  turnNumber: number;
  startTime: number;
  isFinished: boolean;
  isWin: boolean;
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function toMutableCharacter(c: ICharacter): MutableCharacter {
  return {
    id: c.id,
    name: c.name,
    hp: c.stats.hp,
    maxHp: c.stats.maxHp,
    atk: c.stats.atk,
    baseAtk: c.stats.atk,
    def: c.stats.def,
    agility: c.stats.agility,
    turnProgress: 0,
    isAlive: true,
    characterClass: c.characterClass,
    rage: 0,
    maxRage: c.maxRage,
    tacticsReady: false,
  };
}

function toMutableEnemy(e: IEnemy): MutableEnemy {
  return {
    id: e.id,
    name: e.name,
    emoji: e.emoji,
    hp: e.hp,
    maxHp: e.maxHp,
    atk: e.atk,
    def: e.def,
    agility: e.agility,
    turnProgress: 0,
    isAlive: true,
    isBoss: e.isBoss,
    lootTable: e.lootTable,
    mapId: e.mapId,
    classInvitationDropChance: e.classInvitationDropChance,
  };
}

function createEmptyStats(): BattleStats {
  return { damageDealt: 0, healingDone: 0, damageTaken: 0, killCount: 0, tacticsUsed: 0, turnsActed: 0 };
}

function getOrCreateStats(map: Map<string, BattleStats>, id: string): BattleStats {
  let s = map.get(id);
  if (s === undefined) {
    s = createEmptyStats();
    map.set(id, s);
  }
  return s;
}

/**
 * Calculate damage: Math.max(1, ATK - DEF)
 */
function calcDamage(atk: number, def: number): number {
  return Math.max(1, atk - def);
}

/**
 * Roll loot from defeated enemies.
 */
function rollLoot(enemies: MutableEnemy[]): {
  gold: number;
  materials: MaterialReward[];
  exp: number;
  equipment: IEquipment[];
  gemDrops: IGem[];
  classInvitation: ICharacter['characterClass'] | null;
} {
  let gold = 0;
  let exp = 0;
  const materialMap = new Map<MaterialType, number>();
  const equipment: IEquipment[] = [];
  const gemDrops: IGem[] = [];
  let classInvitation: ICharacter['characterClass'] | null = null;

  const allClasses: ICharacter['characterClass'][] = ['Assassin', 'Support'];

  for (const enemy of enemies) {
    if (enemy.hp > 0) continue; // Only defeated enemies drop loot

    const lt = enemy.lootTable;
    gold += randInt(lt.goldMin, lt.goldMax);
    exp += randInt(lt.expMin, lt.expMax);

    // Material drops
    for (const matDrop of lt.materials) {
      if (Math.random() < matDrop.dropChance) {
        const amount = randInt(matDrop.minAmount, matDrop.maxAmount);
        materialMap.set(matDrop.type, (materialMap.get(matDrop.type) ?? 0) + amount);
      }
    }

    // Equipment drops
    for (const eqDrop of lt.equipmentDrops) {
      if (Math.random() < eqDrop.dropChance) {
        const rarities: EquipmentRarity[] = ['White', 'Green', 'Blue', 'Purple', 'Orange'];
        const minIdx = RARITY_ORDER[eqDrop.minRarity];
        const maxIdx = RARITY_ORDER[eqDrop.maxRarity];
        const rolledIdx = randInt(minIdx, maxIdx);
        const rolledRarity = rarities[rolledIdx] ?? 'White';
        const level = randInt(eqDrop.minLevel, eqDrop.maxLevel);
        const types = ['Weapon', 'Armor', 'Accessory'] as const;
        const rolledType = types[randInt(0, 2)] ?? 'Weapon';
        equipment.push(createEquipment(rolledType, rolledRarity, level));
      }
    }

    // Gem drops
    const dungeon = DUNGEONS.find(d => d.id === enemy.mapId);
    if (dungeon !== undefined && Math.random() < dungeon.gemDropChance) {
      const level = randInt(dungeon.gemLevelRange[0], dungeon.gemLevelRange[1]);
      gemDrops.push(createRandomGem(level));
    }

    // Class invitation from bosses
    if (enemy.isBoss && classInvitation === null && Math.random() < enemy.classInvitationDropChance) {
      classInvitation = allClasses[randInt(0, allClasses.length - 1)] ?? 'Assassin';
    }
  }

  const materials: MaterialReward[] = [];
  materialMap.forEach((amount, type) => {
    materials.push({ type, amount });
  });

  return { gold, materials, exp, equipment, gemDrops, classInvitation };
}

// ─────────────────────────────────────────────────────────────
// TACTICS EXECUTION — class-specific skills
// ─────────────────────────────────────────────────────────────

function executeTactics(
  ally: MutableCharacter,
  bs: MutableBattleState,
): BattleDamageEntry[] {
  const entries: BattleDamageEntry[] = [];
  const cls = ally.characterClass;
  const tactics = TACTICS_BY_CLASS[cls as keyof typeof TACTICS_BY_CLASS];
  if (tactics === undefined) return entries;

  function allAlive<T extends { isAlive: boolean }>(arr: T[]): T[] {
    return arr.filter((x): x is T => x.isAlive);
  }

  const attackerStats = getOrCreateStats(bs.stats, ally.id);
  attackerStats.tacticsUsed += 1;

  switch (cls) {
    case 'Assassin': {
      // Shadow Strike: 250% ATK to one enemy
      const targets = allAlive(bs.enemies);
      if (targets.length === 0) break;
      const target = targets[randInt(0, targets.length - 1)];
      if (target === undefined) break;
      const damage = Math.max(1, Math.floor(ally.atk * 2.5) - target.def);
      target.hp = Math.max(0, target.hp - damage);
      attackerStats.damageDealt += damage;
      const targetStats = getOrCreateStats(bs.stats, target.id);
      targetStats.damageTaken += damage;
      if (target.hp <= 0) { target.isAlive = false; attackerStats.killCount += 1; }
      entries.push({
        sourceId: ally.id, sourceName: ally.name,
        targetId: target.id, targetName: target.name,
        damage, isHeal: false, isCritical: true,
        skillName: tactics.name, timestamp: Date.now(),
      });
      break;
    }

    case 'Tank': {
      // Iron Wall: Self-heal 40% maxHP
      const healAmount = Math.floor(ally.maxHp * 0.4);
      const actualHeal = Math.min(healAmount, ally.maxHp - ally.hp);
      ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
      attackerStats.healingDone += actualHeal;
      entries.push({
        sourceId: ally.id, sourceName: ally.name,
        targetId: ally.id, targetName: ally.name,
        damage: actualHeal, isHeal: true, isCritical: false,
        skillName: tactics.name, timestamp: Date.now(),
      });
      break;
    }

    case 'Balanced': {
      // War Cry: 120% ATK AoE
      const targets = allAlive(bs.enemies);
      for (const target of targets) {
        const damage = Math.max(1, Math.floor(ally.atk * 1.2) - target.def);
        target.hp = Math.max(0, target.hp - damage);
        attackerStats.damageDealt += damage;
        const targetStats = getOrCreateStats(bs.stats, target.id);
        targetStats.damageTaken += damage;
        if (target.hp <= 0) { target.isAlive = false; attackerStats.killCount += 1; }
        entries.push({
          sourceId: ally.id, sourceName: ally.name,
          targetId: target.id, targetName: target.name,
          damage, isHeal: false, isCritical: false,
          skillName: tactics.name, timestamp: Date.now(),
        });
      }
      break;
    }

    case 'Healer': {
      // Divine Light: Heal all allies 30% maxHP
      const livingAllies = allAlive(bs.allies);
      for (const a of livingAllies) {
        const healAmount = Math.floor(a.maxHp * 0.3);
        const actualHeal = Math.min(healAmount, a.maxHp - a.hp);
        a.hp = Math.min(a.maxHp, a.hp + healAmount);
        attackerStats.healingDone += actualHeal;
        entries.push({
          sourceId: ally.id, sourceName: ally.name,
          targetId: a.id, targetName: a.name,
          damage: actualHeal, isHeal: true, isCritical: false,
          skillName: tactics.name, timestamp: Date.now(),
        });
      }
      break;
    }

    case 'Support': {
      // Inspire: Buff all allies ATK by 20%
      const livingAllies = allAlive(bs.allies);
      for (const a of livingAllies) {
        const buff = Math.floor(a.baseAtk * 0.2);
        a.atk += buff;
        entries.push({
          sourceId: ally.id, sourceName: ally.name,
          targetId: a.id, targetName: a.name,
          damage: buff, isHeal: false, isCritical: false,
          skillName: `${tactics.name} (+${buff} ATK)`, timestamp: Date.now(),
        });
      }
      break;
    }
  }

  // Reset rage after tactics
  ally.rage = 0;
  ally.tacticsReady = false;

  return entries;
}

// ─────────────────────────────────────────────────────────────
// SNAPSHOT — periodically pushed to React state for rendering
// ─────────────────────────────────────────────────────────────

export interface BattleSnapshot {
  allies: readonly MutableCharacter[];
  enemies: readonly MutableEnemy[];
  logTail: readonly BattleDamageEntry[]; // last N entries
  turnNumber: number;
  isFinished: boolean;
  isWin: boolean;
}

const LOG_TAIL_SIZE = 8;

function takeSnapshot(state: MutableBattleState): BattleSnapshot {
  return {
    allies: state.allies.map((a) => ({ ...a })),
    enemies: state.enemies.map((e) => ({ ...e })),
    logTail: state.log.slice(-LOG_TAIL_SIZE),
    turnNumber: state.turnNumber,
    isFinished: state.isFinished,
    isWin: state.isWin,
  };
}

// ─────────────────────────────────────────────────────────────
// CLASS EMOJI MAP
// ─────────────────────────────────────────────────────────────

const CLASS_EMOJI: Record<string, string> = {
  Assassin: '🗡️',
  Tank: '🛡️',
  Balanced: '⚔️',
  Healer: '💚',
  Support: '✨',
};

// ─────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────

type EnginePhase = 'idle' | 'fighting' | 'result';

export default function BattleEngine() {
  const activeTeam = useGameStore((s) => s.activeTeam);
  const applyBattleRewards = useGameStore((s) => s.applyBattleRewards);
  const advanceDay = useGameStore((s) => s.advanceDay);
  const dayCounter = useGameStore((s) => s.dayCounter);

  const availableDungeons = useMemo(() => getAvailableDungeons(dayCounter), [dayCounter]);
  const [selectedDungeonId, setSelectedDungeonId] = useState<string>(availableDungeons[0]?.id ?? 'forest-1');

  const [phase, setPhase] = useState<EnginePhase>('idle');
  const [snapshot, setSnapshot] = useState<BattleSnapshot | null>(null);
  const [battleResult, setBattleResult] = useState<IBattleResult | null>(null);
  const [speed, setSpeed] = useState<number>(1);

  // Mutable battle state — NOT in React state, lives in ref for performance
  const battleRef = useRef<MutableBattleState | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const snapshotCounterRef = useRef(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (tickRef.current !== null) clearInterval(tickRef.current);
    };
  }, []);

  // ── START BATTLE ──
  const startBattle = useCallback(() => {
    if (activeTeam.length === 0) return;

    const dungeon = DUNGEONS.find(d => d.id === selectedDungeonId);
    const enemies = generateRandomEncounter(
      selectedDungeonId,
      dungeon?.enemyCount[0] ?? 1,
      dungeon?.enemyCount[1] ?? 3,
      dungeon?.bossChance ?? 0.15
    );
    const allies = activeTeam.map(toMutableCharacter);
    const mutableEnemies = enemies.map(toMutableEnemy);

    const statsMap = new Map<string, BattleStats>();
    for (const a of allies) statsMap.set(a.id, createEmptyStats());
    for (const e of mutableEnemies) statsMap.set(e.id, createEmptyStats());

    const state: MutableBattleState = {
      allies,
      enemies: mutableEnemies,
      log: [],
      stats: statsMap,
      turnNumber: 0,
      startTime: Date.now(),
      isFinished: false,
      isWin: false,
    };

    battleRef.current = state;
    snapshotCounterRef.current = 0;
    setPhase('fighting');
    setSnapshot(takeSnapshot(state));
    setBattleResult(null);

    // Start the tick loop
    if (tickRef.current !== null) clearInterval(tickRef.current);
    tickRef.current = setInterval(() => {
      combatTick();
    }, TICK_INTERVAL_MS / speed);
  }, [activeTeam, speed]);

  // ── COMBAT TICK ── runs in setInterval, mutates ref directly
  const combatTick = useCallback(() => {
    const bs = battleRef.current;
    if (bs === null || bs.isFinished) return;

    function allAlive<T extends { isAlive: boolean }>(arr: T[]): T[] {
      return arr.filter((x): x is T => x.isAlive);
    }

    // 1. Advance turn progress for all living entities
    for (const ally of allAlive(bs.allies)) {
      ally.turnProgress += ally.agility * TURN_PROGRESS_SCALE;
    }
    for (const enemy of allAlive(bs.enemies)) {
      enemy.turnProgress += enemy.agility * TURN_PROGRESS_SCALE;
    }

    // 2. Check if anyone has reached 100 turn progress
    // Process all ready entities in order of highest turnProgress
    const readyEntities: { entity: MutableCharacter | MutableEnemy; isAlly: boolean }[] = [];

    for (const ally of allAlive(bs.allies)) {
      if (ally.turnProgress >= 100) readyEntities.push({ entity: ally, isAlly: true });
    }
    for (const enemy of allAlive(bs.enemies)) {
      if (enemy.turnProgress >= 100) readyEntities.push({ entity: enemy, isAlly: false });
    }

    // Sort by turnProgress descending (fastest acts first)
    readyEntities.sort((a, b) => b.entity.turnProgress - a.entity.turnProgress);

    for (const { entity: attacker, isAlly } of readyEntities) {
      if (!attacker.isAlive) continue;

      // ── ALLY TACTICS CHECK ──
      // If ally has full rage, execute Tactics FIRST before auto-attack
      if (isAlly && 'rage' in attacker) {
        const allyChar = attacker as MutableCharacter;
        if (allyChar.rage >= allyChar.maxRage) {
          const tacticsEntries = executeTactics(allyChar, bs);
          bs.log.push(...tacticsEntries);

          // Check win condition after tactics (AoE may kill all enemies)
          if (allAlive(bs.enemies).length === 0) {
            bs.isFinished = true;
            bs.isWin = true;
            finishBattle(bs);
            return;
          }

          allyChar.turnProgress = 0;
          bs.turnNumber += 1;
          continue; // Skip auto-attack this turn — Tactics replaces it
        }
      }

      const targets = isAlly ? allAlive(bs.enemies) : allAlive(bs.allies);
      if (targets.length === 0) break;

      // Pick random target
      const target = targets[randInt(0, targets.length - 1)];
      if (target === undefined) continue;

      // Calculate damage
      const damage = calcDamage(attacker.atk, target.def);
      target.hp = Math.max(0, target.hp - damage);

      // Update stats
      const attackerStats = getOrCreateStats(bs.stats, attacker.id);
      attackerStats.damageDealt += damage;
      attackerStats.turnsActed += 1;

      const targetStats = getOrCreateStats(bs.stats, target.id);
      targetStats.damageTaken += damage;

      // ── RAGE ACCUMULATION ──
      // Attacker gains rage for attacking
      if (isAlly && 'rage' in attacker) {
        const allyChar = attacker as MutableCharacter;
        allyChar.rage = Math.min(allyChar.maxRage, allyChar.rage + RAGE_ON_ATTACK);
        if (allyChar.rage >= allyChar.maxRage) allyChar.tacticsReady = true;
      }
      // Target gains rage for being hit (allies only)
      if (!isAlly && 'rage' in target) {
        const allyTarget = target as MutableCharacter;
        allyTarget.rage = Math.min(allyTarget.maxRage, allyTarget.rage + RAGE_ON_HIT);
        if (allyTarget.rage >= allyTarget.maxRage) allyTarget.tacticsReady = true;
      }

      // Log entry
      bs.log.push({
        sourceId: attacker.id,
        sourceName: attacker.name,
        targetId: target.id,
        targetName: target.name,
        damage,
        isHeal: false,
        isCritical: false,
        skillName: null,
        timestamp: Date.now(),
      });

      // Check if target is dead
      if (target.hp <= 0) {
        target.isAlive = false;
        attackerStats.killCount += 1;

        // Bonus rage on kill
        if (isAlly && 'rage' in attacker) {
          const allyChar = attacker as MutableCharacter;
          allyChar.rage = Math.min(allyChar.maxRage, allyChar.rage + RAGE_ON_KILL);
          if (allyChar.rage >= allyChar.maxRage) allyChar.tacticsReady = true;
        }
      }

      // Reset turn progress
      attacker.turnProgress = 0;
      bs.turnNumber += 1;
    }

    // 3. Check win/lose condition
    const livingAllies = allAlive(bs.allies);
    const livingEnemies = allAlive(bs.enemies);

    if (livingEnemies.length === 0) {
      bs.isFinished = true;
      bs.isWin = true;
      finishBattle(bs);
      return;
    }

    if (livingAllies.length === 0) {
      bs.isFinished = true;
      bs.isWin = false;
      finishBattle(bs);
      return;
    }

    // 4. Push snapshot to React every N ticks (throttled rendering)
    snapshotCounterRef.current += 1;
    if (snapshotCounterRef.current % 2 === 0) {
      setSnapshot(takeSnapshot(bs));
    }
  }, []);

  // ── FINISH BATTLE ── generate IBattleResult
  const finishBattle = useCallback((bs: MutableBattleState) => {
    if (tickRef.current !== null) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }

    // Roll loot from defeated enemies
    const defeatedEnemies = bs.enemies.filter((e) => !e.isAlive || e.hp <= 0);
    const loot = rollLoot(defeatedEnemies);

    // Build per-character stats
    const charStats: CharacterBattleStats[] = bs.allies.map((a) => {
      const s = bs.stats.get(a.id) ?? createEmptyStats();
      return {
        characterId: a.id,
        characterName: a.name,
        totalDamageDealt: s.damageDealt,
        totalHealingDone: s.healingDone,
        totalDamageTaken: s.damageTaken,
        killCount: s.killCount,
        tacticsUsed: s.tacticsUsed,
        turnsActed: s.turnsActed,
        survived: a.isAlive,
      };
    });

    let totalDmg = 0;
    let totalHeal = 0;
    for (const cs of charStats) {
      totalDmg += cs.totalDamageDealt;
      totalHeal += cs.totalHealingDone;
    }

    const ppEarned = bs.isWin
      ? BASE_PRACTICE_POINTS + Math.floor(loot.exp * 0.8)
      : Math.floor(BASE_PRACTICE_POINTS * 0.3);

    const result: IBattleResult = {
      isWin: bs.isWin,
      goldEarned: bs.isWin ? loot.gold : Math.floor(loot.gold * 0.2),
      materialsEarned: bs.isWin ? loot.materials : [],
      practicePointsEarned: ppEarned,
      itemDrops: bs.isWin ? loot.equipment : [],
      gemDrops: bs.isWin ? loot.gemDrops : [],
      classInvitationDrop: bs.isWin ? loot.classInvitation : null,
      battleLog: bs.log,
      characterStats: charStats,
      totalDamageDealt: totalDmg,
      totalHealingDone: totalHeal,
      enemiesDefeated: defeatedEnemies.length,
      totalTurns: bs.turnNumber,
      durationMs: Date.now() - bs.startTime,
      mapId: bs.enemies[0]?.mapId ?? 'forest-1',
    };

    setBattleResult(result);
    setSnapshot(takeSnapshot(bs));
    setPhase('result');
  }, []);

  // ── CLOSE RESULT ── apply rewards and advance day
  const closeResult = useCallback(() => {
    if (battleResult !== null) {
      applyBattleRewards(battleResult);
    } else {
      advanceDay();
    }
    setBattleResult(null);
    setSnapshot(null);
    battleRef.current = null;
    setPhase('idle');
  }, [battleResult, applyBattleRewards, advanceDay]);

  // Speed change: restart interval with new speed
  useEffect(() => {
    if (phase === 'fighting' && tickRef.current !== null) {
      clearInterval(tickRef.current);
      tickRef.current = setInterval(() => {
        combatTick();
      }, TICK_INTERVAL_MS / speed);
    }
  }, [speed, phase, combatTick]);

  // ── Calculate total team power for display ──
  const teamPower = useMemo(() => {
    return activeTeam.reduce((sum, c) => sum + c.stats.atk + c.stats.def + c.stats.agility, 0);
  }, [activeTeam]);

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col items-center">

        {/* ── IDLE: Start Adventure ── */}
        {phase === 'idle' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 w-full max-w-2xl" style={{ animation: 'fadeIn 0.5s ease-out' }}>
            <div className="text-center">
              <h2 className="text-3xl font-[family-name:var(--font-display)] font-bold text-gold-400 mb-2">⚔️ Adventure</h2>
              <p className="text-dc-400 text-sm">Send your team to battle enemies and collect loot!</p>
            </div>

            {/* Dungeon Selector */}
            <div className="w-full rounded-2xl border border-dc-700/40 p-5 bg-dc-800/40">
              <h3 className="text-xs text-dc-400 uppercase tracking-widest font-semibold mb-3">Select Dungeon</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {availableDungeons.map((d) => (
                  <button key={d.id}
                    onClick={() => setSelectedDungeonId(d.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${selectedDungeonId === d.id
                      ? 'border-gold-500 bg-gold-500/10'
                      : 'border-dc-700/50 bg-dc-800/50 hover:border-dc-600'}`}>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{d.emoji}</span>
                      <div>
                        <p className={`font-bold ${selectedDungeonId === d.id ? 'text-gold-400' : 'text-dc-200'}`}>{d.name}</p>
                        <p className="text-[10px] text-dc-400">Difficulty: {Array(d.difficulty).fill('★').join('')}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Team Preview */}
            <div className="w-full rounded-2xl border border-dc-700/40 p-5"
              style={{ background: 'linear-gradient(145deg, rgba(21,29,40,0.7) 0%, rgba(13,17,23,0.8) 100%)' }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs text-dc-400 uppercase tracking-widest font-semibold">Your Team</h3>
                <span className="text-xs text-gold-400/60">Power: {teamPower}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeTeam.map((char) => (
                  <div key={char.id} className="flex items-center gap-3 p-3 rounded-xl border border-dc-700/30 bg-dc-800/40">
                    <span className="text-2xl">{CLASS_EMOJI[char.characterClass] ?? '⚔️'}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white/90 truncate">{char.name}</p>
                      <p className="text-[10px] text-dc-400">{char.characterClass} Lv.{char.level}</p>
                      <p className="text-[10px] text-dc-500">HP:{char.stats.hp} ATK:{char.stats.atk} DEF:{char.stats.def}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Start Button */}
            <button onClick={startBattle}
              disabled={activeTeam.length === 0}
              className="px-10 py-4 rounded-2xl font-[family-name:var(--font-display)] font-bold text-lg text-dc-950 cursor-pointer active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: 'linear-gradient(135deg, #e0a825 0%, #f0c95a 50%, #d4a843 100%)',
                boxShadow: '0 4px 20px rgba(224,168,37,0.3)',
                animation: 'pulseGlow 2.5s ease-in-out infinite',
              }}>
              🗺️ Start Adventure
            </button>
          </div>
        )}

        {/* ── FIGHTING: Battle Arena ── */}
        {phase === 'fighting' && snapshot !== null && (
          <div className="w-full max-w-3xl" style={{ animation: 'fadeIn 0.3s ease-out' }}>
            
            {/* Controls & Turn Counter */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-dc-400 uppercase tracking-wider">Speed</span>
                {[1, 2, 4].map((s) => (
                  <button key={s} onClick={() => setSpeed(s)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-semibold transition-all cursor-pointer ${speed === s
                      ? 'bg-gold-500 text-dc-950'
                      : 'bg-dc-700/60 text-dc-400 hover:bg-dc-600/60'}`}>
                    {s}×
                  </button>
                ))}
              </div>
              
              <div className="text-center">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-dc-700/50 border border-dc-600/30">
                  <span className="inline-block w-2 h-2 rounded-full bg-health-400" style={{ animation: 'spin 1s linear infinite' }} />
                  <span className="text-xs text-dc-300 font-medium">Turn {snapshot.turnNumber}</span>
                </span>
              </div>
              
              <div className="w-[88px]"></div> {/* Spacer to center the turn counter */}
            </div>

            {/* Enemies Section */}
            <div className="mb-6">
              <h3 className="text-[10px] text-sunset-400/70 uppercase tracking-widest font-semibold mb-3 text-center">⚠ Enemies</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {snapshot.enemies.map((enemy) => (
                  <div key={enemy.id}
                    className={`relative p-4 rounded-xl border transition-all ${enemy.isAlive
                      ? enemy.isBoss
                        ? 'border-rarity-orange/50 bg-dc-800/60'
                        : 'border-sunset-500/30 bg-dc-800/50'
                      : 'border-dc-700/20 bg-dc-800/20 opacity-40'}`}
                    style={!enemy.isAlive ? { animation: 'defeatFade 0.4s ease-out forwards' } : undefined}>
                    {enemy.isBoss && enemy.isAlive && (
                      <span className="absolute top-1.5 right-2 text-[8px] text-rarity-orange font-bold uppercase tracking-wider">BOSS</span>
                    )}
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-3xl">{enemy.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white/90 truncate">{enemy.name}</p>
                        <p className="text-[10px] text-dc-500">ATK:{enemy.atk} DEF:{enemy.def} AGI:{enemy.agility}</p>
                      </div>
                    </div>
                    {/* HP Bar */}
                    <div className="mb-1.5">
                      <div className="flex justify-between text-[9px] text-dc-400 mb-0.5">
                        <span>HP</span>
                        <span>{enemy.hp}/{enemy.maxHp}</span>
                      </div>
                      <div className="h-2 bg-health-bg rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${(enemy.hp / enemy.maxHp) * 100}%`,
                            background: enemy.hp / enemy.maxHp > 0.5
                              ? 'linear-gradient(90deg, #e04040, #f06060)'
                              : enemy.hp / enemy.maxHp > 0.2
                                ? 'linear-gradient(90deg, #e08020, #f0a040)'
                                : 'linear-gradient(90deg, #e02020, #ff4040)',
                          }} />
                      </div>
                    </div>
                    {/* Turn Bar */}
                    {enemy.isAlive && (
                      <div>
                        <div className="flex justify-between text-[9px] text-dc-500 mb-0.5">
                          <span>Turn</span>
                          <span>{Math.min(100, Math.round(enemy.turnProgress))}%</span>
                        </div>
                        <div className="h-1.5 bg-turn-bg rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-100"
                            style={{
                              width: `${Math.min(100, enemy.turnProgress)}%`,
                              background: enemy.turnProgress >= 80
                                ? 'linear-gradient(90deg, #f0c95a, #e0a825)'
                                : 'linear-gradient(90deg, #40c080, #60e0a0)',
                            }} />
                        </div>
                      </div>
                    )}
                    {!enemy.isAlive && (
                      <p className="text-center text-xs text-sunset-400 font-semibold mt-1">💀 Defeated</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* VS Divider */}
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 h-px bg-dc-700/30" />
              <span className="text-dc-500 text-xs font-bold tracking-widest">VS</span>
              <div className="flex-1 h-px bg-dc-700/30" />
            </div>

            {/* Allies Section */}
            <div className="mb-6">
              <h3 className="text-[10px] text-leaf-400/70 uppercase tracking-widest font-semibold mb-3 text-center">🛡 Your Team</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {snapshot.allies.map((ally) => {
                  const ragePercent = ally.maxRage > 0 ? (ally.rage / ally.maxRage) * 100 : 0;
                  const tacticsInfo = TACTICS_BY_CLASS[ally.characterClass as keyof typeof TACTICS_BY_CLASS];
                  return (
                    <div key={ally.id}
                      className={`relative p-4 rounded-xl border transition-all ${ally.isAlive
                        ? ally.tacticsReady
                          ? 'border-gold-500/50 bg-dc-800/50'
                          : 'border-leaf-500/30 bg-dc-800/50'
                        : 'border-dc-700/20 bg-dc-800/20 opacity-40'}`}
                      style={{
                        ...(!ally.isAlive ? { animation: 'defeatFade 0.4s ease-out forwards' } : {}),
                        ...(ally.tacticsReady ? { animation: 'pulseGlow 1.5s ease-in-out infinite' } : {}),
                      }}>
                      {/* Tactics Ready Badge */}
                      {ally.tacticsReady && tacticsInfo !== undefined && (
                        <span className="absolute top-1.5 right-2 text-[8px] text-gold-400 font-bold uppercase tracking-wider"
                          style={{ animation: 'pulseGlow 1s ease-in-out infinite' }}>
                          ⚡ {tacticsInfo.name}
                        </span>
                      )}
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{CLASS_EMOJI[ally.characterClass] ?? '⚔️'}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white/90 truncate">{ally.name}</p>
                          <p className="text-[10px] text-dc-500">{ally.characterClass} • ATK:{ally.atk} DEF:{ally.def}</p>
                        </div>
                      </div>
                      {/* HP Bar */}
                      <div className="mb-1.5">
                        <div className="flex justify-between text-[9px] text-dc-400 mb-0.5">
                          <span>HP</span>
                          <span>{ally.hp}/{ally.maxHp}</span>
                        </div>
                        <div className="h-2 bg-health-bg rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-200"
                            style={{
                              width: `${(ally.hp / ally.maxHp) * 100}%`,
                              background: ally.hp / ally.maxHp > 0.5
                                ? 'linear-gradient(90deg, #2d9b63, #44c77e)'
                                : ally.hp / ally.maxHp > 0.2
                                  ? 'linear-gradient(90deg, #e0a825, #f0c95a)'
                                  : 'linear-gradient(90deg, #e04040, #f06060)',
                            }} />
                        </div>
                      </div>
                      {/* Rage Bar (NEW) */}
                      {ally.isAlive && (
                        <div className="mb-1.5">
                          <div className="flex justify-between text-[9px] text-dc-500 mb-0.5">
                            <span>🔥 Rage</span>
                            <span>{Math.round(ally.rage)}/{ally.maxRage}</span>
                          </div>
                          <div className="h-1.5 bg-dc-800 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-200"
                              style={{
                                width: `${ragePercent}%`,
                                background: ragePercent >= 100
                                  ? 'linear-gradient(90deg, #f0a830, #f0c95a)'
                                  : ragePercent >= 60
                                    ? 'linear-gradient(90deg, #e04040, #f06060)'
                                    : 'linear-gradient(90deg, #c04040, #d05050)',
                              }} />
                          </div>
                        </div>
                      )}
                      {/* Turn Bar */}
                      {ally.isAlive && (
                        <div>
                          <div className="flex justify-between text-[9px] text-dc-500 mb-0.5">
                            <span>Turn</span>
                            <span>{Math.min(100, Math.round(ally.turnProgress))}%</span>
                          </div>
                          <div className="h-1.5 bg-turn-bg rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-100"
                              style={{
                                width: `${Math.min(100, ally.turnProgress)}%`,
                                background: ally.turnProgress >= 80
                                  ? 'linear-gradient(90deg, #f0c95a, #e0a825)'
                                  : 'linear-gradient(90deg, #44b0e0, #2d87b8)',
                              }} />
                          </div>
                        </div>
                      )}
                      {!ally.isAlive && (
                        <p className="text-center text-xs text-sunset-400 font-semibold mt-1">💀 Fallen</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Battle Log */}
            <div className="rounded-xl border border-dc-700/30 p-4 bg-dc-800/30 max-h-44 overflow-y-auto">
              <h3 className="text-[10px] text-dc-400 uppercase tracking-widest font-semibold mb-2">📜 Battle Log</h3>
              <div className="space-y-1">
                {snapshot.logTail.map((entry, i) => (
                  <div key={i} className="text-xs text-dc-400 flex items-center gap-1.5"
                    style={{ animation: 'logEntry 0.2s ease-out' }}>
                    <span className={entry.isHeal ? 'text-leaf-400' : entry.skillName !== null ? 'text-gold-400' : 'text-sunset-400'}>
                      {entry.isHeal ? '💚' : entry.skillName !== null ? '⚡' : '⚔️'}
                    </span>
                    <span className="text-dc-300 font-medium">{entry.sourceName}</span>
                    {entry.skillName !== null && (
                      <span className="text-gold-400/70 text-[10px]">[{entry.skillName}]</span>
                    )}
                    <span className="text-dc-500">→</span>
                    <span className="text-dc-300">{entry.targetName}</span>
                    <span className={`font-bold ${entry.isHeal ? 'text-leaf-400' : 'text-sunset-400'}`}>
                      {entry.isHeal ? '+' : '-'}{entry.damage}
                    </span>
                  </div>
                ))}
                {snapshot.logTail.length === 0 && (
                  <p className="text-dc-500 text-xs italic">Battle starting...</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── RESULT: Battle Result Screen ── */}
        {phase === 'result' && battleResult !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ animation: 'fadeIn 0.3s ease-out' }}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <div className="relative z-10 w-full max-w-lg rounded-3xl border p-6 md:p-8"
              style={{
                animation: 'modalEnter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
                borderColor: battleResult.isWin ? 'rgba(68,199,126,0.3)' : 'rgba(217,74,106,0.3)',
                background: battleResult.isWin
                  ? 'linear-gradient(145deg, rgba(16,40,32,0.97) 0%, rgba(13,17,23,0.98) 50%, rgba(16,40,32,0.97) 100%)'
                  : 'linear-gradient(145deg, rgba(40,16,20,0.97) 0%, rgba(13,17,23,0.98) 50%, rgba(40,16,20,0.97) 100%)',
                boxShadow: battleResult.isWin
                  ? '0 25px 60px rgba(0,0,0,0.5), 0 0 60px rgba(68,199,126,0.06)'
                  : '0 25px 60px rgba(0,0,0,0.5), 0 0 60px rgba(217,74,106,0.06)',
              }}>

              {/* Header */}
              <div className="text-center mb-6">
                <span className="text-5xl block mb-3" style={{ animation: battleResult.isWin ? 'victoryBounce 0.6s cubic-bezier(0.34,1.56,0.64,1)' : 'none' }}>
                  {battleResult.isWin ? '🏆' : '💀'}
                </span>
                <h2 className={`text-2xl md:text-3xl font-[family-name:var(--font-display)] font-bold ${battleResult.isWin ? 'text-leaf-400' : 'text-sunset-400'}`}>
                  {battleResult.isWin ? 'Victory!' : 'Defeat'}
                </h2>
                <p className="text-dc-400 text-sm mt-1">
                  {battleResult.totalTurns} turns • {Math.round(battleResult.durationMs / 1000)}s • {battleResult.enemiesDefeated} enemies defeated
                </p>
              </div>

              {/* Rewards */}
              <div className="space-y-3 mb-6">
                {/* Gold & PP */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border border-gold-600/30 bg-dc-800/40 text-center">
                    <p className="text-[9px] text-dc-400 uppercase tracking-widest mb-1">Gold</p>
                    <p className="text-xl font-bold text-gold-400 font-[family-name:var(--font-display)]">🪙 +{battleResult.goldEarned}</p>
                  </div>
                  <div className="p-3 rounded-xl border border-sky-500/30 bg-dc-800/40 text-center">
                    <p className="text-[9px] text-dc-400 uppercase tracking-widest mb-1">Practice Points</p>
                    <p className="text-xl font-bold text-sky-400 font-[family-name:var(--font-display)]">📚 +{battleResult.practicePointsEarned}</p>
                  </div>
                </div>

                {/* Materials */}
                {battleResult.materialsEarned.length > 0 && (
                  <div className="p-3 rounded-xl border border-dc-700/30 bg-dc-800/30">
                    <p className="text-[9px] text-dc-400 uppercase tracking-widest mb-2">Materials</p>
                    <div className="flex flex-wrap gap-2">
                      {battleResult.materialsEarned.map((m, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-dc-700/40 border border-dc-600/30 text-xs text-dc-300 font-medium">
                          {MATERIAL_DISPLAY_NAMES[m.type]} ×{m.amount}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Equipment Drops */}
                {battleResult.itemDrops.length > 0 && (
                  <div className="p-3 rounded-xl border border-mist-500/30 bg-dc-800/30">
                    <p className="text-[9px] text-rarity-purple uppercase tracking-widest mb-2">Equipment Drops!</p>
                    <div className="space-y-1.5">
                      {battleResult.itemDrops.map((item) => (
                        <div key={item.id} className="flex items-center gap-2 text-xs">
                          <span style={{ color: `var(--color-rarity-${item.rarity.toLowerCase()})` }} className="font-semibold">
                            [{item.rarity}]
                          </span>
                          <span className="text-dc-300">{item.name}</span>
                          <span className="text-dc-500">Lv.{item.level}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gem Drops */}
                {battleResult.gemDrops.length > 0 && (
                  <div className="p-3 rounded-xl border border-sky-400/30 bg-dc-800/30">
                    <p className="text-[9px] text-sky-400 uppercase tracking-widest mb-2">Gem Drops!</p>
                    <div className="space-y-1.5">
                      {battleResult.gemDrops.map((gem) => (
                        <div key={gem.id} className="flex items-center gap-2 text-xs">
                          <span className="text-sky-300 font-semibold">[{gem.type}]</span>
                          <span className="text-dc-300">{gem.name}</span>
                          <span className="text-dc-500">Lv.{gem.level}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Class Invitation */}
                {battleResult.classInvitationDrop !== null && (
                  <div className="p-3 rounded-xl border border-rarity-orange/40 bg-dc-800/30 text-center"
                    style={{ animation: 'pulseGlow 2s ease-in-out infinite' }}>
                    <p className="text-rarity-orange font-bold text-sm">🎫 Class Invitation Dropped!</p>
                    <p className="text-gold-400 text-lg font-[family-name:var(--font-display)] font-bold mt-1">{battleResult.classInvitationDrop}</p>
                  </div>
                )}
              </div>

              {/* Per-character Stats */}
              <div className="mb-6">
                <p className="text-[9px] text-dc-400 uppercase tracking-widest mb-2">Team Performance</p>
                <div className="space-y-1.5">
                  {battleResult.characterStats.map((cs) => (
                    <div key={cs.characterId} className="flex items-center justify-between text-xs p-2 rounded-lg bg-dc-800/30 border border-dc-700/20">
                      <div className="flex items-center gap-2">
                        <span className={cs.survived ? 'text-leaf-400' : 'text-sunset-400'}>{cs.survived ? '✓' : '✗'}</span>
                        <span className="text-dc-300 font-medium">{cs.characterName}</span>
                      </div>
                      <div className="flex items-center gap-3 text-dc-500">
                        <span title="Damage Dealt">⚔ {cs.totalDamageDealt}</span>
                        {cs.totalHealingDone > 0 && <span title="Healing Done">💚 {cs.totalHealingDone}</span>}
                        <span title="Damage Taken">🩸 {cs.totalDamageTaken}</span>
                        <span title="Kills">💀 {cs.killCount}</span>
                        {cs.tacticsUsed > 0 && <span title="Tactics Used">⚡ {cs.tacticsUsed}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Close Button */}
              <button onClick={closeResult}
                className="w-full py-3.5 rounded-2xl font-[family-name:var(--font-display)] font-bold text-base text-white cursor-pointer hover:scale-[1.02] active:scale-95 transition-all"
                style={{
                  background: battleResult.isWin
                    ? 'linear-gradient(135deg, #2d9b63 0%, #44c77e 100%)'
                    : 'linear-gradient(135deg, #d94a6a 0%, #e87090 100%)',
                  boxShadow: battleResult.isWin
                    ? '0 4px 20px rgba(45,155,99,0.25)'
                    : '0 4px 20px rgba(217,74,106,0.25)',
                }}>
                {battleResult.isWin ? '✓ Collect Rewards' : '↩ Return to Town'}
              </button>
            </div>
          </div>
        )}
    </div>
  );
}

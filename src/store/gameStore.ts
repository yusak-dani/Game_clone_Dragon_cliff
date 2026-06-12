// ─────────────────────────────────────────────────────────────
// GAME STORE — Dragon Cliff Web Clone
// Zustand-powered global state management with strict types.
//
// This store manages ALL persistent game data:
// - Economy (gold, materials)
// - Progression (day counter, unlocked classes)
// - Inventory (equipment, gems)
// - Characters (roster, active team)
// - Battle state
//
// All mutators are IMMUTABLE — they create new state objects.
// Equipment slot handling is strictly null-checked throughout.
// ─────────────────────────────────────────────────────────────

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { CharacterClass, ICharacter, CharacterStats } from '../types/character.ts';
import type { IEquipment, EquipmentType, EquipmentRarity } from '../types/equipment.ts';
import type { IGem, GemSetGroup } from '../types/gem.ts';
import { GEM_SET_DEFINITIONS } from '../types/gem.ts';
import type { MaterialType } from '../types/enemy.ts';
import type { IBattleResult, BattlePhase } from '../types/battle.ts';
import {
  ACTIVE_TEAM_MAX_SIZE,
  MAX_CHARACTER_LEVEL,
  STAT_GROWTH_BY_CLASS,
  practicePointsForLevel,
} from '../types/character.ts';
import {
  COMBINE_ITEM_COUNT,
  COMBINE_HIGH_LEVEL_GOLD_COST,
  COMBINE_COST_LEVEL_THRESHOLD,
  getNextRarity,
} from '../types/equipment.ts';

import { createCharacter } from '../utils/characterFactory.ts';
import { createEquipment } from '../utils/equipmentFactory.ts';
import { resetIdCounters } from '../utils/idGenerator.ts';

// ─────────────────────────────────────────────────────────────
// STATE SHAPE
// ─────────────────────────────────────────────────────────────

export const MAX_INVENTORY_SIZE = 50;

/**
 * The global materials inventory as a hashmap.
 * Missing keys = 0 quantity.
 */
export type MaterialsMap = Partial<Record<MaterialType, number>>;

export interface GameState {
  // ── Economy ──
  readonly gold: number;
  readonly materials: MaterialsMap;

  // ── Progression ──
  readonly dayCounter: number;
  readonly unlockedClasses: readonly CharacterClass[];

  // ── Inventory ──
  readonly inventory: readonly IEquipment[];
  readonly gemsInventory: readonly IGem[];

  // ── Characters ──
  readonly characterRoster: readonly ICharacter[];
  readonly activeTeam: readonly ICharacter[];

  // ── Battle ──
  readonly battlePhase: BattlePhase;
  readonly lastBattleResult: IBattleResult | null;
}

// ─────────────────────────────────────────────────────────────
// ACTIONS (MUTATORS)
// ─────────────────────────────────────────────────────────────

export interface GameActions {
  // ── Economy ──
  addGold: (amount: number) => void;
  spendGold: (amount: number) => boolean;
  addMaterial: (type: MaterialType, amount: number) => void;
  spendMaterial: (type: MaterialType, amount: number) => boolean;

  // ── Progression ──
  advanceDay: () => void;
  unlockClass: (characterClass: CharacterClass) => void;

  // ── Inventory ──
  addEquipment: (equipment: IEquipment) => void;
  removeEquipment: (equipmentId: string) => void;
  addGem: (gem: IGem) => void;
  removeGem: (gemId: string) => void;

  // ── Characters ──
  recruitCharacter: (name: string, characterClass: CharacterClass) => ICharacter | null;
  addCharacterToTeam: (characterId: string) => boolean;
  removeCharacterFromTeam: (characterId: string) => void;

  /**
   * Equip an item to a character slot. Handles:
   * 1. Unequipping previous item from that slot (if any)
   * 2. Unequipping this item from another character (if any)
   * 3. Marking the item as equipped
   * 4. Recalculating the character's computed stats
   */
  equipItem: (characterId: string, equipmentId: string) => boolean;

  /**
   * Unequip an item from a character slot.
   * Sets the slot back to null and recalculates stats.
   */
  unequipItem: (characterId: string, slot: keyof ICharacter['equipment']) => boolean;

  /**
   * Level up a character using their accumulated Practice Points.
   * Returns false if insufficient PP or at max level.
   */
  levelUpCharacter: (characterId: string) => boolean;

  /**
   * Add Practice Points to a character (e.g. from battle rewards).
   */
  addPracticePoints: (characterId: string, amount: number) => void;

  // ── Crafting ──
  craftEquipment: (type: EquipmentType) => IEquipment | null;

  // ── Furnace ──
  combineEquipment: (equipmentIds: [string, string, string]) => IEquipment | null;
  decomposeEquipment: (equipmentId: string) => boolean;

  // ── Gems ──
  socketGem: (equipmentId: string, gemId: string) => boolean;
  unsocketGem: (equipmentId: string, gemId: string) => boolean;

  // ── Advanced Furnace ──
  reforgeEquipment: (equipmentId: string) => boolean;
  enchantEquipment: (equipmentId: string) => boolean;

  // ── Inventory Guard ──
  autoDecompose: () => void;

  // ── Characters (extended) ──
  dismissCharacter: (characterId: string) => boolean;

  // ── Battle ──
  setBattlePhase: (phase: BattlePhase) => void;
  setBattleResult: (result: IBattleResult) => void;
  applyBattleRewards: (result: IBattleResult) => void;

  // ── Meta ──
  resetGame: () => void;
}

// ─────────────────────────────────────────────────────────────
// INITIAL STATE
// ─────────────────────────────────────────────────────────────

const STARTER_CLASSES: readonly CharacterClass[] = ['Balanced', 'Tank', 'Healer'];

function createInitialState(): GameState {
  // Create 3 starter characters
  resetIdCounters();
  const starter1 = createCharacter('Ren', 'Balanced');
  const starter2 = createCharacter('Gareth', 'Tank');
  const starter3 = createCharacter('Lyra', 'Healer');

  return {
    gold: 100,
    materials: {},
    dayCounter: 1,
    unlockedClasses: [...STARTER_CLASSES],
    inventory: [],
    gemsInventory: [],
    characterRoster: [starter1, starter2, starter3],
    activeTeam: [starter1, starter2, starter3],
    battlePhase: 'idle',
    lastBattleResult: null,
  };
}

// ─────────────────────────────────────────────────────────────
// HELPER: RECALCULATE CHARACTER STATS FROM EQUIPMENT
// ─────────────────────────────────────────────────────────────

/**
 * Recomputes a character's total stats from base stats + all equipped items.
 * Handles null equipment slots safely.
 */
function recalcStats(character: ICharacter): CharacterStats {
  const base = character.baseStats;
  let hp = base.maxHp;
  let atk = base.atk;
  let def = base.def;
  let agility = base.agility;

  // Sum equipment stats — each slot is explicitly nullable
  const slots: readonly (IEquipment | null)[] = [
    character.equipment.weapon,
    character.equipment.armor,
    character.equipment.accessory,
  ];

  // Collect gem set groups
  const gemSetCounts = new Map<GemSetGroup, number>();

  for (const item of slots) {
    if (item !== null) {
      hp += item.stats.hp;
      atk += item.stats.atk;
      def += item.stats.def;
      agility += item.stats.agility;

      // Also sum gem stat bonuses from socketed gems
      for (const gem of item.gemSlots) {
        hp += gem.statBonus.hp;
        atk += gem.statBonus.atk;
        def += gem.statBonus.def;
        agility += gem.statBonus.agility;
        
        if (gem.setGroup !== 'None') {
          gemSetCounts.set(gem.setGroup, (gemSetCounts.get(gem.setGroup) ?? 0) + 1);
        }
      }
    }
  }

  // Apply set bonuses
  for (const [group, count] of gemSetCounts.entries()) {
    const defs = GEM_SET_DEFINITIONS[group as keyof typeof GEM_SET_DEFINITIONS];
    if (defs === undefined) continue;

    for (const tier of defs.tiers) {
      if (count >= tier.requiredCount) {
        hp += tier.bonus.hp;
        atk += tier.bonus.atk;
        def += tier.bonus.def;
        agility += tier.bonus.agility;
      }
    }
  }

  return { hp, maxHp: hp, atk, def, agility };
}

/**
 * Map the equipment type to the corresponding character slot key.
 */
function equipTypeToSlot(type: EquipmentType): keyof ICharacter['equipment'] {
  switch (type) {
    case 'Weapon': return 'weapon';
    case 'Armor': return 'armor';
    case 'Accessory': return 'accessory';
  }
}

// ─────────────────────────────────────────────────────────────
// STORE CREATION
// ─────────────────────────────────────────────────────────────

export const useGameStore = create<GameState & GameActions>()(
  persist(
    (set, get) => ({
      ...createInitialState(),

      // ────────── ECONOMY ──────────

      addGold: (amount) => {
        set((s) => ({ gold: s.gold + amount }));
      },

      spendGold: (amount) => {
        const state = get();
        if (state.gold < amount) return false;
        set({ gold: state.gold - amount });
        return true;
      },

      addMaterial: (type, amount) => {
        set((s) => ({
          materials: {
            ...s.materials,
            [type]: (s.materials[type] ?? 0) + amount,
          },
        }));
      },

      spendMaterial: (type, amount) => {
        const state = get();
        const current = state.materials[type] ?? 0;
        if (current < amount) return false;
        set({
          materials: {
            ...state.materials,
            [type]: current - amount,
          },
        });
        return true;
      },

      // ────────── PROGRESSION ──────────

      advanceDay: () => {
        set((s) => ({ dayCounter: s.dayCounter + 1 }));
      },

      unlockClass: (characterClass) => {
        set((s) => {
          if (s.unlockedClasses.includes(characterClass)) return s;
          return { unlockedClasses: [...s.unlockedClasses, characterClass] };
        });
      },

      // ────────── INVENTORY ──────────

      addEquipment: (equipment) => {
        set((s) => ({ inventory: [...s.inventory, equipment] }));
      },

      removeEquipment: (equipmentId) => {
        set((s) => ({
          inventory: s.inventory.filter((e) => e.id !== equipmentId),
        }));
      },

      addGem: (gem) => {
        set((s) => ({ gemsInventory: [...s.gemsInventory, gem] }));
      },

      removeGem: (gemId) => {
        set((s) => ({
          gemsInventory: s.gemsInventory.filter((g) => g.id !== gemId),
        }));
      },

      // ────────── CHARACTERS ──────────

      recruitCharacter: (name, characterClass) => {
        const state = get();
        if (!state.unlockedClasses.includes(characterClass)) return null;

        const newChar = createCharacter(name, characterClass);

        set((s) => ({
          characterRoster: [...s.characterRoster, newChar],
        }));

        return newChar;
      },

      addCharacterToTeam: (characterId) => {
        const state = get();
        if (state.activeTeam.length >= ACTIVE_TEAM_MAX_SIZE) return false;
        if (state.activeTeam.some((c) => c.id === characterId)) return false;

        const character = state.characterRoster.find((c) => c.id === characterId);
        if (character === undefined) return false;

        set((s) => ({
          activeTeam: [...s.activeTeam, character],
        }));
        return true;
      },

      removeCharacterFromTeam: (characterId) => {
        set((s) => ({
          activeTeam: s.activeTeam.filter((c) => c.id !== characterId),
        }));
      },

      // ────────── EQUIP / UNEQUIP ──────────

      equipItem: (characterId, equipmentId) => {
        const state = get();

        // Find the item
        const item = state.inventory.find((e) => e.id === equipmentId);
        if (item === undefined) return false;

        // Find the character
        const charIdx = state.characterRoster.findIndex((c) => c.id === characterId);
        if (charIdx < 0) return false;
        const character = state.characterRoster[charIdx];
        if (character === undefined) return false;

        const slot = equipTypeToSlot(item.type);

        // Build updated roster
        let updatedRoster = [...state.characterRoster];
        let updatedInventory = [...state.inventory];

        // 1. If this item is currently equipped on another character, unequip it
        if (item.isEquipped && item.equippedBy !== null && item.equippedBy !== characterId) {
          const prevOwnerIdx = updatedRoster.findIndex((c) => c.id === item.equippedBy);
          if (prevOwnerIdx >= 0) {
            const prevOwner = updatedRoster[prevOwnerIdx];
            if (prevOwner !== undefined) {
              const prevSlot = equipTypeToSlot(item.type);
              const prevOwnerUpdated: ICharacter = {
                ...prevOwner,
                equipment: { ...prevOwner.equipment, [prevSlot]: null },
              };
              const recalced = recalcStats(prevOwnerUpdated);
              updatedRoster[prevOwnerIdx] = { ...prevOwnerUpdated, stats: recalced };
            }
          }
        }

        // 2. If the target slot already has an item, unequip it
        const currentItem = character.equipment[slot];
        if (currentItem !== null) {
          updatedInventory = updatedInventory.map((e) =>
            e.id === currentItem.id ? { ...e, isEquipped: false, equippedBy: null } : e
          );
        }

        // 3. Mark the new item as equipped
        const equippedItem: IEquipment = { ...item, isEquipped: true, equippedBy: characterId };
        updatedInventory = updatedInventory.map((e) =>
          e.id === equipmentId ? equippedItem : e
        );

        // 4. Update the character's equipment slot and recalculate stats
        const updatedCharacter: ICharacter = {
          ...character,
          equipment: { ...character.equipment, [slot]: equippedItem },
        };
        const newStats = recalcStats(updatedCharacter);
        const finalCharacter: ICharacter = { ...updatedCharacter, stats: newStats };

        updatedRoster[charIdx] = finalCharacter;

        // 5. Also update activeTeam if this character is in it
        const updatedTeam = state.activeTeam.map((c) =>
          c.id === characterId ? finalCharacter : c
        );

        set({
          characterRoster: updatedRoster,
          inventory: updatedInventory,
          activeTeam: updatedTeam,
        });

        return true;
      },

      unequipItem: (characterId, slot) => {
        const state = get();

        const charIdx = state.characterRoster.findIndex((c) => c.id === characterId);
        if (charIdx < 0) return false;
        const character = state.characterRoster[charIdx];
        if (character === undefined) return false;

        const currentItem = character.equipment[slot];
        if (currentItem === null) return false; // Nothing to unequip

        // Update inventory: mark item as unequipped
        const updatedInventory = state.inventory.map((e) =>
          e.id === currentItem.id ? { ...e, isEquipped: false, equippedBy: null } : e
        );

        // Update character: set slot to null and recalculate stats
        const updatedCharacter: ICharacter = {
          ...character,
          equipment: { ...character.equipment, [slot]: null },
        };
        const newStats = recalcStats(updatedCharacter);
        const finalCharacter: ICharacter = { ...updatedCharacter, stats: newStats };

        const updatedRoster = [...state.characterRoster];
        updatedRoster[charIdx] = finalCharacter;

        const updatedTeam = state.activeTeam.map((c) =>
          c.id === characterId ? finalCharacter : c
        );

        set({
          characterRoster: updatedRoster,
          inventory: updatedInventory,
          activeTeam: updatedTeam,
        });

        return true;
      },

      // ────────── LEVELING ──────────

      levelUpCharacter: (characterId) => {
        const state = get();
        const charIdx = state.characterRoster.findIndex((c) => c.id === characterId);
        if (charIdx < 0) return false;
        const character = state.characterRoster[charIdx];
        if (character === undefined) return false;

        if (character.level >= MAX_CHARACTER_LEVEL) return false;
        if (character.practicePoints < character.practicePointsToNextLevel) return false;

        // Deduct PP and apply stat growth
        const growth = STAT_GROWTH_BY_CLASS[character.characterClass];
        const newLevel = character.level + 1;
        const newBaseStats: CharacterStats = {
          hp: character.baseStats.maxHp + growth.maxHp,   // heal to new max on level-up
          maxHp: character.baseStats.maxHp + growth.maxHp,
          atk: character.baseStats.atk + growth.atk,
          def: character.baseStats.def + growth.def,
          agility: character.baseStats.agility + growth.agility,
        };

        const leveledChar: ICharacter = {
          ...character,
          level: newLevel,
          practicePoints: character.practicePoints - character.practicePointsToNextLevel,
          practicePointsToNextLevel: practicePointsForLevel(newLevel),
          baseStats: newBaseStats,
          talentPoints: character.talentPoints + 1,
        };

        // Recalculate stats (base + equipment)
        const finalStats = recalcStats(leveledChar);
        const finalCharacter: ICharacter = { ...leveledChar, stats: finalStats };

        const updatedRoster = [...state.characterRoster];
        updatedRoster[charIdx] = finalCharacter;

        const updatedTeam = state.activeTeam.map((c) =>
          c.id === characterId ? finalCharacter : c
        );

        set({ characterRoster: updatedRoster, activeTeam: updatedTeam });
        return true;
      },

      addPracticePoints: (characterId, amount) => {
        set((s) => ({
          characterRoster: s.characterRoster.map((c) =>
            c.id === characterId
              ? { ...c, practicePoints: c.practicePoints + amount }
              : c
          ),
          activeTeam: s.activeTeam.map((c) =>
            c.id === characterId
              ? { ...c, practicePoints: c.practicePoints + amount }
              : c
          ),
        }));
      },

      // ────────── BATTLE ──────────

      setBattlePhase: (phase) => {
        set({ battlePhase: phase });
      },

      setBattleResult: (result) => {
        set({
          lastBattleResult: result,
          battlePhase: result.isWin ? 'victory' : 'defeat',
        });
      },

      applyBattleRewards: (result) => {
        const state = get();

        // Apply gold
        let newGold = state.gold + result.goldEarned;

        // Apply materials
        const newMaterials = { ...state.materials };
        for (const mat of result.materialsEarned) {
          newMaterials[mat.type] = (newMaterials[mat.type] ?? 0) + mat.amount;
        }

        // Apply equipment drops to inventory (respect capacity)
        const newInventory = [...state.inventory];
        for (const drop of result.itemDrops) {
          if (newInventory.length < MAX_INVENTORY_SIZE) {
            newInventory.push(drop);
          }
        }

        // Apply gem drops
        const newGemsInventory = [...state.gemsInventory, ...result.gemDrops];

        // Distribute practice points evenly to active team
        const ppPerChar = state.activeTeam.length > 0
          ? Math.floor(result.practicePointsEarned / state.activeTeam.length)
          : 0;

        const updatedRoster = state.characterRoster.map((c) => {
          if (state.activeTeam.some((t) => t.id === c.id)) {
            return { ...c, practicePoints: c.practicePoints + ppPerChar };
          }
          return c;
        });

        const updatedTeam = state.activeTeam.map((c) => ({
          ...c,
          practicePoints: c.practicePoints + ppPerChar,
        }));

        // Unlock class if boss dropped an invitation
        let newUnlockedClasses = state.unlockedClasses;
        if (result.classInvitationDrop !== null) {
          if (!state.unlockedClasses.includes(result.classInvitationDrop)) {
            newUnlockedClasses = [...state.unlockedClasses, result.classInvitationDrop];
          }
        }

        // Advance day after adventure
        const newDay = state.dayCounter + 1;

        set({
          gold: newGold,
          materials: newMaterials,
          inventory: newInventory,
          gemsInventory: newGemsInventory,
          characterRoster: updatedRoster,
          activeTeam: updatedTeam,
          unlockedClasses: newUnlockedClasses,
          dayCounter: newDay,
          battlePhase: 'idle',
        });
      },

      // ────────── CRAFTING ──────────

      craftEquipment: (type) => {
        const state = get();
        if (state.inventory.length >= MAX_INVENTORY_SIZE) return null;

        // Cost: 10 gold + 3 IronOre (weapon), 3 Leather (armor), 3 MagicDust (accessory)
        const materialCost: MaterialType = type === 'Weapon' ? 'IronOre'
          : type === 'Armor' ? 'Leather'
          : 'MagicDust';
        const goldCost = 10;
        const matAmount = 3;

        if (state.gold < goldCost) return null;
        const currentMat = state.materials[materialCost] ?? 0;
        if (currentMat < matAmount) return null;

        // Roll rarity (weighted toward lower tiers)
        const roll = Math.random();
        const rarity: EquipmentRarity = roll < 0.45 ? 'White'
          : roll < 0.75 ? 'Green'
          : roll < 0.90 ? 'Blue'
          : roll < 0.98 ? 'Purple'
          : 'Orange';

        const level = Math.max(1, Math.floor(state.dayCounter / 5) + 1);
        const newItem = createEquipment(type, rarity, level);

        set({
          gold: state.gold - goldCost,
          materials: { ...state.materials, [materialCost]: currentMat - matAmount },
          inventory: [...state.inventory, newItem],
        });

        return newItem;
      },

      // ────────── FURNACE ──────────

      combineEquipment: (equipmentIds) => {
        const state = get();
        if (equipmentIds.length !== COMBINE_ITEM_COUNT) return null;

        // Find all 3 items
        const items: IEquipment[] = [];
        for (const id of equipmentIds) {
          const item = state.inventory.find((e) => e.id === id);
          if (item === undefined) return null;
          if (item.isEquipped) return null; // Can't combine equipped items
          items.push(item);
        }

        // Validate all same rarity
        const rarity = items[0]?.rarity;
        if (rarity === undefined) return null;
        if (!items.every((it) => it.rarity === rarity)) return null;

        // Get next rarity
        const nextRarity = getNextRarity(rarity);
        if (nextRarity === null) return null; // Already max (Orange)

        // Check gold cost for high-level items
        const maxLevel = Math.max(...items.map((it) => it.level));
        if (maxLevel >= COMBINE_COST_LEVEL_THRESHOLD) {
          if (state.gold < COMBINE_HIGH_LEVEL_GOLD_COST) return null;
        }

        // Create new item (type from first item, higher rarity)
        const baseType = items[0]?.type ?? 'Weapon';
        const newLevel = Math.max(...items.map((it) => it.level));
        const newItem = createEquipment(baseType, nextRarity, newLevel);

        // Remove old items, add new, deduct gold if needed
        const idSet = new Set(equipmentIds);
        const newInventory = state.inventory.filter((e) => !idSet.has(e.id));
        newInventory.push(newItem);

        const goldCost = maxLevel >= COMBINE_COST_LEVEL_THRESHOLD ? COMBINE_HIGH_LEVEL_GOLD_COST : 0;

        set({
          inventory: newInventory,
          gold: state.gold - goldCost,
        });

        return newItem;
      },

      decomposeEquipment: (equipmentId) => {
        const state = get();
        const item = state.inventory.find((e) => e.id === equipmentId);
        if (item === undefined) return false;
        if (item.isEquipped) return false; // Can't decompose equipped items

        // Yield materials based on rarity
        const yieldMap: Record<EquipmentRarity, { type: MaterialType; amount: number }[]> = {
          White:  [{ type: 'IronOre', amount: 1 }],
          Green:  [{ type: 'IronOre', amount: 2 }, { type: 'MagicDust', amount: 1 }],
          Blue:   [{ type: 'IronOre', amount: 3 }, { type: 'MagicDust', amount: 2 }, { type: 'BookPage', amount: 1 }],
          Purple: [{ type: 'IronOre', amount: 4 }, { type: 'MagicDust', amount: 3 }, { type: 'DemonFragment', amount: 1 }],
          Orange: [{ type: 'IronOre', amount: 6 }, { type: 'MagicDust', amount: 4 }, { type: 'DemonFragment', amount: 2 }, { type: 'DragonScale', amount: 1 }],
        };

        const yields = yieldMap[item.rarity];
        const newMaterials = { ...state.materials };
        for (const y of yields) {
          newMaterials[y.type] = (newMaterials[y.type] ?? 0) + y.amount;
        }

        // Also yield some gold
        const goldYield = { White: 2, Green: 5, Blue: 12, Purple: 25, Orange: 50 };

        set({
          inventory: state.inventory.filter((e) => e.id !== equipmentId),
          materials: newMaterials,
          gold: state.gold + goldYield[item.rarity],
        });

        return true;
      },

      // ────────── GEMS ──────────

      socketGem: (equipmentId, gemId) => {
        const state = get();
        const gem = state.gemsInventory.find((g) => g.id === gemId);
        const item = state.inventory.find((e) => e.id === equipmentId);
        
        if (!gem || !item || gem.isSocketed || item.gemSlots.length >= item.maxGemSlots) return false;
        if (item.isEquipped) return false; // Must unequip to socket

        const updatedGem: IGem = { ...gem, isSocketed: true, socketedIn: equipmentId };
        const updatedItem: IEquipment = { ...item, gemSlots: [...item.gemSlots, updatedGem] };

        set({
          gemsInventory: state.gemsInventory.map((g) => (g.id === gemId ? updatedGem : g)),
          inventory: state.inventory.map((e) => (e.id === equipmentId ? updatedItem : e)),
        });
        return true;
      },

      unsocketGem: (equipmentId, gemId) => {
        const state = get();
        const item = state.inventory.find((e) => e.id === equipmentId);
        if (!item || item.isEquipped) return false;

        const gemIdx = item.gemSlots.findIndex((g) => g.id === gemId);
        if (gemIdx < 0) return false;

        const updatedGem: IGem = { ...item.gemSlots[gemIdx]!, isSocketed: false, socketedIn: null };
        const updatedItem: IEquipment = {
          ...item,
          gemSlots: item.gemSlots.filter((g) => g.id !== gemId),
        };

        set({
          gemsInventory: state.gemsInventory.map((g) => (g.id === gemId ? updatedGem : g)),
          inventory: state.inventory.map((e) => (e.id === equipmentId ? updatedItem : e)),
        });
        return true;
      },

      // ────────── ADVANCED FURNACE ──────────

      reforgeEquipment: (equipmentId) => {
        const state = get();
        const item = state.inventory.find((e) => e.id === equipmentId);
        if (!item || item.isEquipped) return false;

        // Cost: 20 gold, 5 IronOre
        if (state.gold < 20 || (state.materials['IronOre'] ?? 0) < 5) return false;

        // Re-roll stats logic (simple variance logic directly)
        const typeWeights = { Weapon: {hp:0,atk:5,def:0,agility:1}, Armor: {hp:5,atk:0,def:5,agility:0}, Accessory: {hp:2,atk:1,def:1,agility:3} };
        const multipliers = { White: 1.0, Green: 1.3, Blue: 1.7, Purple: 2.2, Orange: 3.0 };
        const w = typeWeights[item.type];
        const m = multipliers[item.rarity];
        const v = 0.3;
        const roll = (base: number) => {
          if (base === 0) return 0;
          const scaled = base * item.level * m;
          const min = Math.max(1, Math.floor(scaled * (1 - v)));
          const max = Math.ceil(scaled * (1 + v));
          return Math.floor(Math.random() * (max - min + 1)) + min;
        };

        const newStats = { hp: roll(w.hp), atk: roll(w.atk), def: roll(w.def), agility: roll(w.agility) };
        const updatedItem: IEquipment = { ...item, stats: newStats };

        set({
          gold: state.gold - 20,
          materials: { ...state.materials, IronOre: (state.materials['IronOre'] ?? 0) - 5 },
          inventory: state.inventory.map((e) => (e.id === equipmentId ? updatedItem : e)),
        });
        return true;
      },

      enchantEquipment: (equipmentId) => {
        const state = get();
        const item = state.inventory.find((e) => e.id === equipmentId);
        if (!item || item.isEquipped) return false;

        // Cost: 30 gold, 3 MagicDust, 2 BookPage
        if (state.gold < 30 || (state.materials['MagicDust'] ?? 0) < 3 || (state.materials['BookPage'] ?? 0) < 2) return false;

        const pool = ['ATK +5%', 'DEF +5%', 'Critical Hit +3%', 'Dodge +2%', 'HP Regen +1%', 'Lifesteal +2%'];
        const enchantment = pool[Math.floor(Math.random() * pool.length)]!;
        const updatedItem: IEquipment = { ...item, enchantments: [...item.enchantments, enchantment] };

        set({
          gold: state.gold - 30,
          materials: {
            ...state.materials,
            MagicDust: (state.materials['MagicDust'] ?? 0) - 3,
            BookPage: (state.materials['BookPage'] ?? 0) - 2,
          },
          inventory: state.inventory.map((e) => (e.id === equipmentId ? updatedItem : e)),
        });
        return true;
      },

      // ────────── INVENTORY GUARD ──────────

      autoDecompose: () => {
        const state = get();
        const toDecompose = state.inventory.filter((e) => e.rarity === 'White' && !e.isEquipped);
        
        let newGold = state.gold;
        const newMaterials = { ...state.materials };
        
        for (let i = 0; i < toDecompose.length; i++) {
          newGold += 2; // White rarity gold yield
          newMaterials['IronOre'] = (newMaterials['IronOre'] ?? 0) + 1; // White rarity mat yield
        }

        const idsToRemove = new Set(toDecompose.map(i => i.id));
        set({
          gold: newGold,
          materials: newMaterials,
          inventory: state.inventory.filter((e) => !idsToRemove.has(e.id)),
        });
      },

      // ────────── CHARACTER DISMISS ──────────

      dismissCharacter: (characterId) => {
        const state = get();
        // Can't dismiss if only 1 character left
        if (state.characterRoster.length <= 1) return false;

        // Unequip all items first
        const char = state.characterRoster.find((c) => c.id === characterId);
        if (char === undefined) return false;

        let updatedInventory = [...state.inventory];
        const slots: (keyof ICharacter['equipment'])[] = ['weapon', 'armor', 'accessory'];
        for (const slot of slots) {
          const item = char.equipment[slot];
          if (item !== null) {
            updatedInventory = updatedInventory.map((e) =>
              e.id === item.id ? { ...e, isEquipped: false, equippedBy: null } : e
            );
          }
        }

        set({
          characterRoster: state.characterRoster.filter((c) => c.id !== characterId),
          activeTeam: state.activeTeam.filter((c) => c.id !== characterId),
          inventory: updatedInventory,
        });

        return true;
      },

      // ────────── META ──────────

      resetGame: () => {
        set(createInitialState());
      },
    }),
    {
      name: 'dragon-cliff-save',
      version: 1,
    },
  ),
);

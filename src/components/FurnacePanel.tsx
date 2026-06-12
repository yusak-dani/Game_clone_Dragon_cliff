// ─────────────────────────────────────────────────────────────
// FURNACE PANEL — Dragon Cliff Web Clone
// Combine (3→1 rarity upgrade) and Decompose (item→materials).
// ─────────────────────────────────────────────────────────────

import { useState, useCallback, useMemo } from 'react';
import type { IEquipment, EquipmentRarity } from '../types/equipment.ts';
import { RARITY_CONFIG, getNextRarity } from '../types/equipment.ts';
import { useGameStore } from '../store/gameStore.ts';

const TYPE_EMOJI: Record<string, string> = { Weapon: '⚔', Armor: '🛡', Accessory: '💍' };

const DECOMPOSE_YIELDS: Record<EquipmentRarity, string> = {
  White: '1× Iron Ore, 2 Gold',
  Green: '2× Iron Ore, 1× Magic Dust, 5 Gold',
  Blue: '3× Iron Ore, 2× Magic Dust, 1× Book Page, 12 Gold',
  Purple: '4× Iron Ore, 3× Magic Dust, 1× Demon Fragment, 25 Gold',
  Orange: '6× Iron Ore, 4× Magic Dust, 2× Demon Fragment, 1× Dragon Scale, 50 Gold',
};

type FurnaceTab = 'combine' | 'decompose' | 'reforge' | 'enchant';

export default function FurnacePanel() {
  const inventory = useGameStore((s) => s.inventory);
  const gold = useGameStore((s) => s.gold);
  const materials = useGameStore((s) => s.materials);
  const combineEquipment = useGameStore((s) => s.combineEquipment);
  const decomposeEquipment = useGameStore((s) => s.decomposeEquipment);
  const reforgeEquipment = useGameStore((s) => s.reforgeEquipment);
  const enchantEquipment = useGameStore((s) => s.enchantEquipment);

  const [tab, setTab] = useState<FurnaceTab>('combine');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [combineResult, setCombineResult] = useState<IEquipment | null>(null);
  const [decomposeMsg, setDecomposeMsg] = useState<string | null>(null);

  const unequippedItems = useMemo(() =>
    inventory.filter((e) => !e.isEquipped),
    [inventory]
  );

  // ── COMBINE LOGIC ──

  const selectedItems = useMemo(() =>
    selectedIds.map((id) => unequippedItems.find((e) => e.id === id)).filter((e): e is IEquipment => e !== undefined),
    [selectedIds, unequippedItems]
  );

  const canCombine = useMemo(() => {
    if (selectedItems.length !== 3) return false;
    const rarity = selectedItems[0]?.rarity;
    if (rarity === undefined) return false;
    if (!selectedItems.every((it) => it.rarity === rarity)) return false;
    if (getNextRarity(rarity) === null) return false; // Already max
    return true;
  }, [selectedItems]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
    setCombineResult(null);
  }, []);

  const handleCombine = useCallback(() => {
    if (selectedIds.length !== 3) return;
    const [a, b, c] = selectedIds;
    if (a === undefined || b === undefined || c === undefined) return;
    const result = combineEquipment([a, b, c]);
    if (result !== null) {
      setCombineResult(result);
      setSelectedIds([]);
      setTimeout(() => setCombineResult(null), 4000);
    }
  }, [selectedIds, combineEquipment]);

  // ── DECOMPOSE LOGIC ──

  const handleDecompose = useCallback((id: string) => {
    const item = unequippedItems.find((e) => e.id === id);
    if (item === undefined) return;
    const success = decomposeEquipment(id);
    if (success) {
      setDecomposeMsg(`Decomposed [${item.rarity}] ${item.name} → ${DECOMPOSE_YIELDS[item.rarity]}`);
      setTimeout(() => setDecomposeMsg(null), 3000);
    }
  }, [unequippedItems, decomposeEquipment]);

  // ── GROUP ITEMS BY RARITY for combine view ──

  const itemsByRarity = useMemo(() => {
    const groups = new Map<EquipmentRarity, IEquipment[]>();
    for (const item of unequippedItems) {
      const arr = groups.get(item.rarity) ?? [];
      arr.push(item);
      groups.set(item.rarity, arr);
    }
    return groups;
  }, [unequippedItems]);

  return (
    <div className="space-y-6" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-[family-name:var(--font-display)] font-bold text-rage-400">🔥 Furnace</h2>
        <span className="text-xs text-dc-400">🪙 {gold} Gold</span>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-2 flex-wrap">
        {(['combine', 'decompose', 'reforge', 'enchant'] as const).map((t) => (
          <button key={t} onClick={() => { setTab(t); setSelectedIds([]); setCombineResult(null); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all border ${
              tab === t
                ? 'bg-rage-500/20 border-rage-500/40 text-rage-400'
                : 'bg-dc-800/40 border-dc-700/30 text-dc-400 hover:border-dc-600/50'
            }`}>
            {t === 'combine' ? '🔀 Combine (3→1)' : t === 'decompose' ? '💥 Decompose' : t === 'reforge' ? '🔄 Reforge' : '✨ Enchant'}
          </button>
        ))}
      </div>

      {/* ═══ COMBINE TAB ═══ */}
      {tab === 'combine' && (
        <div className="space-y-4">
          <p className="text-xs text-dc-400">
            Select <strong>3 items of the same rarity</strong> to combine into 1 item of the next tier.
          </p>

          {/* Selected Items Preview */}
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => {
              const item = selectedItems[i];
              return (
                <div key={i} className="p-3 rounded-xl border border-dashed border-dc-600/40 bg-dc-850/40 min-h-[80px] flex items-center justify-center">
                  {item !== undefined ? (
                    <div className="text-center">
                      <p className="text-xs font-semibold truncate" style={{ color: RARITY_CONFIG[item.rarity].color }}>
                        {TYPE_EMOJI[item.type]} {item.name}
                      </p>
                      <p className="text-[9px] text-dc-500">[{item.rarity}] Lv.{item.level}</p>
                    </div>
                  ) : (
                    <span className="text-dc-600 text-xs">Slot {i + 1}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Arrow & Result */}
          {selectedItems.length === 3 && (
            <div className="text-center">
              <span className="text-dc-500 text-lg">↓</span>
              <p className="text-xs text-dc-400">
                {canCombine
                  ? `→ 1× [${getNextRarity(selectedItems[0]?.rarity ?? 'White') ?? '?'}] equipment`
                  : '⚠ Items must be same rarity and not max tier (Orange)'}
              </p>
            </div>
          )}

          {/* Combine Button */}
          <button onClick={handleCombine} disabled={!canCombine}
            className="w-full py-3 rounded-xl font-semibold text-sm cursor-pointer transition-all
              disabled:opacity-30 disabled:cursor-not-allowed
              bg-rage-500/20 border border-rage-500/40 text-rage-400
              hover:bg-rage-500/30 active:scale-95"
            style={canCombine ? { animation: 'pulseGlow 2s ease-in-out infinite' } : undefined}>
            🔥 Combine ({selectedItems.length}/3)
          </button>

          {/* Combine Result */}
          {combineResult !== null && (
            <div className="p-4 rounded-xl border text-center"
              style={{
                animation: 'modalEnter 0.4s ease-out',
                borderColor: RARITY_CONFIG[combineResult.rarity].borderColor,
                background: RARITY_CONFIG[combineResult.rarity].bgColor,
              }}>
              <p className="text-lg font-bold" style={{ color: RARITY_CONFIG[combineResult.rarity].color }}>
                🎉 [{combineResult.rarity}] {combineResult.name}
              </p>
              <p className="text-xs text-dc-400 mt-1">
                ATK:{combineResult.stats.atk} DEF:{combineResult.stats.def} HP:{combineResult.stats.hp} AGI:{combineResult.stats.agility}
              </p>
            </div>
          )}

          {/* Item Selection Grid (grouped by rarity) */}
          <div className="space-y-3">
            {(['White', 'Green', 'Blue', 'Purple', 'Orange'] as const).map((rarity) => {
              const items = itemsByRarity.get(rarity);
              if (items === undefined || items.length === 0) return null;
              return (
                <div key={rarity}>
                  <p className="text-[10px] uppercase tracking-widest font-semibold mb-1.5"
                    style={{ color: RARITY_CONFIG[rarity].color + '90' }}>
                    {RARITY_CONFIG[rarity].label} ({items.length}) {items.length >= 3 ? '✓ Combinable' : ''}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {items.map((item) => {
                      const isSelected = selectedIds.includes(item.id);
                      return (
                        <button key={item.id} onClick={() => toggleSelect(item.id)}
                          className={`p-2 rounded-lg text-left cursor-pointer transition-all border ${
                            isSelected
                              ? 'border-gold-500/50 bg-gold-500/10'
                              : 'border-dc-700/30 bg-dc-800/30 hover:border-dc-600/50'
                          }`}>
                          <p className="text-[10px] font-semibold truncate" style={{ color: RARITY_CONFIG[item.rarity].color }}>
                            {TYPE_EMOJI[item.type]} {item.name}
                          </p>
                          <p className="text-[8px] text-dc-500">Lv.{item.level} • ATK:{item.stats.atk} DEF:{item.stats.def}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ DECOMPOSE TAB ═══ */}
      {tab === 'decompose' && (
        <div className="space-y-4">
          <p className="text-xs text-dc-400">
            Destroy equipment to recover materials. Higher rarity yields better materials.
          </p>

          {decomposeMsg !== null && (
            <div className="p-3 rounded-xl border border-leaf-500/30 bg-leaf-500/10 text-xs text-leaf-400 font-medium text-center"
              style={{ animation: 'slideDown 0.3s ease-out' }}>
              ✅ {decomposeMsg}
            </div>
          )}

          {unequippedItems.length === 0 ? (
            <p className="text-dc-500 text-xs italic text-center py-8">No unequipped items to decompose.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {unequippedItems.map((item) => {
                const cfg = RARITY_CONFIG[item.rarity];
                return (
                  <div key={item.id} className="p-3 rounded-xl border bg-dc-800/40 flex items-center gap-3"
                    style={{ borderColor: cfg.borderColor + '30' }}>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: cfg.color }}>
                        {TYPE_EMOJI[item.type]} [{item.rarity}] {item.name}
                      </p>
                      <p className="text-[9px] text-dc-500 mt-0.5">Yields: {DECOMPOSE_YIELDS[item.rarity]}</p>
                    </div>
                    <button onClick={() => handleDecompose(item.id)}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer shrink-0
                        bg-sunset-500/15 border border-sunset-500/30 text-sunset-400
                        hover:bg-sunset-500/25 active:scale-95 transition-all">
                      💥 Break
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ═══ REFORGE TAB ═══ */}
      {tab === 'reforge' && (
        <div className="space-y-4">
          <p className="text-xs text-dc-400">
            Re-roll the stats of an equipment. <span className="text-gold-400">Cost: 20 Gold, 5 Iron Ore</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {unequippedItems.map((item) => {
              const cfg = RARITY_CONFIG[item.rarity];
              const canAfford = gold >= 20 && (materials['IronOre'] ?? 0) >= 5;
              return (
                <div key={item.id} className="p-3 rounded-xl border bg-dc-800/40 flex items-center gap-3"
                  style={{ borderColor: cfg.borderColor + '30' }}>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: cfg.color }}>
                      {TYPE_EMOJI[item.type]} [{item.rarity}] {item.name}
                    </p>
                    <p className="text-[9px] text-dc-500 mt-0.5">Lv.{item.level} • ATK:{item.stats.atk} DEF:{item.stats.def} HP:{item.stats.hp} AGI:{item.stats.agility}</p>
                  </div>
                  <button onClick={() => reforgeEquipment(item.id)} disabled={!canAfford}
                    className="px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed
                      bg-blue-500/15 border border-blue-500/30 text-blue-400
                      hover:bg-blue-500/25 active:scale-95 transition-all">
                    🔄 Reforge
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ ENCHANT TAB ═══ */}
      {tab === 'enchant' && (
        <div className="space-y-4">
          <p className="text-xs text-dc-400">
            Add a random magical property to equipment. <span className="text-gold-400">Cost: 30 Gold, 3 Magic Dust, 2 Book Page</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {unequippedItems.map((item) => {
              const cfg = RARITY_CONFIG[item.rarity];
              const canAfford = gold >= 30 && (materials['MagicDust'] ?? 0) >= 3 && (materials['BookPage'] ?? 0) >= 2;
              return (
                <div key={item.id} className="p-3 rounded-xl border bg-dc-800/40 flex flex-col gap-2"
                  style={{ borderColor: cfg.borderColor + '30' }}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold truncate" style={{ color: cfg.color }}>
                      {TYPE_EMOJI[item.type]} [{item.rarity}] {item.name}
                    </p>
                    <button onClick={() => enchantEquipment(item.id)} disabled={!canAfford}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed
                        bg-purple-500/15 border border-purple-500/30 text-purple-400
                        hover:bg-purple-500/25 active:scale-95 transition-all">
                      ✨ Enchant
                    </button>
                  </div>
                  {item.enchantments.length > 0 && (
                    <div className="text-[9px] text-purple-300 bg-purple-500/10 p-1.5 rounded">
                      {item.enchantments.join(' • ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

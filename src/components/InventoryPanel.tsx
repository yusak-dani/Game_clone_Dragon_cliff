// ─────────────────────────────────────────────────────────────
// INVENTORY PANEL — Dragon Cliff Web Clone
// Equipment management: craft, equip/unequip, view stats.
// ─────────────────────────────────────────────────────────────

import { useState, useCallback } from 'react';
import type { IEquipment, EquipmentType } from '../types/equipment.ts';
import { RARITY_CONFIG } from '../types/equipment.ts';
import type { ICharacter } from '../types/character.ts';
import type { MaterialType } from '../types/enemy.ts';
import { MATERIAL_DISPLAY_NAMES } from '../types/enemy.ts';
import { useGameStore, MAX_INVENTORY_SIZE } from '../store/gameStore.ts';

const TYPE_EMOJI: Record<EquipmentType, string> = { Weapon: '⚔', Armor: '🛡', Accessory: '💍' };

const CRAFT_COSTS: Record<EquipmentType, { material: MaterialType; matName: string; amount: number }> = {
  Weapon: { material: 'IronOre', matName: 'Iron Ore', amount: 3 },
  Armor: { material: 'Leather', matName: 'Leather', amount: 3 },
  Accessory: { material: 'MagicDust', matName: 'Magic Dust', amount: 3 },
};
const CRAFT_GOLD = 10;

const CLASS_EMOJI: Record<string, string> = {
  Assassin: '🗡️', Tank: '🛡️', Balanced: '⚔️', Healer: '💚', Support: '✨',
};

export default function InventoryPanel() {
  const gold = useGameStore((s) => s.gold);
  const materials = useGameStore((s) => s.materials);
  const inventory = useGameStore((s) => s.inventory);
  const characterRoster = useGameStore((s) => s.characterRoster);
  const activeTeam = useGameStore((s) => s.activeTeam);
  const craftEquipment = useGameStore((s) => s.craftEquipment);
  const equipItem = useGameStore((s) => s.equipItem);
  const unequipItem = useGameStore((s) => s.unequipItem);

  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [craftResult, setCraftResult] = useState<IEquipment | null>(null);
  const [filter, setFilter] = useState<'all' | EquipmentType>('all');

  const selectedCharacter = selectedChar !== null
    ? characterRoster.find((c) => c.id === selectedChar) ?? null
    : null;

  const filteredInventory = filter === 'all'
    ? inventory
    : inventory.filter((e) => e.type === filter);

  const handleCraft = useCallback((type: EquipmentType) => {
    const result = craftEquipment(type);
    if (result !== null) {
      setCraftResult(result);
      setTimeout(() => setCraftResult(null), 3000);
    }
  }, [craftEquipment]);

  const handleEquip = useCallback((equipmentId: string) => {
    if (selectedChar === null) return;
    equipItem(selectedChar, equipmentId);
  }, [selectedChar, equipItem]);

  const handleUnequip = useCallback((slot: keyof ICharacter['equipment']) => {
    if (selectedChar === null) return;
    unequipItem(selectedChar, slot);
  }, [selectedChar, unequipItem]);

  return (
    <div className="space-y-6" style={{ animation: 'fadeIn 0.4s ease-out' }}>

      {/* ═══ CRAFTING ═══ */}
      <section>
        <h2 className="text-lg font-[family-name:var(--font-display)] font-bold text-sky-400 mb-4">🔨 Crafting</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['Weapon', 'Armor', 'Accessory'] as const).map((type) => {
            const cost = CRAFT_COSTS[type];
            const hasMat = (materials[cost.material] ?? 0) >= cost.amount;
            const hasGold = gold >= CRAFT_GOLD;
            const hasSpace = inventory.length < MAX_INVENTORY_SIZE;
            const canCraft = hasMat && hasGold && hasSpace;
            return (
              <div key={type} className="p-4 rounded-xl border border-dc-700/40 bg-dc-800/40">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{TYPE_EMOJI[type]}</span>
                  <div>
                    <p className="text-sm font-semibold text-white/90">{type}</p>
                    <p className="text-[10px] text-dc-500">Random rarity & stats</p>
                  </div>
                </div>
                <div className="text-[10px] text-dc-400 mb-3 space-y-0.5">
                  <p className={hasGold ? '' : 'text-sunset-400'}>🪙 {CRAFT_GOLD} Gold ({gold} owned)</p>
                  <p className={hasMat ? '' : 'text-sunset-400'}>📦 {cost.amount} {cost.matName} ({materials[cost.material] ?? 0} owned)</p>
                  {!hasSpace && <p className="text-sunset-400 font-bold">❌ Inventory Full</p>}
                </div>
                <button onClick={() => handleCraft(type)} disabled={!canCraft}
                  className="w-full py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all
                    disabled:opacity-30 disabled:cursor-not-allowed
                    bg-sky-500/20 border border-sky-500/30 text-sky-400
                    hover:bg-sky-500/30 active:scale-95">
                  Craft {type}
                </button>
              </div>
            );
          })}
        </div>
        {craftResult !== null && (
          <div className="mt-3 p-3 rounded-xl border bg-dc-800/40 text-sm font-medium text-center"
            style={{
              animation: 'slideDown 0.3s ease-out',
              borderColor: RARITY_CONFIG[craftResult.rarity].borderColor,
              color: RARITY_CONFIG[craftResult.rarity].color,
            }}>
            🎉 Crafted: <strong>[{craftResult.rarity}] {craftResult.name}</strong> — ATK:{craftResult.stats.atk} DEF:{craftResult.stats.def} HP:{craftResult.stats.hp}
          </div>
        )}
      </section>

      {/* ═══ CHARACTER EQUIPMENT ═══ */}
      <section>
        <h2 className="text-lg font-[family-name:var(--font-display)] font-bold text-mist-400 mb-4">👤 Character Equipment</h2>

        {/* Character Selector */}
        <div className="flex flex-wrap gap-2 mb-4">
          {activeTeam.map((char) => (
            <button key={char.id}
              onClick={() => setSelectedChar(selectedChar === char.id ? null : char.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                selectedChar === char.id
                  ? 'bg-mist-500/25 border-mist-500/50 text-mist-400'
                  : 'bg-dc-800/40 border-dc-700/30 text-dc-400 hover:border-dc-600/50'
              }`}>
              {CLASS_EMOJI[char.characterClass] ?? '⚔️'} {char.name} Lv.{char.level}
            </button>
          ))}
        </div>

        {/* Equipment Slots */}
        {selectedCharacter !== null && (
          <div className="p-4 rounded-xl border border-mist-500/20 bg-dc-800/30 mb-4"
            style={{ animation: 'slideDown 0.2s ease-out' }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">{CLASS_EMOJI[selectedCharacter.characterClass] ?? '⚔️'}</span>
              <div>
                <p className="text-sm font-bold text-white/90">{selectedCharacter.name}</p>
                <p className="text-[10px] text-dc-400">
                  HP:{selectedCharacter.stats.hp} ATK:{selectedCharacter.stats.atk} DEF:{selectedCharacter.stats.def} AGI:{selectedCharacter.stats.agility}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['weapon', 'armor', 'accessory'] as const).map((slot) => {
                const item = selectedCharacter.equipment[slot];
                const label = slot === 'weapon' ? 'Weapon' : slot === 'armor' ? 'Armor' : 'Accessory';
                return (
                  <div key={slot} className="p-3 rounded-lg border border-dc-700/30 bg-dc-850/50">
                    <p className="text-[9px] text-dc-500 uppercase tracking-widest mb-1">{TYPE_EMOJI[label as EquipmentType]} {label}</p>
                    {item !== null ? (
                      <>
                        <p className="text-xs font-semibold truncate" style={{ color: RARITY_CONFIG[item.rarity].color }}>
                          [{item.rarity}] {item.name}
                        </p>
                        <p className="text-[9px] text-dc-400 mt-0.5">
                          ATK:{item.stats.atk} DEF:{item.stats.def} HP:{item.stats.hp} AGI:{item.stats.agility}
                        </p>
                        <button onClick={() => handleUnequip(slot)}
                          className="mt-2 w-full py-1 rounded text-[10px] font-semibold cursor-pointer
                            bg-sunset-500/15 border border-sunset-500/30 text-sunset-400
                            hover:bg-sunset-500/25 active:scale-95 transition-all">
                          Unequip
                        </button>
                      </>
                    ) : (
                      <p className="text-xs text-dc-500 italic">Empty</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ═══ INVENTORY ═══ */}
      <section>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-[family-name:var(--font-display)] font-bold text-gold-400 mb-1">🎒 Inventory ({inventory.length} / {MAX_INVENTORY_SIZE})</h2>
            <div className="w-full h-1.5 bg-dc-700 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all" 
                style={{ 
                  width: `${(inventory.length / MAX_INVENTORY_SIZE) * 100}%`,
                  background: inventory.length >= MAX_INVENTORY_SIZE ? '#ef4444' : '#eab308' 
                }} />
            </div>
          </div>
          <div className="flex gap-2 items-center flex-wrap">
            <button onClick={() => useGameStore.getState().autoDecompose()}
              className="px-3 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-all bg-sunset-500/15 border border-sunset-500/30 text-sunset-400 hover:bg-sunset-500/25 active:scale-95">
              ♻️ Auto-Decompose Whites
            </button>
            <div className="flex gap-1 ml-2">
              {(['all', 'Weapon', 'Armor', 'Accessory'] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-all ${
                    filter === f
                      ? 'bg-gold-500/25 border border-gold-600/40 text-gold-400'
                      : 'bg-dc-700/30 border border-dc-700/20 text-dc-500 hover:text-dc-300'
                  }`}>
                  {f === 'all' ? 'All' : TYPE_EMOJI[f]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredInventory.length === 0 ? (
          <p className="text-dc-500 text-xs italic text-center py-8">No equipment in inventory. Craft or battle to find gear!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filteredInventory.map((item) => (
              <EquipmentCard key={item.id} item={item}
                canEquip={selectedChar !== null && !item.isEquipped}
                onEquip={() => handleEquip(item.id)} />
            ))}
          </div>
        )}
      </section>

      {/* ═══ MATERIALS ═══ */}
      <section>
        <h3 className="text-sm font-semibold text-dc-400/80 uppercase tracking-widest mb-3">📦 Materials</h3>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(MATERIAL_DISPLAY_NAMES) as [MaterialType, string][])
            .filter(([key]) => (materials[key] ?? 0) > 0)
            .map(([key, name]) => (
              <span key={key} className="px-3 py-1.5 rounded-lg bg-dc-800/40 border border-dc-700/30 text-xs text-dc-300">
                {name}: <strong>{materials[key] ?? 0}</strong>
              </span>
            ))}
          {Object.values(materials).every((v) => v === undefined || v === 0) && (
            <p className="text-dc-500 text-xs italic">No materials. Battle to collect some!</p>
          )}
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SUB-COMPONENT: Equipment Card
// ─────────────────────────────────────────────────────────────

function EquipmentCard({ item, canEquip, onEquip }: {
  item: IEquipment;
  canEquip: boolean;
  onEquip: () => void;
}) {
  const cfg = RARITY_CONFIG[item.rarity];
  return (
    <div className="p-3 rounded-xl border bg-dc-800/40 transition-all hover:border-opacity-60"
      style={{ borderColor: cfg.borderColor + '40' }}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-bold truncate" style={{ color: cfg.color }}>
          {TYPE_EMOJI[item.type]} [{item.rarity}] {item.name}
        </span>
        <span className="text-[9px] text-dc-500 ml-2 shrink-0">Lv.{item.level}</span>
      </div>
      <div className="flex gap-2 text-[9px] text-dc-400 mb-2">
        {item.stats.atk > 0 && <span>ATK:{item.stats.atk}</span>}
        {item.stats.def > 0 && <span>DEF:{item.stats.def}</span>}
        {item.stats.hp > 0 && <span>HP:{item.stats.hp}</span>}
        {item.stats.agility > 0 && <span>AGI:{item.stats.agility}</span>}
      </div>
      {item.isEquipped ? (
        <span className="text-[9px] text-leaf-400 font-medium">✓ Equipped</span>
      ) : canEquip ? (
        <button onClick={onEquip}
          className="w-full py-1 rounded text-[10px] font-semibold cursor-pointer
            bg-mist-500/15 border border-mist-500/30 text-mist-400
            hover:bg-mist-500/25 active:scale-95 transition-all">
          Equip to Selected
        </button>
      ) : null}
    </div>
  );
}

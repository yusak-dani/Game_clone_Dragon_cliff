import { useState } from 'react';
import { useGameStore } from '../store/gameStore.ts';
import type { IEquipment } from '../types/equipment.ts';
import { GEM_SET_DEFINITIONS } from '../types/gem.ts';

export default function GemPanel() {
  const inventory = useGameStore((s) => s.inventory);
  const gemsInventory = useGameStore((s) => s.gemsInventory);
  const socketGem = useGameStore((s) => s.socketGem);
  const unsocketGem = useGameStore((s) => s.unsocketGem);

  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [selectedGemId, setSelectedGemId] = useState<string | null>(null);

  // Filters
  const unequippedGems = gemsInventory.filter((g) => !g.isSocketed);
  const unequippedItems = inventory.filter((e) => !e.isEquipped && e.maxGemSlots > 0);

  const selectedItem = unequippedItems.find((e) => e.id === selectedEquipmentId) ?? null;
  const selectedGem = unequippedGems.find((g) => g.id === selectedGemId) ?? null;

  const handleSocket = () => {
    if (selectedEquipmentId && selectedGemId) {
      if (socketGem(selectedEquipmentId, selectedGemId)) {
        setSelectedGemId(null);
      }
    }
  };

  const handleUnsocket = (item: IEquipment, gemId: string) => {
    unsocketGem(item.id, gemId);
  };

  return (
    <div className="flex flex-col gap-6" style={{ animation: 'fadeIn 0.3s ease-out' }}>
      
      {/* HEADER */}
      <div className="text-center mb-2">
        <h2 className="text-2xl font-[family-name:var(--font-display)] font-bold text-sky-400">💎 Gem Socketing</h2>
        <p className="text-dc-400 text-sm mt-1">Socket gems into unequipped items to grant set bonuses. Unequip items first to socket.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* LEFT PANEL: Equipment Selection */}
        <div className="p-5 rounded-2xl border border-dc-700/50 bg-dc-800/40">
          <h3 className="text-xs text-dc-400 uppercase tracking-widest font-semibold mb-4">1. Select Equipment</h3>
          
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
            {unequippedItems.length === 0 ? (
              <p className="text-dc-500 text-sm text-center py-4 italic">No unequipped items with gem slots available.</p>
            ) : (
              unequippedItems.map((item) => (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedEquipmentId(item.id === selectedEquipmentId ? null : item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedEquipmentId(item.id === selectedEquipmentId ? null : item.id);
                    }
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedEquipmentId === item.id
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-dc-700/50 bg-dc-800/80 hover:border-dc-600'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-sm" style={{ color: `var(--color-rarity-${item.rarity.toLowerCase()})` }}>
                        [{item.rarity}] {item.name}
                      </p>
                      <p className="text-xs text-dc-400 mt-0.5">Lv.{item.level} • Slots: {item.gemSlots.length}/{item.maxGemSlots}</p>
                    </div>
                  </div>
                  
                  {/* Show socketed gems */}
                  {item.gemSlots.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-dc-700/30 pt-3">
                      {item.gemSlots.map((gem) => (
                        <div key={gem.id} className="flex items-center justify-between bg-dc-900/60 p-1.5 rounded-lg border border-dc-700/30">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-sky-400 font-medium">[{gem.type}]</span>
                            <span className="text-[10px] text-dc-300">{gem.name}</span>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleUnsocket(item, gem.id); }}
                            className="text-[10px] px-2 py-0.5 rounded bg-sunset-500/20 text-sunset-400 hover:bg-sunset-500/40 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Gem Selection */}
        <div className="p-5 rounded-2xl border border-dc-700/50 bg-dc-800/40">
          <h3 className="text-xs text-dc-400 uppercase tracking-widest font-semibold mb-4">2. Select Gem</h3>
          
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
            {unequippedGems.length === 0 ? (
              <p className="text-dc-500 text-sm text-center py-4 italic">No available gems. Defeat enemies in dungeons to find them.</p>
            ) : (
              unequippedGems.map((gem) => (
                <button
                  key={gem.id}
                  onClick={() => setSelectedGemId(gem.id === selectedGemId ? null : gem.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedGemId === gem.id
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-dc-700/50 bg-dc-800/80 hover:border-dc-600'
                  }`}
                >
                  <p className="font-semibold text-sm text-sky-300">
                    [{gem.type}] {gem.name} Lv.{gem.level}
                  </p>
                  <div className="flex gap-3 text-[10px] text-dc-400 mt-1">
                    {gem.statBonus.hp > 0 && <span>HP +{gem.statBonus.hp}</span>}
                    {gem.statBonus.atk > 0 && <span>ATK +{gem.statBonus.atk}</span>}
                    {gem.statBonus.def > 0 && <span>DEF +{gem.statBonus.def}</span>}
                    {gem.statBonus.agility > 0 && <span>AGI +{gem.statBonus.agility}</span>}
                  </div>
                  <p className="text-[9px] text-dc-500 mt-1 italic">
                    Set: {gem.setGroup === 'None' ? 'None' : GEM_SET_DEFINITIONS[gem.setGroup as keyof typeof GEM_SET_DEFINITIONS].name}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

      </div>

      {/* SOCKET ACTION */}
      <div className="flex justify-center mt-4">
        <button
          onClick={handleSocket}
          disabled={!selectedItem || !selectedGem || selectedItem.gemSlots.length >= selectedItem.maxGemSlots}
          className="px-8 py-3 rounded-xl font-[family-name:var(--font-display)] font-bold text-dc-950 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          style={{
            background: (!selectedItem || !selectedGem || selectedItem.gemSlots.length >= selectedItem.maxGemSlots)
              ? '#4b5563' // gray when disabled
              : 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
          }}
        >
          {selectedItem?.gemSlots.length === selectedItem?.maxGemSlots 
            ? 'Slots Full' 
            : 'Socket Gem'}
        </button>
      </div>

    </div>
  );
}

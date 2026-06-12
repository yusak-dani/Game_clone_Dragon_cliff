// ─────────────────────────────────────────────────────────────
// ROSTER PANEL — Dragon Cliff Web Clone (Phase 3)
// Character management: level up using Practice Points.
// ─────────────────────────────────────────────────────────────

import { useState, useCallback } from 'react';
import type { CharacterClass, ICharacter } from '../types/character.ts';
import { STAT_GROWTH_BY_CLASS, MAX_CHARACTER_LEVEL } from '../types/character.ts';
import { TACTICS_BY_CLASS } from '../data/tactics.ts';
import { useGameStore } from '../store/gameStore.ts';

const CLASS_EMOJI: Record<CharacterClass, string> = {
  Assassin: '🗡️', Tank: '🛡️', Balanced: '⚔️', Healer: '💚', Support: '✨',
};

export default function RosterPanel() {
  const characterRoster = useGameStore((s) => s.characterRoster);
  const activeTeam = useGameStore((s) => s.activeTeam);
  const levelUpCharacter = useGameStore((s) => s.levelUpCharacter);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [levelUpMsg, setLevelUpMsg] = useState<string | null>(null);

  const activeTeamIds = new Set(activeTeam.map((c) => c.id));

  const selectedChar = selectedId !== null
    ? characterRoster.find((c) => c.id === selectedId) ?? null
    : null;

  const handleLevelUp = useCallback((charId: string) => {
    const char = characterRoster.find((c) => c.id === charId);
    if (char === undefined) return;
    const success = levelUpCharacter(charId);
    if (success) {
      setLevelUpMsg(`${char.name} leveled up to Lv.${char.level + 1}!`);
      setTimeout(() => setLevelUpMsg(null), 2500);
    }
  }, [characterRoster, levelUpCharacter]);

  const handleLevelUpMax = useCallback((charId: string) => {
    let count = 0;
    // Level up as many times as possible
    while (levelUpCharacter(charId)) {
      count++;
      if (count > 100) break; // Safety guard
    }
    if (count > 0) {
      const char = characterRoster.find((c) => c.id === charId);
      setLevelUpMsg(`${char?.name ?? 'Character'} leveled up ${count} time(s)!`);
      setTimeout(() => setLevelUpMsg(null), 2500);
    }
  }, [characterRoster, levelUpCharacter]);

  return (
    <div className="space-y-6" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-[family-name:var(--font-display)] font-bold text-sky-400">📊 Roster & Leveling</h2>
        <span className="text-xs text-dc-400">{characterRoster.length} character(s)</span>
      </div>

      {/* Level Up Toast */}
      {levelUpMsg !== null && (
        <div className="p-3 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sm text-sky-400 font-medium text-center"
          style={{ animation: 'slideDown 0.3s ease-out' }}>
          ⬆ {levelUpMsg}
        </div>
      )}

      {/* Character List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {characterRoster.map((char) => {
          const isActive = activeTeamIds.has(char.id);
          const isSelected = selectedId === char.id;
          const canLevelUp = char.practicePoints >= char.practicePointsToNextLevel
            && char.level < MAX_CHARACTER_LEVEL;
          const growth = STAT_GROWTH_BY_CLASS[char.characterClass];
          const tactics = TACTICS_BY_CLASS[char.characterClass];

          return (
            <div key={char.id}
              onClick={() => setSelectedId(isSelected ? null : char.id)}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'border-sky-500/50 bg-dc-800/60'
                  : isActive
                    ? 'border-leaf-500/30 bg-dc-800/40 hover:border-leaf-500/50'
                    : 'border-dc-700/30 bg-dc-800/30 hover:border-dc-600/50'
              }`}>
              {/* Header */}
              <div className="flex items-center gap-3 mb-3">
                <span className="text-3xl">{CLASS_EMOJI[char.characterClass]}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-white/90 truncate">{char.name}</p>
                    {isActive && (
                      <span className="px-1.5 py-0.5 rounded text-[8px] font-semibold bg-leaf-500/20 text-leaf-400 border border-leaf-500/30">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-dc-400">{char.characterClass} • Lv.{char.level}</p>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-2 mb-3">
                <StatBox label="HP" value={char.stats.maxHp} growth={growth.maxHp} />
                <StatBox label="ATK" value={char.stats.atk} growth={growth.atk} />
                <StatBox label="DEF" value={char.stats.def} growth={growth.def} />
                <StatBox label="AGI" value={char.stats.agility} growth={growth.agility} />
              </div>

              {/* XP Bar */}
              <div className="mb-3">
                <div className="flex justify-between text-[9px] text-dc-400 mb-0.5">
                  <span>📚 Practice Points</span>
                  <span>{char.practicePoints} / {char.practicePointsToNextLevel}</span>
                </div>
                <div className="h-2 bg-dc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (char.practicePoints / char.practicePointsToNextLevel) * 100)}%`,
                      background: canLevelUp
                        ? 'linear-gradient(90deg, #44b0e0, #7cc4f0)'
                        : 'linear-gradient(90deg, #3a6080, #4a7090)',
                    }} />
                </div>
              </div>

              {/* Tactics Info */}
              <div className="mb-3 p-2 rounded-lg bg-dc-850/50 border border-dc-700/20">
                <p className="text-[9px] text-dc-500 uppercase tracking-widest mb-0.5">⚡ Tactics</p>
                <p className="text-xs text-gold-400 font-medium">{tactics.emoji} {tactics.name}</p>
                <p className="text-[9px] text-dc-400">{tactics.description}</p>
              </div>

              {/* Level Up Buttons */}
              {char.level < MAX_CHARACTER_LEVEL && (
                <div className="flex gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleLevelUp(char.id); }}
                    disabled={!canLevelUp}
                    className="flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all
                      disabled:opacity-30 disabled:cursor-not-allowed
                      bg-sky-500/20 border border-sky-500/30 text-sky-400
                      hover:bg-sky-500/30 active:scale-95">
                    ⬆ Level Up
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleLevelUpMax(char.id); }}
                    disabled={!canLevelUp}
                    className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all
                      disabled:opacity-30 disabled:cursor-not-allowed
                      bg-mist-500/15 border border-mist-500/30 text-mist-400
                      hover:bg-mist-500/25 active:scale-95"
                    title="Level up as many times as possible">
                    MAX
                  </button>
                </div>
              )}
              {char.level >= MAX_CHARACTER_LEVEL && (
                <p className="text-xs text-gold-400 font-bold text-center">🌟 MAX LEVEL</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Detailed View */}
      {selectedChar !== null && (
        <DetailedCharView char={selectedChar} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────

function StatBox({ label, value, growth }: { label: string; value: number; growth: number }) {
  return (
    <div className="text-center p-1.5 rounded-lg bg-dc-850/50 border border-dc-700/20">
      <p className="text-[8px] text-dc-500 uppercase tracking-widest">{label}</p>
      <p className="text-sm font-bold text-dc-200">{value}</p>
      <p className="text-[8px] text-leaf-400/60">+{growth}/lv</p>
    </div>
  );
}

function DetailedCharView({ char }: { char: ICharacter }) {
  const tactics = TACTICS_BY_CLASS[char.characterClass];
  const weaponName = char.equipment.weapon?.name ?? '—';
  const armorName = char.equipment.armor?.name ?? '—';
  const accName = char.equipment.accessory?.name ?? '—';
  const weaponRarity = char.equipment.weapon?.rarity;
  const armorRarity = char.equipment.armor?.rarity;
  const accRarity = char.equipment.accessory?.rarity;

  return (
    <div className="p-5 rounded-xl border border-sky-500/20 bg-dc-800/30"
      style={{ animation: 'slideDown 0.3s ease-out' }}>
      <h3 className="text-sm font-bold text-sky-400 mb-3">📋 Detailed Info — {char.name}</h3>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="space-y-1.5">
          <p className="text-dc-400"><span className="text-dc-500">Class:</span> {CLASS_EMOJI[char.characterClass]} {char.characterClass}</p>
          <p className="text-dc-400"><span className="text-dc-500">Level:</span> {char.level}</p>
          <p className="text-dc-400"><span className="text-dc-500">Talent Points:</span> {char.talentPoints}</p>
          <p className="text-dc-400"><span className="text-dc-500">Rage:</span> {char.rage}/{char.maxRage}</p>
        </div>
        <div className="space-y-1.5">
          <p className="text-dc-400"><span className="text-dc-500">HP:</span> {char.stats.hp}/{char.stats.maxHp}</p>
          <p className="text-dc-400"><span className="text-dc-500">ATK:</span> {char.stats.atk} (base: {char.baseStats.atk})</p>
          <p className="text-dc-400"><span className="text-dc-500">DEF:</span> {char.stats.def} (base: {char.baseStats.def})</p>
          <p className="text-dc-400"><span className="text-dc-500">AGI:</span> {char.stats.agility} (base: {char.baseStats.agility})</p>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-dc-700/30 space-y-1.5 text-xs text-dc-400">
        <p>⚔ Weapon: <span style={{ color: weaponRarity ? `var(--color-rarity-${weaponRarity.toLowerCase()})` : undefined }}>{weaponName}</span></p>
        <p>🛡 Armor: <span style={{ color: armorRarity ? `var(--color-rarity-${armorRarity.toLowerCase()})` : undefined }}>{armorName}</span></p>
        <p>💍 Accessory: <span style={{ color: accRarity ? `var(--color-rarity-${accRarity.toLowerCase()})` : undefined }}>{accName}</span></p>
      </div>
      <div className="mt-3 pt-3 border-t border-dc-700/30">
        <p className="text-[9px] text-dc-500 uppercase tracking-widest mb-1">⚡ Tactics Skill</p>
        <p className="text-xs text-gold-400 font-semibold">{tactics.emoji} {tactics.name}</p>
        <p className="text-[10px] text-dc-400 mt-0.5">{tactics.description}</p>
        <p className="text-[9px] text-dc-500 mt-0.5">Rage cost: {tactics.rageCost}</p>
      </div>
    </div>
  );
}

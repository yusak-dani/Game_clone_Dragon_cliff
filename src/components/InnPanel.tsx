// ─────────────────────────────────────────────────────────────
// INN PANEL — Dragon Cliff Web Clone
// Recruitment UI: hire random adventurers and manage roster.
// ─────────────────────────────────────────────────────────────

import { useState, useCallback, useMemo } from 'react';
import type { CharacterClass } from '../types/character.ts';
import { BASE_STATS_BY_CLASS } from '../types/character.ts';
import { useGameStore } from '../store/gameStore.ts';
import type { ICharacter } from '../types/character.ts';
import { ACTIVE_TEAM_MAX_SIZE } from '../types/character.ts';

const CLASS_EMOJI: Record<CharacterClass, string> = {
  Assassin: '🗡️',
  Tank: '🛡️',
  Balanced: '⚔️',
  Healer: '💚',
  Support: '✨',
};

const CLASS_DESCRIPTION: Record<CharacterClass, string> = {
  Assassin: 'High damage, low defense. Glass cannon.',
  Tank: 'High defense, taunt. Frontline protector.',
  Balanced: 'Versatile, decent at everything.',
  Healer: 'Restoration & support healing.',
  Support: 'Utility buffs, crowd control.',
};

const RECRUIT_COST = 30;

const RANDOM_NAMES: readonly string[] = [
  'Aldric', 'Brynn', 'Cyrus', 'Dahlia', 'Elara', 'Fenris', 'Gwen', 'Hector',
  'Isolde', 'Jasper', 'Kira', 'Liam', 'Mira', 'Nolan', 'Orla', 'Pierce',
  'Quinn', 'Rhea', 'Silas', 'Thea', 'Ulric', 'Vera', 'Wren', 'Xara', 'Yuri', 'Zara',
];

function randomName(): string {
  return RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)] ?? 'Hero';
}

export default function InnPanel() {
  const gold = useGameStore((s) => s.gold);
  const unlockedClasses = useGameStore((s) => s.unlockedClasses);
  const characterRoster = useGameStore((s) => s.characterRoster);
  const activeTeam = useGameStore((s) => s.activeTeam);
  const recruitCharacter = useGameStore((s) => s.recruitCharacter);
  const addCharacterToTeam = useGameStore((s) => s.addCharacterToTeam);
  const removeCharacterFromTeam = useGameStore((s) => s.removeCharacterFromTeam);
  const dismissCharacter = useGameStore((s) => s.dismissCharacter);
  const spendGold = useGameStore((s) => s.spendGold);

  const [recruitResult, setRecruitResult] = useState<ICharacter | null>(null);

  const bench = useMemo(() => {
    const teamIds = new Set(activeTeam.map((c) => c.id));
    return characterRoster.filter((c) => !teamIds.has(c.id));
  }, [characterRoster, activeTeam]);

  const handleRecruit = useCallback((cls: CharacterClass) => {
    if (gold < RECRUIT_COST) return;
    if (!spendGold(RECRUIT_COST)) return;
    const name = randomName();
    const char = recruitCharacter(name, cls);
    setRecruitResult(char);
    if (char !== null) {
      setTimeout(() => setRecruitResult(null), 3000);
    }
  }, [gold, spendGold, recruitCharacter]);

  return (
    <div className="space-y-6" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      {/* Section: Recruit */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-[family-name:var(--font-display)] font-bold text-gold-400">🏨 Inn — Recruit Adventurers</h2>
          <span className="text-xs text-dc-400">Cost: 🪙 {RECRUIT_COST} Gold</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {unlockedClasses.map((cls) => {
            const stats = BASE_STATS_BY_CLASS[cls];
            const canAfford = gold >= RECRUIT_COST;
            return (
              <div key={cls} className="p-4 rounded-xl border border-dc-700/40 bg-dc-800/40 hover:border-dc-600/60 transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-3xl">{CLASS_EMOJI[cls]}</span>
                  <div>
                    <p className="text-sm font-bold text-white/90">{cls}</p>
                    <p className="text-[10px] text-dc-500">{CLASS_DESCRIPTION[cls]}</p>
                  </div>
                </div>
                <div className="flex gap-3 text-[10px] text-dc-400 mb-3">
                  <span>HP:{stats.hp}</span>
                  <span>ATK:{stats.atk}</span>
                  <span>DEF:{stats.def}</span>
                  <span>AGI:{stats.agility}</span>
                </div>
                <button onClick={() => handleRecruit(cls)}
                  disabled={!canAfford}
                  className="w-full py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer
                    disabled:opacity-30 disabled:cursor-not-allowed
                    bg-gold-500/20 border border-gold-600/30 text-gold-400
                    hover:bg-gold-500/30 active:scale-95">
                  Recruit — 🪙 {RECRUIT_COST}
                </button>
              </div>
            );
          })}
        </div>

        {/* Recruit Result Toast */}
        {recruitResult !== null && (
          <div className="mt-3 p-3 rounded-xl border border-leaf-500/40 bg-leaf-500/10 text-sm text-leaf-400 font-medium text-center"
            style={{ animation: 'slideDown 0.3s ease-out' }}>
            ✅ Recruited <strong>{recruitResult.name}</strong> ({recruitResult.characterClass})!
          </div>
        )}
      </section>

      {/* Section: Active Team */}
      <section>
        <h3 className="text-sm font-semibold text-leaf-400/80 uppercase tracking-widest mb-3">
          🛡 Active Team ({activeTeam.length}/{ACTIVE_TEAM_MAX_SIZE})
        </h3>
        {activeTeam.length === 0 ? (
          <p className="text-dc-500 text-xs italic">No characters in team. Add from bench below.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {activeTeam.map((char) => (
              <CharacterCard key={char.id} char={char} isInTeam
                onRemoveFromTeam={() => removeCharacterFromTeam(char.id)} />
            ))}
          </div>
        )}
      </section>

      {/* Section: Bench */}
      <section>
        <h3 className="text-sm font-semibold text-dc-400/80 uppercase tracking-widest mb-3">
          📋 Bench ({bench.length})
        </h3>
        {bench.length === 0 ? (
          <p className="text-dc-500 text-xs italic">No characters on bench.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {bench.map((char) => (
              <CharacterCard key={char.id} char={char} isInTeam={false}
                onAddToTeam={() => addCharacterToTeam(char.id)}
                onDismiss={() => dismissCharacter(char.id)}
                canAddToTeam={activeTeam.length < ACTIVE_TEAM_MAX_SIZE} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SUB-COMPONENT: Character Card
// ─────────────────────────────────────────────────────────────

function CharacterCard({ char, isInTeam, onRemoveFromTeam, onAddToTeam, onDismiss, canAddToTeam }: {
  char: ICharacter;
  isInTeam: boolean;
  onRemoveFromTeam?: () => void;
  onAddToTeam?: () => void;
  onDismiss?: () => void;
  canAddToTeam?: boolean;
}) {
  const weaponName = char.equipment.weapon?.name ?? '—';
  const armorName = char.equipment.armor?.name ?? '—';
  const accName = char.equipment.accessory?.name ?? '—';

  return (
    <div className={`p-3 rounded-xl border transition-all ${isInTeam
      ? 'border-leaf-500/30 bg-dc-800/50'
      : 'border-dc-700/30 bg-dc-850/50'}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xl">{CLASS_EMOJI[char.characterClass]}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white/90 truncate">{char.name}</p>
          <p className="text-[10px] text-dc-400">{char.characterClass} • Lv.{char.level}</p>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1 text-[9px] text-dc-400 mb-2">
        <span>HP:{char.stats.hp}</span>
        <span>ATK:{char.stats.atk}</span>
        <span>DEF:{char.stats.def}</span>
        <span>AGI:{char.stats.agility}</span>
      </div>
      <div className="text-[9px] text-dc-500 mb-2 space-y-0.5">
        <p>⚔ {weaponName} • 🛡 {armorName} • 💍 {accName}</p>
      </div>
      <div className="flex gap-2">
        {isInTeam ? (
          <button onClick={onRemoveFromTeam}
            className="flex-1 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer
              bg-sunset-500/15 border border-sunset-500/30 text-sunset-400
              hover:bg-sunset-500/25 active:scale-95 transition-all">
            Remove
          </button>
        ) : (
          <>
            <button onClick={onAddToTeam} disabled={!canAddToTeam}
              className="flex-1 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer
                disabled:opacity-30 disabled:cursor-not-allowed
                bg-leaf-500/15 border border-leaf-500/30 text-leaf-400
                hover:bg-leaf-500/25 active:scale-95 transition-all">
              Add to Team
            </button>
            <button onClick={onDismiss}
              className="px-2 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer
                bg-dc-700/30 border border-dc-600/30 text-dc-500
                hover:bg-sunset-500/20 hover:text-sunset-400 hover:border-sunset-500/30
                active:scale-95 transition-all"
              title="Dismiss character">
              ✕
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// TOWN SCREEN — Dragon Cliff Web Clone (Phase 3)
// Main hub with Day System: one action per day.
// Player chooses: Adventure, Recruit, Craft/Furnace, or free actions.
// Day advances after completing a paid action.
// ─────────────────────────────────────────────────────────────

import { useState, useCallback, type ReactNode } from 'react';
import { useGameStore } from '../store/gameStore.ts';
import BattleEngine from './BattleEngine.tsx';
import InnPanel from './InnPanel.tsx';
import InventoryPanel from './InventoryPanel.tsx';
import FurnacePanel from './FurnacePanel.tsx';
import GemPanel from './GemPanel.tsx';
import RosterPanel from './RosterPanel.tsx';

type GameTab = 'town' | 'adventure' | 'inn' | 'inventory' | 'furnace' | 'gems' | 'roster';

interface TabDef {
  id: GameTab;
  label: string;
  emoji: string;
  /** If true, this tab is always accessible (no day cost) */
  isFree: boolean;
}

const TABS: readonly TabDef[] = [
  { id: 'town',      label: 'Town',      emoji: '🏰', isFree: true },
  { id: 'adventure', label: 'Adventure', emoji: '⚔️', isFree: false },
  { id: 'inn',       label: 'Inn',       emoji: '🏨', isFree: false },
  { id: 'inventory', label: 'Inventory', emoji: '🎒', isFree: true },
  { id: 'furnace',   label: 'Furnace',   emoji: '🔥', isFree: false },
  { id: 'gems',      label: 'Gems',      emoji: '💎', isFree: true },
  { id: 'roster',    label: 'Roster',    emoji: '📊', isFree: true },
];

/** Day action choices — each consumes the day */
type DayAction = 'adventure' | 'recruit' | 'craft_furnace';

const DAY_ACTIONS: readonly { id: DayAction; label: string; emoji: string; desc: string; tab: GameTab }[] = [
  { id: 'adventure',     label: 'Send Adventure',  emoji: '⚔️', desc: 'Battle enemies for loot, gold, and practice points.', tab: 'adventure' },
  { id: 'recruit',       label: 'Recruit at Inn',   emoji: '🏨', desc: 'Hire a new adventurer to join your roster.',           tab: 'inn' },
  { id: 'craft_furnace', label: 'Craft & Furnace', emoji: '🔥', desc: 'Craft equipment or combine/decompose items.',         tab: 'furnace' },
];

export default function TownScreen() {
  const [activeTab, setActiveTab] = useState<GameTab>('town');
  const [dayActionUsed, setDayActionUsed] = useState(false);

  const gold = useGameStore((s) => s.gold);
  const dayCounter = useGameStore((s) => s.dayCounter);
  const materials = useGameStore((s) => s.materials);
  const activeTeam = useGameStore((s) => s.activeTeam);
  const advanceDay = useGameStore((s) => s.advanceDay);
  const battlePhase = useGameStore((s) => s.battlePhase);

  const matCount = Object.values(materials).reduce((sum, v) => sum + (v ?? 0), 0);
  const teamPower = activeTeam.reduce((sum, c) => sum + c.stats.atk + c.stats.def + c.stats.agility, 0);

  // When user selects a day action, navigate to that tab
  const handleDayAction = useCallback((action: DayAction) => {
    const actionDef = DAY_ACTIONS.find((a) => a.id === action);
    if (actionDef === undefined) return;
    setDayActionUsed(true);
    setActiveTab(actionDef.tab);
  }, []);

  // End day: advance counter and return to town
  const handleEndDay = useCallback(() => {
    advanceDay();
    setDayActionUsed(false);
    setActiveTab('town');
  }, [advanceDay]);

  // Tab content renderer
  const renderContent = (): ReactNode => {
    switch (activeTab) {
      case 'town': return <TownMenu
        dayActionUsed={dayActionUsed}
        onSelectAction={handleDayAction}
        onEndDay={handleEndDay}
        teamPower={teamPower}
        dayCounter={dayCounter}
      />;
      case 'adventure': return <BattleEngine />;
      case 'inn': return <InnPanel />;
      case 'inventory': return <InventoryPanel />;
      case 'furnace': return <FurnacePanel />;
      case 'gems': return <GemPanel />;
      case 'roster': return <RosterPanel />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-[family-name:var(--font-body)]"
      style={{ background: 'linear-gradient(170deg, #0a0e14 0%, #0d1117 30%, #151d28 60%, #0d1117 100%)' }}>

      {/* ═══ TOP BAR ═══ */}
      <header className="px-4 md:px-6 py-3 flex items-center justify-between border-b border-dc-700/40 shrink-0"
        style={{ background: 'rgba(13,17,23,0.85)', backdropFilter: 'blur(10px)' }}>
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏰</span>
          <div>
            <h1 className="text-base md:text-lg font-[family-name:var(--font-display)] font-bold text-gold-400">Dragon Cliff</h1>
            <div className="flex items-center gap-3 text-[10px] text-dc-400">
              <span>📅 Day {dayCounter}</span>
              <span>🪙 {gold}</span>
              <span>📦 {matCount}</span>
              <span>⚡ {teamPower}</span>
            </div>
          </div>
        </div>
        {/* End Day Button (visible when action used and not in battle) */}
        {dayActionUsed && activeTab !== 'adventure' && battlePhase === 'idle' && (
          <button onClick={handleEndDay}
            className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all
              bg-gold-500/20 border border-gold-600/40 text-gold-400
              hover:bg-gold-500/30 active:scale-95"
            style={{ animation: 'pulseGlow 2s ease-in-out infinite' }}>
            🌙 End Day → Day {dayCounter + 1}
          </button>
        )}
      </header>

      {/* ═══ TAB NAVIGATION ═══ */}
      <nav className="px-4 md:px-6 pt-3 pb-1 flex gap-1.5 overflow-x-auto shrink-0"
        style={{ scrollbarWidth: 'none' }}>
        {TABS.map((tab) => {
          // Disable non-free tabs if day action hasn't been chosen yet (must go through Town menu)
          // But allow the tab that was chosen as the day action
          const isCurrentDayTab = dayActionUsed && (
            (activeTab === 'adventure' && tab.id === 'adventure') ||
            (activeTab === 'inn' && tab.id === 'inn') ||
            (activeTab === 'furnace' && tab.id === 'furnace') ||
            (activeTab === 'inventory' && tab.id === 'inventory')
          );
          const canAccess = tab.isFree || isCurrentDayTab || tab.id === activeTab;

          return (
            <button key={tab.id}
              onClick={() => canAccess && setActiveTab(tab.id)}
              disabled={!canAccess}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all border
                disabled:opacity-30 disabled:cursor-not-allowed ${
                activeTab === tab.id
                  ? 'bg-gold-500/15 border-gold-600/40 text-gold-400 shadow-[0_0_12px_rgba(224,168,37,0.08)]'
                  : 'bg-dc-800/30 border-dc-700/20 text-dc-500 hover:text-dc-300 hover:border-dc-600/40'
              }`}>
              <span className="mr-1.5">{tab.emoji}</span>
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* ═══ CONTENT ═══ */}
      <main className="flex-1 overflow-y-auto px-4 md:px-6 py-4">
        <div className="max-w-4xl mx-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// TOWN MENU — Day action chooser
// ─────────────────────────────────────────────────────────────

function TownMenu({ dayActionUsed, onSelectAction, onEndDay, teamPower, dayCounter }: {
  dayActionUsed: boolean;
  onSelectAction: (action: DayAction) => void;
  onEndDay: () => void;
  teamPower: number;
  dayCounter: number;
}) {
  return (
    <div className="flex flex-col items-center gap-6" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      {/* Town Title */}
      <div className="text-center">
        <h2 className="text-3xl font-[family-name:var(--font-display)] font-bold text-gold-400 mb-2">🏰 Manage Town</h2>
        <p className="text-dc-400 text-sm">Day {dayCounter} — Choose your daily action</p>
      </div>

      {!dayActionUsed ? (
        <>
          {/* Day Actions */}
          <div className="w-full max-w-xl space-y-3">
            {DAY_ACTIONS.map((action) => (
              <button key={action.id}
                onClick={() => onSelectAction(action.id)}
                className="w-full p-5 rounded-2xl border border-dc-700/40 bg-dc-800/30
                  hover:border-gold-600/40 hover:bg-dc-800/50
                  cursor-pointer transition-all active:scale-[0.98] text-left group"
                style={{ background: 'linear-gradient(145deg, rgba(21,29,40,0.5) 0%, rgba(13,17,23,0.6) 100%)' }}>
                <div className="flex items-center gap-4">
                  <span className="text-4xl group-hover:scale-110 transition-transform">{action.emoji}</span>
                  <div>
                    <p className="text-base font-[family-name:var(--font-display)] font-bold text-white/90 group-hover:text-gold-400 transition-colors">
                      {action.label}
                    </p>
                    <p className="text-xs text-dc-400 mt-0.5">{action.desc}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Quick Info */}
          <div className="flex gap-4 text-xs text-dc-500">
            <span>⚡ Team Power: {teamPower}</span>
            <span>• Free: Roster, Inventory, Gems (no day cost)</span>
          </div>
        </>
      ) : (
        <>
          {/* Day Action Already Used */}
          <div className="w-full max-w-xl p-6 rounded-2xl border border-gold-600/30 bg-dc-800/30 text-center">
            <p className="text-dc-400 text-sm mb-4">
              You've performed your daily action. You can still manage your roster, check inventory, or end the day.
            </p>
            <button onClick={onEndDay}
              className="px-8 py-3 rounded-2xl font-[family-name:var(--font-display)] font-bold text-base text-dc-950 cursor-pointer active:scale-95 transition-all"
              style={{
                background: 'linear-gradient(135deg, #e0a825 0%, #f0c95a 50%, #d4a843 100%)',
                boxShadow: '0 4px 20px rgba(224,168,37,0.3)',
                animation: 'pulseGlow 2.5s ease-in-out infinite',
              }}>
              🌙 End Day → Day {dayCounter + 1}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

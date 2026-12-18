import React from 'react';
import {
  ChevronLeft,
  Crown,
  Feather,
  Flame,
  Gem,
  Ghost,
  Info,
  Layers,
  Pause,
  Radar,
  Settings,
  ShoppingBag,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  BoardTheme,
  ConsumableId,
  Difficulty,
  GuideTipId,
  LanguageCode,
  LevelModelId,
  PlayMode,
  VipPassId,
} from '../game/types';
import { getComboMultiplier } from '../game/rules';
import { CoachMood, resolveIdleCoach } from '../game/coach';
import { TRANSLATIONS } from '../i18n/translations';
import { MascotAvatar } from './MascotCoach';

export interface EncouragementBannerState {
  kind: 'combo' | 'mistake' | 'coach';
  text: string;
  combo?: number;
  mood?: CoachMood;
  key: number;
}

interface GameHudProps {
  mode: PlayMode;
  language: LanguageCode;
  levelNumber: number;
  endlessWave: number;
  modelId: LevelModelId;
  difficulty: Difficulty;
  arrowsRemaining: number;
  totalArrowsCount: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  blitzSecondsLeft: number;
  blitzBoardsCleared: number;
  shieldActive: boolean;
  rulerActive: boolean;
  coins: number;
  credits: number;
  vipPass: VipPassId;
  overdriveOwned: boolean;
  radarOwned: boolean;
  radarActive: boolean;
  quantumOwned: boolean;
  quantumUsed: boolean;
  heartLossPulseKey: number;
  encouragement: EncouragementBannerState | null;
  muted: boolean;
  consumables: Record<ConsumableId, number>;
  isBoss?: boolean;
  movesUsed?: number;
  moveLimit?: number | null;
  ghostTargetSec?: number | null;
  elapsedSec?: number;
  theme: BoardTheme;
  toastMessage: string | null;
  activeTip: GuideTipId | null;
  onDismissTip: (tipId: GuideTipId) => void;
  onBack: () => void;
  onPause: () => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onOpenPremium: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onToggleRadar: () => void;
  onUseQuantum: () => void;
  onCycleDifficulty: () => void;
  onTapCoach?: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  mode,
  language,
  levelNumber,
  endlessWave,
  modelId,
  difficulty,
  arrowsRemaining,
  totalArrowsCount,
  hearts,
  maxHearts,
  combo,
  blitzSecondsLeft,
  blitzBoardsCleared,
  shieldActive,
  coins,
  credits,
  vipPass,
  overdriveOwned,
  radarOwned,
  radarActive,
  quantumOwned,
  quantumUsed,
  heartLossPulseKey,
  encouragement,
  muted,
  isBoss = false,
  movesUsed = 0,
  moveLimit = null,
  ghostTargetSec = null,
  elapsedSec = 0,
  theme,
  toastMessage,
  activeTip,
  onDismissTip,
  onBack,
  onPause,
  onOpenLevels,
  onOpenShop,
  onOpenPremium,
  onOpenSettings,
  onToggleMute,
  onToggleRadar,
  onUseQuantum,
  onCycleDifficulty,
  onTapCoach,
}) => {
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  const comboMult = getComboMultiplier(combo, overdriveOwned);
  const movesLeft = moveLimit !== null ? Math.max(0, moveLimit - movesUsed) : null;
  const hudMood: CoachMood =
    encouragement?.mood ??
    (encouragement?.kind === 'mistake'
      ? 'encouraging'
      : encouragement?.kind === 'combo'
      ? 'hyped'
      : resolveIdleCoach({ mode, isBoss, combo }).mood);

  const headerTitle =
    mode === 'daily'
      ? t.dailyTitle
      : mode === 'weekly'
      ? t.weeklyTitle
      : mode === 'zen'
      ? `${t.zenModeBtn} · #${levelNumber}`
      : mode === 'blitz'
      ? `${t.blitzTitle} · #${blitzBoardsCleared + 1}`
      : mode === 'endless'
      ? `${t.endlessTitle} · ${t.endlessWaveStat} ${endlessWave}`
      : mode === 'custom'
      ? t.editorTitle
      : `${t.levelPrefix} ${levelNumber}`;

  const progressPct =
    totalArrowsCount > 0
      ? Math.round(((totalArrowsCount - arrowsRemaining) / totalArrowsCount) * 100)
      : 0;

  return (
    <header
      className="relative w-full shrink-0 z-20"
      style={{ backgroundColor: theme.canvasBg }}
    >
      <div className="w-full max-w-2xl mx-auto px-2.5 sm:px-4 pt-3 pb-1.5 flex flex-col gap-2.5">
        {/* Row 1 */}
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="p-1 sm:p-2 rounded-xl transition-transform active:scale-95 cursor-pointer"
              style={{ color: theme.accentColor }}
              aria-label={t.backToTitle}
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={onOpenLevels}
              className="p-1 sm:p-2 rounded-xl transition-transform active:scale-95 cursor-pointer"
              style={{ color: theme.mutedTextColor }}
              aria-label={t.levels}
              title={t.levels}
            >
              <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLevels}
            className="flex-1 flex flex-col items-center text-center min-w-0 overflow-hidden px-0.5 cursor-pointer"
          >
            <div className="flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 max-w-full">
              {isBoss && (
                <span
                  className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-500 border border-amber-400/60 bg-amber-500/10 shrink-0"
                  data-testid="boss-badge"
                >
                  <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  {t.bossBadge}
                </span>
              )}
              <span
                className="font-display text-sm sm:text-xl font-bold leading-tight tracking-tight truncate"
                style={{ color: theme.textColor }}
              >
                {headerTitle}
              </span>
            </div>
            <span
              className="text-[11px] font-medium leading-tight truncate max-w-full"
              style={{ color: theme.mutedTextColor }}
            >
              {t.models[modelId]}
            </span>
          </button>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenPremium}
              tabIndex={-1}
              onMouseUp={(e) => e.currentTarget.blur()}
              data-testid="hud-premium-btn"
              className="flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: vipPass !== 'none' ? '#F59E0B' : theme.borderColor,
                color: '#38BDF8',
              }}
              aria-label={t.premiumBtn}
              title={t.premiumBtn}
            >
              <Gem className="w-3.5 h-3.5" />
              <span className="font-mono-num">{credits}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              tabIndex={-1}
              onMouseUp={(e) => e.currentTarget.blur()}
              className="hidden sm:inline-flex p-2 rounded-xl transition-transform active:scale-95 cursor-pointer"
              style={{ color: theme.mutedTextColor }}
              aria-label={muted ? t.soundOff : t.soundOn}
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              tabIndex={-1}
              onMouseUp={(e) => e.currentTarget.blur()}
              className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-bold transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.textColor,
              }}
              aria-label={t.shop}
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: '#D97706' }} />
              <span className="font-mono-num">{coins}</span>
            </button>
            <button
              type="button"
              onClick={onPause}
              tabIndex={-1}
              onMouseUp={(e) => e.currentTarget.blur()}
              className="p-1 sm:p-2 rounded-xl transition-transform active:scale-95 cursor-pointer"
              style={{ color: theme.mutedTextColor }}
              aria-label={t.pauseTitle}
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              tabIndex={-1}
              onMouseUp={(e) => e.currentTarget.blur()}
              className="p-1.5 sm:p-2 rounded-xl transition-transform active:scale-95 cursor-pointer"
              style={{ color: theme.accentColor }}
              aria-label={t.settings}
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Row 2: Status Strip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.textColor,
              }}
              aria-label={`${t.arrowsLeftLabel}: ${arrowsRemaining}`}
            >
              <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  d="M4 16 L15 5 M15 5 L8 5 M15 5 L15 12"
                  fill="none"
                  stroke={theme.arrowColor}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-mono-num text-sm font-bold" data-testid="arrows-remaining">
                {arrowsRemaining}
              </span>
            </div>

            {isBoss && movesLeft !== null && (
              <div
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono-num font-bold"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor:
                    movesLeft <= 1 ? '#EF4444' : movesLeft <= 3 ? '#F59E0B' : theme.borderColor,
                  color: movesLeft <= 1 ? '#EF4444' : movesLeft <= 3 ? '#D97706' : theme.textColor,
                }}
                data-testid="boss-moves-counter"
              >
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {movesLeft}/{moveLimit} {t.bossMovesUnit}
                </span>
              </div>
            )}

            {combo >= 2 && (
              <div
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl border text-xs font-mono-num font-bold whitespace-nowrap shrink-0 animate-pop-in"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: '#F59E0B',
                  color: '#D97706',
                }}
                data-testid="combo-badge"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {combo}×{comboMult > 1 ? ` · ${comboMult}` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Center: Blitz Timer, Zen Serenity, OR Hearts */}
          {mode === 'blitz' ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono-num text-base font-bold whitespace-nowrap shrink-0"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: blitzSecondsLeft <= 10 ? '#EF4444' : theme.borderColor,
                color: blitzSecondsLeft <= 10 ? '#EF4444' : theme.textColor,
              }}
              data-testid="blitz-timer"
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span>{blitzSecondsLeft}s</span>
            </div>
          ) : mode === 'zen' ? (
            <div
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-bold text-teal-400 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: '#14B8A6',
              }}
              data-testid="zen-serenity-display"
            >
              <Feather className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{t.zenSerenityLabel}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-1.5"
                aria-label={`${t.heartsLabel}: ${hearts} / ${maxHearts}`}
                data-testid="hearts-display"
              >
                {Array.from({ length: maxHearts }).map((_, idx) => {
                  const alive = idx < hearts;
                  const justLost = !alive && idx === hearts && heartLossPulseKey > 0;
                  return (
                    <svg
                      key={justLost ? `${idx}-lost-${heartLossPulseKey}` : idx}
                      viewBox="0 0 24 24"
                      className={`w-6 h-6 transition-transform duration-150 ${
                        justLost ? 'animate-heart-loss' : ''
                      }`}
                      style={{ transform: alive ? 'scale(1)' : 'scale(0.9)' }}
                      aria-hidden="true"
                    >
                      <path
                        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                        fill={alive ? '#F43F5E' : 'transparent'}
                        stroke={alive ? '#E11D48' : theme.dotColor}
                        strokeWidth={alive ? '1' : '1.8'}
                      />
                    </svg>
                  );
                })}
                {shieldActive && (
                  <svg viewBox="0 0 24 24" className="w-5 h-5 ml-1" aria-label={t.shieldActive}>
                    <path
                      d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"
                      fill="#0EA5E9"
                      stroke="#0284C7"
                      strokeWidth="1.4"
                    />
                  </svg>
                )}
              </div>

              {ghostTargetSec !== null && (
                <div
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-mono-num font-bold"
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: elapsedSec <= ghostTargetSec ? '#38BDF8' : theme.borderColor,
                    color: elapsedSec <= ghostTargetSec ? '#38BDF8' : theme.mutedTextColor,
                  }}
                  data-testid="ghost-pace-badge"
                  title={`${t.ghostLabel}: ${ghostTargetSec}s`}
                >
                  <Ghost className="w-3.5 h-3.5" />
                  <span>
                    {elapsedSec}s / {ghostTargetSec}s
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {onTapCoach && (
              <button
                type="button"
                onClick={onTapCoach}
                tabIndex={-1}
                onMouseUp={(e) => e.currentTarget.blur()}
                data-testid="hud-mascot-coach"
                data-coach-mood={hudMood}
                aria-label={`${t.coach.name} · ${t.coach.tapHint}`}
                title={`${t.coach.name} · ${t.coach.tapHint}`}
                className="w-9 h-9 rounded-xl border flex items-center justify-center transition-transform active:scale-95 shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: encouragement ? theme.accentColor : theme.borderColor,
                }}
              >
                <MascotAvatar mood={hudMood} theme={theme} size={28} reactionKey={encouragement?.key ?? 0} />
              </button>
            )}
            <button
              type="button"
              onClick={onCycleDifficulty}
              disabled={mode === 'blitz' || mode === 'custom' || mode === 'endless'}
              className="px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                color: theme.textColor,
              }}
              title={t.difficultyDesc[difficulty]}
            >
              {t.difficulties[difficulty]}
            </button>
          </div>
        </div>

        {/* Level Progress Hairline */}
        <div
          className="w-full h-[3px] rounded-full overflow-hidden"
          style={{ backgroundColor: theme.borderColor }}
          aria-hidden="true"
        >
          <div
            className="h-full transition-all duration-200 ease-out"
            style={{
              width: `${progressPct}%`,
              backgroundColor: theme.accentColor,
            }}
          />
        </div>

        {/* Premium Active Power Strip (Radar Pro & Quantum x5) */}
        {(radarOwned || quantumOwned) && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {radarOwned && (
              <button
                type="button"
                onClick={onToggleRadar}
                data-testid="hud-radar-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: radarActive ? 'rgba(56, 189, 248, 0.18)' : theme.surfaceBg,
                  borderColor: radarActive ? '#38BDF8' : theme.borderColor,
                  color: radarActive ? '#38BDF8' : theme.mutedTextColor,
                }}
              >
                <Radar className="w-3.5 h-3.5" />
                <span>{t.radarToggleLabel}</span>
              </button>
            )}
            {quantumOwned && (
              <button
                type="button"
                onClick={onUseQuantum}
                disabled={quantumUsed}
                data-testid="hud-quantum-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold transition-transform active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: quantumUsed ? theme.surfaceBg : 'rgba(16, 185, 129, 0.16)',
                  borderColor: quantumUsed ? theme.borderColor : '#10B981',
                  color: quantumUsed ? theme.mutedTextColor : '#34D399',
                }}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{t.quantumBoostLabel}</span>
              </button>
            )}
          </div>
        )}

        {/* Contextual First-Time Mechanic Micro-Guide */}
        {activeTip && (
          <div
            className="flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-2xl border text-xs animate-pop-in"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.accentColor,
              color: theme.textColor,
            }}
            data-testid="micro-guide-tip"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Info className="w-4 h-4 shrink-0" style={{ color: theme.accentColor }} />
              <div className="min-w-0">
                <span className="font-bold mr-1.5">{t.tips[activeTip].title} :</span>
                <span style={{ color: theme.mutedTextColor }}>{t.tips[activeTip].body}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismissTip(activeTip)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
              style={{ backgroundColor: theme.accentColor, color: accentText }}
            >
              <span>{t.tipDismiss}</span>
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Animated VECTO Coach Combo & Encouragement Banner */}
        {encouragement && (
          <div className="flex justify-center pointer-events-none">
            <div
              key={encouragement.key}
              data-testid="encouragement-banner"
              data-encouragement-kind={encouragement.kind}
              data-coach-mood={hudMood}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-bold shadow-md ${
                encouragement.kind === 'mistake'
                  ? 'animate-mistake-encourage'
                  : 'animate-combo-cheer'
              }`}
              style={
                encouragement.kind === 'combo'
                  ? {
                      backgroundColor: 'rgba(245, 158, 11, 0.16)',
                      borderColor: '#F59E0B',
                      color: '#FDE68A',
                      boxShadow: '0 6px 20px rgba(245, 158, 11, 0.22)',
                    }
                  : encouragement.kind === 'mistake'
                  ? {
                      backgroundColor: 'rgba(244, 63, 94, 0.16)',
                      borderColor: '#FB7185',
                      color: '#FFE4E6',
                      boxShadow: '0 6px 20px rgba(244, 63, 94, 0.18)',
                    }
                  : {
                      backgroundColor: theme.surfaceBg,
                      borderColor: theme.accentColor,
                      color: theme.textColor,
                      boxShadow: `0 6px 20px ${theme.accentColor}26`,
                    }
              }
            >
              <MascotAvatar mood={hudMood} theme={theme} size={28} reactionKey={encouragement.key} />
              {encouragement.kind === 'combo' && encouragement.combo && (
                <span className="font-mono-num text-amber-400">{encouragement.combo}×</span>
              )}
              <span>{encouragement.text}</span>
            </div>
          </div>
        )}

        {/* Toast */}
        {toastMessage && (
          <div className="flex justify-center pointer-events-none">
            <div
              className="px-3.5 py-1.5 rounded-xl border text-xs font-semibold shadow-xs animate-pop-in"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.accentColor,
                color: theme.textColor,
              }}
            >
              {toastMessage}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

interface BottomDockProps {
  language: LanguageCode;
  consumables: Record<ConsumableId, number>;
  rulerActive: boolean;
  shieldActive: boolean;
  heartsFull: boolean;
  canUndo: boolean;
  theme: BoardTheme;
  onUseHint: () => void;
  onToggleRuler: () => void;
  onUseUndo: () => void;
  onUseShield: () => void;
  onUseHeartPotion: () => void;
  onUseShockwave: () => void;
}

export const BottomToolsDock: React.FC<BottomDockProps> = ({
  language,
  consumables,
  rulerActive,
  shieldActive,
  heartsFull,
  canUndo,
  theme,
  onUseHint,
  onToggleRuler,
  onUseUndo,
  onUseShield,
  onUseHeartPotion,
  onUseShockwave,
}) => {
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';

  const tools: Array<{
    id: ConsumableId;
    count: number;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    label: string;
    renderIcon: () => React.ReactNode;
  }> = [
    {
      id: 'hint',
      count: consumables.hint,
      onClick: onUseHint,
      label: t.consumables.hint.name,
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M9 21h6M10 17h4M12 3a6 6 0 0 0-4 10.47V16a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.53A6 6 0 0 0 12 3z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: 'ruler',
      count: consumables.ruler,
      active: rulerActive,
      onClick: onToggleRuler,
      label: rulerActive ? t.rulerOn : t.rulerOff,
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <g transform="rotate(-40 12 12)">
            <rect
              x="3"
              y="8"
              width="18"
              height="8"
              rx="2"
              fill="#818CF8"
              stroke="#4338CA"
              strokeWidth="1.5"
            />
            <path
              d="M7 8v3M10 8v2M13 8v3M16 8v2"
              stroke="#EEF2FF"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
        </svg>
      ),
    },
    {
      id: 'undo',
      count: consumables.undo ?? 0,
      disabled: !canUndo,
      onClick: onUseUndo,
      label: t.consumables.undo.name,
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M9 14L4 9l5-5"
            fill="none"
            stroke="#7C3AED"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"
            fill="none"
            stroke="#8B5CF6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    {
      id: 'shield',
      count: consumables.shield,
      active: shieldActive,
      onClick: onUseShield,
      label: t.consumables.shield.name,
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M12 3L4 6v5.5c0 4.8 3.4 9.2 8 10.5 4.6-1.3 8-5.7 8-10.5V6l-8-3z"
            fill="#38BDF8"
            stroke="#0369A1"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: 'heart_potion',
      count: consumables.heart_potion,
      disabled: heartsFull,
      onClick: onUseHeartPotion,
      label: t.consumables.heart_potion.name,
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M12 21l-1.4-1.28C5.6 15.2 2.5 12.4 2.5 8.8 2.5 5.9 4.7 3.7 7.6 3.7c1.65 0 3.25.8 4.4 2.05C13.15 4.5 14.75 3.7 16.4 3.7c2.9 0 5.1 2.2 5.1 5.1 0 3.6-3.1 6.4-8.1 10.92L12 21z"
            fill="#FB7185"
            stroke="#BE123C"
            strokeWidth="1.5"
          />
          <path d="M12 8v5M9.5 10.5h5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: 'shockwave',
      count: consumables.shockwave,
      onClick: onUseShockwave,
      label: t.consumables.shockwave.name,
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"
            fill="#34D399"
            stroke="#047857"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <div
      className="relative w-full pb-4 pt-2 px-3 sm:px-4 flex flex-col items-center gap-2 shrink-0 z-20"
      style={{ backgroundColor: theme.canvasBg }}
    >
      <div className="flex items-center justify-center gap-2.5 sm:gap-4">
        {tools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={tool.onClick}
            title={tool.label}
            aria-label={`${tool.label} (${tool.count})`}
            data-testid={`tool-${tool.id}`}
            className="relative w-11 h-11 sm:w-13 sm:h-13 rounded-full border shadow-sm flex items-center justify-center transition-transform active:scale-92 hover:-translate-y-0.5 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: tool.active ? theme.accentColor : theme.borderColor,
              boxShadow: tool.active
                ? `0 0 0 3px ${theme.accentColor}33`
                : '0 4px 14px rgba(15, 23, 42, 0.08)',
              opacity: tool.disabled ? 0.55 : 1,
            }}
          >
            {tool.renderIcon()}
            <span
              className="absolute -top-1 -right-1 min-w-[18px] sm:min-w-[20px] h-[18px] sm:h-5 px-1 rounded-full text-[10px] sm:text-[11px] font-mono-num font-bold flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: tool.count > 0 ? theme.accentColor : '#64748B',
                color: tool.count > 0 ? accentText : '#FFFFFF',
              }}
            >
              {tool.count}
            </span>
          </button>
        ))}
      </div>

      <p className="hidden sm:block text-[11px] font-medium" style={{ color: theme.mutedTextColor }}>
        {t.controlHintPlay}
      </p>
    </div>
  );
};

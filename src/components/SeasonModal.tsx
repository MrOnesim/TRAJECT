import React from 'react';
import { CalendarRange, CheckCircle2, Coins, Crown, Gem, Gift, Lock, Play, Star, X } from 'lucide-react';
import { BoardTheme, PlayerProgress, SeasonReward } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  SEASON_MAX_TIERS,
  SEASON_PREMIUM_CREDIT_COST,
  SEASON_TIERS,
  SEASON_XP_PER_TIER,
} from '../game/shopData';
import { getSeasonTier, hasSeasonPremiumAccess } from '../game/rules';

interface SeasonModalProps {
  open: boolean;
  progress: PlayerProgress;
  weekKey: string;
  theme: BoardTheme;
  onClose: () => void;
  onStartWeekly: () => void;
  onUnlockSeasonVip: () => void;
  onClaimReward: (tier: number, track: 'free' | 'premium') => void;
}

export const SeasonModal: React.FC<SeasonModalProps> = ({
  open,
  progress,
  weekKey,
  theme,
  onClose,
  onStartWeekly,
  onUnlockSeasonVip,
  onClaimReward,
}) => {
  if (!open) return null;

  const t = TRANSLATIONS[progress.language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  const currentTier = getSeasonTier(progress.seasonXp);
  const vipActive = hasSeasonPremiumAccess(progress);
  const maxTotalXp = SEASON_MAX_TIERS * SEASON_XP_PER_TIER;
  const pct = Math.min(100, Math.round((progress.seasonXp / maxTotalXp) * 100));

  const weeklyDone = progress.stats.weeklyCompletedWeeks?.includes(weekKey) ?? false;
  const weeklyBest = progress.stats.weeklyBestTimes?.[`${weekKey}_${progress.selectedDifficulty}`];

  const formatReward = (reward: SeasonReward) => {
    if (reward.kind === 'coins') {
      return `+${reward.amount} ${t.coinsLabel}`;
    }
    if (reward.kind === 'credits') {
      return `+${reward.amount} ${t.creditsLabel}`;
    }
    if (reward.kind === 'consumable' && reward.consumableId) {
      return `${reward.amount}× ${t.consumables[reward.consumableId].name}`;
    }
    return '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-label={t.seasonTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
        onClick={(e) => e.stopPropagation()}
        data-testid="season-modal"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b shrink-0"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(167, 139, 250, 0.16)', color: '#A78BFA' }}
            >
              <Star className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold truncate">{t.seasonTitle}</h2>
              <p className="text-xs truncate" style={{ color: theme.mutedTextColor }}>
                {t.seasonSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border transition-transform active:scale-95 cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Weekly Challenge Spotlight Card */}
          <div
            className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              backgroundColor: theme.canvasBg,
              borderColor: weeklyDone ? '#10B981' : theme.accentColor,
            }}
            data-testid="weekly-challenge-card"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold" style={{ color: theme.accentColor }}>
                  <CalendarRange className="w-4 h-4" />
                  {t.weeklyTitle} · {weekKey}
                </span>
                {weeklyDone && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    {t.weeklyDoneBadge}
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: theme.mutedTextColor }}>
                {t.weeklySubtitle}
              </p>
              {typeof weeklyBest === 'number' && (
                <p className="text-xs font-mono-num font-semibold text-amber-400">
                  {t.weeklyBestLabel}: {weeklyBest}s ({t.difficulties[progress.selectedDifficulty]})
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onStartWeekly}
              data-testid="start-weekly-btn"
              className="px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer hover:brightness-110 transition-transform active:scale-95"
              style={{ backgroundColor: theme.accentColor, color: accentText }}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.weeklyPlayBtn}</span>
            </button>
          </div>

          {/* Season XP Progress & VIP Track Unlock */}
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-sm font-bold" style={{ color: theme.textColor }}>
                  {t.seasonTierLabel} {currentTier}/{SEASON_MAX_TIERS}
                </span>
                <span className="text-xs font-mono-num" style={{ color: theme.mutedTextColor }}>
                  ({progress.seasonXp} / {maxTotalXp} XP)
                </span>
              </div>

              {vipActive ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 text-amber-400 text-xs font-bold">
                  <Crown className="w-3.5 h-3.5" />
                  {t.seasonVipActiveBadge}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onUnlockSeasonVip}
                  data-testid="unlock-season-vip-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: 'rgba(251, 191, 36, 0.14)',
                    borderColor: '#F59E0B',
                    color: '#FBBF24',
                  }}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>{t.seasonUnlockVipBtn}</span>
                </button>
              )}
            </div>

            <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: theme.borderColor }}>
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: '#A78BFA' }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-medium" style={{ color: theme.mutedTextColor }}>
              <span>{t.seasonXpLabel}: {progress.seasonXp} XP</span>
              <span>{t.creditsLabel}: {progress.credits} · {SEASON_PREMIUM_CREDIT_COST} {t.creditsLabel} VIP</span>
            </div>
          </div>

          {/* 12 Tiers Dual-Track Grid */}
          <div className="space-y-2.5">
            {SEASON_TIERS.map((tierDef) => {
              const unlocked = currentTier >= tierDef.tier;
              const freeClaimed = progress.claimedSeasonFree.includes(tierDef.tier);
              const vipClaimed = progress.claimedSeasonPremium.includes(tierDef.tier);

              return (
                <div
                  key={tierDef.tier}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-2xl border items-center"
                  style={{
                    backgroundColor: theme.canvasBg,
                    borderColor: unlocked ? theme.accentColor : theme.borderColor,
                    opacity: unlocked ? 1 : 0.72,
                  }}
                  data-testid={`season-tier-${tierDef.tier}`}
                >
                  {/* Tier Badge */}
                  <div className="sm:col-span-2 flex sm:flex-col items-center sm:items-start justify-between gap-1">
                    <span className="font-mono-num text-sm font-bold" style={{ color: theme.accentColor }}>
                      {t.seasonTierLabel} {tierDef.tier}
                    </span>
                    <span className="text-[11px] font-mono-num" style={{ color: theme.mutedTextColor }}>
                      {tierDef.xpRequired} XP
                    </span>
                  </div>

                  {/* Free Track */}
                  <div
                    className="sm:col-span-5 flex items-center justify-between gap-2 p-2.5 rounded-xl border"
                    style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: theme.mutedTextColor }}>
                        {t.seasonFreeTrack}
                      </div>
                      <div className="text-xs font-bold flex items-center gap-1 truncate mt-0.5">
                        {tierDef.freeReward.kind === 'coins' ? (
                          <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : tierDef.freeReward.kind === 'credits' ? (
                          <Gem className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        ) : (
                          <Gift className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                        <span className="truncate">{formatReward(tierDef.freeReward)}</span>
                      </div>
                    </div>

                    {freeClaimed ? (
                      <span className="px-2 py-1 rounded-lg text-[11px] font-bold text-emerald-400 bg-emerald-500/15 shrink-0">
                        {t.claimedLabel}
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onClaimReward(tierDef.tier, 'free')}
                        data-testid={`claim-free-${tierDef.tier}`}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 hover:brightness-110"
                        style={{ backgroundColor: theme.accentColor, color: accentText }}
                      >
                        {t.claimReward}
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: theme.mutedTextColor }} />
                    )}
                  </div>

                  {/* VIP Track */}
                  <div
                    className="sm:col-span-5 flex items-center justify-between gap-2 p-2.5 rounded-xl border"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      borderColor: vipActive ? 'rgba(245, 158, 11, 0.45)' : theme.borderColor,
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        {t.seasonVipTrack}
                      </div>
                      <div className="text-xs font-bold flex items-center gap-1 truncate mt-0.5">
                        {tierDef.premiumReward.kind === 'coins' ? (
                          <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : tierDef.premiumReward.kind === 'credits' ? (
                          <Gem className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        ) : (
                          <Gift className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                        )}
                        <span className="truncate">{formatReward(tierDef.premiumReward)}</span>
                      </div>
                    </div>

                    {vipClaimed ? (
                      <span className="px-2 py-1 rounded-lg text-[11px] font-bold text-emerald-400 bg-emerald-500/15 shrink-0">
                        {t.claimedLabel}
                      </span>
                    ) : unlocked && vipActive ? (
                      <button
                        type="button"
                        onClick={() => onClaimReward(tierDef.tier, 'premium')}
                        data-testid={`claim-vip-${tierDef.tier}`}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 bg-amber-400 text-slate-950 hover:brightness-110"
                      >
                        {t.claimReward}
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400/60" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

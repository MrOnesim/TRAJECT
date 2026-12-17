import React from 'react';
import { Award, Check, Coins, Trophy, X } from 'lucide-react';
import { AchievementId, BoardTheme, Difficulty, PlayerProgress } from '../game/types';
import { ACHIEVEMENTS, countCompletedByDifficulty, isAchievementUnlocked } from '../game/rules';
import { TOTAL_LEVELS } from '../game/levelGenerator';
import { TRANSLATIONS } from '../i18n/translations';

interface TrophiesModalProps {
  open: boolean;
  progress: PlayerProgress;
  theme: BoardTheme;
  onClose: () => void;
  onClaimAchievement: (id: AchievementId) => void;
}

export const TrophiesModal: React.FC<TrophiesModalProps> = ({
  open,
  progress,
  theme,
  onClose,
  onClaimAchievement,
}) => {
  const t = TRANSLATIONS[progress.language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  if (!open) return null;

  const freed = progress.stats.totalArrowsFreed;
  const totalMistakes = progress.stats.totalMistakes ?? 0;
  const accuracyPct =
    freed + totalMistakes > 0 ? Math.round((freed / (freed + totalMistakes)) * 100) : 100;
  const completedCount = progress.stats.levelsCompletedCount ?? 0;
  const avgSec =
    completedCount > 0 ? Math.round((progress.stats.totalPlayTimeSec ?? 0) / completedCount) : 0;

  const diffCounts = countCompletedByDifficulty(progress);
  const difficulties: Difficulty[] = ['easy', 'normal', 'hard'];

  const statTiles = [
    { label: t.statArrowsFreed, value: freed },
    { label: t.statAccuracy, value: `${accuracyPct}%` },
    { label: t.statAvgTime, value: avgSec > 0 ? `${avgSec}s` : '—' },
    { label: t.statBestCombo, value: `${progress.stats.bestCombo}×` },
    { label: t.statBestBlitz, value: progress.stats.bestBlitzScore },
    { label: t.statEndlessWave, value: progress.stats.bestEndlessWave ?? 0 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-label={t.trophiesTitle}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-3xl border shadow-xl flex flex-col overflow-hidden animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between gap-4"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-amber-500 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-bold">{t.trophiesTitle}</h2>
              <p className="text-xs mt-0.5" style={{ color: theme.mutedTextColor }}>
                {t.trophiesSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border cursor-pointer hover:opacity-80"
            style={{ borderColor: theme.borderColor, color: theme.mutedTextColor }}
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Detailed Player Stats Strip */}
        <div
          className="px-6 py-4 border-b space-y-3"
          style={{ borderColor: theme.borderColor, backgroundColor: theme.canvasBg }}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {statTiles.map((tile) => (
              <div
                key={tile.label}
                className="p-2.5 rounded-2xl border text-center"
                style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
              >
                <div className="font-mono-num text-lg sm:text-xl font-bold">{tile.value}</div>
                <div className="text-[11px] font-medium mt-0.5" style={{ color: theme.mutedTextColor }}>
                  {tile.label}
                </div>
              </div>
            ))}
          </div>

          {/* Progression by Difficulty */}
          <div
            className="p-3 rounded-2xl border space-y-2"
            style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.mutedTextColor }}>
              {t.difficultyProgressTitle}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {difficulties.map((d) => {
                const count = diffCounts[d];
                const pct = Math.min(100, Math.round((count / TOTAL_LEVELS) * 100));
                return (
                  <div key={d} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{t.difficulties[d]}</span>
                      <span className="font-mono-num" style={{ color: theme.mutedTextColor }}>
                        {count}/{TOTAL_LEVELS}
                      </span>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: theme.borderColor }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: theme.accentColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Achievements List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {ACHIEVEMENTS.map((ach) => {
            const info = t.achievements[ach.id];
            const unlocked = isAchievementUnlocked(progress, ach.id);
            const claimed = progress.claimedAchievements.includes(ach.id);

            return (
              <div
                key={ach.id}
                className="p-4 rounded-2xl border flex items-center justify-between gap-4"
                style={{
                  backgroundColor: theme.canvasBg,
                  borderColor: unlocked && !claimed ? theme.accentColor : theme.borderColor,
                }}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Award
                    className="w-5 h-5 mt-0.5 shrink-0"
                    style={{ color: unlocked ? '#F59E0B' : theme.mutedTextColor }}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold">{info.name}</h3>
                    <p className="text-xs mt-0.5" style={{ color: theme.mutedTextColor }}>
                      {info.desc}
                    </p>
                  </div>
                </div>

                {claimed ? (
                  <span
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0"
                    style={{ color: '#10B981' }}
                  >
                    <Check className="w-4 h-4" />
                    <span>{t.claimedLabel}</span>
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => onClaimAchievement(ach.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer hover:brightness-110"
                    style={{ backgroundColor: theme.accentColor, color: accentText }}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>
                      {t.claimReward} +{ach.rewardCoins}
                    </span>
                  </button>
                ) : (
                  <span
                    className="text-xs font-mono-num font-semibold shrink-0"
                    style={{ color: theme.mutedTextColor }}
                  >
                    +{ach.rewardCoins}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

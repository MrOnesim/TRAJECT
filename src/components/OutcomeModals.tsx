import React, { useEffect, useState } from 'react';
import { ArrowRight, Coins, Crown, Film, Gem, Ghost, Home, Play, RotateCcw, Star } from 'lucide-react';
import { BoardTheme, LanguageCode, RunSummary } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { TOTAL_LEVELS } from '../game/levelGenerator';
import { pickCoachLine, resolveOutcomeCoach } from '../game/coach';
import { soundEngine } from '../game/audio';
import { MascotCoachCard } from './MascotCoach';

interface PauseModalProps {
  open: boolean;
  language: LanguageCode;
  levelNumber: number;
  theme: BoardTheme;
  onResume: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  language,
  levelNumber,
  theme,
  onResume,
  onRestart,
  onBackToTitle,
}) => {
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label={t.pauseTitle}
    >
      <div
        className="w-full max-w-sm rounded-3xl border shadow-xl p-6 text-center space-y-5 animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.mutedTextColor }}>
            {levelNumber > 0 ? `${t.levelPrefix} ${levelNumber}` : t.appName}
          </p>
          <h2 className="font-display text-2xl font-bold mt-1">{t.pauseTitle}</h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: theme.accentColor, color: accentText }}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.resume}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.restart}</span>
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-3 rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor, color: theme.mutedTextColor }}
          >
            <Home className="w-4 h-4" />
            <span>{t.backToTitle}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  summary: RunSummary | null;
  language: LanguageCode;
  coins: number;
  theme: BoardTheme;
  onNextLevel: () => void;
  onRetry: () => void;
  onRevive: () => void;
  onOpenReplay?: () => void;
  onBackToTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  summary,
  language,
  coins,
  theme,
  onNextLevel,
  onRetry,
  onRevive,
  onOpenReplay,
  onBackToTitle,
}) => {
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  const [coachTapCount, setCoachTapCount] = useState(0);

  useEffect(() => {
    setCoachTapCount(0);
  }, [summary]);

  if (!summary) return null;

  const isBlitz = summary.mode === 'blitz';
  const isEndless = summary.mode === 'endless';
  const isZen = summary.mode === 'zen';
  const canAdvance = summary.mode === 'campaign' && summary.won && summary.levelNumber < TOTAL_LEVELS;
  const canRevive = !isBlitz && !isEndless && !isZen && !summary.won && !summary.bossMovesOut && coins >= 40;

  const kicker =
    summary.mode === 'daily'
      ? t.dailyTitle
      : summary.mode === 'weekly'
      ? `${t.weeklyTitle} · ${t.difficulties[summary.difficulty]}`
      : summary.mode === 'zen'
      ? `${t.zenTitle} · #${summary.levelNumber}`
      : summary.mode === 'blitz'
      ? t.blitzTitle
      : summary.mode === 'endless'
      ? t.endlessTitle
      : summary.mode === 'custom'
      ? t.editorTitle
      : `${t.levelPrefix} ${summary.levelNumber} · ${t.difficulties[summary.difficulty]}`;

  const heading = isBlitz
    ? t.blitzOverTitle
    : isEndless
    ? t.endlessOverTitle
    : summary.won
    ? t.victoryTitle
    : summary.bossMovesOut
    ? t.bossMovesOutTitle
    : t.gameOverTitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div
        className="w-full max-w-md rounded-3xl border shadow-xl p-6 text-center space-y-5 animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.mutedTextColor }}>
            {kicker}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">{heading}</h2>
        </div>

        {summary.won && !isBlitz && !isEndless && (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center justify-center gap-2" aria-label={`${summary.starsEarned} / 3`}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 transition-transform ${
                    summary.starsEarned >= s ? 'animate-victory-star' : ''
                  }`}
                  style={{ animationDelay: `${(s - 1) * 110}ms` }}
                  fill={summary.starsEarned >= s ? '#F59E0B' : 'transparent'}
                  stroke={summary.starsEarned >= s ? '#F59E0B' : theme.mutedTextColor}
                />
              ))}
            </div>
            {(summary.bossChestEarned ?? 0) > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-amber-400">
                <div className="inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>
                    {t.bossChestLabel}: +{summary.bossChestEarned} {t.coinsLabel}
                  </span>
                </div>
                {(summary.bossCreditsEarned ?? 0) > 0 && (
                  <div className="inline-flex items-center gap-1 text-sky-400" data-testid="boss-credits-earned">
                    <Gem className="w-3.5 h-3.5" />
                    <span>
                      +{summary.bossCreditsEarned} {t.creditsLabel}
                    </span>
                  </div>
                )}
              </div>
            )}

            {(summary.ghostBeaten || (summary.seasonXpEarned ?? 0) > 0 || (summary.weeklyCreditsEarned ?? 0) > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                {summary.ghostBeaten && (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/50"
                    data-testid="ghost-beaten-badge"
                  >
                    <Ghost className="w-3.5 h-3.5" />
                    <span>{t.ghostRecordBeaten}</span>
                  </span>
                )}
                {(summary.seasonXpEarned ?? 0) > 0 && (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-400/50"
                    data-testid="season-xp-earned-badge"
                  >
                    +{summary.seasonXpEarned} {t.seasonXpEarnedStat}
                  </span>
                )}
                {(summary.weeklyCreditsEarned ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/50">
                    <Gem className="w-3.5 h-3.5" />
                    +{summary.weeklyCreditsEarned} {t.creditsLabel}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {(() => {
          const baseCoach = resolveOutcomeCoach(summary);
          const moodCycle = ['happy', 'hyped', 'impressed', 'cheeky', 'encouraging'] as const;
          const displayMood =
            coachTapCount > 0 ? moodCycle[(coachTapCount + summary.levelNumber) % moodCycle.length] : baseCoach.mood;
          const quote = pickCoachLine(
            t.coach[baseCoach.category],
            summary.levelNumber + summary.elapsedSec + summary.arrowsCleared + coachTapCount
          );

          return (
            <div data-testid={!summary.won ? 'defeat-encouragement' : 'victory-coach-wrap'}>
              <MascotCoachCard
                variant="outcome"
                testId="outcome-mascot-coach"
                name={t.coach.name}
                quote={quote}
                mood={displayMood}
                tapHint={t.coach.tapHint}
                reactionKey={coachTapCount}
                theme={theme}
                onTap={() => {
                  const next = coachTapCount + 1;
                  const nextMood = moodCycle[(next + summary.levelNumber) % moodCycle.length];
                  soundEngine.playCoachChirp(nextMood);
                  setCoachTapCount(next);
                }}
              />
            </div>
          );
        })()}

        <div className="grid grid-cols-3 gap-2.5">
          <div
            className="p-3 rounded-2xl border"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <div className="text-[11px] font-medium" style={{ color: theme.mutedTextColor }}>
              {isBlitz ? t.boardsClearedStat : isEndless ? t.endlessWaveStat : t.timeStat}
            </div>
            <div className="font-mono-num text-lg font-bold mt-0.5">
              {isBlitz
                ? summary.blitzBoardsCleared ?? 0
                : isEndless
                ? summary.endlessWaveReached ?? 1
                : `${summary.elapsedSec}s`}
            </div>
          </div>

          <div
            className="p-3 rounded-2xl border"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <div className="text-[11px] font-medium" style={{ color: theme.mutedTextColor }}>
              {isBlitz
                ? t.comboStat
                : isEndless
                ? t.arrowsClearedStat
                : summary.won
                ? t.mistakesStat
                : t.arrowsClearedStat}
            </div>
            <div className="font-mono-num text-lg font-bold mt-0.5">
              {isBlitz
                ? `${summary.maxCombo}×`
                : isEndless
                ? summary.arrowsCleared
                : summary.won
                ? summary.mistakes
                : `${summary.arrowsCleared}/${summary.totalArrows}`}
            </div>
          </div>

          <div
            className="p-3 rounded-2xl border"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <div className="text-[11px] font-medium" style={{ color: theme.mutedTextColor }}>
              {t.coinsEarnedStat}
            </div>
            <div className="font-mono-num text-lg font-bold mt-0.5 flex items-center justify-center gap-1 text-amber-500">
              <Coins className="w-4 h-4" />
              <span>+{summary.coinsEarned}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {summary.won && !isBlitz ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={canAdvance || isZen ? onNextLevel : onRetry}
                className="w-full py-3.5 rounded-2xl font-bold text-base flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"
                style={{ backgroundColor: theme.accentColor, color: accentText }}
              >
                <span>{isZen ? t.zenNextBoard : canAdvance ? t.nextLevel : t.restart}</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              {summary.replayAvailable && onOpenReplay && (
                <button
                  type="button"
                  onClick={onOpenReplay}
                  data-testid="watch-replay-btn"
                  className="w-full py-2.5 rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"
                  style={{
                    backgroundColor: theme.canvasBg,
                    borderColor: theme.accentColor,
                    color: theme.accentColor,
                  }}
                >
                  <Film className="w-4 h-4" />
                  <span>{t.watchReplayBtn}</span>
                </button>
              )}
            </>
          ) : (
            <>
              {canRevive && (
                <button
                  type="button"
                  onClick={onRevive}
                  className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: '#F43F5E' }}
                >
                  <span>{t.reviveWithCoins}</span>
                </button>
              )}
              <button
                type="button"
                data-start="true"
                onClick={onRetry}
                className="w-full py-3.5 rounded-2xl font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                style={{ backgroundColor: theme.accentColor, color: accentText }}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.tryAgain}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-2.5 rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor, color: theme.mutedTextColor }}
          >
            <Home className="w-4 h-4" />
            <span>{t.backToTitle}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

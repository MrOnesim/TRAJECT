import React, { useEffect, useState } from 'react';
import { Crown, Lock, Star, Unlock, X } from 'lucide-react';
import {
  BoardTheme,
  Difficulty,
  PlayerProgress,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { TOTAL_LEVELS, getLevelBlueprint, isBossLevel } from '../game/levelGenerator';
import { getChapterMastery, hasPremiumFeature } from '../game/rules';

interface LevelSelectModalProps {
  open: boolean;
  progress: PlayerProgress;
  currentLevel: number;
  theme: BoardTheme;
  onClose: () => void;
  onSelectLevel: (level: number) => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onToggleFreePlay: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  open,
  progress,
  currentLevel,
  theme,
  onClose,
  onSelectLevel,
  onSelectDifficulty,
  onToggleFreePlay,
}) => {
  const t = TRANSLATIONS[progress.language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  const [selectedChapter, setSelectedChapter] = useState<number>(
    Math.floor((currentLevel - 1) / 10)
  );

  useEffect(() => {
    if (open) {
      setSelectedChapter(Math.floor((currentLevel - 1) / 10));
    }
  }, [open, currentLevel]);

  if (!open) return null;

  const difficulties: Difficulty[] = ['normal', 'hard'];
  const startLvl = selectedChapter * 10 + 1;
  const levelsInChapter = Array.from({ length: 10 }, (_, idx) => startLvl + idx);
  const selectedMastery = getChapterMastery(progress, selectedChapter, progress.selectedDifficulty);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label={t.levelMapTitle}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] rounded-3xl border shadow-xl flex flex-col overflow-hidden animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {/* Modal Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between gap-4"
          style={{ borderColor: theme.borderColor }}
        >
          <div>
            <h2 className="font-display text-xl font-bold">{t.levelMapTitle}</h2>
            <p className="text-xs font-medium mt-0.5" style={{ color: theme.mutedTextColor }}>
              {t.levels} · {t.starsCollected}:{' '}
              <span className="font-mono-num font-bold" style={{ color: theme.textColor }}>
                {Object.entries(progress.completed).reduce(
                  (a, [k, r]) => (k.startsWith('normal_') || k.startsWith('hard_') ? a + r.stars : a),
                  0
                )}{' '}
                / {TOTAL_LEVELS * 6}
              </span>
            </p>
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

        {/* Difficulty + Free Play Controls */}
        <div
          className="px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: theme.borderColor, backgroundColor: theme.canvasBg }}
        >
          <div className="flex items-center gap-1 p-1 rounded-xl border" style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}>
            {difficulties.map((d) => {
              const active = d === progress.selectedDifficulty;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDifficulty(d)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: active ? theme.accentColor : 'transparent',
                    color: active ? accentText : theme.mutedTextColor,
                  }}
                >
                  {t.difficulties[d]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleFreePlay}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: progress.freePlayAllLevels ? `${theme.accentColor}18` : theme.surfaceBg,
              borderColor: progress.freePlayAllLevels ? theme.accentColor : theme.borderColor,
              color: progress.freePlayAllLevels ? theme.accentColor : theme.textColor,
            }}
            title={t.freePlayHint}
          >
            {progress.freePlayAllLevels ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{t.freePlayToggle}</span>
          </button>
        </div>

        {/* Chapters + 10-Level Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col md:grid md:grid-cols-12 gap-4 sm:gap-5 min-h-0">
          {/* Chapter Selector Sidebar */}
          <div className="shrink-0 md:col-span-4 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-x-visible md:max-h-[58vh] md:overflow-y-auto md:pr-1.5 pb-1.5 md:pb-0">
            {t.chapters.map((chapTitle, idx) => {
              const active = idx === selectedChapter;
              const mastery = getChapterMastery(progress, idx, progress.selectedDifficulty);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedChapter(idx)}
                  className="text-left px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: active ? theme.accentColor : 'transparent',
                    borderColor: active ? theme.accentColor : theme.borderColor,
                    color: active ? accentText : theme.textColor,
                  }}
                >
                  <span className="truncate">{chapTitle}</span>
                  <span
                    className="font-mono-num text-[11px] font-bold shrink-0"
                    style={{ color: active ? accentText : mastery.earnedStars > 0 ? '#D97706' : theme.mutedTextColor }}
                  >
                    ★ {mastery.earnedStars}/30
                  </span>
                </button>
              );
            })}
          </div>

          {/* 10 Levels in Selected Chapter */}
          <div className="md:col-span-8 flex flex-col gap-3 content-start">
            <div
              className="px-4 py-3 rounded-2xl border flex flex-col gap-2"
              style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
              data-testid="chapter-mastery-banner"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span>
                  {t.chapters[selectedChapter]} · <span style={{ color: theme.mutedTextColor }}>{t.chapterMasteryTitle}</span>
                </span>
                <span className="font-mono-num font-bold text-amber-500 shrink-0">
                  ★ {selectedMastery.earnedStars}/{selectedMastery.maxStars} · {selectedMastery.completedLevels}/10
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: theme.borderColor }}>
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${Math.round((selectedMastery.earnedStars / selectedMastery.maxStars) * 100)}%`,
                    backgroundColor: '#F59E0B',
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 content-start">
              {levelsInChapter.map((lvl) => {
                const bp = getLevelBlueprint(lvl, progress.selectedDifficulty);
                const unlocked =
                  progress.freePlayAllLevels ||
                  hasPremiumFeature(progress, 'all_access_500') ||
                  lvl <= progress.highestUnlockedLevel;
                const rec = progress.completed[`${progress.selectedDifficulty}_${lvl}`];
                const isCurrent = lvl === currentLevel;
                const isBoss = isBossLevel(lvl);

                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(lvl)}
                    data-level-card={lvl}
                    className="p-2.5 sm:p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:brightness-98"
                    style={{
                      backgroundColor: isCurrent ? `${theme.accentColor}12` : theme.canvasBg,
                      borderColor: isBoss ? '#F59E0B' : isCurrent ? theme.accentColor : theme.borderColor,
                    }}
                  >
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="font-mono-num text-xs sm:text-base font-bold truncate">
                          {t.levelPrefix} {lvl}
                        </span>
                        {isBoss && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold uppercase text-amber-500 shrink-0">
                            <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            {t.bossBadge}
                          </span>
                        )}
                      </div>
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: theme.mutedTextColor }} />
                      ) : (
                        <div className="flex items-center gap-0.5 shrink-0" aria-label={`${rec?.stars ?? 0} stars`}>
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                              fill={(rec?.stars ?? 0) >= s ? '#F59E0B' : 'transparent'}
                              stroke={(rec?.stars ?? 0) >= s ? '#F59E0B' : theme.mutedTextColor}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs" style={{ color: theme.mutedTextColor }}>
                      <span className="truncate font-medium">{t.models[bp.modelId]}</span>
                      <span className="font-mono-num shrink-0">
                        {bp.targetArrows} {t.arrowsUnit} · {bp.cols}×{bp.rows}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

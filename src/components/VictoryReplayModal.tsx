import React, { useEffect, useMemo, useState } from 'react';
import { FastForward, Film, Pause, Play, RotateCcw, X } from 'lucide-react';
import { ArrowEntity, BoardTheme, LanguageCode, ReplayStep } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { computeEscapingArrowFrame } from '../game/arrowMotion';

interface VictoryReplayModalProps {
  open: boolean;
  language: LanguageCode;
  cols: number;
  rows: number;
  initialArrows: ArrowEntity[];
  steps: ReplayStep[];
  theme: BoardTheme;
  onClose: () => void;
}

export const VictoryReplayModal: React.FC<VictoryReplayModalProps> = ({
  open,
  language,
  cols,
  rows,
  initialArrows,
  steps,
  theme,
  onClose,
}) => {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<1 | 2>(1);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      setPlaying(true);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !playing) return;
    if (stepIndex >= steps.length) {
      setPlaying(false);
      return;
    }

    const intervalMs = speed === 2 ? 220 : 420;
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(steps.length, prev + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [open, playing, stepIndex, steps.length, speed]);

  const cellSize = useMemo(() => {
    const maxDim = Math.max(cols, rows);
    if (maxDim <= 10) return 34;
    if (maxDim <= 14) return 28;
    if (maxDim <= 18) return 22;
    return 18;
  }, [cols, rows]);

  const padding = 24;
  const svgWidth = padding * 2 + Math.max(1, cols - 1) * cellSize;
  const svgHeight = padding * 2 + Math.max(1, rows - 1) * cellSize;
  const strokeW = Math.max(3, cellSize * 0.16);

  const clearedIds = useMemo(() => {
    const ids = new Set<number>();
    for (let i = 0; i < stepIndex; i++) {
      if (steps[i]) ids.add(steps[i].arrow.id);
    }
    return ids;
  }, [stepIndex, steps]);

  const activeHighlightId = stepIndex < steps.length ? steps[stepIndex]?.arrow.id : null;

  if (!open) return null;

  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      role="dialog"
      aria-modal="true"
      aria-label={t.replayTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
        onClick={(e) => e.stopPropagation()}
        data-testid="victory-replay-modal"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5" style={{ color: theme.accentColor }} />
            <h2 className="font-display text-lg font-bold">{t.replayTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Animated SVG Board Replay */}
        <div className="p-4 flex flex-col items-center justify-center" style={{ backgroundColor: theme.canvasBg }}>
          <div
            className="w-full max-h-[52vh] flex items-center justify-center rounded-2xl border p-3 overflow-hidden"
            style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
          >
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto max-h-[46vh]"
            >
              {Array.from({ length: rows }).map((_, r) =>
                Array.from({ length: cols }).map((__, c) => (
                  <circle
                    key={`${r}-${c}`}
                    cx={padding + c * cellSize}
                    cy={padding + r * cellSize}
                    r={1.7}
                    fill={theme.dotColor}
                    fillOpacity={0.75}
                  />
                ))
              )}

              {initialArrows.map((arrow) => {
                if (clearedIds.has(arrow.id)) return null;
                const isNext = arrow.id === activeHighlightId;
                const frame = computeEscapingArrowFrame(arrow, 0, cellSize, padding, svgWidth, svgHeight);
                const stroke = isNext ? theme.accentColor : theme.arrowColor;
                return (
                  <g key={arrow.id} opacity={isNext ? 1 : 0.85}>
                    <path
                      d={frame.pathD}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={strokeW}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={frame.polygonPoints}
                      fill={stroke}
                      stroke={stroke}
                      strokeWidth={1.2}
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Step Scrubber Bar */}
          <div className="w-full mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono-num" style={{ color: theme.mutedTextColor }}>
              <span>
                {t.replayStepLabel} {stepIndex}/{steps.length}
              </span>
              {stepIndex > 0 && steps[stepIndex - 1] && (
                <span>{(steps[stepIndex - 1].elapsedMs / 1000).toFixed(1)}s</span>
              )}
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: theme.borderColor }}>
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${steps.length > 0 ? Math.round((stepIndex / steps.length) * 100) : 100}%`,
                  backgroundColor: theme.accentColor,
                }}
              />
            </div>
          </div>
        </div>

        {/* Playback Controls */}
        <div
          className="px-5 py-3.5 border-t flex items-center justify-between gap-2"
          style={{ borderColor: theme.borderColor }}
        >
          <button
            type="button"
            onClick={() => {
              setStepIndex(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.replayRestart}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (stepIndex >= steps.length) {
                setStepIndex(0);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
            data-testid="replay-play-pause-btn"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-xs sm:text-sm cursor-pointer"
            style={{ backgroundColor: theme.accentColor, color: accentText }}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{playing ? t.replayPause : t.replayPlay}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
            data-testid="replay-speed-btn"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-mono-num font-bold cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor, color: theme.accentColor }}
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>{speed}×</span>
          </button>
        </div>
      </div>
    </div>
  );
};

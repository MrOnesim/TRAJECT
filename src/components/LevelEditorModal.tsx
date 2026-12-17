import React, { useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, Play, Trash2, Undo2, Upload, X, AlertTriangle } from 'lucide-react';
import { ArrowEntity, BoardTheme, Direction, LanguageCode, Point } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  DIR_VECTORS,
  decodeCustomLevel,
  encodeCustomLevel,
  verifyLevelSolvable,
} from '../game/levelGenerator';

interface LevelEditorModalProps {
  open: boolean;
  language: LanguageCode;
  theme: BoardTheme;
  onClose: () => void;
  onPlayCustom: (cols: number, rows: number, arrows: ArrowEntity[]) => void;
}

const GRID_PRESETS = [
  { label: '7×9', cols: 7, rows: 9 },
  { label: '9×12', cols: 9, rows: 12 },
  { label: '11×15', cols: 11, rows: 15 },
];

function getDirectionFromPoints(prev: Point, next: Point): Direction {
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

export const LevelEditorModal: React.FC<LevelEditorModalProps> = ({
  open,
  language,
  theme,
  onClose,
  onPlayCustom,
}) => {
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  const [cols, setCols] = useState(8);
  const [rows, setRows] = useState(10);
  const [arrows, setArrows] = useState<ArrowEntity[]>([]);
  const [draftCells, setDraftCells] = useState<Point[]>([]);
  const isDraggingRef = useRef(false);
  const [shareInput, setShareInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [importError, setImportError] = useState(false);

  const occupiedMap = useMemo(() => {
    const set = new Set<string>();
    for (const a of arrows) {
      for (const c of a.cells) set.add(`${c.x},${c.y}`);
    }
    return set;
  }, [arrows]);

  const draftSet = useMemo(() => {
    return new Set(draftCells.map((c) => `${c.x},${c.y}`));
  }, [draftCells]);

  const isSolvable = useMemo(() => {
    return arrows.length > 0 && verifyLevelSolvable(arrows, cols, rows);
  }, [arrows, cols, rows]);

  if (!open) return null;

  const commitDraft = (cellsToCommit: Point[]) => {
    if (cellsToCommit.length >= 2) {
      const prev = cellsToCommit[cellsToCommit.length - 2];
      const head = cellsToCommit[cellsToCommit.length - 1];
      const dir = getDirectionFromPoints(prev, head);
      setArrows((prevArrows) => {
        const nextId = prevArrows.reduce((m, a) => Math.max(m, a.id), 0) + 1;
        return [
          ...prevArrows,
          { id: nextId, cells: cellsToCommit, dir, kind: 'standard' },
        ];
      });
    }
    setDraftCells([]);
  };

  const tryStepCell = (x: number, y: number, isStart: boolean) => {
    const key = `${x},${y}`;
    if (occupiedMap.has(key)) return;

    if (isStart) {
      isDraggingRef.current = true;
      setDraftCells([{ x, y }]);
      return;
    }

    if (!isDraggingRef.current || draftCells.length === 0) return;
    if (draftSet.has(key)) return;

    const last = draftCells[draftCells.length - 1];
    const manhattan = Math.abs(x - last.x) + Math.abs(y - last.y);
    if (manhattan === 1) {
      setDraftCells((prev) => [...prev, { x, y }]);
    }
  };

  const handleFinishDrag = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    commitDraft(draftCells);
  };

  const handleCopyCode = () => {
    if (arrows.length === 0) return;
    const code = encodeCustomLevel({ cols, rows, arrows });
    setShareInput(code);
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleImport = () => {
    const decoded = decodeCustomLevel(shareInput);
    if (!decoded) {
      setImportError(true);
      return;
    }
    setImportError(false);
    setCols(decoded.cols);
    setRows(decoded.rows);
    setArrows(decoded.arrows);
    setDraftCells([]);
  };

  const cellSize = 30;
  const pad = 22;
  const svgW = (cols - 1) * cellSize + pad * 2;
  const svgH = (rows - 1) * cellSize + pad * 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-label={t.editorTitle}
      onMouseUp={handleFinishDrag}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] rounded-3xl border shadow-xl flex flex-col overflow-hidden animate-pop-in"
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
          <div>
            <h2 className="font-display text-xl font-bold">{t.editorTitle}</h2>
            <p className="text-xs mt-0.5" style={{ color: theme.mutedTextColor }}>
              {t.editorSubtitle}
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Interactive Dotted Grid Canvas */}
          <div
            className="md:col-span-7 rounded-2xl border p-4 flex flex-col items-center justify-center select-none"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            <p className="text-xs text-center mb-3" style={{ color: theme.mutedTextColor }}>
              {t.editorInstruction}
            </p>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full max-w-[340px] max-h-[380px] h-auto touch-none"
              onMouseLeave={handleFinishDrag}
            >
              {/* Committed arrows */}
              {arrows.map((arrow) => {
                const head = arrow.cells[arrow.cells.length - 1];
                const v = DIR_VECTORS[arrow.dir];
                const hx = pad + head.x * cellSize;
                const hy = pad + head.y * cellSize;
                const pathD = arrow.cells
                  .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${pad + c.x * cellSize} ${pad + c.y * cellSize}`)
                  .join(' ');
                const tipX = hx + v.x * 8;
                const tipY = hy + v.y * 8;
                const px = -v.y * 6;
                const py = v.x * 6;
                const bx = hx - v.x * 4;
                const by = hy - v.y * 4;

                return (
                  <g key={arrow.id}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke={theme.arrowColor}
                      strokeWidth={5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={`${tipX},${tipY} ${bx + px},${by + py} ${bx - px},${by - py}`}
                      fill={theme.arrowColor}
                    />
                  </g>
                );
              })}

              {/* Draft polyline */}
              {draftCells.length > 0 && (
                <path
                  d={draftCells
                    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${pad + c.x * cellSize} ${pad + c.y * cellSize}`)
                    .join(' ')}
                  fill="none"
                  stroke={theme.accentColor}
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Interactive Grid Dots */}
              {Array.from({ length: rows }).map((_, y) =>
                Array.from({ length: cols }).map((__, x) => {
                  const cx = pad + x * cellSize;
                  const cy = pad + y * cellSize;
                  const used = occupiedMap.has(`${x},${y}`) || draftSet.has(`${x},${y}`);
                  return (
                    <g
                      key={`${x}-${y}`}
                      className="cursor-crosshair"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        tryStepCell(x, y, true);
                      }}
                      onMouseEnter={() => tryStepCell(x, y, false)}
                    >
                      <circle cx={cx} cy={cy} r={cellSize * 0.45} fill="transparent" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={used ? 3.5 : 2.6}
                        fill={used ? theme.accentColor : theme.dotColor}
                      />
                    </g>
                  );
                })
              )}
            </svg>
          </div>

          {/* Controls & Share Code */}
          <div className="md:col-span-5 space-y-4">
            {/* Grid Presets */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: theme.mutedTextColor }}>
                {t.editorGridSize}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {GRID_PRESETS.map((preset) => {
                  const active = preset.cols === cols && preset.rows === rows;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setCols(preset.cols);
                        setRows(preset.rows);
                        setArrows([]);
                        setDraftCells([]);
                      }}
                      className="py-2 rounded-xl border text-xs font-mono-num font-bold cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.accentColor : theme.canvasBg,
                        borderColor: active ? theme.accentColor : theme.borderColor,
                        color: active ? accentText : theme.textColor,
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Undo / Clear */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={arrows.length === 0}
                onClick={() => setArrows((prev) => prev.slice(0, -1))}
                className="py-2.5 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
              >
                <Undo2 className="w-4 h-4" />
                <span>{t.editorUndo}</span>
              </button>
              <button
                type="button"
                disabled={arrows.length === 0}
                onClick={() => {
                  setArrows([]);
                  setDraftCells([]);
                }}
                className="py-2.5 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 text-rose-500"
                style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.editorClear}</span>
              </button>
            </div>

            {/* Live Solvability Status */}
            <div
              className="p-3 rounded-2xl border flex items-center gap-2.5 text-xs font-semibold"
              style={{
                backgroundColor: theme.canvasBg,
                borderColor: isSolvable ? '#10B981' : theme.borderColor,
                color: arrows.length === 0 ? theme.mutedTextColor : isSolvable ? '#10B981' : '#F59E0B',
              }}
            >
              {isSolvable ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>
                {arrows.length === 0
                  ? `${t.arrowsLeftLabel}: 0`
                  : isSolvable
                  ? t.editorSolvable
                  : t.editorUnsolvable}
              </span>
            </div>

            {/* Playtest CTA */}
            <button
              type="button"
              disabled={!isSolvable}
              onClick={() => onPlayCustom(cols, rows, arrows)}
              className="w-full py-3 rounded-2xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{ backgroundColor: theme.accentColor, color: accentText }}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.editorPlayTest}</span>
            </button>

            {/* Share Code Export / Import */}
            <div className="pt-2 border-t space-y-2" style={{ borderColor: theme.borderColor }}>
              <input
                type="text"
                value={shareInput}
                onChange={(e) => {
                  setShareInput(e.target.value);
                  setImportError(false);
                }}
                placeholder={t.editorSharePlaceholder}
                className="w-full px-3 py-2 rounded-xl border text-xs font-mono-num"
                style={{
                  backgroundColor: theme.canvasBg,
                  borderColor: importError ? '#EF4444' : theme.borderColor,
                  color: theme.textColor,
                }}
              />
              {importError && <p className="text-[11px] text-rose-500 font-semibold">{t.editorImportError}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={arrows.length === 0}
                  onClick={handleCopyCode}
                  className="py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                  style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.editorCopied : t.editorCopyCode}</span>
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  className="py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.editorImport}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ArrowEntity,
  ArrowKind,
  ArrowStyleId,
  BoardTheme,
  Direction,
  LevelModelId,
  Point,
  TrailEffectId,
} from '../game/types';
import {
  DIR_VECTORS,
  computeArrowExitResult,
  isCellInModelMask,
  rotateDirCW,
} from '../game/levelGenerator';
import { computeEscapingArrowFrame, computePortalWrapGhost } from '../game/arrowMotion';

export interface EscapingArrowState {
  arrow: ArrowEntity;
  startedAt: number;
}

export interface ParticleBurst {
  id: number;
  x: number;
  y: number;
  dir: Direction;
  color: string;
}

interface PuzzleBoardProps {
  cols: number;
  rows: number;
  modelId: LevelModelId;
  arrows: ArrowEntity[];
  escapingArrows: EscapingArrowState[];
  particles: ParticleBurst[];
  blockedArrowId: number | null;
  blockedPoint: Point | null;
  hintedArrowId: number | null;
  rulerActive: boolean;
  radarActive?: boolean;
  tacticalScopeOwned: boolean;
  comboBurstPoint?: { id: number; x: number; y: number } | null;
  arrowStyle: ArrowStyleId;
  trailEffect: TrailEffectId;
  boardShakeKey: number;
  theme: BoardTheme;
  zoomResetLabel: string;
  onArrowClick: (arrow: ArrowEntity) => void;
}

function getHeadGeometry(head: Point, dir: Direction, cellSize: number, padding: number) {
  const cx = padding + head.x * cellSize;
  const cy = padding + head.y * cellSize;
  const v = DIR_VECTORS[dir];

  const tipOffset = cellSize * 0.28;
  const baseOffset = cellSize * 0.14;
  const halfWidth = cellSize * 0.22;

  const tipX = cx + v.x * tipOffset;
  const tipY = cy + v.y * tipOffset;
  const baseX = cx - v.x * baseOffset;
  const baseY = cy - v.y * baseOffset;

  const px = -v.y;
  const py = v.x;

  const leftX = baseX + px * halfWidth;
  const leftY = baseY + py * halfWidth;
  const rightX = baseX - px * halfWidth;
  const rightY = baseY - py * halfWidth;

  return {
    cx,
    cy,
    baseX,
    baseY,
    tipX,
    tipY,
    polygonPoints: `${tipX.toFixed(2)},${tipY.toFixed(2)} ${leftX.toFixed(2)},${leftY.toFixed(2)} ${rightX.toFixed(2)},${rightY.toFixed(2)}`,
  };
}

function buildShaftPath(cells: Point[], dir: Direction, cellSize: number, padding: number): string {
  if (cells.length === 0) return '';
  const points = cells.map((c, idx) => {
    if (idx === cells.length - 1) {
      const geom = getHeadGeometry(c, dir, cellSize, padding);
      return { x: geom.baseX, y: geom.baseY };
    }
    return {
      x: padding + c.x * cellSize,
      y: padding + c.y * cellSize,
    };
  });

  return points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');
}

const SPARK_OFFSETS = [
  { angle: -0.7, dist: 28 },
  { angle: -0.35, dist: 38 },
  { angle: 0, dist: 44 },
  { angle: 0.35, dist: 36 },
  { angle: 0.7, dist: 28 },
  { angle: Math.PI, dist: 18 },
];

const PRISM_COLORS = ['#F59E0B', '#EC4899', '#06B6D4', '#10B981', '#8B5CF6', '#3B82F6'];
const ESCAPE_DURATION_MS = 540;

interface EscapingArrowActorProps {
  arrow: ArrowEntity;
  startedAt: number;
  cellSize: number;
  padding: number;
  svgWidth: number;
  svgHeight: number;
  strokeW: number;
  arrowStyle: ArrowStyleId;
  trailEffect: TrailEffectId;
  theme: BoardTheme;
}

const EscapingArrowActor: React.FC<EscapingArrowActorProps> = ({
  arrow,
  startedAt,
  cellSize,
  padding,
  svgWidth,
  svgHeight,
  strokeW,
  arrowStyle,
  trailEffect,
  theme,
}) => {
  const groupRef = useRef<SVGGElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const railRef = useRef<SVGPathElement | null>(null);
  const neonRef = useRef<SVGPathElement | null>(null);
  const polyRef = useRef<SVGPolygonElement | null>(null);
  const tailRef = useRef<SVGCircleElement | null>(null);
  const trail1Ref = useRef<SVGLineElement | null>(null);
  const trail2Ref = useRef<SVGLineElement | null>(null);
  const portalGhostRef = useRef<SVGGElement | null>(null);
  const portalGhostPathRef = useRef<SVGPathElement | null>(null);
  const portalGhostPolyRef = useRef<SVGPolygonElement | null>(null);

  const isPortal = arrow.kind === 'portal';
  const v = DIR_VECTORS[arrow.dir];
  const initialFrame = useMemo(
    () => computeEscapingArrowFrame(arrow, 0, cellSize, padding, svgWidth, svgHeight),
    [arrow, cellSize, padding, svgWidth, svgHeight]
  );
  const initialPortalFrame = useMemo(
    () =>
      isPortal
        ? computePortalWrapGhost(arrow, 0.25, cellSize, padding, svgWidth, svgHeight)
        : null,
    [isPortal, arrow, cellSize, padding, svgWidth, svgHeight]
  );

  const flyColor =
    arrow.kind === 'key'
      ? '#D97706'
      : arrow.kind === 'bounty'
      ? '#10B981'
      : arrow.kind === 'portal'
      ? '#06B6D4'
      : theme.accentColor;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const originTipX = initialFrame.tipX;
    const originTipY = initialFrame.tipY;

    const tick = () => {
      const elapsed = Date.now() - startedAt;
      const u = Math.max(0, Math.min(1, elapsed / ESCAPE_DURATION_MS));
      const frame = computeEscapingArrowFrame(arrow, u, cellSize, padding, svgWidth, svgHeight);

      if (groupRef.current) {
        groupRef.current.style.opacity = frame.opacity.toFixed(3);
      }
      if (pathRef.current) {
        pathRef.current.setAttribute('d', frame.pathD);
      }
      if (railRef.current) {
        railRef.current.setAttribute('d', frame.pathD);
      }
      if (neonRef.current) {
        neonRef.current.setAttribute('d', frame.pathD);
      }
      if (polyRef.current) {
        polyRef.current.setAttribute('points', frame.polygonPoints);
      }
      if (tailRef.current) {
        tailRef.current.setAttribute('cx', frame.tailX.toFixed(2));
        tailRef.current.setAttribute('cy', frame.tailY.toFixed(2));
      }

      if (isPortal) {
        const pFrame = computePortalWrapGhost(arrow, u, cellSize, padding, svgWidth, svgHeight);
        if (portalGhostRef.current) {
          portalGhostRef.current.style.opacity = pFrame.opacity.toFixed(3);
        }
        if (portalGhostPathRef.current) {
          portalGhostPathRef.current.setAttribute('d', pFrame.pathD);
        }
        if (portalGhostPolyRef.current) {
          portalGhostPolyRef.current.setAttribute('points', pFrame.polygonPoints);
        }
      }

      // Dynamic wake trail connecting the launch point toward the flying arrowhead
      const trailTailX = originTipX + (frame.tipX - originTipX) * 0.28;
      const trailTailY = originTipY + (frame.tipY - originTipY) * 0.28;
      const trailHeadX = frame.tipX - v.x * 6;
      const trailHeadY = frame.tipY - v.y * 6;
      const trailOpacity = Math.max(0, (1 - u) * 0.65);

      if (trail1Ref.current) {
        const off = trailEffect === 'prism' ? -3 : 0;
        trail1Ref.current.setAttribute('x1', (trailTailX + v.y * off).toFixed(2));
        trail1Ref.current.setAttribute('y1', (trailTailY - v.x * off).toFixed(2));
        trail1Ref.current.setAttribute('x2', (trailHeadX + v.y * off).toFixed(2));
        trail1Ref.current.setAttribute('y2', (trailHeadY - v.x * off).toFixed(2));
        trail1Ref.current.setAttribute('stroke-opacity', trailOpacity.toFixed(3));
      }
      if (trail2Ref.current) {
        const off = trailEffect === 'prism' ? 3 : 0;
        trail2Ref.current.setAttribute('x1', (trailTailX + v.y * off).toFixed(2));
        trail2Ref.current.setAttribute('y1', (trailTailY - v.x * off).toFixed(2));
        trail2Ref.current.setAttribute('x2', (trailHeadX + v.y * off).toFixed(2));
        trail2Ref.current.setAttribute('y2', (trailHeadY - v.x * off).toFixed(2));
        trail2Ref.current.setAttribute('stroke-opacity', Math.min(1, trailOpacity * 1.15).toFixed(3));
      }

      if (u < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [arrow, isPortal, startedAt, cellSize, padding, svgWidth, svgHeight, initialFrame.tipX, initialFrame.tipY, v.x, v.y, trailEffect]);

  return (
    <g ref={groupRef} data-escaping-arrow={arrow.id}>
      {initialPortalFrame && (
        <>
          <g
            style={{
              transformOrigin: `${initialPortalFrame.entryGateX}px ${initialPortalFrame.entryGateY}px`,
              transformBox: 'view-box',
            }}
            className="animate-portal-gate"
          >
            <ellipse
              cx={initialPortalFrame.entryGateX}
              cy={initialPortalFrame.entryGateY}
              rx={initialPortalFrame.isHorizontal ? 5 : 14}
              ry={initialPortalFrame.isHorizontal ? 14 : 5}
              fill="none"
              stroke="#06B6D4"
              strokeWidth={2.8}
            />
          </g>
          <g
            style={{
              transformOrigin: `${initialPortalFrame.exitGateX}px ${initialPortalFrame.exitGateY}px`,
              transformBox: 'view-box',
            }}
            className="animate-portal-gate"
          >
            <ellipse
              cx={initialPortalFrame.exitGateX}
              cy={initialPortalFrame.exitGateY}
              rx={initialPortalFrame.isHorizontal ? 5 : 14}
              ry={initialPortalFrame.isHorizontal ? 14 : 5}
              fill="none"
              stroke="#22D3EE"
              strokeWidth={2.8}
            />
          </g>
          <g ref={portalGhostRef} style={{ opacity: 0 }} data-portal-wrap={arrow.id}>
            <path
              ref={portalGhostPathRef}
              d={initialPortalFrame.pathD}
              fill="none"
              stroke="#22D3EE"
              strokeWidth={strokeW * 0.9}
              strokeLinecap="round"
              strokeDasharray="6 4"
            />
            <polygon
              ref={portalGhostPolyRef}
              points={initialPortalFrame.polygonPoints}
              fill="#22D3EE"
              stroke="#06B6D4"
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </g>
        </>
      )}
      {trailEffect === 'comet' ? (
        <>
          <line
            ref={trail1Ref}
            x1={initialFrame.tipX}
            y1={initialFrame.tipY}
            x2={initialFrame.tipX}
            y2={initialFrame.tipY}
            stroke="#F59E0B"
            strokeWidth={7}
            strokeOpacity={0.45}
            strokeLinecap="round"
          />
          <line
            ref={trail2Ref}
            x1={initialFrame.tipX}
            y1={initialFrame.tipY}
            x2={initialFrame.tipX}
            y2={initialFrame.tipY}
            stroke="#FDE68A"
            strokeWidth={2.6}
            strokeOpacity={0.75}
            strokeLinecap="round"
          />
        </>
      ) : trailEffect === 'prism' ? (
        <>
          <line
            ref={trail1Ref}
            x1={initialFrame.tipX}
            y1={initialFrame.tipY}
            x2={initialFrame.tipX}
            y2={initialFrame.tipY}
            stroke="#EC4899"
            strokeWidth={2.8}
            strokeOpacity={0.65}
            strokeLinecap="round"
            strokeDasharray="8 5"
          />
          <line
            ref={trail2Ref}
            x1={initialFrame.tipX}
            y1={initialFrame.tipY}
            x2={initialFrame.tipX}
            y2={initialFrame.tipY}
            stroke="#06B6D4"
            strokeWidth={2.8}
            strokeOpacity={0.65}
            strokeLinecap="round"
            strokeDasharray="8 5"
          />
        </>
      ) : trailEffect === 'ripple' ? (
        <>
          <circle
            cx={initialFrame.tipX}
            cy={initialFrame.tipY}
            r={16}
            fill="none"
            stroke={flyColor}
            strokeWidth={2.5}
            className="animate-ping"
          />
          <line
            ref={trail1Ref}
            x1={initialFrame.tipX}
            y1={initialFrame.tipY}
            x2={initialFrame.tipX}
            y2={initialFrame.tipY}
            stroke={flyColor}
            strokeWidth={3}
            strokeOpacity={0.5}
            strokeLinecap="round"
            strokeDasharray="6 6"
          />
        </>
      ) : (
        <line
          ref={trail1Ref}
          x1={initialFrame.tipX}
          y1={initialFrame.tipY}
          x2={initialFrame.tipX}
          y2={initialFrame.tipY}
          stroke={flyColor}
          strokeWidth={3}
          strokeOpacity={0.45}
          strokeLinecap="round"
          strokeDasharray="8 6"
        />
      )}

      {arrowStyle === 'neon_pulse' && (
        <path
          ref={neonRef}
          d={initialFrame.pathD}
          fill="none"
          stroke={flyColor}
          strokeOpacity={0.32}
          strokeWidth={strokeW * 2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      <path
        ref={pathRef}
        d={initialFrame.pathD}
        fill="none"
        stroke={flyColor}
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {arrowStyle === 'double_rail' && (
        <path
          ref={railRef}
          d={initialFrame.pathD}
          fill="none"
          stroke={theme.surfaceBg}
          strokeOpacity={0.85}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      <circle
        ref={tailRef}
        cx={initialFrame.tailX}
        cy={initialFrame.tailY}
        r={strokeW * 0.42}
        fill={flyColor}
        fillOpacity={0.92}
      />

      <polygon
        ref={polyRef}
        points={initialFrame.polygonPoints}
        fill={flyColor}
        stroke={flyColor}
        strokeWidth={arrowStyle === 'calligraphy' ? 2.2 : 1.6}
        strokeLinejoin="round"
      />
    </g>
  );
};

export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({
  cols,
  rows,
  modelId,
  arrows,
  escapingArrows,
  particles,
  blockedArrowId,
  blockedPoint,
  hintedArrowId,
  rulerActive,
  radarActive = false,
  tacticalScopeOwned,
  comboBurstPoint = null,
  arrowStyle,
  trailEffect,
  boardShakeKey,
  theme,
  zoomResetLabel,
  onArrowClick,
}) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 600, h: 640 });
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [justPivotedIds, setJustPivotedIds] = useState<number[]>([]);
  const prevKindsRef = useRef<Map<number, ArrowKind | undefined>>(new Map());

  useEffect(() => {
    const newlyPivoted: number[] = [];
    const nextKinds = new Map<number, ArrowKind | undefined>();
    for (const arrow of arrows) {
      const prevKind = prevKindsRef.current.get(arrow.id);
      if (prevKind === 'pivot' && arrow.kind === 'standard') {
        newlyPivoted.push(arrow.id);
      }
      nextKinds.set(arrow.id, arrow.kind);
    }
    prevKindsRef.current = nextKinds;

    if (newlyPivoted.length > 0) {
      setJustPivotedIds((prev) => [...new Set([...prev, ...newlyPivoted])]);
      const timer = window.setTimeout(() => {
        setJustPivotedIds((prev) => prev.filter((id) => !newlyPivoted.includes(id)));
      }, 320);
      return () => window.clearTimeout(timer);
    }
  }, [arrows]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cellSize = 36;
  const padding = 28;
  const svgWidth = (cols - 1) * cellSize + padding * 2;
  const svgHeight = (rows - 1) * cellSize + padding * 2;

  const availW = Math.max(200, boxSize.w - 40);
  const availH = Math.max(200, boxSize.h - 24);
  const fitScale = Math.min(availW / svgWidth, availH / svgHeight, 1.45);
  const displayW = Math.round(svgWidth * fitScale);
  const displayH = Math.round(svgHeight * fitScale);

  const activeIds = useMemo(() => new Set(arrows.map((a) => a.id)), [arrows]);

  const exitMap = useMemo(() => {
    const map = new Map<number, ReturnType<typeof computeArrowExitResult>>();
    if (!rulerActive && !radarActive && !tacticalScopeOwned && hintedArrowId === null) {
      return map;
    }
    for (const arrow of arrows) {
      map.set(arrow.id, computeArrowExitResult(arrow, arrows, cols, rows));
    }
    return map;
  }, [arrows, cols, rows, rulerActive, radarActive, tacticalScopeOwned, hintedArrowId]);

  const baseStrokeW = Math.max(4.5, cellSize * 0.165);
  const strokeW = arrowStyle === 'calligraphy' ? baseStrokeW * 1.28 : baseStrokeW;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-visible px-4 py-2 z-0"
      data-testid="puzzle-board"
    >
      <div
        key={boardShakeKey}
        className={`relative flex items-center justify-center ${
          boardShakeKey > 0 ? 'animate-board-shake' : ''
        }`}
      >
        <div
          className="relative flex items-center justify-center rounded-3xl border transition-transform duration-150 ease-out"
          style={{
            width: `${displayW}px`,
            height: `${displayH}px`,
            transform: `scale(${zoom})`,
            backgroundColor: theme.surfaceBg,
            borderColor: theme.borderColor,
            boxShadow: theme.isDark
              ? '0 14px 36px rgba(2, 6, 23, 0.45)'
              : '0 10px 30px rgba(15, 23, 42, 0.05)',
          }}
        >
          <svg
            width={displayW}
            height={displayH}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-full select-none overflow-visible"
            role="img"
            aria-label="Puzzle Grid"
          >
            {/* Dotted Grid with Sculpted Model Silhouette Contrast */}
            <g aria-hidden="true" className="pointer-events-none">
              {Array.from({ length: rows }).map((_, y) =>
                Array.from({ length: cols }).map((__, x) => {
                  const inMask = isCellInModelMask(modelId, x, y, cols, rows);
                  return (
                    <circle
                      key={`dot-${x}-${y}`}
                      cx={padding + x * cellSize}
                      cy={padding + y * cellSize}
                      r={inMask ? 2.3 : 1.35}
                      fill={theme.dotColor}
                      fillOpacity={inMask ? 0.95 : 0.34}
                    />
                  );
                })
              )}
            </g>

            {/* Ruler / Tactical Scope Sightlines */}
            <g aria-hidden="true" className="pointer-events-none">
              {arrows.map((arrow) => {
                const isHovered = hoveredId === arrow.id;
                const isHinted = hintedArrowId === arrow.id;
                const showRay = rulerActive || radarActive || isHinted || (tacticalScopeOwned && isHovered);
                if (!showRay) return null;

                const exitInfo = exitMap.get(arrow.id);
                if (!exitInfo) return null;

                const head = arrow.cells[arrow.cells.length - 1];
                const v = DIR_VECTORS[arrow.dir];
                const startX = padding + head.x * cellSize + v.x * (cellSize * 0.3);
                const startY = padding + head.y * cellSize + v.y * (cellSize * 0.3);

                const rayColor = isHinted
                  ? theme.arrowHintColor
                  : arrow.kind === 'portal'
                  ? '#06B6D4'
                  : exitInfo.canEscape
                  ? '#10B981'
                  : theme.rulerColor;

                // For portal arrows that wrap, draw edge-to-edge segments if wrappedPortal is true
                if (arrow.kind === 'portal' && exitInfo.wrappedPortal) {
                  const edgeOutX =
                    v.x !== 0
                      ? v.x > 0
                        ? svgWidth - padding + cellSize * 0.65
                        : padding - cellSize * 0.65
                      : startX;
                  const edgeOutY =
                    v.y !== 0
                      ? v.y > 0
                        ? svgHeight - padding + cellSize * 0.65
                        : padding - cellSize * 0.65
                      : startY;
                  const wrapInX =
                    v.x !== 0
                      ? v.x > 0
                        ? padding - cellSize * 0.65
                        : svgWidth - padding + cellSize * 0.65
                      : startX;
                  const wrapInY =
                    v.y !== 0
                      ? v.y > 0
                        ? padding - cellSize * 0.65
                        : svgHeight - padding + cellSize * 0.65
                      : startY;
                  const wrapEndX = exitInfo.blockingPoint
                    ? padding + exitInfo.blockingPoint.x * cellSize
                    : padding + head.x * cellSize - v.x * (cellSize * 0.35);
                  const wrapEndY = exitInfo.blockingPoint
                    ? padding + exitInfo.blockingPoint.y * cellSize
                    : padding + head.y * cellSize - v.y * (cellSize * 0.35);

                  return (
                    <g key={`ray-${arrow.id}`}>
                      <line
                        x1={startX}
                        y1={startY}
                        x2={edgeOutX}
                        y2={edgeOutY}
                        stroke={rayColor}
                        strokeWidth={isHinted ? 3 : 2}
                        strokeDasharray="6 4"
                        strokeOpacity={0.85}
                      />
                      <line
                        x1={wrapInX}
                        y1={wrapInY}
                        x2={wrapEndX}
                        y2={wrapEndY}
                        stroke={rayColor}
                        strokeWidth={isHinted ? 3 : 2}
                        strokeDasharray="4 4"
                        strokeOpacity={0.65}
                      />
                      {exitInfo.blockingPoint && (
                        <circle
                          cx={wrapEndX}
                          cy={wrapEndY}
                          r={4.2}
                          fill={theme.arrowBlockedColor}
                          fillOpacity={0.85}
                        />
                      )}
                    </g>
                  );
                }

                let endX: number;
                let endY: number;
                if (exitInfo.blockingPoint) {
                  endX = padding + exitInfo.blockingPoint.x * cellSize;
                  endY = padding + exitInfo.blockingPoint.y * cellSize;
                } else {
                  endX = padding + (head.x + v.x * (Math.max(cols, rows) + 0.5)) * cellSize;
                  endY = padding + (head.y + v.y * (Math.max(cols, rows) + 0.5)) * cellSize;
                  endX = Math.max(padding - cellSize * 0.7, Math.min(svgWidth - padding + cellSize * 0.7, endX));
                  endY = Math.max(padding - cellSize * 0.7, Math.min(svgHeight - padding + cellSize * 0.7, endY));
                }

                return (
                  <g key={`ray-${arrow.id}`}>
                    <line
                      x1={startX}
                      y1={startY}
                      x2={endX}
                      y2={endY}
                      stroke={rayColor}
                      strokeWidth={isHinted ? 3 : 2}
                      strokeDasharray={exitInfo.canEscape ? '6 5' : '3 4'}
                      strokeOpacity={isHinted ? 0.9 : rulerActive ? 0.55 : 0.75}
                    />
                    {exitInfo.blockingPoint && (
                      <circle
                        cx={endX}
                        cy={endY}
                        r={4.2}
                        fill={theme.arrowBlockedColor}
                        fillOpacity={0.85}
                      />
                    )}
                  </g>
                );
              })}
            </g>

            {/* Escaping Arrows: True path-following snake extraction + equipped Trail Effect */}
            <g aria-hidden="true" className="pointer-events-none">
              {escapingArrows.map(({ arrow, startedAt }) => (
                <EscapingArrowActor
                  key={`escape-${arrow.id}-${startedAt}`}
                  arrow={arrow}
                  startedAt={startedAt}
                  cellSize={cellSize}
                  padding={padding}
                  svgWidth={svgWidth}
                  svgHeight={svgHeight}
                  strokeW={strokeW}
                  arrowStyle={arrowStyle}
                  trailEffect={trailEffect}
                  theme={theme}
                />
              ))}
            </g>

            {/* Escape Particle Bursts */}
            <g aria-hidden="true">
              {particles.map((burst) => {
                const bx = padding + burst.x * cellSize;
                const by = padding + burst.y * cellSize;
                const v = DIR_VECTORS[burst.dir];
                const baseAngle = Math.atan2(v.y, v.x);
                return (
                  <g key={burst.id} transform={`translate(${bx}, ${by})`}>
                    {SPARK_OFFSETS.map((sp, i) => {
                      const a = baseAngle + sp.angle;
                      const sparkColor =
                        trailEffect === 'prism'
                          ? PRISM_COLORS[i % PRISM_COLORS.length]
                          : trailEffect === 'comet'
                          ? '#F59E0B'
                          : burst.color;
                      return (
                        <circle
                          key={i}
                          cx={0}
                          cy={0}
                          r={trailEffect === 'comet' ? 3.6 : 3}
                          fill={sparkColor}
                          className="animate-particle-burst"
                          style={
                            {
                              '--px': `${(Math.cos(a) * sp.dist).toFixed(1)}px`,
                              '--py': `${(Math.sin(a) * sp.dist).toFixed(1)}px`,
                            } as React.CSSProperties
                          }
                        />
                      );
                    })}
                  </g>
                );
              })}
            </g>

            {/* Active Interactive Arrows */}
            <g>
              {arrows.map((arrow) => {
                const head = arrow.cells[arrow.cells.length - 1];
                const tail = arrow.cells[0];
                const geom = getHeadGeometry(head, arrow.dir, cellSize, padding);
                const d = buildShaftPath(arrow.cells, arrow.dir, cellSize, padding);
                const isBlocked = blockedArrowId === arrow.id;
                const isHinted = hintedArrowId === arrow.id;
                const isHovered = hoveredId === arrow.id;

                const isLocked =
                  arrow.kind === 'locked' &&
                  arrow.unlockById !== undefined &&
                  activeIds.has(arrow.unlockById);
                const isKey = arrow.kind === 'key';
                const isBounty = arrow.kind === 'bounty';
                const isPivot = arrow.kind === 'pivot';
                const isPortal = arrow.kind === 'portal';

                const color = isBlocked
                  ? theme.arrowBlockedColor
                  : isHinted
                  ? theme.arrowHintColor
                  : isKey
                  ? '#D97706'
                  : isBounty
                  ? '#059669'
                  : isPivot
                  ? '#7C3AED'
                  : isPortal
                  ? '#0891B2'
                  : isLocked
                  ? theme.mutedTextColor
                  : isHovered
                  ? theme.arrowHoverColor
                  : theme.arrowColor;

                const tailX = padding + tail.x * cellSize;
                const tailY = padding + tail.y * cellSize;
                const cwVec = isPivot ? DIR_VECTORS[rotateDirCW(arrow.dir)] : null;
                const isJustPivoted = justPivotedIds.includes(arrow.id);

                return (
                  <g
                    key={arrow.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Arrow ${arrow.id} pointing ${arrow.dir}`}
                    data-arrow-id={arrow.id}
                    data-arrow-kind={arrow.kind ?? 'standard'}
                    onClick={() => onArrowClick(arrow)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onArrowClick(arrow);
                      }
                    }}
                    onMouseEnter={() => setHoveredId(arrow.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === arrow.id ? null : prev))}
                    className={`cursor-pointer outline-none ${
                      isBlocked ? 'animate-arrow-shake' : isHinted ? 'animate-hint-pulse' : ''
                    }`}
                  >
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={cellSize * 0.84}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={geom.cx}
                      cy={geom.cy}
                      r={cellSize * 0.44}
                      fill="transparent"
                    />

                    {isJustPivoted && (
                      <circle
                        cx={geom.cx}
                        cy={geom.cy}
                        r={cellSize * 0.42}
                        fill="none"
                        stroke="#7C3AED"
                        strokeWidth={2.4}
                        className="animate-ping"
                      />
                    )}

                    <g
                      className={isJustPivoted ? 'animate-pivot-turn' : ''}
                      style={
                        isJustPivoted
                          ? {
                              transformOrigin: `${geom.cx}px ${geom.cy}px`,
                              transformBox: 'view-box',
                            }
                          : undefined
                      }
                    >
                      {/* Neon Glow Aura (when Neon Pulse arrow style is equipped) */}
                      {arrowStyle === 'neon_pulse' && (
                        <path
                          d={d}
                          fill="none"
                          stroke={color}
                          strokeOpacity={0.28}
                          strokeWidth={strokeW * 2.1}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Subtle Ink Drop Halo for Crisp Separation */}
                      <path
                        d={d}
                        fill="none"
                        stroke={theme.isDark ? '#000000' : '#0F172A'}
                        strokeOpacity={theme.isDark ? 0.25 : 0.07}
                        strokeWidth={strokeW + 2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        transform="translate(1, 1.5)"
                      />

                      {/* Arrow Shaft */}
                      <path
                        d={d}
                        fill="none"
                        stroke={color}
                        strokeWidth={strokeW}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={isLocked ? '5 4' : undefined}
                        style={{ transition: 'stroke 120ms ease' }}
                      />

                      {/* Double Rail inner filament (when Double Rail style is equipped) */}
                      {arrowStyle === 'double_rail' && !isLocked && (
                        <path
                          d={d}
                          fill="none"
                          stroke={theme.surfaceBg}
                          strokeOpacity={0.85}
                          strokeWidth={1.6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Standard / Calligraphy Tail Anchor */}
                      {!isKey && !isBounty && !isLocked && !isPivot && !isPortal && (
                        <circle
                          cx={tailX}
                          cy={tailY}
                          r={arrowStyle === 'calligraphy' ? strokeW * 0.5 : strokeW * 0.42}
                          fill={color}
                          fillOpacity={0.92}
                        />
                      )}

                      {/* Arrowhead */}
                      <polygon
                        points={geom.polygonPoints}
                        fill={color}
                        stroke={color}
                        strokeWidth={arrowStyle === 'calligraphy' ? 2.2 : 1.6}
                        strokeLinejoin="round"
                        style={{ transition: 'fill 120ms ease, stroke 120ms ease' }}
                      />
                    </g>

                    {/* Special Indicator: Gold Key Bow at Tail */}
                    {isKey && (
                      <g aria-hidden="true">
                        <circle
                          cx={tailX}
                          cy={tailY}
                          r={6.5}
                          fill={theme.surfaceBg}
                          stroke="#D97706"
                          strokeWidth={2.4}
                        />
                        <circle cx={tailX} cy={tailY} r={2.2} fill="#D97706" />
                      </g>
                    )}

                    {/* Special Indicator: Bounty Bonus Ring at Tail */}
                    {isBounty && (
                      <g aria-hidden="true">
                        <circle
                          cx={tailX}
                          cy={tailY}
                          r={6}
                          fill="#10B981"
                          stroke={theme.surfaceBg}
                          strokeWidth={1.8}
                        />
                      </g>
                    )}

                    {/* Special Indicator: Pivot Rotation Badge + 90-deg CW preview tick */}
                    {isPivot && (
                      <g aria-hidden="true">
                        <circle
                          cx={tailX}
                          cy={tailY}
                          r={7.5}
                          fill={theme.surfaceBg}
                          stroke="#7C3AED"
                          strokeWidth={2}
                        />
                        <path
                          d={`M ${tailX - 3.2} ${tailY - 1} A 3.4 3.4 0 1 1 ${tailX + 2.2} ${tailY + 2.5}`}
                          fill="none"
                          stroke="#7C3AED"
                          strokeWidth={1.6}
                          strokeLinecap="round"
                        />
                        {cwVec && (
                          <line
                            x1={geom.cx}
                            y1={geom.cy}
                            x2={geom.cx + cwVec.x * (cellSize * 0.36)}
                            y2={geom.cy + cwVec.y * (cellSize * 0.36)}
                            stroke="#7C3AED"
                            strokeWidth={2}
                            strokeDasharray="2.5 2.5"
                            strokeOpacity={0.8}
                          />
                        )}
                      </g>
                    )}

                    {/* Special Indicator: Cyan Portal Ring at Tail */}
                    {isPortal && (
                      <g aria-hidden="true">
                        <circle
                          cx={tailX}
                          cy={tailY}
                          r={7.5}
                          fill={theme.surfaceBg}
                          stroke="#0891B2"
                          strokeWidth={2.2}
                        />
                        <circle
                          cx={tailX}
                          cy={tailY}
                          r={3.5}
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth={1.8}
                        />
                      </g>
                    )}

                    {/* Special Indicator: Padlock Badge near Locked Arrow Tail */}
                    {isLocked && (
                      <g aria-hidden="true" transform={`translate(${tailX - 5.5}, ${tailY - 6})`}>
                        <rect
                          x={1}
                          y={4.5}
                          width={9}
                          height={7}
                          rx={1.5}
                          fill="#F59E0B"
                          stroke={theme.surfaceBg}
                          strokeWidth={1.2}
                        />
                        <path
                          d="M3 4.5V3a2.5 2.5 0 0 1 5 0v1.5"
                          fill="none"
                          stroke="#B45309"
                          strokeWidth={1.6}
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Collision Impact Ring */}
            {blockedPoint && (
              <circle
                cx={padding + blockedPoint.x * cellSize}
                cy={padding + blockedPoint.y * cellSize}
                r={cellSize * 0.36}
                fill="none"
                stroke={theme.arrowBlockedColor}
                strokeWidth={3}
                className="animate-ping"
              />
            )}

            {/* Combo Cheer Radial Halo */}
            {comboBurstPoint && (
              <g
                key={`combo-halo-${comboBurstPoint.id}`}
                transform={`translate(${padding + comboBurstPoint.x * cellSize}, ${padding + comboBurstPoint.y * cellSize})`}
                aria-hidden="true"
                className="pointer-events-none"
              >
                <circle
                  cx={0}
                  cy={0}
                  r={cellSize * 0.55}
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth={3}
                  className="animate-combo-halo"
                />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Corner Zoom Controls */}
      {(cols >= 12 || rows >= 16 || zoom !== 1) && (
        <div
          className="absolute bottom-3 right-4 flex items-center gap-1 p-1 rounded-xl border shadow-xs"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.borderColor,
          }}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: theme.mutedTextColor }}
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
              style={{ color: theme.accentColor }}
              aria-label={zoomResetLabel}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: theme.mutedTextColor }}
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

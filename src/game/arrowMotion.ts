import { ArrowEntity, Direction, Point } from './types';
import { DIR_VECTORS } from './levelGenerator';

export interface EscapingArrowFrame {
  pathD: string;
  polygonPoints: string;
  tailX: number;
  tailY: number;
  tipX: number;
  tipY: number;
  opacity: number;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Slices a polyline from `startArc` to `endArc` (clamped to [0, totalLength]),
 * preserving all intermediate bends so a bent arrow snakes smoothly along its own path.
 */
export function samplePolylineSlice(
  points: Point[],
  startArc: number,
  endArc: number
): Point[] {
  if (points.length < 2) return points;

  const segLengths: number[] = [];
  const cumLengths: number[] = [0];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = dist(points[i], points[i + 1]);
    segLengths.push(len);
    total += len;
    cumLengths.push(total);
  }

  const s = Math.max(0, Math.min(total, startArc));
  const e = Math.max(s, Math.min(total, endArc));

  const interpolateAt = (arc: number): { pt: Point; segIdx: number } => {
    for (let i = 0; i < segLengths.length; i++) {
      const startL = cumLengths[i];
      const endL = cumLengths[i + 1];
      if (arc <= endL + 1e-6 || i === segLengths.length - 1) {
        const len = segLengths[i];
        const t = len <= 1e-6 ? 0 : Math.max(0, Math.min(1, (arc - startL) / len));
        return {
          segIdx: i,
          pt: {
            x: points[i].x + (points[i + 1].x - points[i].x) * t,
            y: points[i].y + (points[i + 1].y - points[i].y) * t,
          },
        };
      }
    }
    return { segIdx: segLengths.length - 1, pt: points[points.length - 1] };
  };

  const startSample = interpolateAt(s);
  const endSample = interpolateAt(e);

  const result: Point[] = [startSample.pt];
  for (let vIdx = startSample.segIdx + 1; vIdx <= endSample.segIdx; vIdx++) {
    const vertex = points[vIdx];
    const prev = result[result.length - 1];
    if (dist(prev, vertex) > 0.05) {
      result.push(vertex);
    }
  }
  const last = result[result.length - 1];
  if (dist(last, endSample.pt) > 0.05 || result.length === 1) {
    result.push(endSample.pt);
  }
  return result;
}

/**
 * Computes exact SVG path, arrowhead polygon, and opacity for a snake-like escaping arrow
 * at normalized time `u` in [0, 1].
 */
export function computeEscapingArrowFrame(
  arrow: ArrowEntity,
  uRaw: number,
  cellSize: number,
  padding: number,
  svgWidth: number,
  svgHeight: number
): EscapingArrowFrame {
  const u = Math.max(0, Math.min(1, uRaw));
  const v = DIR_VECTORS[arrow.dir];
  const cells = arrow.cells;
  const head = cells[cells.length - 1];

  const baseOffset = cellSize * 0.14;
  const tipFromBase = cellSize * 0.42; // 0.14 + 0.28
  const halfWidth = cellSize * 0.22;

  const headCenterX = padding + head.x * cellSize;
  const headCenterY = padding + head.y * cellSize;
  const base0: Point = {
    x: headCenterX - v.x * baseOffset,
    y: headCenterY - v.y * baseOffset,
  };

  const shaftPts: Point[] = cells.map((c, idx) =>
    idx === cells.length - 1
      ? base0
      : { x: padding + c.x * cellSize, y: padding + c.y * cellSize }
  );

  let shaftLen = 0;
  for (let i = 0; i < shaftPts.length - 1; i++) {
    shaftLen += dist(shaftPts[i], shaftPts[i + 1]);
  }
  shaftLen = Math.max(cellSize * 0.4, shaftLen);

  // Compute exact distance needed for the tail to completely clear the SVG board border
  const distToBoardEdge =
    arrow.dir === 'right'
      ? svgWidth - headCenterX
      : arrow.dir === 'left'
      ? headCenterX
      : arrow.dir === 'down'
      ? svgHeight - headCenterY
      : headCenterY;

  const travel = shaftLen + Math.max(120, distToBoardEdge) + 120;
  const runout = travel + 80;
  const endPt: Point = {
    x: base0.x + v.x * runout,
    y: base0.y + v.y * runout,
  };
  const track = [...shaftPts, endPt];

  // Crisp athletic easing: immediate response on frame 1, smooth acceleration off the board
  const eased = 0.3 * u + 0.7 * u * u;
  const startArc = eased * travel;
  const endArc = startArc + shaftLen;

  const sliced = samplePolylineSlice(track, startArc, endArc);
  const pathD = sliced
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');

  const tailPt = sliced[0];
  const tipBasePt = sliced[sliced.length - 1];
  const tipX = tipBasePt.x + v.x * tipFromBase;
  const tipY = tipBasePt.y + v.y * tipFromBase;

  const px = -v.y;
  const py = v.x;
  const leftX = tipBasePt.x + px * halfWidth;
  const leftY = tipBasePt.y + py * halfWidth;
  const rightX = tipBasePt.x - px * halfWidth;
  const rightY = tipBasePt.y - py * halfWidth;

  // Stay 100% opaque while gliding off the board; fade smoothly at the far margin
  const opacity = u < 0.76 ? 1 : Math.max(0, 1 - (u - 0.76) / 0.24);

  return {
    pathD,
    polygonPoints: `${tipX.toFixed(2)},${tipY.toFixed(2)} ${leftX.toFixed(2)},${leftY.toFixed(2)} ${rightX.toFixed(2)},${rightY.toFixed(2)}`,
    tailX: tailPt.x,
    tailY: tailPt.y,
    tipX,
    tipY,
    opacity,
  };
}

export interface PortalWrapFrame {
  entryGateX: number;
  entryGateY: number;
  exitGateX: number;
  exitGateY: number;
  isHorizontal: boolean;
  pathD: string;
  polygonPoints: string;
  opacity: number;
}

export function computePortalWrapGhost(
  arrow: ArrowEntity,
  uRaw: number,
  cellSize: number,
  padding: number,
  svgWidth: number,
  svgHeight: number
): PortalWrapFrame {
  const u = Math.max(0, Math.min(1, uRaw));
  const v = DIR_VECTORS[arrow.dir];
  const head = arrow.cells[arrow.cells.length - 1];
  const headCenterX = padding + head.x * cellSize;
  const headCenterY = padding + head.y * cellSize;
  const isHorizontal = v.x !== 0;

  const entryGateX = isHorizontal
    ? v.x > 0
      ? svgWidth - padding * 0.45
      : padding * 0.45
    : headCenterX;
  const entryGateY = !isHorizontal
    ? v.y > 0
      ? svgHeight - padding * 0.45
      : padding * 0.45
    : headCenterY;

  const exitGateX = isHorizontal
    ? v.x > 0
      ? padding * 0.45
      : svgWidth - padding * 0.45
    : headCenterX;
  const exitGateY = !isHorizontal
    ? v.y > 0
      ? padding * 0.45
      : svgHeight - padding * 0.45
    : headCenterY;

  // Re-enter from opposite edge and travel across the wrapped corridor back to head's rear cell
  const wrappedProgress = Math.max(0, Math.min(1, (u - 0.16) / 0.72));
  const corridorLen = Math.max(
    cellSize * 1.5,
    isHorizontal ? Math.abs(headCenterX - exitGateX) : Math.abs(headCenterY - exitGateY)
  );
  const ghostShaftLen = Math.min(cellSize * 2.2, Math.max(cellSize * 0.9, (arrow.cells.length - 1) * cellSize));
  const tipAdvance = wrappedProgress * (corridorLen + ghostShaftLen * 0.35);
  const tailAdvance = Math.max(0, tipAdvance - ghostShaftLen);

  const tailX = exitGateX + v.x * tailAdvance;
  const tailY = exitGateY + v.y * tailAdvance;
  const baseX = exitGateX + v.x * tipAdvance;
  const baseY = exitGateY + v.y * tipAdvance;

  const tipFromBase = cellSize * 0.38;
  const halfWidth = cellSize * 0.2;
  const tipX = baseX + v.x * tipFromBase;
  const tipY = baseY + v.y * tipFromBase;
  const px = -v.y;
  const py = v.x;
  const leftX = baseX + px * halfWidth;
  const leftY = baseY + py * halfWidth;
  const rightX = baseX - px * halfWidth;
  const rightY = baseY - py * halfWidth;

  const fadeIn = u < 0.16 ? 0 : Math.min(1, (u - 0.16) / 0.12);
  const fadeOut = u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.22) : 1;

  return {
    entryGateX,
    entryGateY,
    exitGateX,
    exitGateY,
    isHorizontal,
    pathD: `M ${tailX.toFixed(2)} ${tailY.toFixed(2)} L ${baseX.toFixed(2)} ${baseY.toFixed(2)}`,
    polygonPoints: `${tipX.toFixed(2)},${tipY.toFixed(2)} ${leftX.toFixed(2)},${leftY.toFixed(2)} ${rightX.toFixed(2)},${rightY.toFixed(2)}`,
    opacity: Math.min(fadeIn, fadeOut) * 0.9,
  };
}

export function getDirectionLabelAngle(dir: Direction): number {
  switch (dir) {
    case 'right':
      return 0;
    case 'down':
      return 90;
    case 'left':
      return 180;
    case 'up':
      return 270;
  }
}

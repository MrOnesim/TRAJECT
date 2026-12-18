import {
  ArrowEntity,
  ArrowExitResult,
  Difficulty,
  Direction,
  GeneratedLevel,
  LevelBlueprint,
  LevelModelId,
  Point,
} from './types';

export const TOTAL_LEVELS = 500;

export const DIR_VECTORS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const ALL_DIRS: Direction[] = ['up', 'down', 'left', 'right'];

export function rotateDirCW(dir: Direction): Direction {
  switch (dir) {
    case 'up':
      return 'right';
    case 'right':
      return 'down';
    case 'down':
      return 'left';
    case 'left':
      return 'up';
  }
}

export function rotateDirCCW(dir: Direction): Direction {
  switch (dir) {
    case 'up':
      return 'left';
    case 'left':
      return 'down';
    case 'down':
      return 'right';
    case 'right':
      return 'up';
  }
}

export function createRng(seed: number): () => number {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MODEL_ROTATION: LevelModelId[] = [
  'first_steps',
  'twin_columns',
  'crossroad',
  'diamond',
  'staircase',
  'frame',
  'chevron',
  'hourglass',
  'butterfly',
  'classic_labyrinth',
  'heart',
  'clover',
  'spiral',
  'classic_labyrinth',
  'castle',
  'star',
  'lotus',
  'gear',
  'crown',
  'constellation',
  'infinity',
  'shield_crest',
  'phoenix',
  'maze_ring',
  'apex_crown',
  'dragon_wing',
  'compass_rose',
  'obsidian_gate',
  'prism_grid',
  'celestial_orb',
];

export function getLevelBlueprint(levelNumber: number, difficulty: Difficulty): LevelBlueprint {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber)));
  const chapterIndex = Math.floor((clamped - 1) / 10);

  let modelId: LevelModelId;
  if (clamped === 500) {
    modelId = 'celestial_orb';
  } else if (clamped === 400) {
    modelId = 'obsidian_gate';
  } else if (clamped === 300) {
    modelId = 'phoenix';
  } else if (clamped === 200) {
    modelId = 'apex_crown';
  } else if (clamped === 100) {
    modelId = 'grand_finale';
  } else if (clamped === 14) {
    modelId = 'classic_labyrinth';
  } else if (clamped <= 10) {
    modelId = MODEL_ROTATION[(clamped - 1) % 10];
  } else {
    const idx = ((clamped - 1) * 3 + chapterIndex) % MODEL_ROTATION.length;
    modelId = MODEL_ROTATION[idx];
  }

  const progress = (clamped - 1) / (TOTAL_LEVELS - 1);

  let baseCols: number;
  let baseRows: number;
  let baseArrows: number;

  if (clamped === 1) {
    baseCols = 7;
    baseRows = 9;
    baseArrows = 8;
  } else if (clamped === 2) {
    baseCols = 8;
    baseRows = 10;
    baseArrows = 11;
  } else if (clamped <= 13) {
    const earlyT = (clamped - 3) / 10;
    baseCols = Math.round(9 + earlyT * 4);
    baseRows = Math.round(11 + earlyT * 8);
    baseArrows = Math.round(13 + earlyT * 11);
  } else if (clamped === 14) {
    baseCols = 14;
    baseRows = 20;
    baseArrows = 26;
  } else {
    const lateT = (clamped - 15) / (TOTAL_LEVELS - 15);
    baseCols = Math.round(14 + lateT * 11);
    baseRows = Math.round(20 + lateT * 10);
    baseArrows = Math.round(28 + Math.pow(lateT, 0.84) * 76);
  }

  const diffColsDelta = difficulty === 'hard' ? 2 : 0;
  const diffRowsDelta = difficulty === 'hard' ? 2 : 0;

  const cols = Math.max(6, Math.min(27, baseCols + diffColsDelta));
  const rows = Math.max(8, Math.min(32, baseRows + diffRowsDelta));

  const diffArrowScale = difficulty === 'hard' ? 1.24 : 1.0;
  const targetArrows = Math.max(5, Math.min(126, Math.round(baseArrows * diffArrowScale)));

  const minLen =
    clamped >= 240 || (clamped >= 120 && difficulty === 'hard')
      ? 4
      : clamped >= 18 || (clamped >= 6 && difficulty === 'hard')
      ? 3
      : 2;

  const maxLen =
    difficulty === 'normal'
      ? Math.round(5 + progress * 4)
      : Math.round(6 + progress * 5);

  const bendProbability =
    difficulty === 'normal'
      ? 0.6 + progress * 0.28
      : 0.72 + progress * 0.22;

  return {
    levelNumber: clamped,
    chapterIndex,
    modelId,
    cols,
    rows,
    targetArrows,
    minLen,
    maxLen,
    bendProbability,
  };
}

export function isCellInModelMask(
  modelId: LevelModelId,
  x: number,
  y: number,
  cols: number,
  rows: number
): boolean {
  const nx = ((x + 0.5) / cols) * 2 - 1;
  const ny = ((y + 0.5) / rows) * 2 - 1;

  switch (modelId) {
    case 'first_steps':
    case 'classic_labyrinth':
    case 'grand_finale':
      return true;
    case 'twin_columns': {
      const gap = Math.abs(nx) < 0.14 && Math.abs(ny) < 0.72;
      return !gap;
    }
    case 'crossroad':
      return Math.abs(nx) < 0.52 || Math.abs(ny) < 0.45;
    case 'diamond':
      return Math.abs(nx) + Math.abs(ny) <= 1.28;
    case 'staircase':
      return ny >= nx - 0.85 && ny <= nx + 0.85;
    case 'frame': {
      const innerHole = Math.abs(nx) < 0.3 && Math.abs(ny) < 0.28;
      return !innerHole;
    }
    case 'chevron':
      return Math.abs(ny + Math.abs(nx) * 0.55 - 0.15) <= 0.78;
    case 'hourglass':
      return Math.abs(nx) <= 0.35 + Math.abs(ny) * 0.68;
    case 'butterfly': {
      const wing = Math.abs(nx) > 0.16 || Math.abs(ny) < 0.55;
      const pinch = Math.abs(ny) <= 0.45 + Math.abs(nx) * 0.55;
      return wing && pinch;
    }
    case 'heart': {
      const px = nx * 1.15;
      const py = -ny * 1.15 + 0.15;
      const eq = Math.pow(px * px + py * py - 0.62, 3) - px * px * Math.pow(py, 3);
      return eq <= 0.08;
    }
    case 'clover': {
      const r = Math.hypot(nx, ny);
      const a = Math.atan2(ny, nx);
      return r <= 0.72 + 0.28 * Math.cos(4 * a);
    }
    case 'spiral':
      return Math.hypot(nx, ny) <= 1.12;
    case 'castle':
      if (ny < -0.52) {
        return Math.abs(nx) > 0.48 || Math.abs(nx) < 0.18;
      }
      return true;
    case 'star': {
      const r = Math.hypot(nx, ny);
      const a = Math.atan2(ny, nx);
      return r <= 0.68 + 0.32 * Math.cos(5 * a - Math.PI / 2);
    }
    case 'lotus': {
      const r = Math.hypot(nx, ny);
      const a = Math.atan2(ny, nx);
      return r <= 0.75 + 0.25 * Math.cos(6 * a);
    }
    case 'gear': {
      const r = Math.hypot(nx, ny);
      const hole = r < 0.22;
      const teeth = r <= 0.85 + 0.15 * Math.sign(Math.cos(8 * Math.atan2(ny, nx)));
      return !hole && teeth;
    }
    case 'crown':
      if (ny < -0.35) {
        return Math.abs(nx) < 0.22 || Math.abs(nx) > 0.52;
      }
      return Math.abs(nx) <= 0.94;
    case 'constellation': {
      const dist1 = Math.hypot(nx - 0.35, ny + 0.35);
      const dist2 = Math.hypot(nx + 0.35, ny - 0.35);
      return dist1 <= 0.78 || dist2 <= 0.78;
    }
    case 'infinity': {
      const leftLoop = Math.hypot(nx + 0.42, ny);
      const rightLoop = Math.hypot(nx - 0.42, ny);
      return (leftLoop <= 0.56 && leftLoop >= 0.16) || (rightLoop <= 0.56 && rightLoop >= 0.16) || (Math.abs(nx) < 0.22 && Math.abs(ny) < 0.24);
    }
    case 'shield_crest': {
      if (ny < 0.1) return Math.abs(nx) <= 0.92;
      return Math.abs(nx) <= 0.92 * (1 - (ny - 0.1) * 0.78);
    }
    case 'phoenix': {
      const wings = Math.abs(ny) <= 0.35 + (1 - Math.abs(nx)) * 0.55;
      const tail = Math.abs(nx) < 0.24 && ny > 0.2;
      return wings || tail;
    }
    case 'maze_ring': {
      const r = Math.hypot(nx, ny);
      return (r <= 0.98 && r >= 0.44) || r <= 0.24;
    }
    case 'apex_crown': {
      if (ny < -0.35) {
        return Math.abs(nx) < 0.2 || (Math.abs(nx) > 0.44 && Math.abs(nx) < 0.72) || Math.abs(nx) > 0.84;
      }
      return Math.abs(nx) <= 0.95 && ny <= 0.92;
    }
    case 'dragon_wing': {
      const span = Math.abs(ny) <= 0.42 + (1 - Math.abs(nx)) * 0.52;
      const notch = Math.abs(nx) > 0.55 && ny > 0.45;
      return span && !notch;
    }
    case 'compass_rose': {
      const r = Math.hypot(nx, ny);
      const a = Math.atan2(ny, nx);
      return r <= 0.66 + 0.34 * Math.abs(Math.cos(2 * a));
    }
    case 'obsidian_gate': {
      const pillars = Math.abs(nx) > 0.28 || ny < -0.38;
      return pillars && Math.abs(nx) <= 0.95;
    }
    case 'prism_grid': {
      return Math.abs(nx) + Math.abs(ny) * 0.78 <= 1.38;
    }
    case 'celestial_orb': {
      const r = Math.hypot(nx, ny);
      const ring = r >= 0.64 && r <= 0.98;
      const core = r <= 0.42;
      const cross = Math.abs(nx) < 0.16 || Math.abs(ny) < 0.16;
      return ring || core || cross;
    }
    default:
      return true;
  }
}

export function computeArrowExitResult(
  arrow: ArrowEntity,
  arrows: ArrowEntity[],
  cols: number,
  rows: number
): ArrowExitResult {
  const head = arrow.cells[arrow.cells.length - 1];
  const vec = DIR_VECTORS[arrow.dir];
  const occupied = new Map<string, number>();

  for (const other of arrows) {
    if (other.id === arrow.id) continue;
    for (const c of other.cells) {
      occupied.set(`${c.x},${c.y}`, other.id);
    }
  }

  // Standard self-body collision (portal wraps around the grid cleanly as a rigid snake)
  if (arrow.kind !== 'portal') {
    for (let i = 0; i < arrow.cells.length - 1; i++) {
      const c = arrow.cells[i];
      occupied.set(`${c.x},${c.y}`, arrow.id);
    }
  }

  const rayCells: Point[] = [];
  let cx = head.x + vec.x;
  let cy = head.y + vec.y;
  let blockingPoint: Point | null = null;
  let blockingArrowId: number | null = null;
  let wrappedPortal = false;

  while (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
    const key = `${cx},${cy}`;
    rayCells.push({ x: cx, y: cy });
    const blockerId = occupied.get(key);
    if (blockerId !== undefined) {
      blockingPoint = { x: cx, y: cy };
      blockingArrowId = blockerId;
      break;
    }
    cx += vec.x;
    cy += vec.y;
  }

  // Portal arrow: if front edge is clear, warp through opposite edge and scan back to head
  if (arrow.kind === 'portal' && blockingPoint === null) {
    wrappedPortal = true;
    const totalLineSteps = vec.x !== 0 ? cols : rows;
    const forwardSteps = rayCells.length;
    const remainingWrapSteps = Math.max(0, totalLineSteps - 1 - forwardSteps);

    let wx = ((cx % cols) + cols) % cols;
    let wy = ((cy % rows) + rows) % rows;

    for (let s = 0; s < remainingWrapSteps; s++) {
      if (wx === head.x && wy === head.y) break;
      const key = `${wx},${wy}`;
      rayCells.push({ x: wx, y: wy });
      const blockerId = occupied.get(key);
      if (blockerId !== undefined) {
        blockingPoint = { x: wx, y: wy };
        blockingArrowId = blockerId;
        break;
      }
      wx = ((wx + vec.x) % cols + cols) % cols;
      wy = ((wy + vec.y) % rows + rows) % rows;
    }
  }

  const lockedByKey =
    arrow.kind === 'locked' &&
    arrow.unlockById !== undefined &&
    arrows.some((a) => a.id === arrow.unlockById);

  const isUnrotatedPivot = arrow.kind === 'pivot';

  return {
    canEscape: blockingPoint === null && !lockedByKey && !isUnrotatedPivot,
    lockedByKey,
    wrappedPortal,
    blockingPoint,
    blockingArrowId,
    rayCells,
  };
}

export function findFreeArrows(arrows: ArrowEntity[], cols: number, rows: number): ArrowEntity[] {
  return arrows.filter((a) => computeArrowExitResult(a, arrows, cols, rows).canEscape);
}

export function findHintTarget(arrows: ArrowEntity[], cols: number, rows: number): ArrowEntity | null {
  const free = findFreeArrows(arrows, cols, rows);
  if (free.length > 0) return free[0];

  // If no arrow can escape directly, look for a pivot arrow that can rotate to become free
  for (const arrow of arrows) {
    if (arrow.kind === 'pivot') {
      const rotated: ArrowEntity = { ...arrow, kind: 'standard', dir: rotateDirCW(arrow.dir) };
      const simulated = arrows.map((a) => (a.id === arrow.id ? rotated : a));
      if (computeArrowExitResult(rotated, simulated, cols, rows).canEscape) {
        return arrow;
      }
    }
  }
  return arrows.find((a) => a.kind === 'pivot') ?? null;
}

export function verifyLevelSolvable(arrows: ArrowEntity[], cols: number, rows: number): boolean {
  if (arrows.length === 0) return false;
  let remaining = arrows.map((a) => ({ ...a }));

  while (remaining.length > 0) {
    const free = findFreeArrows(remaining, cols, rows);
    if (free.length > 0) {
      const freeIds = new Set(free.map((a) => a.id));
      remaining = remaining.filter((a) => !freeIds.has(a.id));
      continue;
    }

    // Rotate any pivot arrows 90 deg CW and try again
    const hasPivot = remaining.some((a) => a.kind === 'pivot');
    if (!hasPivot) {
      return false;
    }
    remaining = remaining.map((a) =>
      a.kind === 'pivot' ? { ...a, kind: 'standard', dir: rotateDirCW(a.dir) } : a
    );
  }

  return true;
}

export function getMaxHeartsForDifficulty(difficulty: Difficulty): number {
  return difficulty === 'hard' ? 2 : 3;
}

function generateFromBlueprint(
  bp: LevelBlueprint,
  difficulty: Difficulty,
  seed: number,
  allowSpecialMechanics: boolean
): GeneratedLevel {
  const rng = createRng(seed);
  const { cols, rows } = bp;
  const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const rayPressure: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  // Track which arrows' exit rays pass through cell (y * cols + x) so new arrows actively lock currently-free arrows
  const rayOwnersByCell: number[][] = Array.from({ length: rows * cols }, () => []);
  const arrowBlockedCount = new Map<number, number>();

  const maskGrid: boolean[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => isCellInModelMask(bp.modelId, x, y, cols, rows))
  );

  let maskCount = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (maskGrid[y][x]) maskCount++;
    }
  }
  const useMask = maskCount >= bp.targetArrows * 4.2;

  const isAllowedEmpty = (x: number, y: number, allowOutsideMask = false): boolean => {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
    if (grid[y][x] !== -1) return false;
    if (useMask && !allowOutsideMask && !maskGrid[y][x]) return false;
    return true;
  };

  const getRayLengthClear = (hx: number, hy: number, dir: Direction): number => {
    const v = DIR_VECTORS[dir];
    let cx = hx + v.x;
    let cy = hy + v.y;
    let len = 0;
    while (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
      if (grid[cy][cx] !== -1) return -1;
      len++;
      cx += v.x;
      cy += v.y;
    }
    return len;
  };

  const buildRayKeySet = (hx: number, hy: number, dir: Direction): Set<string> => {
    const v = DIR_VECTORS[dir];
    const set = new Set<string>();
    let cx = hx + v.x;
    let cy = hy + v.y;
    while (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
      set.add(`${cx},${cy}`);
      cx += v.x;
      cy += v.y;
    }
    return set;
  };

  const countUnblockedOwnersAt = (x: number, y: number, alreadyLocked?: Set<number>): number => {
    const owners = rayOwnersByCell[y * cols + x];
    if (!owners || owners.length === 0) return 0;
    let hits = 0;
    for (let i = 0; i < owners.length; i++) {
      const id = owners[i];
      if ((arrowBlockedCount.get(id) ?? 0) === 0 && !alreadyLocked?.has(id)) {
        hits++;
      }
    }
    return hits;
  };

  const markCellBlocksArrows = (x: number, y: number, lockedSet: Set<number>) => {
    const owners = rayOwnersByCell[y * cols + x];
    if (!owners) return;
    for (let i = 0; i < owners.length; i++) {
      const id = owners[i];
      if ((arrowBlockedCount.get(id) ?? 0) === 0) {
        lockedSet.add(id);
      }
    }
  };

  const placedInReverseOrder: ArrowEntity[] = [];
  let nextId = 1;
  let attempts = 0;
  const maxAttempts = bp.targetArrows * 32;

  const levelProgress = Math.max(0, Math.min(1, (bp.levelNumber - 1) / (TOTAL_LEVELS - 1)));
  const lockRewardWeight = difficulty === 'hard' ? 16.0 : 12.0;
  const pressureBias = (difficulty === 'hard' ? 3.2 : 2.4) + levelProgress * 2.0;
  const poolRatio = Math.max(0.03, 0.11 - levelProgress * 0.07);

  const tryPlaceArrow = (requireNewLock: boolean, forcedMinLen?: number, forcedMaxLen?: number): boolean => {
    const allowOutsideMask = attempts > Math.max(8, Math.floor(bp.targetArrows * 1.35));
    const candidates: Array<{ x: number; y: number; dir: Direction; score: number }> = [];
    const preferInward = placedInReverseOrder.length < bp.targetArrows * 0.85;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!isAllowedEmpty(x, y, allowOutsideMask)) continue;

        for (const dir of ALL_DIRS) {
          const v = DIR_VECTORS[dir];
          const nx = x - v.x;
          const ny = y - v.y;
          if (!isAllowedEmpty(nx, ny, allowOutsideMask)) continue;
          const rayLen = getRayLengthClear(x, y, dir);
          if (rayLen < 0) continue;

          const lockedByHeadAndNeck = new Set<number>();
          markCellBlocksArrows(x, y, lockedByHeadAndNeck);
          markCellBlocksArrows(nx, ny, lockedByHeadAndNeck);
          const unblockedLocked = lockedByHeadAndNeck.size;
          if (requireNewLock && unblockedLocked === 0) continue;

          const pressure = rayPressure[y][x] + rayPressure[ny][nx];
          let rayReachBonus = Math.min(9, rayLen) * 0.65;
          if (preferInward && bp.levelNumber >= 3) {
            if (rayLen === 0) rayReachBonus = -22;
            else if (rayLen <= 2) rayReachBonus = -11;
          }

          const centerDist = Math.hypot((x + 0.5) / cols - 0.5, (y + 0.5) / rows - 0.5);
          const centerBias = (0.75 - centerDist) * 6.5;

          const score =
            unblockedLocked * lockRewardWeight +
            pressure * pressureBias +
            rayReachBonus +
            centerBias +
            rng() * 0.55;
          candidates.push({ x, y, dir, score });
        }
      }
    }

    if (candidates.length === 0) return false;

    candidates.sort((a, b) => b.score - a.score);
    const poolSize = requireNewLock
      ? Math.min(candidates.length, 3)
      : Math.min(candidates.length, Math.max(2, Math.floor(candidates.length * poolRatio)));
    const chosen = candidates[Math.floor(rng() * poolSize)];

    const rayKeys = buildRayKeySet(chosen.x, chosen.y, chosen.dir);
    const minL = forcedMinLen ?? bp.minLen;
    const maxL = forcedMaxLen ?? bp.maxLen;
    const desiredLen = minL + Math.floor(rng() * (Math.max(minL, maxL) - minL + 1));

    const vHead = DIR_VECTORS[chosen.dir];
    const neck: Point = { x: chosen.x - vHead.x, y: chosen.y - vHead.y };

    const reverseCells: Point[] = [{ x: chosen.x, y: chosen.y }, neck];
    const usedInSelf = new Set<string>([`${chosen.x},${chosen.y}`, `${neck.x},${neck.y}`]);
    const lockedByCurrentSnake = new Set<number>();
    markCellBlocksArrows(chosen.x, chosen.y, lockedByCurrentSnake);
    markCellBlocksArrows(neck.x, neck.y, lockedByCurrentSnake);

    let cur = neck;
    let prevDir: Direction = chosen.dir;

    while (reverseCells.length < desiredLen) {
      const neighbors: Array<{ p: Point; stepDir: Direction; weight: number }> = [];

      for (const d of ALL_DIRS) {
        const dv = DIR_VECTORS[d];
        const px = cur.x - dv.x;
        const py = cur.y - dv.y;
        const pKey = `${px},${py}`;
        if (usedInSelf.has(pKey)) continue;
        if (rayKeys.has(pKey)) continue;
        if (!isAllowedEmpty(px, py, allowOutsideMask)) continue;

        const isStraight = d === prevDir;
        let weight = isStraight ? 1 - bp.bendProbability : bp.bendProbability;
        const newLocks = countUnblockedOwnersAt(px, py, lockedByCurrentSnake);
        weight += newLocks * (lockRewardWeight * 1.15);
        weight += rayPressure[py][px] * (0.85 + levelProgress * 0.7);

        const pCenterDist = Math.hypot((px + 0.5) / cols - 0.5, (py + 0.5) / rows - 0.5);
        weight += (0.75 - pCenterDist) * 1.6;

        let freeAdj = 0;
        let occupiedAdj = 0;
        for (const ad of ALL_DIRS) {
          const av = DIR_VECTORS[ad];
          const ax = px + av.x;
          const ay = py + av.y;
          if (isAllowedEmpty(ax, ay, allowOutsideMask)) {
            freeAdj++;
          } else if (ax >= 0 && ax < cols && ay >= 0 && ay < rows && grid[ay][ax] !== -1) {
            occupiedAdj++;
          }
        }
        weight += occupiedAdj * 0.65 + freeAdj * 0.08 + rng() * 0.25;

        neighbors.push({ p: { x: px, y: py }, stepDir: d, weight });
      }

      if (neighbors.length === 0) break;

      neighbors.sort((a, b) => b.weight - a.weight);
      const pickIdx = neighbors.length > 1 && rng() < 0.18 ? 1 : 0;
      const nextStep = neighbors[pickIdx];

      reverseCells.push(nextStep.p);
      usedInSelf.add(`${nextStep.p.x},${nextStep.p.y}`);
      markCellBlocksArrows(nextStep.p.x, nextStep.p.y, lockedByCurrentSnake);
      cur = nextStep.p;
      prevDir = nextStep.stepDir;
    }

    const cells = reverseCells.reverse();
    const arrowId = nextId++;
    arrowBlockedCount.set(arrowId, 0);

    for (const c of cells) {
      grid[c.y][c.x] = arrowId;
      const owners = rayOwnersByCell[c.y * cols + c.x];
      for (let i = 0; i < owners.length; i++) {
        const oid = owners[i];
        arrowBlockedCount.set(oid, (arrowBlockedCount.get(oid) ?? 0) + 1);
      }
    }

    let rx = chosen.x + vHead.x;
    let ry = chosen.y + vHead.y;
    while (rx >= 0 && rx < cols && ry >= 0 && ry < rows) {
      rayPressure[ry][rx] += 1;
      rayOwnersByCell[ry * cols + rx].push(arrowId);
      rx += vHead.x;
      ry += vHead.y;
    }

    placedInReverseOrder.push({
      id: arrowId,
      cells,
      dir: chosen.dir,
      kind: 'standard',
    });
    return true;
  };

  while (placedInReverseOrder.length < bp.targetArrows && attempts < maxAttempts) {
    attempts++;
    if (!tryPlaceArrow(false)) break;
  }

  // Targeted Lock-Cap Pass: add compact interlocking arrows on open exit rays until opening moves match difficulty
  const targetMaxFree =
    difficulty === 'hard'
      ? Math.max(1, Math.round(placedInReverseOrder.length * 0.11))
      : Math.max(2, Math.round(placedInReverseOrder.length * 0.16));

  const countCurrentlyFree = (): number => {
    let free = 0;
    for (const cnt of arrowBlockedCount.values()) {
      if (cnt === 0) free++;
    }
    return free;
  };

  let lockAttempts = 0;
  const maxLockCaps = bp.levelNumber >= 3 ? Math.min(28, Math.ceil(bp.targetArrows * 0.35)) : 2;
  while (
    lockAttempts < maxLockCaps &&
    countCurrentlyFree() > targetMaxFree &&
    placedInReverseOrder.length < bp.targetArrows + maxLockCaps
  ) {
    lockAttempts++;
    attempts = maxAttempts;
    if (!tryPlaceArrow(true, 2, Math.min(4, bp.maxLen))) break;
  }

  // Assign special arrow mechanics while strictly preserving reverse-peeling solvability:
  // placedInReverseOrder[length - 1] is cleared FIRST; index 0 is cleared LAST.
  if (allowSpecialMechanics && placedInReverseOrder.length >= 8) {
    const len = placedInReverseOrder.length;
    const pairCount =
      bp.levelNumber >= 90 && len >= 24 ? 3 : bp.levelNumber >= 25 && len >= 14 ? 2 : 1;

    const pairs: Array<{ keyRatio: number; lockRatio: number }> = [
      { keyRatio: 0.78, lockRatio: 0.34 },
      { keyRatio: 0.62, lockRatio: 0.18 },
      { keyRatio: 0.48, lockRatio: 0.08 },
    ];

    const usedIndices = new Set<number>();
    for (let p = 0; p < pairCount; p++) {
      let keyIdx = Math.min(len - 1, Math.floor(len * pairs[p].keyRatio));
      let lockIdx = Math.max(0, Math.floor(len * pairs[p].lockRatio));
      while (usedIndices.has(keyIdx) && keyIdx > lockIdx + 2) keyIdx--;
      while (usedIndices.has(lockIdx) && lockIdx < keyIdx - 2) lockIdx++;

      if (keyIdx > lockIdx && !usedIndices.has(keyIdx) && !usedIndices.has(lockIdx)) {
        placedInReverseOrder[keyIdx].kind = 'key';
        placedInReverseOrder[lockIdx].kind = 'locked';
        placedInReverseOrder[lockIdx].unlockById = placedInReverseOrder[keyIdx].id;
        usedIndices.add(keyIdx);
        usedIndices.add(lockIdx);
      }
    }

    // Bounty gold arrow (+5 bonus coins)
    const bountyTargets = bp.levelNumber >= 80 ? [0.43, 0.72] : [0.45];
    for (const ratio of bountyTargets) {
      const bountyIdx = Math.floor(len * ratio);
      if (placedInReverseOrder[bountyIdx] && placedInReverseOrder[bountyIdx].kind === 'standard') {
        placedInReverseOrder[bountyIdx].kind = 'bounty';
      }
    }

    // Pivot arrows (Lv 16+): 1st click rotates 90 deg CW into its solvable exit heading
    if (bp.levelNumber >= 16 && len >= 12) {
      const pivotRatios =
        bp.levelNumber >= 110 && len >= 30
          ? [0.22, 0.52, 0.76]
          : bp.levelNumber >= 50
          ? [0.28, 0.68]
          : [0.58];
      for (const ratio of pivotRatios) {
        let pIdx = Math.floor(len * ratio);
        while (pIdx > 1 && placedInReverseOrder[pIdx]?.kind !== 'standard') pIdx--;
        const target = placedInReverseOrder[pIdx];
        if (target && target.kind === 'standard') {
          target.kind = 'pivot';
          target.dir = rotateDirCCW(target.dir);
        }
      }
    }

    // Portal arrows (Lv 26+): warps across opposite board edge cleanly when entire wrapped lane is free
    if (bp.levelNumber >= 26 && len >= 14) {
      const maxPortals = bp.levelNumber >= 120 ? 3 : bp.levelNumber >= 65 ? 2 : 1;
      let assignedPortals = 0;
      for (let idx = Math.floor(len * 0.78); idx >= 1 && assignedPortals < maxPortals; idx--) {
        const candidate = placedInReverseOrder[idx];
        if (!candidate || candidate.kind !== 'standard') continue;
        const remainingAtPeel: ArrowEntity[] = [
          ...placedInReverseOrder.slice(0, idx),
          { ...candidate, kind: 'portal' as const },
        ];
        const testExit = computeArrowExitResult(
          remainingAtPeel[remainingAtPeel.length - 1],
          remainingAtPeel,
          cols,
          rows
        );
        if (testExit.canEscape) {
          candidate.kind = 'portal';
          assignedPortals++;
          idx -= 3;
        }
      }
    }
  }

  const arrows = placedInReverseOrder.sort((a, b) => {
    const ha = a.cells[a.cells.length - 1];
    const hb = b.cells[b.cells.length - 1];
    return ha.y - hb.y || ha.x - hb.x;
  });

  return {
    levelNumber: bp.levelNumber,
    difficulty,
    modelId: bp.modelId,
    chapterIndex: bp.chapterIndex,
    cols,
    rows,
    maxHearts: getMaxHeartsForDifficulty(difficulty),
    arrows,
  };
}

export function isBossLevel(levelNumber: number): boolean {
  return levelNumber > 0 && levelNumber % 25 === 0;
}

export function getBossChestBonus(difficulty: Difficulty): number {
  return difficulty === 'hard' ? 75 : 55;
}

export function generateLevel(levelNumber: number, difficulty: Difficulty): GeneratedLevel {
  const bp = getLevelBlueprint(levelNumber, difficulty);
  const diffOffset = difficulty === 'hard' ? 303 : 202;
  const seed = bp.levelNumber * 7919 + diffOffset * 104729;
  // Special tactical mechanics (Keys/Locks, Pivots, Portals) unlock progressively from Level 6+
  const allowSpecial = bp.levelNumber >= 6;
  const gen = generateFromBlueprint(bp, difficulty, seed, allowSpecial);

  if (isBossLevel(bp.levelNumber)) {
    const pivotCount = gen.arrows.filter((a) => a.kind === 'pivot').length;
    const buffer = 1;
    return {
      ...gen,
      isBoss: true,
      moveLimit: gen.arrows.length + pivotCount + buffer,
      bossChestBonus: getBossChestBonus(difficulty),
    };
  }

  return gen;
}

export function generateDailyLevel(dateStr: string, difficulty: Difficulty): GeneratedLevel {
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const modelIdx = Math.abs(hash) % MODEL_ROTATION.length;
  const bp: LevelBlueprint = {
    levelNumber: 0,
    chapterIndex: modelIdx % 10,
    modelId: MODEL_ROTATION[modelIdx],
    cols: difficulty === 'hard' ? 15 : 13,
    rows: difficulty === 'hard' ? 19 : 16,
    targetArrows: difficulty === 'hard' ? 30 : 22,
    minLen: 2,
    maxLen: difficulty === 'hard' ? 10 : 7,
    bendProbability: 0.58,
  };
  return generateFromBlueprint(bp, difficulty, Math.abs(hash) + 99991, true);
}

export function generateBlitzLevel(waveIndex: number): GeneratedLevel {
  const modelIdx = (waveIndex * 3) % MODEL_ROTATION.length;
  const cols = Math.min(13, 7 + Math.floor(waveIndex / 2));
  const rows = Math.min(15, 9 + Math.floor(waveIndex / 2));
  const targetArrows = Math.min(22, 6 + waveIndex * 2);

  const bp: LevelBlueprint = {
    levelNumber: waveIndex,
    chapterIndex: 0,
    modelId: MODEL_ROTATION[modelIdx],
    cols,
    rows,
    targetArrows,
    minLen: 2,
    maxLen: 5 + Math.min(4, Math.floor(waveIndex / 2)),
    bendProbability: 0.45,
  };
  return generateFromBlueprint(bp, 'normal', waveIndex * 48611 + 1777, false);
}

export function generateEndlessLevel(waveIndex: number, difficulty: Difficulty): GeneratedLevel {
  const wave = Math.max(1, Math.floor(waveIndex));
  const effectiveLevel = Math.min(TOTAL_LEVELS, 1 + (wave - 1) * 5);
  const baseBp = getLevelBlueprint(effectiveLevel, difficulty);
  const modelIdx = (wave * 7 + 2) % MODEL_ROTATION.length;
  const bp: LevelBlueprint = {
    ...baseBp,
    levelNumber: wave >= 8 ? 85 : wave >= 6 ? 65 : wave >= 3 ? 20 : 1,
    modelId: MODEL_ROTATION[modelIdx],
  };
  const allowSpecial = wave >= 3;
  return generateFromBlueprint(bp, difficulty, wave * 91813 + 7717, allowSpecial);
}

export function getIsoWeekKey(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function generateWeeklyLevel(weekKey: string, difficulty: Difficulty): GeneratedLevel {
  let hash = 2166136261;
  for (let i = 0; i < weekKey.length; i++) {
    hash ^= weekKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const modelIdx = Math.abs(hash * 3 + 5) % MODEL_ROTATION.length;
  const bp: LevelBlueprint = {
    levelNumber: 95,
    chapterIndex: (modelIdx + 3) % 10,
    modelId: MODEL_ROTATION[modelIdx],
    cols: difficulty === 'hard' ? 16 : 14,
    rows: difficulty === 'hard' ? 20 : 17,
    targetArrows: difficulty === 'hard' ? 38 : 28,
    minLen: 2,
    maxLen: difficulty === 'hard' ? 11 : 8,
    bendProbability: 0.62,
  };
  return generateFromBlueprint(bp, difficulty, Math.abs(hash) + 44497, true);
}

export function generateZenLevel(seedNumber: number, difficulty: Difficulty): GeneratedLevel {
  const safeSeed = Math.max(1, Math.floor(seedNumber));
  const modelIdx = (safeSeed * 5 + 1) % MODEL_ROTATION.length;
  const bp: LevelBlueprint = {
    levelNumber: 12,
    chapterIndex: safeSeed % 10,
    modelId: MODEL_ROTATION[modelIdx],
    cols: difficulty === 'hard' ? 13 : 11,
    rows: difficulty === 'hard' ? 16 : 13,
    targetArrows: difficulty === 'hard' ? 22 : 16,
    minLen: 2,
    maxLen: difficulty === 'hard' ? 8 : 6,
    bendProbability: 0.48,
  };
  const gen = generateFromBlueprint(bp, difficulty, safeSeed * 67891 + 31337, safeSeed >= 3);
  return {
    ...gen,
    maxHearts: 99,
  };
}

export interface CustomLevelPayload {
  cols: number;
  rows: number;
  arrows: ArrowEntity[];
}

export function encodeCustomLevel(payload: CustomLevelPayload): string {
  const compact = {
    c: payload.cols,
    r: payload.rows,
    a: payload.arrows.map((a) => ({
      i: a.id,
      d: a.dir[0],
      p: a.cells.map((pt) => [pt.x, pt.y]),
    })),
  };
  const json = JSON.stringify(compact);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf-8').toString('base64');
  }
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeCustomLevel(code: string): CustomLevelPayload | null {
  try {
    const trimmed = code.trim();
    if (!trimmed) return null;
    const json =
      typeof Buffer !== 'undefined'
        ? Buffer.from(trimmed, 'base64').toString('utf-8')
        : decodeURIComponent(escape(atob(trimmed)));
    const parsed = JSON.parse(json) as {
      c: number;
      r: number;
      a: Array<{ i: number; d: string; p: number[][] }>;
    };
    if (!parsed || typeof parsed.c !== 'number' || typeof parsed.r !== 'number' || !Array.isArray(parsed.a)) {
      return null;
    }
    const dirMap: Record<string, Direction> = { u: 'up', d: 'down', l: 'left', r: 'right' };
    const arrows: ArrowEntity[] = parsed.a.map((item, idx) => ({
      id: typeof item.i === 'number' ? item.i : idx + 1,
      dir: dirMap[item.d] ?? 'right',
      cells: item.p.map(([x, y]) => ({ x, y })),
      kind: 'standard',
    }));
    if (arrows.length === 0) return null;
    return { cols: parsed.c, rows: parsed.r, arrows };
  } catch {
    return null;
  }
}

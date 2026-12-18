import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_LEVELS,
  computeArrowExitResult,
  decodeCustomLevel,
  encodeCustomLevel,
  findFreeArrows,
  findHintTarget,
  generateBlitzLevel,
  generateDailyLevel,
  generateEndlessLevel,
  generateLevel,
  generateWeeklyLevel,
  generateZenLevel,
  getBossChestBonus,
  getIsoWeekKey,
  getLevelBlueprint,
  isBossLevel,
  rotateDirCW,
  verifyLevelSolvable,
} from './levelGenerator';
import {
  activateVipPass,
  awardSeasonXp,
  calculateCoinsEarned,
  calculateStarsEarned,
  claimAchievementReward,
  claimSeasonReward,
  convertCoinsToCredits,
  countCompletedByDifficulty,
  getChapterMastery,
  getComboCheerTier,
  getComboMultiplier,
  getGhostTargetSec,
  getSeasonTier,
  hasPremiumFeature,
  hasSeasonPremiumAccess,
  isAchievementUnlocked,
  markTipSeen,
  purchaseConsumable,
  purchaseCreditPack,
  purchaseOrEquipArrowStyle,
  purchaseOrEquipTheme,
  purchaseOrEquipTrail,
  purchaseOrToggleGear,
  purchasePremiumFeature,
  recordLevelCompletion,
  unlockSeasonPremium,
} from './rules';
import { BOARD_THEMES, SEASON_TIERS, resolveActiveTheme } from './shopData';
import {
  createDefaultProgress,
  exportProgressCode,
  importProgressCode,
  mergeProgress,
  sanitizeProgress,
} from './storage';
import {
  computeEscapingArrowFrame,
  computePortalWrapGhost,
  samplePolylineSlice,
} from './arrowMotion';
import {
  pickCoachLine,
  resolveComboCoach,
  resolveIdleCoach,
  resolveOutcomeCoach,
  resolveTitleCoach,
} from './coach';
import { TRANSLATIONS } from '../i18n/translations';
import { Difficulty, LanguageCode } from './types';

test('all 500 levels across normal and hard are overlap-free and 100% solvable', () => {
  assert.equal(TOTAL_LEVELS, 500);
  const difficulties: Difficulty[] = ['normal', 'hard'];

  for (const diff of difficulties) {
    for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl++) {
      const generated = generateLevel(lvl, diff);
      assert.ok(generated.arrows.length >= 4, `Level ${lvl} (${diff}) should have >= 4 arrows`);

      const seen = new Set<string>();
      for (const arrow of generated.arrows) {
        assert.ok(arrow.cells.length >= 2, `Arrow ${arrow.id} in level ${lvl} must have >= 2 cells`);
        for (const c of arrow.cells) {
          assert.ok(
            c.x >= 0 && c.x < generated.cols && c.y >= 0 && c.y < generated.rows,
            `Cell (${c.x},${c.y}) out of bounds in level ${lvl}`
          );
          const key = `${c.x},${c.y}`;
          assert.ok(!seen.has(key), `Duplicate cell ${key} in level ${lvl} (${diff})`);
          seen.add(key);
        }
      }

      const solvable = verifyLevelSolvable(generated.arrows, generated.cols, generated.rows);
      assert.equal(solvable, true, `Level ${lvl} (${diff}) must be solvable`);
    }
  }
});

test('Level 14 Normal matches classic labyrinth structure and difficulty rises monotonically through 300', () => {
  const lvl14 = generateLevel(14, 'normal');
  assert.equal(lvl14.modelId, 'classic_labyrinth');
  assert.equal(lvl14.maxHearts, 3);
  assert.ok(lvl14.arrows.length >= 18, `Expected >= 18 arrows on Level 14 Normal, got ${lvl14.arrows.length}`);
  assert.ok(findFreeArrows(lvl14.arrows, lvl14.cols, lvl14.rows).length >= 1);

  const difficulties: Difficulty[] = ['normal', 'hard'];
  for (const diff of difficulties) {
    for (let lvl = 1; lvl < TOTAL_LEVELS; lvl++) {
      const curr = getLevelBlueprint(lvl, diff);
      const next = getLevelBlueprint(lvl + 1, diff);
      assert.ok(
        next.targetArrows >= curr.targetArrows,
        `Arrow count regression (${diff}) from ${lvl} (${curr.targetArrows}) to ${lvl + 1} (${next.targetArrows})`
      );
      assert.ok(
        next.cols >= curr.cols && next.rows >= curr.rows,
        `Grid size regression (${diff}) at level ${lvl + 1}`
      );
    }

    const bp15 = getLevelBlueprint(15, diff);
    const bp50 = getLevelBlueprint(50, diff);
    const bp100 = getLevelBlueprint(100, diff);
    const bp200 = getLevelBlueprint(200, diff);
    const bp300 = getLevelBlueprint(300, diff);
    const bp400 = getLevelBlueprint(400, diff);
    const bp500 = getLevelBlueprint(500, diff);
    assert.ok(bp50.targetArrows > bp15.targetArrows);
    assert.ok(bp100.targetArrows > bp50.targetArrows);
    assert.ok(bp200.targetArrows > bp100.targetArrows);
    assert.ok(bp300.targetArrows > bp200.targetArrows);
    assert.ok(bp400.targetArrows > bp300.targetArrows);
    assert.ok(bp500.targetArrows > bp400.targetArrows);
  }
});

test('special key/locked arrows block until key escapes and remain 100% solvable', () => {
  const keyArrow = {
    id: 1,
    dir: 'up' as const,
    kind: 'key' as const,
    cells: [
      { x: 1, y: 2 },
      { x: 1, y: 1 },
    ],
  };
  const lockedArrow = {
    id: 2,
    dir: 'right' as const,
    kind: 'locked' as const,
    unlockById: 1,
    cells: [
      { x: 2, y: 2 },
      { x: 3, y: 2 },
    ],
  };

  const lockedExit = computeArrowExitResult(lockedArrow, [keyArrow, lockedArrow], 5, 5);
  assert.equal(lockedExit.canEscape, false);
  assert.equal(lockedExit.lockedByKey, true);

  const unlockedExit = computeArrowExitResult(lockedArrow, [lockedArrow], 5, 5);
  assert.equal(unlockedExit.canEscape, true);
  assert.equal(unlockedExit.lockedByKey, false);

  assert.equal(verifyLevelSolvable([keyArrow, lockedArrow], 5, 5), true);
});

test('pivot and portal arrows obey rotation and toroidal wrapping rules and appear in late levels', () => {
  const pivotArrow = {
    id: 10,
    dir: 'up' as const, // 90 deg CW -> right
    kind: 'pivot' as const,
    cells: [
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ],
  };
  const beforePivot = computeArrowExitResult(pivotArrow, [pivotArrow], 5, 5);
  assert.equal(beforePivot.canEscape, false);
  assert.equal(findHintTarget([pivotArrow], 5, 5)?.id, 10);
  assert.equal(verifyLevelSolvable([pivotArrow], 5, 5), true);

  const rotated = { ...pivotArrow, kind: 'standard' as const, dir: rotateDirCW(pivotArrow.dir) };
  assert.equal(rotated.dir, 'right');
  assert.equal(computeArrowExitResult(rotated, [rotated], 5, 5).canEscape, true);

  // Portal arrow pointing right wraps across x=0..1 and checks far-side blocker
  const portalArrow = {
    id: 20,
    dir: 'right' as const,
    kind: 'portal' as const,
    cells: [
      { x: 2, y: 1 },
      { x: 3, y: 1 },
    ],
  };
  const farSideBlocker = {
    id: 21,
    dir: 'down' as const,
    kind: 'standard' as const,
    cells: [
      { x: 0, y: 1 },
      { x: 0, y: 2 },
    ],
  };
  const blockedWrap = computeArrowExitResult(portalArrow, [portalArrow, farSideBlocker], 5, 5);
  assert.equal(blockedWrap.canEscape, false);
  assert.equal(blockedWrap.wrappedPortal, true);
  assert.equal(blockedWrap.blockingArrowId, 21);

  const clearWrap = computeArrowExitResult(portalArrow, [portalArrow], 5, 5);
  assert.equal(clearWrap.canEscape, true);
  assert.equal(clearWrap.wrappedPortal, true);

  const lvl18 = generateLevel(18, 'normal');
  assert.ok(lvl18.arrows.some((a) => a.kind === 'pivot'), 'Level 18 should introduce pivot arrows');

  const lvl28 = generateLevel(28, 'normal');
  assert.ok(lvl28.arrows.some((a) => a.kind === 'portal'), 'Level 28 should introduce portal arrows');

  const lvl65 = generateLevel(65, 'normal');
  assert.ok(lvl65.arrows.some((a) => a.kind === 'pivot'), 'Level 65 should include pivot arrows');

  const lvl85 = generateLevel(85, 'normal');
  assert.ok(lvl85.arrows.some((a) => a.kind === 'portal'), 'Level 85 should include portal arrows');
});

test('daily challenge, blitz waves, endless survival waves, and custom share code roundtrip cleanly', () => {
  const daily1 = generateDailyLevel('2026-12-16', 'normal');
  const daily2 = generateDailyLevel('2026-12-16', 'normal');
  assert.equal(daily1.arrows.length, daily2.arrows.length);
  assert.equal(verifyLevelSolvable(daily1.arrows, daily1.cols, daily1.rows), true);

  for (let w = 1; w <= 5; w++) {
    const blitz = generateBlitzLevel(w);
    assert.equal(verifyLevelSolvable(blitz.arrows, blitz.cols, blitz.rows), true);
  }

  for (let w = 1; w <= 12; w++) {
    const endless = generateEndlessLevel(w, 'normal');
    assert.equal(verifyLevelSolvable(endless.arrows, endless.cols, endless.rows), true);
  }

  const code = encodeCustomLevel({
    cols: daily1.cols,
    rows: daily1.rows,
    arrows: daily1.arrows,
  });
  const decoded = decodeCustomLevel(code);
  assert.ok(decoded !== null);
  assert.equal(decoded.arrows.length, daily1.arrows.length);
  assert.equal(verifyLevelSolvable(decoded.arrows, decoded.cols, decoded.rows), true);
});

test('economy, undo/cosmetics shop, tips, stats, and achievements work cleanly', () => {
  let progress = createDefaultProgress();
  progress.coins = 1200;

  assert.equal(getComboMultiplier(0), 1.0);
  assert.equal(getComboMultiplier(5), 1.25);
  assert.equal(getComboMultiplier(12), 2.0);

  const buyUndo = purchaseConsumable(progress, 'undo');
  assert.equal(buyUndo.ok, true);
  assert.equal(buyUndo.next.consumables.undo, 5);
  progress = buyUndo.next;

  const buyCompass = purchaseOrToggleGear(progress, 'golden_compass');
  assert.equal(buyCompass.ok, true);
  progress = buyCompass.next;

  const buyTheme = purchaseOrEquipTheme(progress, 'emerald_studio');
  assert.equal(buyTheme.ok, true);
  progress = buyTheme.next;

  const buyArrowStyle = purchaseOrEquipArrowStyle(progress, 'double_rail');
  assert.equal(buyArrowStyle.ok, true);
  assert.equal(buyArrowStyle.next.equippedArrowStyle, 'double_rail');
  progress = buyArrowStyle.next;

  const buyTrail = purchaseOrEquipTrail(progress, 'comet');
  assert.equal(buyTrail.ok, true);
  assert.equal(buyTrail.next.equippedTrail, 'comet');
  progress = buyTrail.next;

  assert.equal(isAchievementUnlocked(progress, 'collector'), true);

  progress = markTipSeen(progress, 'pivot');
  assert.equal(progress.seenTips.includes('pivot'), true);

  const stars = calculateStarsEarned(0, 15, 10, false);
  assert.equal(stars, 3);
  const coinsBase = calculateCoinsEarned(14, 'normal', 3, 0, false, 0);
  const coinsBoosted = calculateCoinsEarned(14, 'normal', 3, 0, true, 12);
  assert.ok(coinsBoosted > coinsBase);

  const completed = recordLevelCompletion(progress, 14, 'normal', 3, 24, coinsBoosted, 22, 1, 12);
  assert.equal(completed.stats.totalMistakes, 1);
  assert.equal(completed.stats.totalPlayTimeSec, 24);
  assert.equal(completed.stats.levelsCompletedCount, 1);
  assert.equal(countCompletedByDifficulty(completed).normal, 1);
  assert.equal(isAchievementUnlocked(completed, 'first_win'), true);
  assert.equal(isAchievementUnlocked(completed, 'labyrinth_14'), true);
  assert.equal(isAchievementUnlocked(completed, 'combo_ten'), true);

  const completed200 = recordLevelCompletion(completed, 200, 'normal', 3, 52, coinsBoosted, 68, 0, 15);
  assert.equal(isAchievementUnlocked(completed200, 'legend_200'), true);

  const completed300 = recordLevelCompletion(completed200, 300, 'normal', 3, 74, coinsBoosted, 76, 0, 18);
  assert.equal(isAchievementUnlocked(completed300, 'titan_300'), true);

  const completed400 = recordLevelCompletion(completed300, 400, 'normal', 3, 88, coinsBoosted, 92, 0, 20);
  assert.equal(isAchievementUnlocked(completed400, 'legend_400'), true);

  const completed500 = recordLevelCompletion(completed400, 500, 'normal', 3, 110, coinsBoosted, 110, 0, 25);
  assert.equal(isAchievementUnlocked(completed500, 'titan_500'), true);

  const endlessUnlocked = {
    ...completed,
    stats: { ...completed.stats, bestEndlessWave: 10 },
  };
  assert.equal(isAchievementUnlocked(endlessUnlocked, 'endless_ten'), true);

  const claimed = claimAchievementReward(completed, 'first_win');
  assert.equal(claimed.ok, true);
  assert.equal(claimed.next.coins, completed.coins + 30);
});

test('escaping arrow motion snakes along its bends and glides smoothly past the board edge', () => {
  const track = [
    { x: 0, y: 0 },
    { x: 0, y: 36 },
    { x: 180, y: 36 },
  ];
  const initialSlice = samplePolylineSlice(track, 0, 72);
  assert.equal(initialSlice.length, 3);
  assert.deepEqual(initialSlice[1], { x: 0, y: 36 });

  const cornerClearedSlice = samplePolylineSlice(track, 48, 120);
  assert.equal(cornerClearedSlice.length, 2);
  assert.equal(cornerClearedSlice[0].y, 36);
  assert.equal(cornerClearedSlice[1].y, 36);

  const bentArrow = {
    id: 99,
    dir: 'right' as const,
    kind: 'standard' as const,
    cells: [
      { x: 1, y: 3 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ],
  };
  const f0 = computeEscapingArrowFrame(bentArrow, 0, 36, 28, 300, 380);
  const fMid = computeEscapingArrowFrame(bentArrow, 0.5, 36, 28, 300, 380);
  const fEnd = computeEscapingArrowFrame(bentArrow, 1, 36, 28, 300, 380);

  assert.equal(f0.opacity, 1);
  assert.ok(fMid.tipX > f0.tipX, 'Arrow tip must advance forward along dir');
  assert.ok(fEnd.tipX > 300, 'Arrow must travel completely past the board border');
  assert.equal(fEnd.opacity, 0);
});

test('all 6 languages have complete translation dictionaries', () => {
  const langs: LanguageCode[] = ['fr', 'en', 'es', 'de', 'pt', 'it'];
  const refKeys = Object.keys(TRANSLATIONS.fr).sort();

  for (const lang of langs) {
    const bundle = TRANSLATIONS[lang];
    assert.deepEqual(Object.keys(bundle).sort(), refKeys, `Top-level keys mismatch for ${lang}`);
    assert.equal(bundle.chapters.length, 50, `Chapters count mismatch for ${lang}`);
    for (const modelKey of Object.keys(TRANSLATIONS.fr.models) as Array<keyof typeof TRANSLATIONS.fr.models>) {
      assert.ok(bundle.models[modelKey].length > 0, `Missing model translation ${modelKey} in ${lang}`);
    }
    for (const achKey of Object.keys(TRANSLATIONS.fr.achievements) as Array<keyof typeof TRANSLATIONS.fr.achievements>) {
      assert.ok(bundle.achievements[achKey].name.length > 0, `Missing achievement ${achKey} in ${lang}`);
    }
  }
});

test('Boss levels occur every 25 levels with sufficient moveLimit and chest rewards', () => {
  assert.equal(isBossLevel(24), false);
  assert.equal(isBossLevel(25), true);
  assert.equal(isBossLevel(50), true);
  assert.equal(isBossLevel(500), true);

  for (const diff of ['normal', 'hard'] as Difficulty[]) {
    for (let lvl = 25; lvl <= 500; lvl += 25) {
      const boss = generateLevel(lvl, diff);
      assert.equal(boss.isBoss, true);
      const pivotCount = boss.arrows.filter((a) => a.kind === 'pivot').length;
      const minClicks = boss.arrows.length + pivotCount;
      assert.ok((boss.moveLimit ?? 0) > minClicks, `Boss level ${lvl} (${diff}) moveLimit must exceed min clicks`);
      assert.equal(boss.bossChestBonus, getBossChestBonus(diff));
    }
  }

  const normal14 = generateLevel(14, 'normal');
  assert.equal(normal14.isBoss, undefined);
});

test('chapter mastery computes 0..30 stars per chapter and difficulty, and save export/import roundtrips', () => {
  let progress = createDefaultProgress();
  progress = recordLevelCompletion(progress, 1, 'normal', 3, 10, 20, 6, 0, 6);
  progress = recordLevelCompletion(progress, 2, 'normal', 2, 18, 25, 9, 1, 5);
  progress = recordLevelCompletion(progress, 11, 'normal', 3, 22, 30, 14, 0, 8);

  const ch0Normal = getChapterMastery(progress, 0, 'normal');
  assert.equal(ch0Normal.earnedStars, 5);
  assert.equal(ch0Normal.maxStars, 30);
  assert.equal(ch0Normal.completedLevels, 2);

  const ch0Hard = getChapterMastery(progress, 0, 'hard');
  assert.equal(ch0Hard.earnedStars, 0);

  const ch1Normal = getChapterMastery(progress, 1, 'normal');
  assert.equal(ch1Normal.earnedStars, 3);
  assert.equal(ch1Normal.completedLevels, 1);

  const code = exportProgressCode(progress);
  assert.ok(code.startsWith('TRAJECT1:'));
  const imported = importProgressCode(code);
  assert.ok(imported !== null);
  assert.equal(imported.coins, progress.coins);
  assert.equal(getChapterMastery(imported, 0, 'normal').earnedStars, 5);

  assert.equal(importProgressCode('invalid-code'), null);
  assert.equal(importProgressCode('TRAJECT1:not-valid-base64!!!'), null);
});

test('portal wrap ghost computes opposite-edge entry/exit gates and re-entry phantom arrow', () => {
  const portalArrow = {
    id: 77,
    dir: 'right' as const,
    kind: 'portal' as const,
    cells: [
      { x: 4, y: 3 },
      { x: 5, y: 3 },
    ],
  };
  const mid = computePortalWrapGhost(portalArrow, 0.5, 36, 28, 300, 380);
  assert.equal(mid.isHorizontal, true);
  assert.ok(mid.entryGateX > mid.exitGateX, 'Rightward portal enters right border and exits left border');
  assert.ok(mid.opacity > 0.5);
  assert.ok(mid.pathD.startsWith('M '));
});

test('night mode is permanently active across all board themes and Premium/Credits/Passes work cleanly', () => {
  for (const t of BOARD_THEMES) {
    assert.equal(t.isDark, true, `Theme ${t.id} must be dark Night Mode`);
    assert.equal(resolveActiveTheme(t.id).isDark, true);
  }

  let progress = createDefaultProgress();
  assert.equal(progress.credits, 25);
  assert.equal(progress.vipPass, 'none');

  // Convert 200 coins -> +25 credits
  progress.coins = 250;
  const converted = convertCoinsToCredits(progress);
  assert.equal(converted.ok, true);
  assert.equal(converted.next.coins, 50);
  assert.equal(converted.next.credits, 50);
  progress = converted.next;

  // Buy Tactical Radar with credits (costs 35)
  const buyRadar = purchasePremiumFeature(progress, 'tactical_radar');
  assert.equal(buyRadar.ok, true);
  assert.equal(buyRadar.next.credits, 15);
  assert.equal(hasPremiumFeature(buyRadar.next, 'tactical_radar'), true);
  progress = buyRadar.next;

  // Buy Credit pack -> +320 credits
  const buyPack = purchaseCreditPack(progress, 'strategist_320');
  assert.equal(buyPack.ok, true);
  assert.equal(buyPack.next.credits, 335);
  progress = buyPack.next;

  // Activate Titan VIP Pass with credits (costs 220 -> unlocks all 4 premium features & all 500 levels)
  const titan = activateVipPass(progress, 'titan', true);
  assert.equal(titan.ok, true);
  assert.equal(titan.next.vipPass, 'titan');
  assert.equal(titan.next.freePlayAllLevels, true);
  assert.equal(hasPremiumFeature(titan.next, 'auto_solver'), true);
  assert.equal(hasPremiumFeature(titan.next, 'combo_overdrive'), true);
  assert.equal(hasPremiumFeature(titan.next, 'all_access_500'), true);
  assert.equal(getComboMultiplier(12, true), 2.5);

  // Combo cheer escalation & save roundtrip
  assert.equal(getComboCheerTier(1), 'none');
  assert.equal(getComboCheerTier(2), 'good');
  assert.equal(getComboCheerTier(5), 'great');
  assert.equal(getComboCheerTier(8), 'amazing');
  assert.equal(getComboCheerTier(11), 'legendary');
  assert.equal(getComboCheerTier(16), 'unstoppable');

  const roundtrip = importProgressCode(exportProgressCode(titan.next));
  assert.ok(roundtrip !== null);
  assert.equal(roundtrip.vipPass, 'titan');
  assert.equal(roundtrip.credits, titan.next.credits);
});

test('weekly challenge, zen mode, seasonal pass 12 tiers, ghost pace, and cloud mergeProgress work reliably', () => {
  const weekKey = getIsoWeekKey(new Date('2026-12-17T12:00:00Z'));
  assert.match(weekKey, /^\d{4}-W\d{2}$/);

  const w1 = generateWeeklyLevel(weekKey, 'normal');
  const w2 = generateWeeklyLevel(weekKey, 'normal');
  assert.equal(w1.arrows.length, w2.arrows.length);
  assert.equal(verifyLevelSolvable(w1.arrows, w1.cols, w1.rows), true);

  for (let seed = 1; seed <= 5; seed++) {
    const zen = generateZenLevel(seed, 'normal');
    assert.equal(zen.maxHearts, 99);
    assert.equal(verifyLevelSolvable(zen.arrows, zen.cols, zen.rows), true);
  }

  let progress = createDefaultProgress();
  assert.equal(SEASON_TIERS.length, 12);
  assert.equal(getSeasonTier(progress.seasonXp), 0);
  progress = awardSeasonXp(progress, 250);
  assert.equal(getSeasonTier(progress.seasonXp), 2);

  // Claim tier 1 free reward (+40 coins)
  const freeClaim = claimSeasonReward(progress, 1, 'free');
  assert.equal(freeClaim.ok, true);
  assert.equal(freeClaim.next.coins, progress.coins + 40);
  progress = freeClaim.next;

  // Premium reward locked until unlocked
  const lockedVipClaim = claimSeasonReward(progress, 1, 'premium');
  assert.equal(lockedVipClaim.ok, false);

  // Unlock VIP season pass (costs 60 credits)
  progress.credits = 80;
  const unlockVip = unlockSeasonPremium(progress);
  assert.equal(unlockVip.ok, true);
  assert.equal(unlockVip.next.credits, 20);
  assert.equal(hasSeasonPremiumAccess(unlockVip.next), true);
  progress = unlockVip.next;

  const vipClaim = claimSeasonReward(progress, 1, 'premium');
  assert.equal(vipClaim.ok, true);
  assert.equal(vipClaim.next.credits, 35);
  progress = vipClaim.next;

  // Ghost target lookup for campaign and weekly
  assert.equal(getGhostTargetSec(progress, 'campaign', 1, 'normal', weekKey), null);
  progress = recordLevelCompletion(progress, 1, 'normal', 3, 19, 30, 6, 0, 6);
  assert.equal(getGhostTargetSec(progress, 'campaign', 1, 'normal', weekKey), 19);

  // Cloud mergeProgress preserves best stars, min bestTimeSec, union of unlocks, max currencies
  let cloud = createDefaultProgress();
  cloud.coins = 500;
  cloud.credits = 150;
  cloud.seasonXp = 450;
  cloud = recordLevelCompletion(cloud, 1, 'normal', 2, 14, 25, 6, 1, 5);
  const merged = mergeProgress(progress, cloud);
  assert.equal(merged.coins, 525);
  assert.equal(merged.credits, 150);
  assert.equal(merged.seasonXp, 450);
  assert.equal(merged.completed['normal_1'].stars, 3);
  assert.equal(merged.completed['normal_1'].bestTimeSec, 14);
});

test('reactive VECTO mascot coach resolves moods and picks witty lines across all 6 languages', () => {
  assert.equal(
    resolveTitleCoach({ currentLevel: 1, dailyStreak: 0, vipPass: 'none', seasonTier: 0 }).mood,
    'idle'
  );
  assert.equal(
    resolveTitleCoach({ currentLevel: 12, dailyStreak: 4, vipPass: 'none', seasonTier: 1 }).category,
    'titleStreak'
  );
  assert.equal(
    resolveTitleCoach({ currentLevel: 12, dailyStreak: 0, vipPass: 'titan', seasonTier: 0 }).mood,
    'hyped'
  );
  assert.equal(
    resolveTitleCoach({ currentLevel: 1, dailyStreak: 0, vipPass: 'none', seasonTier: 0, tapCount: 1 }).mood,
    'happy'
  );

  assert.equal(resolveComboCoach(2, 'campaign').category, 'combo2');
  assert.equal(resolveComboCoach(6, 'campaign').mood, 'impressed');
  assert.equal(resolveComboCoach(12, 'campaign').mood, 'hyped');
  assert.equal(resolveComboCoach(3, 'zen').mood, 'zen');

  assert.equal(resolveIdleCoach({ mode: 'campaign', isBoss: true, combo: 0 }).category, 'bossIntro');
  assert.equal(resolveIdleCoach({ mode: 'zen', isBoss: false, combo: 0 }).mood, 'zen');

  const flawlessSummary = {
    mode: 'campaign' as const,
    levelNumber: 5,
    difficulty: 'normal' as const,
    won: true,
    elapsedSec: 12,
    heartsRemaining: 3,
    maxHearts: 3,
    mistakes: 0,
    starsEarned: 3,
    coinsEarned: 40,
    arrowsCleared: 10,
    totalArrows: 10,
    maxCombo: 10,
  };
  assert.equal(resolveOutcomeCoach(flawlessSummary).category, 'victoryFlawless');
  assert.equal(resolveOutcomeCoach({ ...flawlessSummary, ghostBeaten: true }).category, 'victoryGhost');
  assert.equal(resolveOutcomeCoach({ ...flawlessSummary, won: false }).category, 'defeatHumor');
  assert.equal(
    resolveOutcomeCoach({ ...flawlessSummary, won: false, bossMovesOut: true }).category,
    'bossDefeat'
  );

  assert.equal(pickCoachLine(['a', 'b', 'c'], 4), 'b');
  assert.equal(pickCoachLine([], 2), '');

  const langs: LanguageCode[] = ['fr', 'en', 'es', 'de', 'pt', 'it'];
  const refCoachKeys = Object.keys(TRANSLATIONS.fr.coach).sort();
  for (const lang of langs) {
    const coach = TRANSLATIONS[lang].coach;
    assert.deepEqual(Object.keys(coach).sort(), refCoachKeys, `Coach keys mismatch for ${lang}`);
    assert.ok(coach.name.length > 0);
    assert.ok(coach.titleGreeting.length >= 3);
    assert.ok(coach.combo2.length >= 3);
    assert.ok(coach.mistake.length >= 3);
    assert.ok(coach.defeatHumor.length >= 3);
    assert.ok(coach.victoryFlawless.length >= 3);
  }
});

test('upgraded interlocking creates tight opening bottlenecks and dense late-game boards', () => {
  for (const lvl of [10, 25, 50, 100, 250, 500]) {
    const norm = generateLevel(lvl, 'normal');
    const hard = generateLevel(lvl, 'hard');
    const normFreeRatio = findFreeArrows(norm.arrows, norm.cols, norm.rows).length / norm.arrows.length;
    const hardFreeRatio = findFreeArrows(hard.arrows, hard.cols, hard.rows).length / hard.arrows.length;
    assert.ok(normFreeRatio <= 0.3, `Normal Lv ${lvl} too open at start: ${normFreeRatio}`);
    assert.ok(hardFreeRatio <= 0.28, `Hard Lv ${lvl} too open at start: ${hardFreeRatio}`);
    assert.ok(hard.arrows.length >= norm.arrows.length, `Hard Lv ${lvl} should have >= Normal arrows`);
  }

  // Tightened 3-star speed check: very slow runs earn 2 stars even with 0 mistakes
  assert.equal(calculateStarsEarned(0, 12, 10, false), 3);
  assert.equal(calculateStarsEarned(0, 30, 10, false), 2);

  // Legacy 'easy' difficulty saves migrate cleanly to 'normal'
  const migrated = sanitizeProgress({ selectedDifficulty: 'easy' as unknown as Difficulty });
  assert.equal(migrated.selectedDifficulty, 'normal');
});

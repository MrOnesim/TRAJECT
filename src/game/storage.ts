import { PlayerProgress } from './types';

const STORAGE_KEY = 'traject_arrow_puzzle_v1';

export function createDefaultProgress(): PlayerProgress {
  return {
    coins: 120,
    credits: 25,
    vipPass: 'none',
    seasonXp: 0,
    seasonPremiumUnlocked: false,
    claimedSeasonFree: [],
    claimedSeasonPremium: [],
    ownedPremiumFeatures: [],
    highestUnlockedLevel: 14,
    freePlayAllLevels: false,
    selectedDifficulty: 'normal',
    language: 'fr',
    muted: false,
    completed: {},
    consumables: {
      hint: 3,
      ruler: 2,
      undo: 2,
      shield: 1,
      heart_potion: 1,
      shockwave: 1,
    },
    ownedGear: [],
    equippedGear: [],
    ownedThemes: ['classic_ink'],
    equippedTheme: 'classic_ink',
    ownedArrowStyles: ['classic'],
    equippedArrowStyle: 'classic',
    ownedTrails: ['standard'],
    equippedTrail: 'standard',
    seenTips: [],
    claimedAchievements: [],
    stats: {
      totalArrowsFreed: 0,
      totalMistakes: 0,
      totalPlayTimeSec: 0,
      levelsCompletedCount: 0,
      flawlessLevelsCount: 0,
      bestCombo: 0,
      bestBlitzScore: 0,
      bestEndlessWave: 0,
      customLevelsTested: 0,
      dailyCompletedDates: [],
      dailyStreak: 0,
      weeklyCompletedWeeks: [],
      weeklyBestTimes: {},
      zenLevelsCleared: 0,
    },
  };
}

const SAVE_PREFIX = 'TRAJECT1:';

export function sanitizeProgress(parsed: Partial<PlayerProgress> | null | undefined): PlayerProgress {
  const fallback = createDefaultProgress();
  if (!parsed || typeof parsed !== 'object') return fallback;

  return {
    ...fallback,
    ...parsed,
    coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
      ? Math.floor(parsed.coins)
      : fallback.coins,
    credits: typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0
      ? Math.floor(parsed.credits)
      : fallback.credits,
    vipPass: parsed.vipPass === 'pro' || parsed.vipPass === 'titan' ? parsed.vipPass : 'none',
    seasonXp:
      typeof parsed.seasonXp === 'number' && Number.isFinite(parsed.seasonXp) && parsed.seasonXp >= 0
        ? Math.min(100000, Math.floor(parsed.seasonXp))
        : fallback.seasonXp,
    seasonPremiumUnlocked: Boolean(parsed.seasonPremiumUnlocked),
    claimedSeasonFree: Array.isArray(parsed.claimedSeasonFree)
      ? parsed.claimedSeasonFree.filter((n): n is number => typeof n === 'number' && Number.isInteger(n))
      : fallback.claimedSeasonFree,
    claimedSeasonPremium: Array.isArray(parsed.claimedSeasonPremium)
      ? parsed.claimedSeasonPremium.filter((n): n is number => typeof n === 'number' && Number.isInteger(n))
      : fallback.claimedSeasonPremium,
    ownedPremiumFeatures: Array.isArray(parsed.ownedPremiumFeatures)
      ? parsed.ownedPremiumFeatures
      : fallback.ownedPremiumFeatures,
    highestUnlockedLevel:
      typeof parsed.highestUnlockedLevel === 'number' &&
      Number.isFinite(parsed.highestUnlockedLevel) &&
      parsed.highestUnlockedLevel >= 1
        ? Math.min(500, Math.floor(parsed.highestUnlockedLevel))
        : fallback.highestUnlockedLevel,
    selectedDifficulty: parsed.selectedDifficulty === 'hard' ? 'hard' : 'normal',
    consumables: {
      ...fallback.consumables,
      ...(parsed.consumables ?? {}),
    },
    ownedGear: Array.isArray(parsed.ownedGear) ? parsed.ownedGear : fallback.ownedGear,
    equippedGear: Array.isArray(parsed.equippedGear) ? parsed.equippedGear : fallback.equippedGear,
    ownedThemes:
      Array.isArray(parsed.ownedThemes) && parsed.ownedThemes.length > 0
        ? parsed.ownedThemes
        : fallback.ownedThemes,
    ownedArrowStyles:
      Array.isArray(parsed.ownedArrowStyles) && parsed.ownedArrowStyles.length > 0
        ? parsed.ownedArrowStyles
        : fallback.ownedArrowStyles,
    equippedArrowStyle: parsed.equippedArrowStyle ?? fallback.equippedArrowStyle,
    ownedTrails:
      Array.isArray(parsed.ownedTrails) && parsed.ownedTrails.length > 0
        ? parsed.ownedTrails
        : fallback.ownedTrails,
    equippedTrail: parsed.equippedTrail ?? fallback.equippedTrail,
    seenTips: Array.isArray(parsed.seenTips) ? parsed.seenTips : fallback.seenTips,
    completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
    claimedAchievements: Array.isArray(parsed.claimedAchievements)
      ? parsed.claimedAchievements
      : fallback.claimedAchievements,
    stats: {
      ...fallback.stats,
      ...(parsed.stats ?? {}),
      dailyCompletedDates: Array.isArray(parsed.stats?.dailyCompletedDates)
        ? parsed.stats.dailyCompletedDates
        : fallback.stats.dailyCompletedDates,
      weeklyCompletedWeeks: Array.isArray(parsed.stats?.weeklyCompletedWeeks)
        ? parsed.stats.weeklyCompletedWeeks
        : fallback.stats.weeklyCompletedWeeks,
      weeklyBestTimes:
        parsed.stats?.weeklyBestTimes && typeof parsed.stats.weeklyBestTimes === 'object'
          ? parsed.stats.weeklyBestTimes
          : fallback.stats.weeklyBestTimes,
      zenLevelsCleared:
        typeof parsed.stats?.zenLevelsCleared === 'number' &&
        Number.isFinite(parsed.stats.zenLevelsCleared) &&
        parsed.stats.zenLevelsCleared >= 0
          ? Math.floor(parsed.stats.zenLevelsCleared)
          : fallback.stats.zenLevelsCleared,
    },
  };
}

export function mergeProgress(local: PlayerProgress, cloudRaw: Partial<PlayerProgress>): PlayerProgress {
  const cloud = sanitizeProgress(cloudRaw);
  const vipRank = (v: PlayerProgress['vipPass']) => (v === 'titan' ? 2 : v === 'pro' ? 1 : 0);
  const mergedCompleted: PlayerProgress['completed'] = { ...local.completed };

  for (const [k, rec] of Object.entries(cloud.completed)) {
    const existing = mergedCompleted[k];
    if (!existing) {
      mergedCompleted[k] = rec;
    } else {
      mergedCompleted[k] = {
        stars: Math.max(existing.stars, rec.stars),
        bestTimeSec: Math.min(existing.bestTimeSec, rec.bestTimeSec),
      };
    }
  }

  const mergedWeeklyBestTimes: Record<string, number> = { ...(local.stats.weeklyBestTimes ?? {}) };
  for (const [wk, sec] of Object.entries(cloud.stats.weeklyBestTimes ?? {})) {
    mergedWeeklyBestTimes[wk] =
      typeof mergedWeeklyBestTimes[wk] === 'number'
        ? Math.min(mergedWeeklyBestTimes[wk], sec)
        : sec;
  }

  return sanitizeProgress({
    ...local,
    coins: Math.max(local.coins, cloud.coins),
    credits: Math.max(local.credits, cloud.credits),
    vipPass: vipRank(cloud.vipPass) > vipRank(local.vipPass) ? cloud.vipPass : local.vipPass,
    seasonXp: Math.max(local.seasonXp, cloud.seasonXp),
    seasonPremiumUnlocked: local.seasonPremiumUnlocked || cloud.seasonPremiumUnlocked,
    claimedSeasonFree: Array.from(new Set([...local.claimedSeasonFree, ...cloud.claimedSeasonFree])),
    claimedSeasonPremium: Array.from(
      new Set([...local.claimedSeasonPremium, ...cloud.claimedSeasonPremium])
    ),
    ownedPremiumFeatures: Array.from(
      new Set([...local.ownedPremiumFeatures, ...cloud.ownedPremiumFeatures])
    ),
    highestUnlockedLevel: Math.max(local.highestUnlockedLevel, cloud.highestUnlockedLevel),
    freePlayAllLevels: local.freePlayAllLevels || cloud.freePlayAllLevels,
    ownedGear: Array.from(new Set([...local.ownedGear, ...cloud.ownedGear])),
    ownedThemes: Array.from(new Set([...local.ownedThemes, ...cloud.ownedThemes])),
    ownedArrowStyles: Array.from(new Set([...local.ownedArrowStyles, ...cloud.ownedArrowStyles])),
    ownedTrails: Array.from(new Set([...local.ownedTrails, ...cloud.ownedTrails])),
    seenTips: Array.from(new Set([...local.seenTips, ...cloud.seenTips])),
    claimedAchievements: Array.from(
      new Set([...local.claimedAchievements, ...cloud.claimedAchievements])
    ),
    consumables: {
      hint: Math.max(local.consumables.hint ?? 0, cloud.consumables.hint ?? 0),
      ruler: Math.max(local.consumables.ruler ?? 0, cloud.consumables.ruler ?? 0),
      undo: Math.max(local.consumables.undo ?? 0, cloud.consumables.undo ?? 0),
      shield: Math.max(local.consumables.shield ?? 0, cloud.consumables.shield ?? 0),
      heart_potion: Math.max(local.consumables.heart_potion ?? 0, cloud.consumables.heart_potion ?? 0),
      shockwave: Math.max(local.consumables.shockwave ?? 0, cloud.consumables.shockwave ?? 0),
    },
    completed: mergedCompleted,
    stats: {
      totalArrowsFreed: Math.max(local.stats.totalArrowsFreed, cloud.stats.totalArrowsFreed),
      totalMistakes: Math.max(local.stats.totalMistakes, cloud.stats.totalMistakes),
      totalPlayTimeSec: Math.max(local.stats.totalPlayTimeSec, cloud.stats.totalPlayTimeSec),
      levelsCompletedCount: Math.max(
        local.stats.levelsCompletedCount,
        cloud.stats.levelsCompletedCount
      ),
      flawlessLevelsCount: Math.max(local.stats.flawlessLevelsCount, cloud.stats.flawlessLevelsCount),
      bestCombo: Math.max(local.stats.bestCombo, cloud.stats.bestCombo),
      bestBlitzScore: Math.max(local.stats.bestBlitzScore, cloud.stats.bestBlitzScore),
      bestEndlessWave: Math.max(local.stats.bestEndlessWave, cloud.stats.bestEndlessWave),
      customLevelsTested: Math.max(local.stats.customLevelsTested, cloud.stats.customLevelsTested),
      dailyCompletedDates: Array.from(
        new Set([...local.stats.dailyCompletedDates, ...cloud.stats.dailyCompletedDates])
      ),
      dailyStreak: Math.max(local.stats.dailyStreak, cloud.stats.dailyStreak),
      weeklyCompletedWeeks: Array.from(
        new Set([
          ...(local.stats.weeklyCompletedWeeks ?? []),
          ...(cloud.stats.weeklyCompletedWeeks ?? []),
        ])
      ),
      weeklyBestTimes: mergedWeeklyBestTimes,
      zenLevelsCleared: Math.max(
        local.stats.zenLevelsCleared ?? 0,
        cloud.stats.zenLevelsCleared ?? 0
      ),
    },
  });
}

export function loadProgress(): PlayerProgress {
  const fallback = createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return sanitizeProgress(parsed);
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function clearProgress(): PlayerProgress {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

export function exportProgressCode(progress: PlayerProgress): string {
  const json = JSON.stringify({ v: 1, p: progress });
  const b64 =
    typeof Buffer !== 'undefined'
      ? Buffer.from(json, 'utf-8').toString('base64')
      : btoa(unescape(encodeURIComponent(json)));
  return `${SAVE_PREFIX}${b64}`;
}

export function importProgressCode(code: string): PlayerProgress | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith(SAVE_PREFIX)) return null;
    const b64 = trimmed.slice(SAVE_PREFIX.length).trim();
    if (!b64) return null;

    const json =
      typeof Buffer !== 'undefined'
        ? Buffer.from(b64, 'base64').toString('utf-8')
        : decodeURIComponent(escape(atob(b64)));

    const envelope = JSON.parse(json) as { v?: number; p?: Partial<PlayerProgress> };
    if (
      !envelope ||
      envelope.v !== 1 ||
      !envelope.p ||
      typeof envelope.p !== 'object' ||
      typeof envelope.p.coins !== 'number' ||
      typeof envelope.p.highestUnlockedLevel !== 'number' ||
      !envelope.p.completed ||
      typeof envelope.p.completed !== 'object'
    ) {
      return null;
    }

    return sanitizeProgress(envelope.p);
  } catch {
    return null;
  }
}

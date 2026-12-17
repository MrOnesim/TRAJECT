import {
  AchievementDef,
  AchievementId,
  ArrowStyleId,
  ConsumableId,
  CreditPackId,
  Difficulty,
  GearId,
  GuideTipId,
  PlayMode,
  PlayerProgress,
  PremiumFeatureId,
  SeasonReward,
  ThemeId,
  TrailEffectId,
  VipPassId,
} from './types';
import {
  COINS_TO_CREDITS_COST,
  COINS_TO_CREDITS_GAIN,
  CREDIT_PACKS,
  PREMIUM_FEATURES,
  SEASON_MAX_TIERS,
  SEASON_PREMIUM_CREDIT_COST,
  SEASON_TIERS,
  SEASON_XP_PER_TIER,
  VIP_PASSES,
  getArrowStyleDef,
  getConsumableDef,
  getGearDef,
  getThemeById,
  getTrailEffectDef,
} from './shopData';
import { TOTAL_LEVELS } from './levelGenerator';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_win', rewardCoins: 30 },
  { id: 'flawless_five', rewardCoins: 80 },
  { id: 'combo_ten', rewardCoins: 60 },
  { id: 'labyrinth_14', rewardCoins: 75 },
  { id: 'citadel_50', rewardCoins: 150 },
  { id: 'master_100', rewardCoins: 350 },
  { id: 'legend_200', rewardCoins: 600 },
  { id: 'titan_300', rewardCoins: 1000 },
  { id: 'legend_400', rewardCoins: 1500 },
  { id: 'titan_500', rewardCoins: 2500 },
  { id: 'daily_three', rewardCoins: 100 },
  { id: 'blitz_runner', rewardCoins: 90 },
  { id: 'endless_ten', rewardCoins: 140 },
  { id: 'architect', rewardCoins: 70 },
  { id: 'collector', rewardCoins: 110 },
];

export type ComboCheerTier = 'none' | 'good' | 'great' | 'amazing' | 'legendary' | 'unstoppable';

export function getComboCheerTier(combo: number): ComboCheerTier {
  if (combo >= 15) return 'unstoppable';
  if (combo >= 10) return 'legendary';
  if (combo >= 7) return 'amazing';
  if (combo >= 4) return 'great';
  if (combo >= 2) return 'good';
  return 'none';
}

export function getComboMultiplier(combo: number, hasOverdrive = false): number {
  if (combo >= 12) return hasOverdrive ? 2.5 : 2.0;
  if (combo >= 8) return hasOverdrive ? 1.85 : 1.5;
  if (combo >= 4) return hasOverdrive ? 1.45 : 1.25;
  return 1.0;
}

export function calculateStarsEarned(
  mistakes: number,
  elapsedSec: number,
  totalArrows: number,
  hasChronometer: boolean
): number {
  const parTime = Math.max(18, totalArrows * 2.8) + (hasChronometer ? 15 : 0);
  if (mistakes === 0 && elapsedSec <= parTime) return 3;
  if (mistakes <= 1) return 2;
  return 1;
}

export function calculateCoinsEarned(
  levelNumber: number,
  difficulty: Difficulty,
  stars: number,
  mistakes: number,
  hasGoldenCompass: boolean,
  maxCombo = 0,
  hasOverdrive = false
): number {
  const diffMult = difficulty === 'easy' ? 1.0 : difficulty === 'normal' ? 1.35 : 1.8;
  const base = 18 + Math.floor(levelNumber * 0.65);
  const starBonus = stars * 8;
  const flawlessBonus = mistakes === 0 ? 12 : 0;
  const comboMult = getComboMultiplier(maxCombo, hasOverdrive);
  let total = Math.round((base + starBonus + flawlessBonus) * diffMult * comboMult);
  if (hasGoldenCompass) {
    total = Math.round(total * 1.25);
  }
  return total;
}

export function purchaseConsumable(
  progress: PlayerProgress,
  id: ConsumableId
): { next: PlayerProgress; ok: boolean } {
  const item = getConsumableDef(id);
  if (progress.coins < item.price) {
    return { next: progress, ok: false };
  }
  return {
    ok: true,
    next: {
      ...progress,
      coins: progress.coins - item.price,
      consumables: {
        ...progress.consumables,
        [id]: (progress.consumables[id] ?? 0) + item.packAmount,
      },
    },
  };
}

export function purchaseOrToggleGear(
  progress: PlayerProgress,
  id: GearId
): { next: PlayerProgress; ok: boolean; action: 'bought' | 'equipped' | 'unequipped' | 'insufficient' } {
  const isOwned = progress.ownedGear.includes(id);
  if (!isOwned) {
    const def = getGearDef(id);
    if (progress.coins < def.price) {
      return { next: progress, ok: false, action: 'insufficient' };
    }
    return {
      ok: true,
      action: 'bought',
      next: {
        ...progress,
        coins: progress.coins - def.price,
        ownedGear: [...progress.ownedGear, id],
        equippedGear: [...progress.equippedGear, id],
      },
    };
  }

  const isEquipped = progress.equippedGear.includes(id);
  return {
    ok: true,
    action: isEquipped ? 'unequipped' : 'equipped',
    next: {
      ...progress,
      equippedGear: isEquipped
        ? progress.equippedGear.filter((g) => g !== id)
        : [...progress.equippedGear, id],
    },
  };
}

export function purchaseOrEquipTheme(
  progress: PlayerProgress,
  id: ThemeId
): { next: PlayerProgress; ok: boolean } {
  const targetTheme = getThemeById(id);
  const isOwned = progress.ownedThemes.includes(id);
  if (!isOwned) {
    if (progress.coins < targetTheme.price) {
      return { next: progress, ok: false };
    }
    return {
      ok: true,
      next: {
        ...progress,
        coins: progress.coins - targetTheme.price,
        ownedThemes: [...progress.ownedThemes, id],
        equippedTheme: id,
      },
    };
  }

  return {
    ok: true,
    next: {
      ...progress,
      equippedTheme: id,
    },
  };
}

export function hasPremiumFeature(progress: PlayerProgress, featureId: PremiumFeatureId): boolean {
  if (progress.ownedPremiumFeatures.includes(featureId)) return true;
  if (progress.vipPass === 'titan') return true;
  if (progress.vipPass === 'pro') {
    const proPass = VIP_PASSES.find((p) => p.id === 'pro');
    return Boolean(proPass?.includedFeatures.includes(featureId));
  }
  return false;
}

export function purchasePremiumFeature(
  progress: PlayerProgress,
  featureId: PremiumFeatureId
): { next: PlayerProgress; ok: boolean } {
  if (hasPremiumFeature(progress, featureId)) {
    return { next: progress, ok: true };
  }
  const def = PREMIUM_FEATURES.find((f) => f.id === featureId);
  if (!def || progress.credits < def.creditPrice) {
    return { next: progress, ok: false };
  }
  return {
    ok: true,
    next: {
      ...progress,
      credits: progress.credits - def.creditPrice,
      ownedPremiumFeatures: [...progress.ownedPremiumFeatures, featureId],
      freePlayAllLevels:
        featureId === 'all_access_500' ? true : progress.freePlayAllLevels,
    },
  };
}

export function purchaseCreditPack(
  progress: PlayerProgress,
  packId: CreditPackId
): { next: PlayerProgress; ok: boolean; gained: number } {
  const pack = CREDIT_PACKS.find((p) => p.id === packId);
  if (!pack) return { next: progress, ok: false, gained: 0 };
  return {
    ok: true,
    gained: pack.creditsAmount,
    next: {
      ...progress,
      credits: progress.credits + pack.creditsAmount,
    },
  };
}

export function activateVipPass(
  progress: PlayerProgress,
  passId: Exclude<VipPassId, 'none'>,
  payWithCredits = false
): { next: PlayerProgress; ok: boolean } {
  const pass = VIP_PASSES.find((p) => p.id === passId);
  if (!pass) return { next: progress, ok: false };
  if (payWithCredits && progress.credits < pass.creditCost) {
    return { next: progress, ok: false };
  }

  const mergedFeatures = Array.from(
    new Set([...progress.ownedPremiumFeatures, ...pass.includedFeatures])
  );
  const rank = (v: VipPassId) => (v === 'titan' ? 2 : v === 'pro' ? 1 : 0);
  const nextVip = rank(passId) > rank(progress.vipPass) ? passId : progress.vipPass;

  return {
    ok: true,
    next: {
      ...progress,
      vipPass: nextVip,
      credits: payWithCredits
        ? progress.credits - pass.creditCost
        : progress.credits + pass.bonusCredits,
      ownedPremiumFeatures: mergedFeatures,
      freePlayAllLevels:
        mergedFeatures.includes('all_access_500') ? true : progress.freePlayAllLevels,
    },
  };
}

export function convertCoinsToCredits(
  progress: PlayerProgress
): { next: PlayerProgress; ok: boolean } {
  if (progress.coins < COINS_TO_CREDITS_COST) {
    return { next: progress, ok: false };
  }
  return {
    ok: true,
    next: {
      ...progress,
      coins: progress.coins - COINS_TO_CREDITS_COST,
      credits: progress.credits + COINS_TO_CREDITS_GAIN,
    },
  };
}

export function purchaseOrEquipArrowStyle(
  progress: PlayerProgress,
  id: ArrowStyleId
): { next: PlayerProgress; ok: boolean } {
  const isOwned = progress.ownedArrowStyles.includes(id);
  if (!isOwned) {
    const def = getArrowStyleDef(id);
    if (progress.coins < def.price) {
      return { next: progress, ok: false };
    }
    return {
      ok: true,
      next: {
        ...progress,
        coins: progress.coins - def.price,
        ownedArrowStyles: [...progress.ownedArrowStyles, id],
        equippedArrowStyle: id,
      },
    };
  }

  return {
    ok: true,
    next: {
      ...progress,
      equippedArrowStyle: id,
    },
  };
}

export function purchaseOrEquipTrail(
  progress: PlayerProgress,
  id: TrailEffectId
): { next: PlayerProgress; ok: boolean } {
  const isOwned = progress.ownedTrails.includes(id);
  if (!isOwned) {
    const def = getTrailEffectDef(id);
    if (progress.coins < def.price) {
      return { next: progress, ok: false };
    }
    return {
      ok: true,
      next: {
        ...progress,
        coins: progress.coins - def.price,
        ownedTrails: [...progress.ownedTrails, id],
        equippedTrail: id,
      },
    };
  }

  return {
    ok: true,
    next: {
      ...progress,
      equippedTrail: id,
    },
  };
}

export function markTipSeen(progress: PlayerProgress, tipId: GuideTipId): PlayerProgress {
  if (progress.seenTips.includes(tipId)) return progress;
  return {
    ...progress,
    seenTips: [...progress.seenTips, tipId],
  };
}

export function recordLevelCompletion(
  progress: PlayerProgress,
  levelNumber: number,
  difficulty: Difficulty,
  stars: number,
  elapsedSec: number,
  coinsEarned: number,
  arrowsFreed = 0,
  mistakes = 0,
  maxCombo = 0
): PlayerProgress {
  const key = `${difficulty}_${levelNumber}`;
  const prev = progress.completed[key];
  const bestStars = prev ? Math.max(prev.stars, stars) : stars;
  const bestTime = prev ? Math.min(prev.bestTimeSec, elapsedSec) : elapsedSec;

  return {
    ...progress,
    coins: progress.coins + coinsEarned,
    highestUnlockedLevel: Math.max(
      progress.highestUnlockedLevel,
      Math.min(TOTAL_LEVELS, levelNumber + 1)
    ),
    completed: {
      ...progress.completed,
      [key]: {
        stars: bestStars,
        bestTimeSec: bestTime,
      },
    },
    stats: {
      ...progress.stats,
      totalArrowsFreed: progress.stats.totalArrowsFreed + arrowsFreed,
      totalMistakes: (progress.stats.totalMistakes ?? 0) + mistakes,
      totalPlayTimeSec: (progress.stats.totalPlayTimeSec ?? 0) + elapsedSec,
      levelsCompletedCount: (progress.stats.levelsCompletedCount ?? 0) + 1,
      flawlessLevelsCount: progress.stats.flawlessLevelsCount + (mistakes === 0 ? 1 : 0),
      bestCombo: Math.max(progress.stats.bestCombo, maxCombo),
    },
  };
}

export function isAchievementUnlocked(progress: PlayerProgress, id: AchievementId): boolean {
  const completedKeys = Object.keys(progress.completed);
  switch (id) {
    case 'first_win':
      return completedKeys.length >= 1;
    case 'flawless_five':
      return progress.stats.flawlessLevelsCount >= 5;
    case 'combo_ten':
      return progress.stats.bestCombo >= 10;
    case 'labyrinth_14':
      return completedKeys.some((k) => k.endsWith('_14'));
    case 'citadel_50':
      return completedKeys.some((k) => k.endsWith('_50'));
    case 'master_100':
      return completedKeys.some((k) => k.endsWith('_100'));
    case 'legend_200':
      return completedKeys.some((k) => k.endsWith('_200'));
    case 'titan_300':
      return completedKeys.some((k) => k.endsWith('_300'));
    case 'legend_400':
      return completedKeys.some((k) => k.endsWith('_400'));
    case 'titan_500':
      return completedKeys.some((k) => k.endsWith('_500'));
    case 'daily_three':
      return progress.stats.dailyCompletedDates.length >= 3;
    case 'blitz_runner':
      return progress.stats.bestBlitzScore >= 15;
    case 'endless_ten':
      return (progress.stats.bestEndlessWave ?? 0) >= 10;
    case 'architect':
      return progress.stats.customLevelsTested >= 1;
    case 'collector': {
      const customOwned =
        progress.ownedGear.length +
        Math.max(0, progress.ownedThemes.length - 1) +
        Math.max(0, (progress.ownedArrowStyles?.length ?? 1) - 1) +
        Math.max(0, (progress.ownedTrails?.length ?? 1) - 1);
      return customOwned >= 3;
    }
    default:
      return false;
  }
}

export function claimAchievementReward(
  progress: PlayerProgress,
  id: AchievementId
): { next: PlayerProgress; ok: boolean } {
  if (progress.claimedAchievements.includes(id) || !isAchievementUnlocked(progress, id)) {
    return { next: progress, ok: false };
  }
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return { next: progress, ok: false };

  return {
    ok: true,
    next: {
      ...progress,
      coins: progress.coins + def.rewardCoins,
      claimedAchievements: [...progress.claimedAchievements, id],
    },
  };
}

export function countTotalStars(progress: PlayerProgress): number {
  return Object.values(progress.completed).reduce((acc, rec) => acc + rec.stars, 0);
}

export function countCompletedByDifficulty(progress: PlayerProgress): Record<Difficulty, number> {
  const counts: Record<Difficulty, number> = { easy: 0, normal: 0, hard: 0 };
  for (const key of Object.keys(progress.completed)) {
    if (key.startsWith('easy_')) counts.easy++;
    else if (key.startsWith('normal_')) counts.normal++;
    else if (key.startsWith('hard_')) counts.hard++;
  }
  return counts;
}

export function getChapterMastery(
  progress: PlayerProgress,
  chapterIndex: number,
  difficulty: Difficulty
): { earnedStars: number; maxStars: number; completedLevels: number } {
  const start = chapterIndex * 10 + 1;
  let earnedStars = 0;
  let completedLevels = 0;

  for (let lvl = start; lvl < start + 10; lvl++) {
    const rec = progress.completed[`${difficulty}_${lvl}`];
    if (rec) {
      earnedStars += Math.max(0, Math.min(3, rec.stars));
      completedLevels++;
    }
  }

  return {
    earnedStars,
    maxStars: 30,
    completedLevels,
  };
}

export function getSeasonTier(seasonXp: number): number {
  const safeXp = Math.max(0, Math.floor(seasonXp));
  return Math.min(SEASON_MAX_TIERS, Math.floor(safeXp / SEASON_XP_PER_TIER));
}

export function hasSeasonPremiumAccess(progress: PlayerProgress): boolean {
  return progress.seasonPremiumUnlocked || progress.vipPass === 'pro' || progress.vipPass === 'titan';
}

export function awardSeasonXp(progress: PlayerProgress, xp: number): PlayerProgress {
  const gain = Math.max(0, Math.floor(xp));
  return {
    ...progress,
    seasonXp: Math.min(100000, (progress.seasonXp ?? 0) + gain),
  };
}

export function unlockSeasonPremium(progress: PlayerProgress): { next: PlayerProgress; ok: boolean } {
  if (hasSeasonPremiumAccess(progress)) {
    return {
      ok: true,
      next: progress.seasonPremiumUnlocked ? progress : { ...progress, seasonPremiumUnlocked: true },
    };
  }
  if (progress.credits < SEASON_PREMIUM_CREDIT_COST) {
    return { next: progress, ok: false };
  }
  return {
    ok: true,
    next: {
      ...progress,
      credits: progress.credits - SEASON_PREMIUM_CREDIT_COST,
      seasonPremiumUnlocked: true,
    },
  };
}

function applySeasonReward(progress: PlayerProgress, reward: SeasonReward): PlayerProgress {
  if (reward.kind === 'coins') {
    return { ...progress, coins: progress.coins + reward.amount };
  }
  if (reward.kind === 'credits') {
    return { ...progress, credits: progress.credits + reward.amount };
  }
  if (reward.kind === 'consumable' && reward.consumableId) {
    const cid = reward.consumableId;
    return {
      ...progress,
      consumables: {
        ...progress.consumables,
        [cid]: (progress.consumables[cid] ?? 0) + reward.amount,
      },
    };
  }
  return progress;
}

export function claimSeasonReward(
  progress: PlayerProgress,
  tier: number,
  track: 'free' | 'premium'
): { next: PlayerProgress; ok: boolean } {
  const tierDef = SEASON_TIERS.find((t) => t.tier === tier);
  if (!tierDef) return { next: progress, ok: false };
  if (getSeasonTier(progress.seasonXp) < tier) return { next: progress, ok: false };

  if (track === 'free') {
    if (progress.claimedSeasonFree.includes(tier)) return { next: progress, ok: false };
    const rewarded = applySeasonReward(progress, tierDef.freeReward);
    return {
      ok: true,
      next: {
        ...rewarded,
        claimedSeasonFree: [...rewarded.claimedSeasonFree, tier],
      },
    };
  }

  if (!hasSeasonPremiumAccess(progress) || progress.claimedSeasonPremium.includes(tier)) {
    return { next: progress, ok: false };
  }
  const rewarded = applySeasonReward(progress, tierDef.premiumReward);
  return {
    ok: true,
    next: {
      ...rewarded,
      claimedSeasonPremium: [...rewarded.claimedSeasonPremium, tier],
    },
  };
}

export function getGhostTargetSec(
  progress: PlayerProgress,
  mode: PlayMode,
  levelNumber: number,
  difficulty: Difficulty,
  weekKey: string
): number | null {
  if (mode === 'campaign') {
    const rec = progress.completed[`${difficulty}_${levelNumber}`];
    return rec && typeof rec.bestTimeSec === 'number' && rec.bestTimeSec > 0 ? rec.bestTimeSec : null;
  }
  if (mode === 'weekly') {
    const rec = progress.stats.weeklyBestTimes?.[`${weekKey}_${difficulty}`];
    return typeof rec === 'number' && rec > 0 ? rec : null;
  }
  return null;
}

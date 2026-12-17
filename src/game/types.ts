export type Direction = 'up' | 'down' | 'left' | 'right';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type LanguageCode = 'fr' | 'en' | 'es' | 'de' | 'pt' | 'it';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type PlayMode = 'campaign' | 'daily' | 'weekly' | 'blitz' | 'endless' | 'zen' | 'custom';

export type ArrowKind = 'standard' | 'key' | 'locked' | 'bounty' | 'pivot' | 'portal';

export interface Point {
  x: number;
  y: number;
}

export interface ArrowEntity {
  id: number;
  cells: Point[]; // cells[0] = tail, cells[cells.length - 1] = head
  dir: Direction;
  kind?: ArrowKind;
  unlockById?: number; // For 'locked' arrows: id of the 'key' arrow that unlocks it
}

export type LevelModelId =
  | 'first_steps'
  | 'twin_columns'
  | 'crossroad'
  | 'diamond'
  | 'staircase'
  | 'frame'
  | 'chevron'
  | 'hourglass'
  | 'butterfly'
  | 'classic_labyrinth'
  | 'heart'
  | 'clover'
  | 'spiral'
  | 'castle'
  | 'star'
  | 'lotus'
  | 'gear'
  | 'crown'
  | 'constellation'
  | 'infinity'
  | 'shield_crest'
  | 'phoenix'
  | 'maze_ring'
  | 'apex_crown'
  | 'grand_finale'
  | 'dragon_wing'
  | 'compass_rose'
  | 'obsidian_gate'
  | 'prism_grid'
  | 'celestial_orb';

export interface LevelBlueprint {
  levelNumber: number;
  chapterIndex: number; // 0..19
  modelId: LevelModelId;
  cols: number;
  rows: number;
  targetArrows: number;
  minLen: number;
  maxLen: number;
  bendProbability: number;
}

export interface GeneratedLevel {
  levelNumber: number;
  difficulty: Difficulty;
  modelId: LevelModelId;
  chapterIndex: number;
  cols: number;
  rows: number;
  maxHearts: number;
  arrows: ArrowEntity[];
  isBoss?: boolean;
  moveLimit?: number;
  bossChestBonus?: number;
}

export interface ArrowExitResult {
  canEscape: boolean;
  lockedByKey: boolean;
  wrappedPortal: boolean;
  blockingPoint: Point | null;
  blockingArrowId: number | null;
  rayCells: Point[];
}

export type ConsumableId = 'hint' | 'ruler' | 'shield' | 'heart_potion' | 'shockwave' | 'undo';
export type GearId = 'tactical_scope' | 'precision_gauntlet' | 'golden_compass' | 'master_chronometer';
export type ThemeId = 'classic_ink' | 'emerald_studio' | 'crimson_ronin' | 'royal_gold' | 'midnight_slate';
export type ArrowStyleId = 'classic' | 'calligraphy' | 'double_rail' | 'neon_pulse';
export type TrailEffectId = 'standard' | 'comet' | 'prism' | 'ripple';
export type PremiumFeatureId = 'tactical_radar' | 'auto_solver' | 'combo_overdrive' | 'all_access_500';
export type VipPassId = 'none' | 'pro' | 'titan';
export type CreditPackId = 'spark_100' | 'strategist_320' | 'titan_900';

export type GuideTipId = 'basic' | 'key_locked' | 'bounty' | 'pivot' | 'portal';

export interface ShopConsumable {
  id: ConsumableId;
  price: number;
  packAmount: number;
  accentColor: string;
}

export interface ShopGear {
  id: GearId;
  price: number;
  accentColor: string;
}

export interface ShopCosmetic<T extends string> {
  id: T;
  price: number;
  accentColor: string;
}

export interface BoardTheme {
  id: ThemeId;
  price: number;
  isDark: boolean;
  canvasBg: string;
  surfaceBg: string;
  dotColor: string;
  arrowColor: string;
  arrowHoverColor: string;
  arrowHintColor: string;
  arrowBlockedColor: string;
  rulerColor: string;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
}

export interface LevelCompletionRecord {
  stars: number; // 1..3
  bestTimeSec: number;
}

export type AchievementId =
  | 'first_win'
  | 'flawless_five'
  | 'combo_ten'
  | 'labyrinth_14'
  | 'citadel_50'
  | 'master_100'
  | 'legend_200'
  | 'titan_300'
  | 'legend_400'
  | 'titan_500'
  | 'daily_three'
  | 'blitz_runner'
  | 'endless_ten'
  | 'architect'
  | 'collector';

export interface AchievementDef {
  id: AchievementId;
  rewardCoins: number;
}

export interface PlayerStats {
  totalArrowsFreed: number;
  totalMistakes: number;
  totalPlayTimeSec: number;
  levelsCompletedCount: number;
  flawlessLevelsCount: number;
  bestCombo: number;
  bestBlitzScore: number;
  bestEndlessWave: number;
  customLevelsTested: number;
  dailyCompletedDates: string[]; // YYYY-MM-DD
  dailyStreak: number;
  weeklyCompletedWeeks: string[]; // YYYY-Www
  weeklyBestTimes: Record<string, number>;
  zenLevelsCleared: number;
}

export interface PlayerProgress {
  coins: number;
  credits: number;
  vipPass: VipPassId;
  seasonXp: number;
  seasonPremiumUnlocked: boolean;
  claimedSeasonFree: number[];
  claimedSeasonPremium: number[];
  ownedPremiumFeatures: PremiumFeatureId[];
  highestUnlockedLevel: number;
  freePlayAllLevels: boolean;
  selectedDifficulty: Difficulty;
  language: LanguageCode;
  muted: boolean;
  completed: Record<string, LevelCompletionRecord>; // key: `${difficulty}_${levelNumber}`
  consumables: Record<ConsumableId, number>;
  ownedGear: GearId[];
  equippedGear: GearId[];
  ownedThemes: ThemeId[];
  equippedTheme: ThemeId;
  ownedArrowStyles: ArrowStyleId[];
  equippedArrowStyle: ArrowStyleId;
  ownedTrails: TrailEffectId[];
  equippedTrail: TrailEffectId;
  seenTips: GuideTipId[];
  claimedAchievements: AchievementId[];
  stats: PlayerStats;
}

export interface ReplayStep {
  arrow: ArrowEntity;
  elapsedMs: number;
}

export interface SeasonReward {
  kind: 'coins' | 'credits' | 'consumable';
  amount: number;
  consumableId?: ConsumableId;
}

export interface SeasonTierDef {
  tier: number; // 1..12
  xpRequired: number;
  freeReward: SeasonReward;
  premiumReward: SeasonReward;
}

export interface LeaderboardEntry {
  ownerId: string;
  displayName: string;
  vipPass: VipPassId;
  totalStars: number;
  bestBlitzScore: number;
  bestEndlessWave: number;
  highestLevel: number;
  seasonTier: number;
}

export interface RunSummary {
  mode: PlayMode;
  levelNumber: number;
  difficulty: Difficulty;
  won: boolean;
  elapsedSec: number;
  heartsRemaining: number;
  maxHearts: number;
  mistakes: number;
  starsEarned: number;
  coinsEarned: number;
  arrowsCleared: number;
  totalArrows: number;
  maxCombo: number;
  blitzBoardsCleared?: number;
  endlessWaveReached?: number;
  bossMovesOut?: boolean;
  bossChestEarned?: number;
  bossCreditsEarned?: number;
  movesUsed?: number;
  moveLimit?: number;
  ghostBeaten?: boolean;
  previousBestSec?: number;
  seasonXpEarned?: number;
  weeklyCreditsEarned?: number;
  replayAvailable?: boolean;
}

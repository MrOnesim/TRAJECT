import {
  ArrowStyleId,
  BoardTheme,
  ConsumableId,
  CreditPackId,
  GearId,
  PremiumFeatureId,
  SeasonTierDef,
  ShopConsumable,
  ShopCosmetic,
  ShopGear,
  ThemeId,
  TrailEffectId,
  VipPassId,
} from './types';

export const SHOP_CONSUMABLES: ShopConsumable[] = [
  {
    id: 'hint',
    price: 35,
    packAmount: 3,
    accentColor: '#F59E0B',
  },
  {
    id: 'ruler',
    price: 45,
    packAmount: 3,
    accentColor: '#6366F1',
  },
  {
    id: 'undo',
    price: 55,
    packAmount: 3,
    accentColor: '#8B5CF6',
  },
  {
    id: 'shield',
    price: 60,
    packAmount: 2,
    accentColor: '#0EA5E9',
  },
  {
    id: 'heart_potion',
    price: 70,
    packAmount: 2,
    accentColor: '#EF4444',
  },
  {
    id: 'shockwave',
    price: 110,
    packAmount: 1,
    accentColor: '#10B981',
  },
];

export const SHOP_GEAR: ShopGear[] = [
  {
    id: 'precision_gauntlet',
    price: 220,
    accentColor: '#0EA5E9',
  },
  {
    id: 'golden_compass',
    price: 320,
    accentColor: '#D97706',
  },
  {
    id: 'tactical_scope',
    price: 420,
    accentColor: '#6366F1',
  },
  {
    id: 'master_chronometer',
    price: 550,
    accentColor: '#10B981',
  },
];

export const SHOP_ARROW_STYLES: ShopCosmetic<ArrowStyleId>[] = [
  { id: 'classic', price: 0, accentColor: '#2563EB' },
  { id: 'calligraphy', price: 190, accentColor: '#0F172A' },
  { id: 'double_rail', price: 280, accentColor: '#0EA5E9' },
  { id: 'neon_pulse', price: 360, accentColor: '#8B5CF6' },
];

export const SHOP_TRAIL_EFFECTS: ShopCosmetic<TrailEffectId>[] = [
  { id: 'standard', price: 0, accentColor: '#2563EB' },
  { id: 'comet', price: 210, accentColor: '#F59E0B' },
  { id: 'prism', price: 300, accentColor: '#EC4899' },
  { id: 'ripple', price: 340, accentColor: '#10B981' },
];

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'classic_ink',
    price: 0,
    isDark: true,
    canvasBg: '#091022',
    surfaceBg: '#111B33',
    dotColor: '#2B3B5E',
    arrowColor: '#E2E8F0',
    arrowHoverColor: '#38BDF8',
    arrowHintColor: '#FBBF24',
    arrowBlockedColor: '#F87171',
    rulerColor: '#818CF8',
    accentColor: '#38BDF8',
    textColor: '#F8FAFC',
    mutedTextColor: '#94A3B8',
    borderColor: '#1E2D4A',
  },
  {
    id: 'emerald_studio',
    price: 180,
    isDark: true,
    canvasBg: '#061510',
    surfaceBg: '#0D231B',
    dotColor: '#22493A',
    arrowColor: '#D1FAE5',
    arrowHoverColor: '#34D399',
    arrowHintColor: '#FBBF24',
    arrowBlockedColor: '#F87171',
    rulerColor: '#2DD4BF',
    accentColor: '#34D399',
    textColor: '#ECFDF5',
    mutedTextColor: '#86EFAC',
    borderColor: '#193B2E',
  },
  {
    id: 'crimson_ronin',
    price: 260,
    isDark: true,
    canvasBg: '#16090D',
    surfaceBg: '#231016',
    dotColor: '#4B242F',
    arrowColor: '#FFE4E6',
    arrowHoverColor: '#FB7185',
    arrowHintColor: '#FBBF24',
    arrowBlockedColor: '#EF4444',
    rulerColor: '#F472B6',
    accentColor: '#FB7185',
    textColor: '#FFF1F2',
    mutedTextColor: '#FDA4AF',
    borderColor: '#3D1B25',
  },
  {
    id: 'royal_gold',
    price: 380,
    isDark: true,
    canvasBg: '#141008',
    surfaceBg: '#211B0F',
    dotColor: '#463A22',
    arrowColor: '#FEF3C7',
    arrowHoverColor: '#FBBF24',
    arrowHintColor: '#38BDF8',
    arrowBlockedColor: '#F87171',
    rulerColor: '#F59E0B',
    accentColor: '#FBBF24',
    textColor: '#FFFBEB',
    mutedTextColor: '#FCD34D',
    borderColor: '#3B301B',
  },
  {
    id: 'midnight_slate',
    price: 480,
    isDark: true,
    canvasBg: '#0D0B1E',
    surfaceBg: '#171332',
    dotColor: '#342C5E',
    arrowColor: '#EDE9FE',
    arrowHoverColor: '#A78BFA',
    arrowHintColor: '#FBBF24',
    arrowBlockedColor: '#F87171',
    rulerColor: '#C084FC',
    accentColor: '#A78BFA',
    textColor: '#F5F3FF',
    mutedTextColor: '#C4B5FD',
    borderColor: '#2B2352',
  },
];

export interface PremiumFeatureDef {
  id: PremiumFeatureId;
  creditPrice: number;
  accentColor: string;
}

export interface CreditPackDef {
  id: CreditPackId;
  creditsAmount: number;
  bonusPct: number;
  priceDisplay: string;
  accentColor: string;
}

export interface VipPassDef {
  id: Exclude<VipPassId, 'none'>;
  priceDisplay: string;
  creditCost: number;
  bonusCredits: number;
  includedFeatures: PremiumFeatureId[];
  accentColor: string;
}

export const PREMIUM_FEATURES: PremiumFeatureDef[] = [
  { id: 'tactical_radar', creditPrice: 35, accentColor: '#38BDF8' },
  { id: 'combo_overdrive', creditPrice: 40, accentColor: '#F59E0B' },
  { id: 'auto_solver', creditPrice: 55, accentColor: '#10B981' },
  { id: 'all_access_500', creditPrice: 70, accentColor: '#A78BFA' },
];

export const CREDIT_PACKS: CreditPackDef[] = [
  { id: 'spark_100', creditsAmount: 100, bonusPct: 0, priceDisplay: '1,99 €', accentColor: '#38BDF8' },
  { id: 'strategist_320', creditsAmount: 320, bonusPct: 20, priceDisplay: '4,99 €', accentColor: '#A78BFA' },
  { id: 'titan_900', creditsAmount: 900, bonusPct: 50, priceDisplay: '9,99 €', accentColor: '#FBBF24' },
];

export const VIP_PASSES: VipPassDef[] = [
  {
    id: 'pro',
    priceDisplay: '4,99 € / mois',
    creditCost: 110,
    bonusCredits: 120,
    includedFeatures: ['tactical_radar', 'combo_overdrive', 'all_access_500'],
    accentColor: '#38BDF8',
  },
  {
    id: 'titan',
    priceDisplay: '14,99 € · À vie',
    creditCost: 220,
    bonusCredits: 350,
    includedFeatures: ['tactical_radar', 'combo_overdrive', 'auto_solver', 'all_access_500'],
    accentColor: '#FBBF24',
  },
];

export const COINS_TO_CREDITS_COST = 200;
export const COINS_TO_CREDITS_GAIN = 25;

export const SEASON_XP_PER_TIER = 100;
export const SEASON_MAX_TIERS = 12;
export const SEASON_PREMIUM_CREDIT_COST = 60;

export const SEASON_TIERS: SeasonTierDef[] = [
  {
    tier: 1,
    xpRequired: 100,
    freeReward: { kind: 'coins', amount: 40 },
    premiumReward: { kind: 'credits', amount: 15 },
  },
  {
    tier: 2,
    xpRequired: 200,
    freeReward: { kind: 'consumable', amount: 2, consumableId: 'hint' },
    premiumReward: { kind: 'coins', amount: 120 },
  },
  {
    tier: 3,
    xpRequired: 300,
    freeReward: { kind: 'coins', amount: 60 },
    premiumReward: { kind: 'consumable', amount: 3, consumableId: 'undo' },
  },
  {
    tier: 4,
    xpRequired: 400,
    freeReward: { kind: 'credits', amount: 10 },
    premiumReward: { kind: 'credits', amount: 20 },
  },
  {
    tier: 5,
    xpRequired: 500,
    freeReward: { kind: 'consumable', amount: 2, consumableId: 'ruler' },
    premiumReward: { kind: 'coins', amount: 180 },
  },
  {
    tier: 6,
    xpRequired: 600,
    freeReward: { kind: 'coins', amount: 90 },
    premiumReward: { kind: 'consumable', amount: 2, consumableId: 'shield' },
  },
  {
    tier: 7,
    xpRequired: 700,
    freeReward: { kind: 'consumable', amount: 2, consumableId: 'heart_potion' },
    premiumReward: { kind: 'credits', amount: 25 },
  },
  {
    tier: 8,
    xpRequired: 800,
    freeReward: { kind: 'coins', amount: 120 },
    premiumReward: { kind: 'consumable', amount: 2, consumableId: 'shockwave' },
  },
  {
    tier: 9,
    xpRequired: 900,
    freeReward: { kind: 'credits', amount: 15 },
    premiumReward: { kind: 'coins', amount: 260 },
  },
  {
    tier: 10,
    xpRequired: 1000,
    freeReward: { kind: 'consumable', amount: 3, consumableId: 'hint' },
    premiumReward: { kind: 'credits', amount: 30 },
  },
  {
    tier: 11,
    xpRequired: 1100,
    freeReward: { kind: 'coins', amount: 180 },
    premiumReward: { kind: 'coins', amount: 400 },
  },
  {
    tier: 12,
    xpRequired: 1200,
    freeReward: { kind: 'credits', amount: 30 },
    premiumReward: { kind: 'credits', amount: 60 },
  },
];

export function getThemeById(id: ThemeId): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}

export function resolveActiveTheme(equippedTheme: ThemeId): BoardTheme {
  return getThemeById(equippedTheme);
}

export function getConsumableDef(id: ConsumableId): ShopConsumable {
  return SHOP_CONSUMABLES.find((c) => c.id === id) ?? SHOP_CONSUMABLES[0];
}

export function getGearDef(id: GearId): ShopGear {
  return SHOP_GEAR.find((g) => g.id === id) ?? SHOP_GEAR[0];
}

export function getArrowStyleDef(id: ArrowStyleId): ShopCosmetic<ArrowStyleId> {
  return SHOP_ARROW_STYLES.find((s) => s.id === id) ?? SHOP_ARROW_STYLES[0];
}

export function getTrailEffectDef(id: TrailEffectId): ShopCosmetic<TrailEffectId> {
  return SHOP_TRAIL_EFFECTS.find((e) => e.id === id) ?? SHOP_TRAIL_EFFECTS[0];
}

import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Radar,
  ShieldCheck,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import {
  BoardTheme,
  CreditPackId,
  PlayerProgress,
  PremiumFeatureId,
  VipPassId,
} from '../game/types';
import {
  COINS_TO_CREDITS_COST,
  COINS_TO_CREDITS_GAIN,
  CREDIT_PACKS,
  PREMIUM_FEATURES,
  VIP_PASSES,
} from '../game/shopData';
import { hasPremiumFeature } from '../game/rules';
import { TRANSLATIONS } from '../i18n/translations';

interface PremiumModalProps {
  open: boolean;
  progress: PlayerProgress;
  theme: BoardTheme;
  onClose: () => void;
  onActivatePass: (id: Exclude<VipPassId, 'none'>, payWithCredits: boolean) => void;
  onBuyFeature: (id: PremiumFeatureId) => void;
  onBuyCreditPack: (id: CreditPackId) => void;
  onConvertCoins: () => void;
}

type PremiumTab = 'passes' | 'features' | 'packs';

function renderFeatureIcon(id: PremiumFeatureId, color: string): React.ReactNode {
  switch (id) {
    case 'tactical_radar':
      return <Radar className="w-5 h-5" style={{ color }} />;
    case 'combo_overdrive':
      return <Flame className="w-5 h-5" style={{ color }} />;
    case 'auto_solver':
      return <Zap className="w-5 h-5" style={{ color }} />;
    case 'all_access_500':
      return <Unlock className="w-5 h-5" style={{ color }} />;
  }
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  open,
  progress,
  theme,
  onClose,
  onActivatePass,
  onBuyFeature,
  onBuyCreditPack,
  onConvertCoins,
}) => {
  const [tab, setTab] = useState<PremiumTab>('passes');
  const t = TRANSLATIONS[progress.language];
  const accentText = '#091022';

  if (!open) return null;

  const vipLabel =
    progress.vipPass === 'titan'
      ? t.vipBadgeTitan
      : progress.vipPass === 'pro'
      ? t.vipBadgePro
      : t.vipBadgeNone;

  const canConvertCoins = progress.coins >= COINS_TO_CREDITS_COST;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70"
      role="dialog"
      aria-modal="true"
      aria-label={t.premiumModalTitle}
      data-testid="premium-modal"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-start justify-between gap-3"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="font-display text-lg sm:text-xl font-bold">{t.premiumModalTitle}</h2>
              <span
                className="px-2 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border shrink-0"
                data-testid="premium-vip-badge"
                style={{
                  backgroundColor:
                    progress.vipPass === 'titan'
                      ? 'rgba(251, 191, 36, 0.16)'
                      : progress.vipPass === 'pro'
                      ? 'rgba(56, 189, 248, 0.16)'
                      : theme.canvasBg,
                  borderColor:
                    progress.vipPass === 'titan'
                      ? '#FBBF24'
                      : progress.vipPass === 'pro'
                      ? '#38BDF8'
                      : theme.borderColor,
                  color:
                    progress.vipPass === 'titan'
                      ? '#FBBF24'
                      : progress.vipPass === 'pro'
                      ? '#38BDF8'
                      : theme.mutedTextColor,
                }}
              >
                {vipLabel}
              </span>
            </div>
            <p className="text-xs mt-1" style={{ color: theme.mutedTextColor }}>
              {t.premiumSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-mono-num font-bold"
              style={{
                backgroundColor: theme.canvasBg,
                borderColor: '#38BDF8',
                color: '#38BDF8',
              }}
              data-testid="premium-credits"
            >
              <Gem className="w-4 h-4" />
              <span>{progress.credits}</span>
            </div>

            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-mono-num font-bold"
              style={{
                backgroundColor: theme.canvasBg,
                borderColor: theme.borderColor,
                color: '#FBBF24',
              }}
              data-testid="premium-coins"
            >
              <Coins className="w-4 h-4" />
              <span>{progress.coins}</span>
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
        </div>

        {/* Tabs */}
        <div
          className="px-4 sm:px-6 py-3 border-b flex items-center gap-2 overflow-x-auto"
          style={{ borderColor: theme.borderColor, backgroundColor: theme.canvasBg }}
        >
          <button
            type="button"
            onClick={() => setTab('passes')}
            data-testid="premium-tab-passes"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'passes' ? theme.accentColor : 'transparent',
              color: tab === 'passes' ? accentText : theme.mutedTextColor,
            }}
          >
            <Crown className="w-4 h-4" />
            <span>{t.tabPasses}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('features')}
            data-testid="premium-tab-features"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'features' ? theme.accentColor : 'transparent',
              color: tab === 'features' ? accentText : theme.mutedTextColor,
            }}
          >
            <Zap className="w-4 h-4" />
            <span>{t.tabFeatures}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('packs')}
            data-testid="premium-tab-packs"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'packs' ? theme.accentColor : 'transparent',
              color: tab === 'packs' ? accentText : theme.mutedTextColor,
            }}
          >
            <Gem className="w-4 h-4" />
            <span>{t.tabPacks}</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'passes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {VIP_PASSES.map((pass) => {
                const info = t.vipPasses[pass.id];
                const isActive =
                  progress.vipPass === pass.id ||
                  (pass.id === 'pro' && progress.vipPass === 'titan');
                const canAffordCredits = progress.credits >= pass.creditCost;

                return (
                  <div
                    key={pass.id}
                    className="p-5 rounded-2xl border flex flex-col justify-between gap-4"
                    style={{
                      backgroundColor: theme.canvasBg,
                      borderColor: isActive ? pass.accentColor : theme.borderColor,
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className="inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mb-1.5"
                            style={{
                              backgroundColor: `${pass.accentColor}22`,
                              color: pass.accentColor,
                            }}
                          >
                            {info.badge}
                          </span>
                          <h3 className="font-display text-lg font-bold">{info.name}</h3>
                        </div>
                        <span
                          className="font-mono-num text-sm font-bold whitespace-nowrap"
                          style={{ color: pass.accentColor }}
                        >
                          {pass.priceDisplay}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed" style={{ color: theme.mutedTextColor }}>
                        {info.desc}
                      </p>

                      <ul className="space-y-1.5">
                        {info.perks.map((perk, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs">
                            <ShieldCheck
                              className="w-4 h-4 shrink-0 mt-0.5"
                              style={{ color: pass.accentColor }}
                            />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {isActive ? (
                      <div
                        className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5"
                        style={{ backgroundColor: '#10B981', color: '#FFFFFF' }}
                      >
                        <Check className="w-4 h-4" />
                        <span>{t.alreadyUnlocked}</span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => onActivatePass(pass.id, false)}
                          data-testid={`activate-pass-${pass.id}`}
                          className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-transform active:scale-95 cursor-pointer hover:brightness-110"
                          style={{ backgroundColor: pass.accentColor, color: accentText }}
                        >
                          {t.activatePass} · {pass.priceDisplay}
                        </button>

                        <button
                          type="button"
                          disabled={!canAffordCredits}
                          onClick={() => onActivatePass(pass.id, true)}
                          data-testid={`activate-pass-credits-${pass.id}`}
                          className="w-full py-2 px-4 rounded-xl border font-semibold text-xs flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: theme.surfaceBg,
                            borderColor: theme.borderColor,
                            color: theme.textColor,
                          }}
                        >
                          <Gem className="w-3.5 h-3.5" style={{ color: '#38BDF8' }} />
                          <span>
                            {t.payWithCredits} · {pass.creditCost}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'features' && (
            <div className="space-y-3">
              {PREMIUM_FEATURES.map((feat) => {
                const info = t.premiumFeatures[feat.id];
                const unlocked = hasPremiumFeature(progress, feat.id);
                const affordable = progress.credits >= feat.creditPrice;
                const directlyOwned = progress.ownedPremiumFeatures.includes(feat.id);

                return (
                  <div
                    key={feat.id}
                    className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    style={{
                      backgroundColor: theme.canvasBg,
                      borderColor: unlocked ? feat.accentColor : theme.borderColor,
                    }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          backgroundColor: theme.surfaceBg,
                          borderColor: theme.borderColor,
                        }}
                      >
                        {renderFeatureIcon(feat.id, feat.accentColor)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold">{info.name}</h3>
                        <p className="text-xs sm:text-sm mt-1" style={{ color: theme.mutedTextColor }}>
                          {info.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={unlocked || !affordable}
                      onClick={() => onBuyFeature(feat.id)}
                      data-testid={`buy-feature-${feat.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: unlocked
                          ? '#10B981'
                          : affordable
                          ? theme.accentColor
                          : theme.borderColor,
                        color: unlocked ? '#FFFFFF' : affordable ? accentText : theme.mutedTextColor,
                        opacity: unlocked || affordable ? 1 : 0.6,
                      }}
                    >
                      {unlocked ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>{directlyOwned ? t.alreadyUnlocked : t.includedInPass}</span>
                        </>
                      ) : (
                        <>
                          <Gem className="w-4 h-4" />
                          <span>
                            {t.unlockWithCredits} · {feat.creditPrice}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'packs' && (
            <div className="space-y-4">
              {/* Coins -> Credits Converter */}
              <div
                className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{
                  backgroundColor: theme.canvasBg,
                  borderColor: theme.accentColor,
                }}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                  >
                    <ArrowRightLeft className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold">{t.convertCoinsTitle}</h3>
                    <p className="text-xs mt-0.5" style={{ color: theme.mutedTextColor }}>
                      {t.convertCoinsDesc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canConvertCoins}
                  onClick={onConvertCoins}
                  data-testid="convert-coins-btn"
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: canConvertCoins ? '#FBBF24' : theme.borderColor,
                    color: canConvertCoins ? accentText : theme.mutedTextColor,
                  }}
                >
                  {t.convertCoinsBtn}
                </button>
              </div>

              {/* Credit Packs */}
              <div className="space-y-3">
                {CREDIT_PACKS.map((pack) => {
                  const info = t.creditPacks[pack.id];
                  return (
                    <div
                      key={pack.id}
                      className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{
                        backgroundColor: theme.canvasBg,
                        borderColor: theme.borderColor,
                      }}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: theme.surfaceBg,
                            borderColor: pack.accentColor,
                          }}
                        >
                          <Gem className="w-5 h-5" style={{ color: pack.accentColor }} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold">{info.name}</h3>
                            <span
                              className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                              style={{
                                backgroundColor: `${pack.accentColor}22`,
                                color: pack.accentColor,
                              }}
                            >
                              {info.bonusLabel}
                            </span>
                          </div>
                          <p className="text-xs mt-0.5" style={{ color: theme.mutedTextColor }}>
                            +{pack.creditsAmount} {t.creditsLabel}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onBuyCreditPack(pack.id)}
                        data-testid={`buy-pack-${pack.id}`}
                        className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110"
                        style={{
                          backgroundColor: pack.accentColor,
                          color: accentText,
                        }}
                      >
                        +{COINS_TO_CREDITS_GAIN > 0 ? pack.creditsAmount : 0} {t.creditsLabel} · {pack.priceDisplay}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

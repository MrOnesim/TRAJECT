import React, { useState } from 'react';
import { Check, Coins, Palette, Shield, Wand2, Wrench, X } from 'lucide-react';
import {
  ArrowStyleId,
  BoardTheme,
  ConsumableId,
  GearId,
  PlayerProgress,
  ThemeId,
  TrailEffectId,
} from '../game/types';
import {
  BOARD_THEMES,
  SHOP_ARROW_STYLES,
  SHOP_CONSUMABLES,
  SHOP_GEAR,
  SHOP_TRAIL_EFFECTS,
} from '../game/shopData';
import { TRANSLATIONS } from '../i18n/translations';

interface ShopModalProps {
  open: boolean;
  progress: PlayerProgress;
  theme: BoardTheme;
  onClose: () => void;
  onBuyConsumable: (id: ConsumableId) => void;
  onToggleOrBuyGear: (id: GearId) => void;
  onBuyOrEquipTheme: (id: ThemeId) => void;
  onBuyOrEquipArrowStyle: (id: ArrowStyleId) => void;
  onBuyOrEquipTrail: (id: TrailEffectId) => void;
}

type ShopTab = 'consumables' | 'gear' | 'themes' | 'effects';

function renderConsumableIcon(id: ConsumableId): React.ReactNode {
  switch (id) {
    case 'hint':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M9 21h6M10 17h4M12 3a6 6 0 0 0-4 10.47V16a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.53A6 6 0 0 0 12 3z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'ruler':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <g transform="rotate(-40 12 12)">
            <rect x="3" y="8" width="18" height="8" rx="2" fill="#818CF8" stroke="#4338CA" strokeWidth="1.5" />
            <path d="M7 8v3M10 8v2M13 8v3M16 8v2" stroke="#EEF2FF" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'undo':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M9 14L4 9l5-5"
            fill="none"
            stroke="#7C3AED"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"
            fill="none"
            stroke="#8B5CF6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M12 3L4 6v5.5c0 4.8 3.4 9.2 8 10.5 4.6-1.3 8-5.7 8-10.5V6l-8-3z"
            fill="#38BDF8"
            stroke="#0369A1"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'heart_potion':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M12 21l-1.4-1.28C5.6 15.2 2.5 12.4 2.5 8.8 2.5 5.9 4.7 3.7 7.6 3.7c1.65 0 3.25.8 4.4 2.05C13.15 4.5 14.75 3.7 16.4 3.7c2.9 0 5.1 2.2 5.1 5.1 0 3.6-3.1 6.4-8.1 10.92L12 21z"
            fill="#FB7185"
            stroke="#BE123C"
            strokeWidth="1.5"
          />
          <path d="M12 8v5M9.5 10.5h5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'shockwave':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"
            fill="#34D399"
            stroke="#047857"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export const ShopModal: React.FC<ShopModalProps> = ({
  open,
  progress,
  theme,
  onClose,
  onBuyConsumable,
  onToggleOrBuyGear,
  onBuyOrEquipTheme,
  onBuyOrEquipArrowStyle,
  onBuyOrEquipTrail,
}) => {
  const [tab, setTab] = useState<ShopTab>('consumables');
  const t = TRANSLATIONS[progress.language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label={t.shopTitle}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-3xl border shadow-xl flex flex-col overflow-hidden animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between gap-4"
          style={{ borderColor: theme.borderColor }}
        >
          <div>
            <h2 className="font-display text-xl font-bold">{t.shopTitle}</h2>
            <p className="text-xs mt-0.5" style={{ color: theme.mutedTextColor }}>
              {t.shopSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-mono-num font-bold"
              style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
              data-testid="shop-coins"
            >
              <Coins className="w-4 h-4 text-amber-500" />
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
          className="px-4 sm:px-6 py-3 border-b flex items-center gap-1.5 sm:gap-2 overflow-x-auto"
          style={{ borderColor: theme.borderColor, backgroundColor: theme.canvasBg }}
        >
          <button
            type="button"
            onClick={() => setTab('consumables')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'consumables' ? theme.accentColor : 'transparent',
              color: tab === 'consumables' ? accentText : theme.mutedTextColor,
            }}
          >
            <Wrench className="w-4 h-4" />
            <span>{t.tabConsumables}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('gear')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'gear' ? theme.accentColor : 'transparent',
              color: tab === 'gear' ? accentText : theme.mutedTextColor,
            }}
          >
            <Shield className="w-4 h-4" />
            <span>{t.tabGear}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('themes')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'themes' ? theme.accentColor : 'transparent',
              color: tab === 'themes' ? accentText : theme.mutedTextColor,
            }}
          >
            <Palette className="w-4 h-4" />
            <span>{t.tabThemes}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('effects')}
            data-testid="shop-tab-effects"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'effects' ? theme.accentColor : 'transparent',
              color: tab === 'effects' ? accentText : theme.mutedTextColor,
            }}
          >
            <Wand2 className="w-4 h-4" />
            <span>{t.tabEffects}</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {tab === 'consumables' &&
            SHOP_CONSUMABLES.map((item) => {
              const info = t.consumables[item.id];
              const count = progress.consumables[item.id] ?? 0;
              const affordable = progress.coins >= item.price;

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                  style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: theme.surfaceBg,
                        borderColor: theme.borderColor,
                      }}
                    >
                      {renderConsumableIcon(item.id)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="font-display text-base font-bold">{info.name}</h3>
                        <span className="font-mono-num text-xs font-semibold whitespace-nowrap" style={{ color: theme.mutedTextColor }}>
                          · {t.owned}: {count}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm mt-1" style={{ color: theme.mutedTextColor }}>
                        {info.desc}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onBuyConsumable(item.id)}
                    className="self-start sm:self-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: affordable ? theme.accentColor : theme.borderColor,
                      color: affordable ? accentText : theme.mutedTextColor,
                    }}
                  >
                    {t.packLabel}
                    {item.packAmount} · {item.price}
                  </button>
                </div>
              );
            })}

          {tab === 'gear' &&
            SHOP_GEAR.map((gear) => {
              const info = t.gear[gear.id];
              const isOwned = progress.ownedGear.includes(gear.id);
              const isEquipped = progress.equippedGear.includes(gear.id);
              const affordable = progress.coins >= gear.price;

              return (
                <div
                  key={gear.id}
                  className="p-4 rounded-2xl border flex items-center justify-between gap-4"
                  style={{
                    backgroundColor: theme.canvasBg,
                    borderColor: isEquipped ? theme.accentColor : theme.borderColor,
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 shrink-0" style={{ color: gear.accentColor }} />
                      <h3 className="font-display text-base font-bold truncate">{info.name}</h3>
                    </div>
                    <p className="text-xs sm:text-sm mt-1" style={{ color: theme.mutedTextColor }}>
                      {info.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!isOwned && !affordable}
                    onClick={() => onToggleOrBuyGear(gear.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: isEquipped
                        ? '#10B981'
                        : isOwned || affordable
                        ? theme.accentColor
                        : theme.borderColor,
                      color: isEquipped ? '#FFFFFF' : isOwned || affordable ? accentText : theme.mutedTextColor,
                    }}
                  >
                    {isEquipped && <Check className="w-4 h-4" />}
                    <span>
                      {isEquipped
                        ? t.equipped
                        : isOwned
                        ? t.equip
                        : `${t.buy} · ${gear.price}`}
                    </span>
                  </button>
                </div>
              );
            })}

          {tab === 'themes' &&
            BOARD_THEMES.map((item) => {
              const info = t.themes[item.id];
              const isOwned = progress.ownedThemes.includes(item.id);
              const isEquipped = progress.equippedTheme === item.id;
              const affordable = progress.coins >= item.price;

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border flex items-center justify-between gap-4"
                  style={{
                    backgroundColor: theme.canvasBg,
                    borderColor: isEquipped ? theme.accentColor : theme.borderColor,
                  }}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: item.canvasBg,
                        borderColor: item.borderColor,
                      }}
                    >
                      <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
                        <path
                          d="M5 17 L5 7 L15 7"
                          fill="none"
                          stroke={item.arrowColor}
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <polygon points="19,7 13,3 13,11" fill={item.accentColor} />
                      </svg>
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold truncate">{info.name}</h3>
                      <p className="text-xs sm:text-sm mt-0.5" style={{ color: theme.mutedTextColor }}>
                        {info.desc}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isOwned && !affordable}
                    onClick={() => onBuyOrEquipTheme(item.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: isEquipped
                        ? '#10B981'
                        : isOwned || affordable
                        ? theme.accentColor
                        : theme.borderColor,
                      color: isEquipped ? '#FFFFFF' : isOwned || affordable ? accentText : theme.mutedTextColor,
                    }}
                  >
                    {isEquipped && <Check className="w-4 h-4" />}
                    <span>
                      {isEquipped
                        ? t.equipped
                        : isOwned
                        ? t.equip
                        : `${t.buy} · ${item.price}`}
                    </span>
                  </button>
                </div>
              );
            })}

          {tab === 'effects' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider mb-2.5" style={{ color: theme.mutedTextColor }}>
                  {t.arrowStylesTitle}
                </h3>
                <div className="space-y-2.5">
                  {SHOP_ARROW_STYLES.map((item) => {
                    const info = t.arrowStyles[item.id];
                    const isOwned = progress.ownedArrowStyles.includes(item.id);
                    const isEquipped = progress.equippedArrowStyle === item.id;
                    const affordable = progress.coins >= item.price;

                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl border flex items-center justify-between gap-4"
                        style={{
                          backgroundColor: theme.canvasBg,
                          borderColor: isEquipped ? theme.accentColor : theme.borderColor,
                        }}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                            style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                          >
                            <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
                              {item.id === 'neon_pulse' && (
                                <path
                                  d="M6 20 L6 8 L19 8"
                                  fill="none"
                                  stroke={item.accentColor}
                                  strokeOpacity={0.32}
                                  strokeWidth="7"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              )}
                              <path
                                d="M6 20 L6 8 L19 8"
                                fill="none"
                                stroke={item.id === 'neon_pulse' ? item.accentColor : theme.arrowColor}
                                strokeWidth={item.id === 'calligraphy' ? 4.4 : 3.2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              {item.id === 'double_rail' && (
                                <path
                                  d="M6 20 L6 8 L19 8"
                                  fill="none"
                                  stroke={theme.surfaceBg}
                                  strokeWidth="1.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              )}
                              <polygon
                                points="23,8 17,4 17,12"
                                fill={item.id === 'neon_pulse' ? item.accentColor : theme.arrowColor}
                              />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-display text-base font-bold truncate">{info.name}</h4>
                            <p className="text-xs sm:text-sm mt-0.5" style={{ color: theme.mutedTextColor }}>
                              {info.desc}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isOwned && !affordable}
                          onClick={() => onBuyOrEquipArrowStyle(item.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: isEquipped
                              ? '#10B981'
                              : isOwned || affordable
                              ? theme.accentColor
                              : theme.borderColor,
                            color: isEquipped ? '#FFFFFF' : isOwned || affordable ? accentText : theme.mutedTextColor,
                          }}
                        >
                          {isEquipped && <Check className="w-4 h-4" />}
                          <span>
                            {isEquipped ? t.equipped : isOwned ? t.equip : `${t.buy} · ${item.price}`}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider mb-2.5" style={{ color: theme.mutedTextColor }}>
                  {t.trailsTitle}
                </h3>
                <div className="space-y-2.5">
                  {SHOP_TRAIL_EFFECTS.map((item) => {
                    const info = t.trails[item.id];
                    const isOwned = progress.ownedTrails.includes(item.id);
                    const isEquipped = progress.equippedTrail === item.id;
                    const affordable = progress.coins >= item.price;

                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl border flex items-center justify-between gap-4"
                        style={{
                          backgroundColor: theme.canvasBg,
                          borderColor: isEquipped ? theme.accentColor : theme.borderColor,
                        }}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                            style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                          >
                            <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
                              {item.id === 'comet' ? (
                                <>
                                  <line x1="4" y1="14" x2="20" y2="14" stroke="#F59E0B" strokeWidth="5" strokeOpacity="0.35" strokeLinecap="round" />
                                  <line x1="4" y1="14" x2="20" y2="14" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
                                </>
                              ) : item.id === 'prism' ? (
                                <>
                                  <line x1="4" y1="11" x2="20" y2="11" stroke="#EC4899" strokeWidth="2" strokeDasharray="4 3" />
                                  <line x1="4" y1="17" x2="20" y2="17" stroke="#06B6D4" strokeWidth="2" strokeDasharray="4 3" />
                                </>
                              ) : item.id === 'ripple' ? (
                                <>
                                  <circle cx="14" cy="14" r="8" fill="none" stroke="#10B981" strokeWidth="1.6" />
                                  <circle cx="14" cy="14" r="4" fill="none" stroke="#10B981" strokeWidth="1.6" />
                                </>
                              ) : (
                                <line x1="4" y1="14" x2="22" y2="14" stroke={theme.accentColor} strokeWidth="2.6" strokeDasharray="4 4" strokeLinecap="round" />
                              )}
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-display text-base font-bold truncate">{info.name}</h4>
                            <p className="text-xs sm:text-sm mt-0.5" style={{ color: theme.mutedTextColor }}>
                              {info.desc}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isOwned && !affordable}
                          onClick={() => onBuyOrEquipTrail(item.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: isEquipped
                              ? '#10B981'
                              : isOwned || affordable
                              ? theme.accentColor
                              : theme.borderColor,
                            color: isEquipped ? '#FFFFFF' : isOwned || affordable ? accentText : theme.mutedTextColor,
                          }}
                        >
                          {isEquipped && <Check className="w-4 h-4" />}
                          <span>
                            {isEquipped ? t.equipped : isOwned ? t.equip : `${t.buy} · ${item.price}`}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

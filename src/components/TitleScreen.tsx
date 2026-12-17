import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarRange,
  Cloud,
  Crown,
  Feather,
  Flame,
  Gem,
  Globe,
  Infinity as InfinityIcon,
  Layers,
  PenTool,
  Play,
  Settings,
  ShoppingBag,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from '../i18n/translations';
import { ArrowEntity, BoardTheme, Difficulty, LanguageCode, VipPassId } from '../game/types';
import { computeArrowExitResult, DIR_VECTORS } from '../game/levelGenerator';
import { computeEscapingArrowFrame } from '../game/arrowMotion';
import { soundEngine } from '../game/audio';
import { pickCoachLine, resolveTitleCoach } from '../game/coach';
import { MascotCoachCard } from './MascotCoach';

interface TitleScreenProps {
  language: LanguageCode;
  difficulty: Difficulty;
  currentLevel: number;
  totalStars: number;
  coins: number;
  credits: number;
  vipPass: VipPassId;
  dailyStreak: number;
  claimableTrophies: number;
  seasonTier: number;
  seasonClaimableCount: number;
  cloudSignedIn: boolean;
  theme: BoardTheme;
  onStart: () => void;
  onStartDaily: () => void;
  onStartBlitz: () => void;
  onStartEndless: () => void;
  onStartZen: () => void;
  onOpenSeason: () => void;
  onOpenCloudLeaderboard: () => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onOpenPremium: () => void;
  onOpenEditor: () => void;
  onOpenTrophies: () => void;
  onOpenSettings: () => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectLanguage: (l: LanguageCode) => void;
}

const DEMO_CELL_SIZE = 30;
const DEMO_PADDING = 24;
const DEMO_SVG_SIZE = 258;
const DEMO_ESCAPE_MS = 560;

// Strictly non-overlapping, solvable 8x8 mini-labyrinth that peels in order: 0 -> 1 -> 3 -> 2
const DEMO_ARROWS: ArrowEntity[] = [
  {
    id: 1,
    dir: 'right',
    kind: 'standard',
    cells: [
      { x: 5, y: 4 },
      { x: 5, y: 3 },
      { x: 5, y: 2 },
      { x: 6, y: 2 },
    ],
  },
  {
    id: 2,
    dir: 'right',
    kind: 'standard',
    cells: [
      { x: 2, y: 6 },
      { x: 3, y: 6 },
      { x: 4, y: 6 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
      { x: 6, y: 5 },
    ],
  },
  {
    id: 3,
    dir: 'left',
    kind: 'standard',
    cells: [
      { x: 3, y: 4 },
      { x: 2, y: 4 },
      { x: 1, y: 4 },
    ],
  },
  {
    id: 4,
    dir: 'down',
    kind: 'standard',
    cells: [
      { x: 0, y: 5 },
      { x: 0, y: 4 },
      { x: 0, y: 3 },
      { x: 0, y: 2 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 3, y: 2 },
      { x: 3, y: 3 },
    ],
  },
];

const DEMO_ORDER = [0, 1, 3, 2];

interface DemoEscapingArrowProps {
  arrow: ArrowEntity;
  startedAt: number;
  accentColor: string;
}

const DemoEscapingArrow: React.FC<DemoEscapingArrowProps> = ({ arrow, startedAt, accentColor }) => {
  const groupRef = useRef<SVGGElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const polyRef = useRef<SVGPolygonElement | null>(null);
  const trailRef = useRef<SVGLineElement | null>(null);

  const v = DIR_VECTORS[arrow.dir];
  const initialFrame = useMemo(
    () =>
      computeEscapingArrowFrame(
        arrow,
        0,
        DEMO_CELL_SIZE,
        DEMO_PADDING,
        DEMO_SVG_SIZE,
        DEMO_SVG_SIZE
      ),
    [arrow]
  );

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
      const u = Math.max(0, Math.min(1, elapsed / DEMO_ESCAPE_MS));
      const frame = computeEscapingArrowFrame(
        arrow,
        u,
        DEMO_CELL_SIZE,
        DEMO_PADDING,
        DEMO_SVG_SIZE,
        DEMO_SVG_SIZE
      );

      if (groupRef.current) {
        groupRef.current.style.opacity = frame.opacity.toFixed(3);
      }
      if (pathRef.current) {
        pathRef.current.setAttribute('d', frame.pathD);
      }
      if (polyRef.current) {
        polyRef.current.setAttribute('points', frame.polygonPoints);
      }
      if (trailRef.current) {
        trailRef.current.setAttribute(
          'x1',
          (originTipX + (frame.tipX - originTipX) * 0.25).toFixed(2)
        );
        trailRef.current.setAttribute(
          'y1',
          (originTipY + (frame.tipY - originTipY) * 0.25).toFixed(2)
        );
        trailRef.current.setAttribute('x2', (frame.tipX - v.x * 5).toFixed(2));
        trailRef.current.setAttribute('y2', (frame.tipY - v.y * 5).toFixed(2));
        trailRef.current.setAttribute('stroke-opacity', Math.max(0, (1 - u) * 0.6).toFixed(3));
      }

      if (u < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [arrow, startedAt, initialFrame.tipX, initialFrame.tipY, v.x, v.y]);

  return (
    <g ref={groupRef} data-demo-escaping={arrow.id}>
      <line
        ref={trailRef}
        x1={initialFrame.tipX}
        y1={initialFrame.tipY}
        x2={initialFrame.tipX}
        y2={initialFrame.tipY}
        stroke={accentColor}
        strokeWidth={2.8}
        strokeOpacity={0.5}
        strokeLinecap="round"
        strokeDasharray="6 5"
      />
      <path
        ref={pathRef}
        d={initialFrame.pathD}
        fill="none"
        stroke={accentColor}
        strokeWidth={5.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        ref={polyRef}
        points={initialFrame.polygonPoints}
        fill={accentColor}
        stroke={accentColor}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </g>
  );
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  language,
  difficulty,
  currentLevel,
  totalStars,
  coins,
  credits,
  vipPass,
  dailyStreak,
  claimableTrophies,
  seasonTier,
  seasonClaimableCount,
  cloudSignedIn,
  theme,
  onStart,
  onStartDaily,
  onStartBlitz,
  onStartEndless,
  onStartZen,
  onOpenSeason,
  onOpenCloudLeaderboard,
  onOpenLevels,
  onOpenShop,
  onOpenPremium,
  onOpenEditor,
  onOpenTrophies,
  onOpenSettings,
  onSelectDifficulty,
  onSelectLanguage,
}) => {
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';
  const [clearedDemoIds, setClearedDemoIds] = useState<number[]>([]);
  const [highlightedDemoId, setHighlightedDemoId] = useState<number | null>(
    DEMO_ARROWS[DEMO_ORDER[0]].id
  );
  const [escapingDemos, setEscapingDemos] = useState<Array<{ arrow: ArrowEntity; startedAt: number }>>(
    []
  );
  const [blockedDemoId, setBlockedDemoId] = useState<number | null>(null);
  const [demoShakeKey, setDemoShakeKey] = useState<number>(0);
  const [userControlledDemo, setUserControlledDemo] = useState<boolean>(false);
  const [coachTapCount, setCoachTapCount] = useState<number>(0);
  const blockedDemoTimerRef = useRef<number | null>(null);
  const idleDemoTimerRef = useRef<number | null>(null);

  // Auto-cycle preview when user has not taken manual control
  useEffect(() => {
    if (userControlledDemo) return;
    let cancelled = false;
    let stepCursor = 0;
    let timerId = 0;

    const scheduleNext = (delayMs: number) => {
      timerId = window.setTimeout(runTick, delayMs);
    };

    const runTick = () => {
      if (cancelled) return;
      if (stepCursor >= DEMO_ORDER.length * 2) {
        stepCursor = 0;
        setEscapingDemos([]);
        setClearedDemoIds([]);
        setHighlightedDemoId(DEMO_ARROWS[DEMO_ORDER[0]].id);
        scheduleNext(650);
        return;
      }

      const orderSlot = Math.floor(stepCursor / 2);
      const targetArrow = DEMO_ARROWS[DEMO_ORDER[orderSlot]];
      const isLaunch = stepCursor % 2 === 1;

      if (!isLaunch) {
        setEscapingDemos([]);
        setHighlightedDemoId(targetArrow.id);
        stepCursor++;
        scheduleNext(500);
      } else {
        setClearedDemoIds((prev) =>
          prev.includes(targetArrow.id) ? prev : [...prev, targetArrow.id]
        );
        setEscapingDemos([{ arrow: targetArrow, startedAt: Date.now() }]);
        setHighlightedDemoId(null);
        stepCursor++;
        scheduleNext(DEMO_ESCAPE_MS + 140);
      }
    };

    scheduleNext(500);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [userControlledDemo]);

  // Clean up completed demo escaping arrows
  useEffect(() => {
    if (escapingDemos.length === 0) return;
    const now = Date.now();
    const nextDue = Math.max(40, Math.min(...escapingDemos.map((e) => e.startedAt + DEMO_ESCAPE_MS + 40 - now)));
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() - DEMO_ESCAPE_MS;
      setEscapingDemos((prev) => prev.filter((e) => e.startedAt > cutoff));
    }, nextDue);
    return () => window.clearTimeout(timer);
  }, [escapingDemos]);

  useEffect(() => {
    return () => {
      if (blockedDemoTimerRef.current) window.clearTimeout(blockedDemoTimerRef.current);
      if (idleDemoTimerRef.current) window.clearTimeout(idleDemoTimerRef.current);
    };
  }, []);

  const handleResetDemo = () => {
    soundEngine.playClick();
    setClearedDemoIds([]);
    setEscapingDemos([]);
    setBlockedDemoId(null);
    setHighlightedDemoId(null);
    setUserControlledDemo(true);
  };

  const handleDemoArrowClick = (clickedArrow: ArrowEntity) => {
    if (clearedDemoIds.includes(clickedArrow.id)) return;

    // Entering interactive mode: start fresh from the full 4-arrow demo board if auto-demo had cleared arrows
    const baseCleared = !userControlledDemo ? [] : clearedDemoIds;
    if (!userControlledDemo) {
      setUserControlledDemo(true);
      setEscapingDemos([]);
      setHighlightedDemoId(null);
    }

    if (idleDemoTimerRef.current) window.clearTimeout(idleDemoTimerRef.current);
    idleDemoTimerRef.current = window.setTimeout(() => {
      setClearedDemoIds([]);
      setEscapingDemos([]);
      setBlockedDemoId(null);
      setUserControlledDemo(false);
    }, 9000);

    const remaining = DEMO_ARROWS.filter((a) => !baseCleared.includes(a.id));
    const exitInfo = computeArrowExitResult(clickedArrow, remaining, 8, 8);

    if (exitInfo.canEscape) {
      const nextCleared = [...baseCleared, clickedArrow.id];
      soundEngine.playSlide(nextCleared.length);
      setClearedDemoIds(nextCleared);
      setHighlightedDemoId(null);
      setEscapingDemos((prev) => [...prev, { arrow: clickedArrow, startedAt: Date.now() }]);

      if (nextCleared.length >= DEMO_ARROWS.length) {
        window.setTimeout(() => {
          setClearedDemoIds([]);
        }, DEMO_ESCAPE_MS + 200);
      }
    } else {
      soundEngine.playBlocked();
      if (!userControlledDemo) {
        setClearedDemoIds([]);
      }
      setBlockedDemoId(clickedArrow.id);
      setDemoShakeKey((k) => k + 1);
      if (blockedDemoTimerRef.current) window.clearTimeout(blockedDemoTimerRef.current);
      blockedDemoTimerRef.current = window.setTimeout(() => {
        setBlockedDemoId(null);
      }, 380);
    }
  };

  const difficulties: Difficulty[] = ['easy', 'normal', 'hard'];

  return (
    <div
      className="relative w-full h-full min-h-screen flex flex-col justify-between overflow-y-auto overflow-x-hidden select-none"
      style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
    >
      {/* Dotted Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-55"
        style={{
          backgroundImage: `radial-gradient(${theme.dotColor} 2px, transparent 2px)`,
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top Utility Row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-10 pt-4 sm:pt-5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-medium" style={{ color: theme.mutedTextColor }}>
          <span className="font-mono-num font-semibold" style={{ color: theme.textColor }}>
            ★ {totalStars}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num font-semibold" style={{ color: '#FBBF24' }}>
            {coins} {t.coinsLabel}
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenPremium}
            data-testid="title-credits-pill"
            className="inline-flex items-center gap-1 font-mono-num font-semibold cursor-pointer hover:underline"
            style={{ color: '#38BDF8' }}
          >
            <Gem className="w-3.5 h-3.5" />
            <span>{credits} {t.creditsLabel}</span>
            {vipPass !== 'none' && (
              <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold uppercase">
                {vipPass === 'titan' ? t.vipBadgeTitan : t.vipBadgePro}
              </span>
            )}
          </button>
          {dailyStreak > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-amber-500">
                <Flame className="w-3.5 h-3.5" />
                {dailyStreak}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl border overflow-x-auto max-w-[235px] sm:max-w-none"
            style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
            role="group"
            aria-label={t.language}
          >
            <Globe className="w-3.5 h-3.5 ml-1 mr-0.5 shrink-0 hidden sm:block" style={{ color: theme.mutedTextColor }} />
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = lang.code === language;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onSelectLanguage(lang.code)}
                  className="px-2 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: active ? theme.accentColor : 'transparent',
                    color: active ? accentText : theme.mutedTextColor,
                  }}
                  aria-label={lang.nativeName}
                >
                  {lang.shortCode}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenTrophies}
            className="relative p-2.5 rounded-xl border transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.borderColor,
              color: '#D97706',
            }}
            aria-label={t.trophiesButton}
            title={t.trophiesButton}
          >
            <Trophy className="w-5 h-5" />
            {claimableTrophies > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono-num font-bold text-white flex items-center justify-center"
                style={{ backgroundColor: '#EF4444' }}
              >
                {claimableTrophies}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2.5 rounded-xl border transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.borderColor,
              color: theme.accentColor,
            }}
            aria-label={t.settings}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Split Showcase */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 sm:px-12 py-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Region */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            <div className="mb-4">
              <svg
                viewBox="0 0 360 72"
                className="w-60 sm:w-76 h-auto overflow-visible"
                role="img"
                aria-label={t.appName}
              >
                <path
                  d="M 10 54 L 10 18 L 46 18 L 46 38"
                  fill="none"
                  stroke={theme.arrowColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polygon points="46,52 36,34 56,34" fill={theme.accentColor} />
                <circle cx="10" cy="54" r="3.5" fill={theme.accentColor} />
                <text
                  x="72"
                  y="49"
                  fill={theme.textColor}
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: '46px',
                    letterSpacing: '0.06em',
                  }}
                >
                  TRAJECT
                </text>
              </svg>
            </div>

            <p
              className="text-base sm:text-lg max-w-md mb-6 leading-relaxed"
              style={{ color: theme.mutedTextColor, textWrap: 'balance' }}
            >
              {t.tagline}
            </p>

            {/* Difficulty Segmented Selector */}
            <div className="w-full max-w-md mb-6">
              <div
                className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border"
                style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                role="group"
                aria-label={t.difficultyLabel}
              >
                {difficulties.map((d) => {
                  const active = d === difficulty;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onSelectDifficulty(d)}
                      className="py-2.5 px-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.arrowColor : 'transparent',
                        color: active ? (theme.isDark ? '#0B1120' : '#FFFFFF') : theme.mutedTextColor,
                      }}
                    >
                      {t.difficulties[d]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs font-medium" style={{ color: theme.mutedTextColor }}>
                {t.difficultyDesc[difficulty]}
              </p>
            </div>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-2.5 mb-3.5">
              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm sm:text-base font-bold shadow-sm transition-transform active:scale-95 hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.accentColor,
                  color: accentText,
                  boxShadow: `0 6px 18px ${theme.accentColor}38`,
                }}
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                <span>
                  {t.continueLevel} {currentLevel}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenLevels}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-semibold border transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <Layers className="w-4 h-4" style={{ color: theme.accentColor }} />
                <span>{t.levels}</span>
              </button>

              <button
                type="button"
                onClick={onOpenShop}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-semibold border transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <ShoppingBag className="w-4 h-4" style={{ color: theme.accentColor }} />
                <span>{t.shop}</span>
              </button>

              <button
                type="button"
                onClick={onOpenPremium}
                data-testid="open-premium-btn"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold border transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'rgba(251, 191, 36, 0.14)',
                  borderColor: '#F59E0B',
                  color: '#FBBF24',
                }}
              >
                <Crown className="w-4 h-4" />
                <span>{t.premiumBtn}</span>
              </button>
            </div>

            {/* Extra Game Modes & Studio Row (Daily, Weekly/Season, Blitz, Endless, Zen, Cloud, Editor) */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: theme.borderColor }}>
              <button
                type="button"
                onClick={onStartDaily}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-500" />
                <span>{t.dailyChallenge}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSeason}
                data-testid="open-season-btn"
                className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <CalendarRange className="w-3.5 h-3.5 text-violet-400" />
                <span>
                  {t.weeklyChallengeBtn} · {t.seasonBtn} {seasonTier}/12
                </span>
                {seasonClaimableCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono-num font-bold">
                    {seasonClaimableCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onStartBlitz}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <Zap className="w-3.5 h-3.5 text-emerald-500" />
                <span>{t.blitzMode}</span>
              </button>

              <button
                type="button"
                onClick={onStartEndless}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <InfinityIcon className="w-3.5 h-3.5 text-violet-500" />
                <span>{t.endlessMode}</span>
              </button>

              <button
                type="button"
                onClick={onStartZen}
                data-testid="start-zen-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <Feather className="w-3.5 h-3.5 text-teal-400" />
                <span>{t.zenModeBtn}</span>
              </button>

              <button
                type="button"
                onClick={onOpenCloudLeaderboard}
                data-testid="open-cloud-leaderboard-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: cloudSignedIn ? '#38BDF8' : theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <Cloud className="w-3.5 h-3.5 text-sky-400" />
                <span>{t.cloudRankBtn}</span>
                {cloudSignedIn && <Star className="w-3 h-3 text-emerald-400 fill-emerald-400" />}
              </button>

              <button
                type="button"
                onClick={onOpenEditor}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <PenTool className="w-3.5 h-3.5 text-indigo-500" />
                <span>{t.editorButton}</span>
              </button>
            </div>
          </div>

          {/* Right Region: Interactive Live Dotted-Grid Demo Board + VECTO Mascot Coach */}
          <div className="lg:col-span-5 flex flex-col items-center gap-2.5">
            <div
              key={demoShakeKey}
              className={`relative w-full max-w-[285px] sm:max-w-[300px] aspect-square rounded-3xl border p-4 sm:p-5 flex items-center justify-center overflow-hidden ${
                demoShakeKey > 0 ? 'animate-board-shake' : ''
              }`}
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
                boxShadow: theme.isDark
                  ? '0 14px 36px rgba(2, 6, 23, 0.45)'
                  : '0 10px 30px rgba(15, 23, 42, 0.05)',
              }}
              data-testid="title-demo-board"
            >
              <svg viewBox={`0 0 ${DEMO_SVG_SIZE} ${DEMO_SVG_SIZE}`} className="w-full h-full overflow-visible">
                {Array.from({ length: 8 }).map((_, row) =>
                  Array.from({ length: 8 }).map((__, col) => (
                    <circle
                      key={`${row}-${col}`}
                      cx={DEMO_PADDING + col * DEMO_CELL_SIZE}
                      cy={DEMO_PADDING + row * DEMO_CELL_SIZE}
                      r={2.1}
                      fill={theme.dotColor}
                      fillOpacity={0.85}
                    />
                  ))
                )}

                {escapingDemos.map((item) => (
                  <DemoEscapingArrow
                    key={`demo-fly-${item.arrow.id}-${item.startedAt}`}
                    arrow={item.arrow}
                    startedAt={item.startedAt}
                    accentColor={theme.accentColor}
                  />
                ))}

                {DEMO_ARROWS.map((arrow) => {
                  if (clearedDemoIds.includes(arrow.id)) return null;
                  const isBlocked = blockedDemoId === arrow.id;
                  const isHighlighted = !userControlledDemo && highlightedDemoId === arrow.id;
                  const strokeColor = isBlocked
                    ? theme.arrowBlockedColor
                    : isHighlighted
                    ? theme.accentColor
                    : theme.arrowColor;
                  const frame0 = computeEscapingArrowFrame(
                    arrow,
                    0,
                    DEMO_CELL_SIZE,
                    DEMO_PADDING,
                    DEMO_SVG_SIZE,
                    DEMO_SVG_SIZE
                  );
                  return (
                    <g
                      key={arrow.id}
                      role="button"
                      tabIndex={0}
                      data-demo-arrow-id={arrow.id}
                      aria-label={`Demo arrow ${arrow.id} pointing ${arrow.dir}`}
                      onClick={() => handleDemoArrowClick(arrow)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleDemoArrowClick(arrow);
                        }
                      }}
                      className={`cursor-pointer outline-none ${isBlocked ? 'animate-arrow-shake' : ''}`}
                      style={{
                        transition: 'opacity 220ms ease-in',
                      }}
                    >
                      <path
                        d={frame0.pathD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={DEMO_CELL_SIZE * 0.85}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d={frame0.pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={5.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={frame0.tailX}
                        cy={frame0.tailY}
                        r={2.4}
                        fill={strokeColor}
                        fillOpacity={0.9}
                      />
                      <polygon
                        points={frame0.polygonPoints}
                        fill={strokeColor}
                        stroke={strokeColor}
                        strokeWidth={1.4}
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: theme.mutedTextColor }}>
              <span>{t.demoTryHint}</span>
              {userControlledDemo && clearedDemoIds.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="font-semibold hover:underline cursor-pointer"
                    style={{ color: theme.accentColor }}
                  >
                    {t.demoResetLabel}
                  </button>
                </>
              )}
            </div>

            {(() => {
              const titleCoach = resolveTitleCoach({
                currentLevel,
                dailyStreak,
                vipPass,
                seasonTier,
                tapCount: coachTapCount,
              });
              const coachQuote = pickCoachLine(
                t.coach[titleCoach.category],
                coachTapCount + currentLevel + dailyStreak
              );
              return (
                <MascotCoachCard
                  variant="title"
                  testId="title-mascot-coach"
                  name={t.coach.name}
                  quote={coachQuote}
                  mood={titleCoach.mood}
                  tapHint={t.coach.tapHint}
                  reactionKey={coachTapCount}
                  theme={theme}
                  onTap={() => {
                    const nextTap = coachTapCount + 1;
                    const nextReaction = resolveTitleCoach({
                      currentLevel,
                      dailyStreak,
                      vipPass,
                      seasonTier,
                      tapCount: nextTap,
                    });
                    soundEngine.playCoachChirp(nextReaction.mood);
                    setCoachTapCount(nextTap);
                  }}
                />
              );
            })()}
          </div>
        </div>
      </main>

      <footer className="relative z-10 pb-5 px-6 text-center">
        <p className="text-xs font-medium tracking-wide" style={{ color: theme.mutedTextColor }}>
          {t.controlHintTitle}
        </p>
      </footer>
    </div>
  );
};

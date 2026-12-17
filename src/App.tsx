import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AchievementId,
  ArrowEntity,
  ArrowStyleId,
  ConsumableId,
  CreditPackId,
  Difficulty,
  GamePhase,
  GearId,
  GuideTipId,
  LanguageCode,
  LevelModelId,
  PlayMode,
  PlayerProgress,
  Point,
  PremiumFeatureId,
  ReplayStep,
  RunSummary,
  ThemeId,
  TrailEffectId,
  VipPassId,
} from './game/types';
import {
  TOTAL_LEVELS,
  computeArrowExitResult,
  findHintTarget,
  generateBlitzLevel,
  generateDailyLevel,
  generateEndlessLevel,
  generateLevel,
  generateWeeklyLevel,
  generateZenLevel,
  getBossChestBonus,
  getIsoWeekKey,
  isBossLevel,
  rotateDirCW,
} from './game/levelGenerator';
import {
  ACHIEVEMENTS,
  activateVipPass,
  awardSeasonXp,
  calculateCoinsEarned,
  calculateStarsEarned,
  claimAchievementReward,
  claimSeasonReward,
  convertCoinsToCredits,
  countTotalStars,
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
} from './game/rules';
import { SEASON_TIERS, resolveActiveTheme } from './game/shopData';
import {
  CoachMood,
  pickCoachLine,
  resolveComboCoach,
  resolveIdleCoach,
} from './game/coach';
import { clearProgress, loadProgress, mergeProgress, saveProgress } from './game/storage';
import { soundEngine } from './game/audio';
import {
  loadProgressFromCloud,
  publishLeaderboardEntry,
  saveProgressToCloud,
  signInWithGoogle,
  signOutCloud,
  subscribeToAuth,
} from './firebase';
import { TRANSLATIONS } from './i18n/translations';
import { TitleScreen } from './components/TitleScreen';
import { EscapingArrowState, ParticleBurst, PuzzleBoard } from './components/PuzzleBoard';
import { BottomToolsDock, EncouragementBannerState, GameHud } from './components/GameHud';
import { LevelSelectModal } from './components/LevelSelectModal';
import { ShopModal } from './components/ShopModal';
import { PremiumModal } from './components/PremiumModal';
import { SettingsModal } from './components/SettingsModal';
import { OutcomeModal, PauseModal } from './components/OutcomeModals';
import { LevelEditorModal } from './components/LevelEditorModal';
import { TrophiesModal } from './components/TrophiesModal';
import { SeasonModal } from './components/SeasonModal';
import { VictoryReplayModal } from './components/VictoryReplayModal';
import { CloudLeaderboardModal } from './components/CloudLeaderboardModal';

interface UndoSnapshot {
  kind: 'mistake' | 'move';
  arrows: ArrowEntity[];
  hearts: number;
  mistakes: number;
  combo: number;
  movesUsed: number;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [mode, setMode] = useState<PlayMode>('campaign');

  const [currentLevel, setCurrentLevel] = useState<number>(() => {
    const params = new URLSearchParams(window.location.search);
    const qLevel = Number(params.get('level'));
    if (Number.isInteger(qLevel) && qLevel >= 1 && qLevel <= TOTAL_LEVELS) {
      return qLevel;
    }
    return 1;
  });

  // Active level state
  const [boardCols, setBoardCols] = useState<number>(8);
  const [boardRows, setBoardRows] = useState<number>(10);
  const [modelId, setModelId] = useState<LevelModelId>('first_steps');
  const [arrows, setArrows] = useState<ArrowEntity[]>([]);
  const [totalArrowsCount, setTotalArrowsCount] = useState<number>(0);
  const [escapingArrows, setEscapingArrows] = useState<EscapingArrowState[]>([]);
  const [particles, setParticles] = useState<ParticleBurst[]>([]);
  const [hearts, setHearts] = useState<number>(3);
  const [maxHearts, setMaxHearts] = useState<number>(3);
  const [mistakes, setMistakes] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [shieldActive, setShieldActive] = useState<boolean>(false);
  const [rulerActive, setRulerActive] = useState<boolean>(false);
  const [hintedArrowId, setHintedArrowId] = useState<number | null>(null);
  const [blockedArrowId, setBlockedArrowId] = useState<number | null>(null);
  const [blockedPoint, setBlockedPoint] = useState<Point | null>(null);
  const [boardShakeKey, setBoardShakeKey] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [isBossLevelActive, setIsBossLevelActive] = useState<boolean>(false);
  const [moveLimit, setMoveLimit] = useState<number | null>(null);
  const [movesUsed, setMovesUsed] = useState<number>(0);

  // Blitz & Endless state
  const [blitzSecondsLeft, setBlitzSecondsLeft] = useState<number>(60);
  const [blitzBoardsCleared, setBlitzBoardsCleared] = useState<number>(0);
  const [blitzArrowsFreed, setBlitzArrowsFreed] = useState<number>(0);
  const [endlessWave, setEndlessWave] = useState<number>(1);
  const [endlessArrowsFreed, setEndlessArrowsFreed] = useState<number>(0);
  const [zenSeed, setZenSeed] = useState<number>(1);
  const [customPayload, setCustomPayload] = useState<{ cols: number; rows: number; arrows: ArrowEntity[] } | null>(null);

  // Modals & Premium / Encouragement / Replay / Season / Cloud state
  const [levelsOpen, setLevelsOpen] = useState<boolean>(false);
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [premiumOpen, setPremiumOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [trophiesOpen, setTrophiesOpen] = useState<boolean>(false);
  const [seasonOpen, setSeasonOpen] = useState<boolean>(false);
  const [cloudOpen, setCloudOpen] = useState<boolean>(false);
  const [replayOpen, setReplayOpen] = useState<boolean>(false);
  const [replayInitialArrows, setReplayInitialArrows] = useState<ArrowEntity[]>([]);
  const [replaySteps, setReplaySteps] = useState<ReplayStep[]>([]);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [syncBusy, setSyncBusy] = useState<boolean>(false);
  const [radarActive, setRadarActive] = useState<boolean>(false);
  const [quantumUsedThisLevel, setQuantumUsedThisLevel] = useState<boolean>(false);
  const [heartLossPulseKey, setHeartLossPulseKey] = useState<number>(0);
  const [encouragementBanner, setEncouragementBanner] = useState<EncouragementBannerState | null>(null);
  const [comboBurstPoint, setComboBurstPoint] = useState<{ id: number; x: number; y: number } | null>(null);

  const levelStartTimeRef = useRef<number>(Date.now());
  const toastTimerRef = useRef<number | null>(null);
  const blockedTimerRef = useRef<number | null>(null);
  const encouragementTimerRef = useRef<number | null>(null);
  const comboBurstTimerRef = useRef<number | null>(null);
  const particleIdRef = useRef<number>(1);
  const encouragementKeyRef = useRef<number>(1);
  const mistakeCheerIdxRef = useRef<number>(0);

  const weekKey = useMemo(() => getIsoWeekKey(), []);
  const theme = useMemo(
    () => resolveActiveTheme(progress.equippedTheme),
    [progress.equippedTheme]
  );
  const t = TRANSLATIONS[progress.language];

  const radarOwned = useMemo(() => hasPremiumFeature(progress, 'tactical_radar'), [progress]);
  const overdriveOwned = useMemo(() => hasPremiumFeature(progress, 'combo_overdrive'), [progress]);
  const quantumOwned = useMemo(() => hasPremiumFeature(progress, 'auto_solver'), [progress]);
  const ghostTargetSec = useMemo(
    () => getGhostTargetSec(progress, mode, currentLevel, progress.selectedDifficulty, weekKey),
    [progress, mode, currentLevel, weekKey]
  );

  useEffect(() => {
    soundEngine.setMuted(progress.muted);
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuth((u) => {
      setCloudUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - levelStartTimeRef.current) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    const stateMap: Record<GamePhase, string> = {
      TITLE_MENU: 'title',
      PLAYING: 'playing',
      PAUSED: 'paused',
      VICTORY: 'gameover',
      GAME_OVER: 'gameover',
    };
    document.body.dataset.state = stateMap[phase];
  }, [phase]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const triggerComboCheer = useCallback(
    (nextCombo: number, origin: Point) => {
      const tier = getComboCheerTier(nextCombo);
      const reaction = resolveComboCoach(nextCombo, mode);
      const line = pickCoachLine(t.coach[reaction.category], nextCombo + encouragementKeyRef.current);

      if (mode === 'zen') {
        if (nextCombo % 3 === 0) {
          setEncouragementBanner({
            kind: 'coach',
            text: line,
            mood: reaction.mood,
            key: encouragementKeyRef.current++,
          });
          if (encouragementTimerRef.current) window.clearTimeout(encouragementTimerRef.current);
          encouragementTimerRef.current = window.setTimeout(() => {
            setEncouragementBanner(null);
          }, 2300);
        }
        return;
      }

      if (tier === 'none') return;
      setEncouragementBanner({
        kind: 'combo',
        text: line || t.comboCheers[tier],
        combo: nextCombo,
        mood: reaction.mood,
        key: encouragementKeyRef.current++,
      });
      if (encouragementTimerRef.current) window.clearTimeout(encouragementTimerRef.current);
      encouragementTimerRef.current = window.setTimeout(() => {
        setEncouragementBanner(null);
      }, 2200);

      setComboBurstPoint({
        id: particleIdRef.current++,
        x: origin.x,
        y: origin.y,
      });
      if (comboBurstTimerRef.current) window.clearTimeout(comboBurstTimerRef.current);
      comboBurstTimerRef.current = window.setTimeout(() => {
        setComboBurstPoint(null);
      }, 650);
    },
    [mode, t.coach, t.comboCheers]
  );

  const triggerMistakeCheer = useCallback(
    (lostHeart: boolean) => {
      const list = t.coach.mistake;
      const msg = pickCoachLine(list, mistakeCheerIdxRef.current) || t.mistakeCheers[0];
      mistakeCheerIdxRef.current += 1;
      setEncouragementBanner({
        kind: 'mistake',
        text: msg,
        mood: 'encouraging',
        key: encouragementKeyRef.current++,
      });
      if (encouragementTimerRef.current) window.clearTimeout(encouragementTimerRef.current);
      encouragementTimerRef.current = window.setTimeout(() => {
        setEncouragementBanner(null);
      }, 2400);
      if (lostHeart) {
        setHeartLossPulseKey((k) => k + 1);
      }
    },
    [t.coach.mistake, t.mistakeCheers]
  );

  const handleTapHudCoach = useCallback(() => {
    const tapStep = encouragementKeyRef.current++;
    const reaction = resolveIdleCoach({ mode, isBoss: isBossLevelActive, combo });
    const moodCycle: CoachMood[] = ['happy', 'cheeky', 'impressed', 'hyped', 'zen'];
    const nextMood = reaction.mood === 'idle' ? moodCycle[tapStep % moodCycle.length] : reaction.mood;
    const text = pickCoachLine(t.coach[reaction.category], tapStep);
    soundEngine.playCoachChirp(nextMood);
    setEncouragementBanner({
      kind: 'coach',
      text,
      mood: nextMood,
      key: tapStep,
    });
    if (encouragementTimerRef.current) window.clearTimeout(encouragementTimerRef.current);
    encouragementTimerRef.current = window.setTimeout(() => {
      setEncouragementBanner(null);
    }, 2600);
  }, [combo, isBossLevelActive, mode, t.coach]);

  const applyGeneratedBoard = useCallback(
    (
      cols: number,
      rows: number,
      mId: LevelModelId,
      boardArrows: ArrowEntity[],
      boardMaxHearts: number,
      resetRunMetrics = true
    ) => {
      setBoardCols(cols);
      setBoardRows(rows);
      setModelId(mId);
      setArrows(boardArrows);
      setTotalArrowsCount(boardArrows.length);
      setEscapingArrows([]);
      setParticles([]);
      setHintedArrowId(null);
      setBlockedArrowId(null);
      setBlockedPoint(null);
      setRulerActive(false);
      setUndoStack([]);
      setQuantumUsedThisLevel(false);
      setEncouragementBanner(null);
      setComboBurstPoint(null);

      if (resetRunMetrics) {
        const effectiveMaxHearts = boardMaxHearts + (overdriveOwned ? 1 : 0);
        setHearts(effectiveMaxHearts);
        setMaxHearts(effectiveMaxHearts);
        setMistakes(0);
        setCombo(0);
        setMaxCombo(0);
        setMovesUsed(0);
        setShieldActive(progress.equippedGear.includes('precision_gauntlet'));
        setRunSummary(null);
        setReplayOpen(false);
        setReplayInitialArrows(
          boardArrows.map((a) => ({
            ...a,
            cells: a.cells.map((c) => ({ ...c })),
          }))
        );
        setReplaySteps([]);
        setElapsedSec(0);
        levelStartTimeRef.current = Date.now();
      }
    },
    [progress.equippedGear, overdriveOwned]
  );

  const startLevel = useCallback(
    (levelNum: number, diffOverride?: Difficulty) => {
      const diff = diffOverride ?? progress.selectedDifficulty;
      const gen = generateLevel(levelNum, diff);
      setMode('campaign');
      setCurrentLevel(gen.levelNumber);
      setIsBossLevelActive(Boolean(gen.isBoss));
      setMoveLimit(gen.moveLimit ?? null);
      applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, true);
      setLevelsOpen(false);
      setShopOpen(false);
      setSettingsOpen(false);
      setEditorOpen(false);
      setTrophiesOpen(false);
      setPhase('PLAYING');
      if (gen.isBoss) {
        showToast(t.bossIntroToast);
        setEncouragementBanner({
          kind: 'coach',
          text: pickCoachLine(t.coach.bossIntro, gen.levelNumber),
          mood: 'cheeky',
          key: encouragementKeyRef.current++,
        });
        if (encouragementTimerRef.current) window.clearTimeout(encouragementTimerRef.current);
        encouragementTimerRef.current = window.setTimeout(() => {
          setEncouragementBanner(null);
        }, 2800);
      }
    },
    [progress.selectedDifficulty, applyGeneratedBoard, showToast, t.bossIntroToast, t.coach.bossIntro]
  );

  const startDaily = useCallback(() => {
    const today = getTodayIsoDate();
    const gen = generateDailyLevel(today, progress.selectedDifficulty);
    setMode('daily');
    setIsBossLevelActive(false);
    setMoveLimit(null);
    applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, true);
    setPhase('PLAYING');
  }, [progress.selectedDifficulty, applyGeneratedBoard]);

  const startBlitz = useCallback(() => {
    const gen = generateBlitzLevel(1);
    setMode('blitz');
    setIsBossLevelActive(false);
    setMoveLimit(null);
    setBlitzSecondsLeft(60);
    setBlitzBoardsCleared(0);
    setBlitzArrowsFreed(0);
    applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, 5, true);
    setPhase('PLAYING');
  }, [applyGeneratedBoard]);

  const startEndless = useCallback(() => {
    const gen = generateEndlessLevel(1, progress.selectedDifficulty);
    setMode('endless');
    setIsBossLevelActive(false);
    setMoveLimit(null);
    setEndlessWave(1);
    setEndlessArrowsFreed(0);
    applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, true);
    setPhase('PLAYING');
  }, [progress.selectedDifficulty, applyGeneratedBoard]);

  const startWeekly = useCallback(() => {
    const gen = generateWeeklyLevel(weekKey, progress.selectedDifficulty);
    setMode('weekly');
    setIsBossLevelActive(false);
    setMoveLimit(null);
    setSeasonOpen(false);
    applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, true);
    setPhase('PLAYING');
  }, [weekKey, progress.selectedDifficulty, applyGeneratedBoard]);

  const startZen = useCallback(
    (seedOverride?: number) => {
      const targetSeed = seedOverride ?? zenSeed;
      const gen = generateZenLevel(targetSeed, progress.selectedDifficulty);
      setMode('zen');
      setZenSeed(targetSeed);
      setCurrentLevel(targetSeed);
      setIsBossLevelActive(false);
      setMoveLimit(null);
      applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, 99, true);
      setPhase('PLAYING');
    },
    [zenSeed, progress.selectedDifficulty, applyGeneratedBoard]
  );

  const startCustomLevel = useCallback(
    (cols: number, rows: number, customArrows: ArrowEntity[]) => {
      setCustomPayload({ cols, rows, arrows: customArrows });
      setMode('custom');
      setIsBossLevelActive(false);
      setMoveLimit(null);
      applyGeneratedBoard(cols, rows, 'classic_labyrinth', customArrows, 3, true);
      setEditorOpen(false);
      setProgress((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          customLevelsTested: prev.stats.customLevelsTested + 1,
        },
      }));
      setPhase('PLAYING');
    },
    [applyGeneratedBoard]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startLevel(currentLevel);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Determine contextual first-time micro-guide tip
  const activeTip: GuideTipId | null = useMemo(() => {
    if (phase !== 'PLAYING' || arrows.length === 0) return null;
    if (arrows.some((a) => a.kind === 'portal') && !progress.seenTips.includes('portal')) {
      return 'portal';
    }
    if (arrows.some((a) => a.kind === 'pivot') && !progress.seenTips.includes('pivot')) {
      return 'pivot';
    }
    if (arrows.some((a) => a.kind === 'locked') && !progress.seenTips.includes('key_locked')) {
      return 'key_locked';
    }
    if (arrows.some((a) => a.kind === 'bounty') && !progress.seenTips.includes('bounty')) {
      return 'bounty';
    }
    if (mode === 'campaign' && currentLevel === 1 && !progress.seenTips.includes('basic')) {
      return 'basic';
    }
    return null;
  }, [phase, arrows, progress.seenTips, mode, currentLevel]);

  // Clean up escaping arrows and particle bursts once each arrow completes its 540ms path exit
  useEffect(() => {
    if (escapingArrows.length === 0 && particles.length === 0) return;
    const now = Date.now();
    const nextDue =
      escapingArrows.length > 0
        ? Math.max(40, Math.min(...escapingArrows.map((e) => e.startedAt + 570 - now)))
        : 450;
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() - 550;
      setEscapingArrows((prev) => prev.filter((e) => e.startedAt > cutoff));
      setParticles((prev) => (prev.length > 0 && escapingArrows.length === 0 ? [] : prev.slice(-6)));
    }, nextDue);
    return () => window.clearTimeout(timer);
  }, [escapingArrows, particles]);

  // 60s Blitz Countdown Timer
  useEffect(() => {
    if (phase !== 'PLAYING' || mode !== 'blitz') return;
    const timer = window.setInterval(() => {
      setBlitzSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, mode]);

  // End Blitz when timer hits 0
  useEffect(() => {
    if (phase === 'PLAYING' && mode === 'blitz' && blitzSecondsLeft === 0) {
      const hasCompass = progress.equippedGear.includes('golden_compass');
      const mult = getComboMultiplier(maxCombo, overdriveOwned);
      let coinsEarned = Math.round((blitzArrowsFreed * 2 + blitzBoardsCleared * 15) * mult);
      if (hasCompass) coinsEarned = Math.round(coinsEarned * 1.25);

      soundEngine.playVictory();
      const updated = awardSeasonXp(
        {
          ...progress,
          coins: progress.coins + coinsEarned,
          stats: {
            ...progress.stats,
            totalArrowsFreed: progress.stats.totalArrowsFreed + blitzArrowsFreed,
            bestCombo: Math.max(progress.stats.bestCombo, maxCombo),
            bestBlitzScore: Math.max(progress.stats.bestBlitzScore, blitzArrowsFreed),
          },
        },
        15
      );
      setProgress(updated);
      if (cloudUser && cloudUser.emailVerified) {
        void saveProgressToCloud(cloudUser.uid, updated).catch(() => {});
        void publishLeaderboardEntry(
          cloudUser.uid,
          cloudUser.displayName ?? cloudUser.email ?? 'Stratège',
          updated
        ).catch(() => {});
      }
      setRunSummary({
        mode: 'blitz',
        levelNumber: 0,
        difficulty: 'normal',
        won: true,
        elapsedSec: 60,
        heartsRemaining: hearts,
        maxHearts,
        mistakes,
        starsEarned: 3,
        coinsEarned,
        arrowsCleared: blitzArrowsFreed,
        totalArrows: blitzArrowsFreed,
        maxCombo,
        blitzBoardsCleared,
        seasonXpEarned: 15,
      });
      setPhase('VICTORY');
    }
  }, [
    phase,
    mode,
    blitzSecondsLeft,
    blitzArrowsFreed,
    blitzBoardsCleared,
    maxCombo,
    progress,
    hearts,
    maxHearts,
    mistakes,
    overdriveOwned,
    cloudUser,
  ]);

  const syncAfterProgressChange = useCallback(
    (nextProgress: PlayerProgress) => {
      if (!cloudUser || !cloudUser.emailVerified) return;
      void saveProgressToCloud(cloudUser.uid, nextProgress).catch(() => {});
      void publishLeaderboardEntry(
        cloudUser.uid,
        cloudUser.displayName ?? cloudUser.email ?? 'Stratège',
        nextProgress
      ).catch(() => {});
    },
    [cloudUser]
  );

  const completeVictory = useCallback(
    (finalMistakes: number, finalHearts: number, levelTotalArrows: number, runMaxCombo: number) => {
      const finishSec = Math.max(1, Math.round((Date.now() - levelStartTimeRef.current) / 1000));
      const hasChrono = progress.equippedGear.includes('master_chronometer');
      const hasCompass = progress.equippedGear.includes('golden_compass');

      const starsEarned =
        mode === 'zen'
          ? 3
          : calculateStarsEarned(finalMistakes, finishSec, levelTotalArrows, hasChrono);

      const previousBestSec = getGhostTargetSec(
        progress,
        mode,
        currentLevel,
        progress.selectedDifficulty,
        weekKey
      );
      const ghostBeaten = previousBestSec !== null && finishSec < previousBestSec;

      let coinsEarned =
        mode === 'zen'
          ? 15
          : calculateCoinsEarned(
              mode === 'daily' ? 20 : mode === 'weekly' ? 40 : currentLevel,
              progress.selectedDifficulty,
              starsEarned,
              finalMistakes,
              hasCompass,
              runMaxCombo,
              overdriveOwned
            );
      if (mode === 'daily') coinsEarned += 25;
      if (mode === 'weekly') coinsEarned += 60;
      if (mode === 'custom') coinsEarned = 15;
      if (ghostBeaten) coinsEarned += 10;

      const isBoss = mode === 'campaign' && isBossLevel(currentLevel);
      const bossChestEarned = isBoss ? getBossChestBonus(progress.selectedDifficulty) : 0;
      const bossCreditsEarned = isBoss ? 5 : 0;
      coinsEarned += bossChestEarned;

      const alreadyWeekly = progress.stats.weeklyCompletedWeeks?.includes(weekKey) ?? false;
      const weeklyCreditsEarned = mode === 'weekly' ? (alreadyWeekly ? 2 : 10) : 0;

      const seasonXpEarned =
        mode === 'weekly'
          ? alreadyWeekly
            ? 45
            : 120
          : mode === 'daily'
          ? 35
          : mode === 'zen'
          ? 15
          : mode === 'campaign'
          ? isBoss
            ? 45
            : 25
          : 15;

      if (mode === 'zen') {
        soundEngine.playZenChime(5);
      } else {
        soundEngine.playVictory();
      }

      setProgress((prev) => {
        let next = prev;
        if (mode === 'campaign') {
          const updated = recordLevelCompletion(
            prev,
            currentLevel,
            prev.selectedDifficulty,
            starsEarned,
            finishSec,
            coinsEarned,
            levelTotalArrows,
            finalMistakes,
            runMaxCombo
          );
          next = bossCreditsEarned > 0
            ? { ...updated, credits: updated.credits + bossCreditsEarned }
            : updated;
        } else if (mode === 'daily') {
          const today = getTodayIsoDate();
          const alreadyDone = prev.stats.dailyCompletedDates.includes(today);
          const dates = alreadyDone ? prev.stats.dailyCompletedDates : [...prev.stats.dailyCompletedDates, today];
          next = {
            ...prev,
            coins: prev.coins + coinsEarned,
            stats: {
              ...prev.stats,
              totalArrowsFreed: prev.stats.totalArrowsFreed + levelTotalArrows,
              totalMistakes: (prev.stats.totalMistakes ?? 0) + finalMistakes,
              bestCombo: Math.max(prev.stats.bestCombo, runMaxCombo),
              dailyCompletedDates: dates,
              dailyStreak: alreadyDone ? prev.stats.dailyStreak : prev.stats.dailyStreak + 1,
            },
          };
        } else if (mode === 'weekly') {
          const prevWeeks = prev.stats.weeklyCompletedWeeks ?? [];
          const prevTimes = prev.stats.weeklyBestTimes ?? {};
          const wKey = `${weekKey}_${prev.selectedDifficulty}`;
          const prevBest = prevTimes[wKey];
          next = {
            ...prev,
            coins: prev.coins + coinsEarned,
            credits: prev.credits + weeklyCreditsEarned,
            stats: {
              ...prev.stats,
              totalArrowsFreed: prev.stats.totalArrowsFreed + levelTotalArrows,
              totalMistakes: (prev.stats.totalMistakes ?? 0) + finalMistakes,
              bestCombo: Math.max(prev.stats.bestCombo, runMaxCombo),
              weeklyCompletedWeeks: prevWeeks.includes(weekKey) ? prevWeeks : [...prevWeeks, weekKey],
              weeklyBestTimes: {
                ...prevTimes,
                [wKey]: typeof prevBest === 'number' ? Math.min(prevBest, finishSec) : finishSec,
              },
            },
          };
        } else if (mode === 'zen') {
          next = {
            ...prev,
            coins: prev.coins + coinsEarned,
            stats: {
              ...prev.stats,
              totalArrowsFreed: prev.stats.totalArrowsFreed + levelTotalArrows,
              zenLevelsCleared: (prev.stats.zenLevelsCleared ?? 0) + 1,
            },
          };
        } else if (mode === 'custom') {
          next = {
            ...prev,
            coins: prev.coins + coinsEarned,
          };
        }

        const finalNext = awardSeasonXp(next, seasonXpEarned);
        syncAfterProgressChange(finalNext);
        return finalNext;
      });

      setRunSummary({
        mode,
        levelNumber: currentLevel,
        difficulty: progress.selectedDifficulty,
        won: true,
        elapsedSec: finishSec,
        heartsRemaining: finalHearts,
        maxHearts,
        mistakes: finalMistakes,
        starsEarned,
        coinsEarned,
        arrowsCleared: levelTotalArrows,
        totalArrows: levelTotalArrows,
        maxCombo: runMaxCombo,
        bossChestEarned: bossChestEarned > 0 ? bossChestEarned : undefined,
        bossCreditsEarned: bossCreditsEarned > 0 ? bossCreditsEarned : undefined,
        ghostBeaten: ghostBeaten || undefined,
        previousBestSec: previousBestSec ?? undefined,
        seasonXpEarned,
        weeklyCreditsEarned: weeklyCreditsEarned > 0 ? weeklyCreditsEarned : undefined,
        replayAvailable: replaySteps.length > 0,
      });
      setEncouragementBanner(null);
      setPhase('VICTORY');
    },
    [
      mode,
      currentLevel,
      maxHearts,
      progress,
      overdriveOwned,
      weekKey,
      replaySteps.length,
      syncAfterProgressChange,
    ]
  );

  const triggerBossMovesOutDefeat = useCallback(
    (finalMovesUsed: number, finalMistakes: number, remainingArrowsCount: number, runMaxCombo: number) => {
      const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartTimeRef.current) / 1000));
      window.setTimeout(() => {
        soundEngine.playDefeat();
        setRunSummary({
          mode,
          levelNumber: currentLevel,
          difficulty: progress.selectedDifficulty,
          won: false,
          elapsedSec,
          heartsRemaining: hearts,
          maxHearts,
          mistakes: finalMistakes,
          starsEarned: 0,
          coinsEarned: 0,
          arrowsCleared: totalArrowsCount - remainingArrowsCount,
          totalArrows: totalArrowsCount,
          maxCombo: runMaxCombo,
          bossMovesOut: true,
          movesUsed: finalMovesUsed,
          moveLimit: moveLimit ?? undefined,
        });
        setEncouragementBanner(null);
        setPhase('GAME_OVER');
      }, 360);
    },
    [mode, currentLevel, progress.selectedDifficulty, hearts, maxHearts, totalArrowsCount, moveLimit]
  );

  const handleArrowClick = useCallback(
    (clickedArrow: ArrowEntity) => {
      if (phase !== 'PLAYING') return;

      // Pivot arrow: 1st click rotates 90° clockwise into its target heading
      if (clickedArrow.kind === 'pivot') {
        const nextMoves = movesUsed + 1;
        setUndoStack((prev) => [
          ...prev.slice(-9),
          {
            kind: 'move',
            arrows: arrows.map((a) => ({ ...a })),
            hearts,
            mistakes,
            combo,
            movesUsed,
          },
        ]);
        const rotated: ArrowEntity = {
          ...clickedArrow,
          kind: 'standard',
          dir: rotateDirCW(clickedArrow.dir),
        };
        setArrows((prev) => prev.map((a) => (a.id === clickedArrow.id ? rotated : a)));
        setMovesUsed(nextMoves);
        soundEngine.playHint();
        showToast(t.pivotToast);

        if (isBossLevelActive && moveLimit !== null && nextMoves >= moveLimit) {
          triggerBossMovesOutDefeat(nextMoves, mistakes, arrows.length, maxCombo);
        }
        return;
      }

      const exitInfo = computeArrowExitResult(clickedArrow, arrows, boardCols, boardRows);
      if (exitInfo.canEscape) {
        const nextMoves = movesUsed + 1;
        setUndoStack((prev) => [
          ...prev.slice(-9),
          {
            kind: 'move',
            arrows: arrows.map((a) => ({ ...a })),
            hearts,
            mistakes,
            combo,
            movesUsed,
          },
        ]);

        const nextArrows = arrows.filter((a) => a.id !== clickedArrow.id);
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);

        if (mode === 'zen') {
          soundEngine.playZenChime(nextCombo);
        } else {
          soundEngine.playSlide(nextCombo);
        }

        const head = clickedArrow.cells[clickedArrow.cells.length - 1];
        const burstColor =
          clickedArrow.kind === 'key'
            ? '#D97706'
            : clickedArrow.kind === 'bounty'
            ? '#10B981'
            : clickedArrow.kind === 'portal'
            ? '#06B6D4'
            : theme.accentColor;

        setParticles((prev) => [
          ...prev,
          {
            id: particleIdRef.current++,
            x: head.x,
            y: head.y,
            dir: clickedArrow.dir,
            color: burstColor,
          },
        ]);

        if (clickedArrow.kind === 'key') {
          showToast(t.keyUnlockedToast);
        } else if (clickedArrow.kind === 'bounty') {
          showToast(t.bountyToast);
          setProgress((prev) => ({ ...prev, coins: prev.coins + 5 }));
        } else if (clickedArrow.kind === 'portal') {
          showToast(t.portalToast);
        }

        setArrows(nextArrows);
        setMovesUsed(nextMoves);
        setEscapingArrows((prev) => [...prev, { arrow: clickedArrow, startedAt: Date.now() }]);
        setReplaySteps((prev) => [
          ...prev,
          { arrow: clickedArrow, elapsedMs: Math.max(0, Date.now() - levelStartTimeRef.current) },
        ]);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        if (nextCombo >= 2) {
          triggerComboCheer(nextCombo, head);
        }
        if (hintedArrowId === clickedArrow.id) {
          setHintedArrowId(null);
        }
        if (mode === 'blitz') {
          setBlitzArrowsFreed((c) => c + 1);
        } else if (mode === 'endless') {
          setEndlessArrowsFreed((c) => c + 1);
        }

        if (nextArrows.length === 0) {
          if (mode === 'blitz') {
            const nextWave = blitzBoardsCleared + 2;
            setBlitzBoardsCleared((b) => b + 1);
            window.setTimeout(() => {
              const gen = generateBlitzLevel(nextWave);
              applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, 5, false);
            }, 340);
          } else if (mode === 'endless') {
            const nextWave = endlessWave + 1;
            const bonusHeart = endlessWave % 5 === 0 && hearts < maxHearts;
            if (bonusHeart) {
              setHearts((h) => Math.min(maxHearts, h + 1));
              showToast(t.endlessHeartBonusToast);
            }
            setEndlessWave(nextWave);
            window.setTimeout(() => {
              const gen = generateEndlessLevel(nextWave, progress.selectedDifficulty);
              applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, false);
            }, 420);
          } else {
            window.setTimeout(() => {
              completeVictory(mistakes, hearts, totalArrowsCount, nextMaxCombo);
            }, 520);
          }
        } else if (isBossLevelActive && moveLimit !== null && nextMoves >= moveLimit) {
          triggerBossMovesOutDefeat(nextMoves, mistakes, nextArrows.length, nextMaxCombo);
        }
      } else {
        // Locked by Key arrow? Show helpful hint without penalizing heart!
        if (exitInfo.lockedByKey && !exitInfo.blockingPoint) {
          soundEngine.playBlocked();
          setBlockedArrowId(clickedArrow.id);
          showToast(t.lockedKeyToast);
          if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
          blockedTimerRef.current = window.setTimeout(() => setBlockedArrowId(null), 380);
          return;
        }

        // Blocked collision!
        if (mode === 'zen') {
          soundEngine.playZenSoftBump();
          setBlockedArrowId(clickedArrow.id);
          setBlockedPoint(exitInfo.blockingPoint);
          showToast(t.zenSoftBumpToast);
          if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
          blockedTimerRef.current = window.setTimeout(() => {
            setBlockedArrowId(null);
            setBlockedPoint(null);
          }, 380);
          return;
        }

        setCombo(0);
        setBlockedArrowId(clickedArrow.id);
        setBlockedPoint(exitInfo.blockingPoint);
        setBoardShakeKey((k) => k + 1);

        if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
        blockedTimerRef.current = window.setTimeout(() => {
          setBlockedArrowId(null);
          setBlockedPoint(null);
        }, 380);

        if (shieldActive) {
          soundEngine.playShieldSave();
          setShieldActive(false);
          showToast(t.shieldSavedToast);
          triggerMistakeCheer(false);
          return;
        }

        soundEngine.playBlocked();
        triggerMistakeCheer(mode !== 'blitz');
        if (mode === 'blitz') {
          setBlitzSecondsLeft((s) => Math.max(1, s - 3));
          return;
        }

        const nextMoves = movesUsed + 1;

        // Record mistake snapshot for Undo heart refund
        setUndoStack((prev) => [
          ...prev.slice(-9),
          {
            kind: 'mistake',
            arrows: arrows.map((a) => ({ ...a })),
            hearts,
            mistakes,
            combo,
            movesUsed,
          },
        ]);

        const nextMistakes = mistakes + 1;
        const nextHearts = Math.max(0, hearts - 1);
        setMistakes(nextMistakes);
        setHearts(nextHearts);
        setMovesUsed(nextMoves);

        if (nextHearts <= 0) {
          const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartTimeRef.current) / 1000));
          const hasCompass = progress.equippedGear.includes('golden_compass');

          if (mode === 'endless') {
            const mult = getComboMultiplier(maxCombo, overdriveOwned);
            let coinsEarned = Math.round((endlessArrowsFreed * 2 + (endlessWave - 1) * 18) * mult);
            if (hasCompass) coinsEarned = Math.round(coinsEarned * 1.25);

            window.setTimeout(() => {
              soundEngine.playDefeat();
              setProgress((prev) => ({
                ...prev,
                coins: prev.coins + coinsEarned,
                stats: {
                  ...prev.stats,
                  totalArrowsFreed: prev.stats.totalArrowsFreed + endlessArrowsFreed,
                  totalMistakes: (prev.stats.totalMistakes ?? 0) + nextMistakes,
                  bestCombo: Math.max(prev.stats.bestCombo, maxCombo),
                  bestEndlessWave: Math.max(prev.stats.bestEndlessWave ?? 0, endlessWave),
                },
              }));
              setRunSummary({
                mode: 'endless',
                levelNumber: 0,
                difficulty: progress.selectedDifficulty,
                won: false,
                elapsedSec,
                heartsRemaining: 0,
                maxHearts,
                mistakes: nextMistakes,
                starsEarned: 0,
                coinsEarned,
                arrowsCleared: endlessArrowsFreed,
                totalArrows: endlessArrowsFreed,
                maxCombo,
                endlessWaveReached: endlessWave,
              });
              setEncouragementBanner(null);
              setPhase('GAME_OVER');
            }, 340);
            return;
          }

          window.setTimeout(() => {
            soundEngine.playDefeat();
            setProgress((prev) => ({
              ...prev,
              stats: {
                ...prev.stats,
                totalMistakes: (prev.stats.totalMistakes ?? 0) + nextMistakes,
              },
            }));
            setRunSummary({
              mode,
              levelNumber: currentLevel,
              difficulty: progress.selectedDifficulty,
              won: false,
              elapsedSec,
              heartsRemaining: 0,
              maxHearts,
              mistakes: nextMistakes,
              starsEarned: 0,
              coinsEarned: 0,
              arrowsCleared: totalArrowsCount - arrows.length,
              totalArrows: totalArrowsCount,
              maxCombo,
            });
            setEncouragementBanner(null);
            setPhase('GAME_OVER');
          }, 340);
        } else if (isBossLevelActive && moveLimit !== null && nextMoves >= moveLimit) {
          triggerBossMovesOutDefeat(nextMoves, nextMistakes, arrows.length, maxCombo);
        }
      }
    },
    [
      phase,
      arrows,
      boardCols,
      boardRows,
      combo,
      maxCombo,
      theme.accentColor,
      hintedArrowId,
      mode,
      blitzBoardsCleared,
      endlessWave,
      endlessArrowsFreed,
      applyGeneratedBoard,
      completeVictory,
      mistakes,
      hearts,
      totalArrowsCount,
      shieldActive,
      currentLevel,
      progress.selectedDifficulty,
      progress.equippedGear,
      maxHearts,
      movesUsed,
      moveLimit,
      isBossLevelActive,
      triggerBossMovesOutDefeat,
      triggerComboCheer,
      triggerMistakeCheer,
      overdriveOwned,
      t,
      showToast,
    ]
  );

  // Tool actions
  const handleUseHint = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (progress.consumables.hint <= 0) {
      showToast(t.noStockToast);
      setShopOpen(true);
      return;
    }
    const chosen = findHintTarget(arrows, boardCols, boardRows);
    if (!chosen) return;

    setHintedArrowId(chosen.id);
    soundEngine.playHint();
    showToast(t.hintUsedToast);

    setProgress((prev) => ({
      ...prev,
      consumables: {
        ...prev.consumables,
        hint: Math.max(0, prev.consumables.hint - 1),
      },
    }));
  }, [phase, progress.consumables.hint, arrows, boardCols, boardRows, showToast, t.noStockToast, t.hintUsedToast]);

  const handleToggleRuler = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (rulerActive) {
      soundEngine.playClick();
      setRulerActive(false);
      return;
    }
    if (progress.consumables.ruler <= 0) {
      showToast(t.noStockToast);
      setShopOpen(true);
      return;
    }
    soundEngine.playHint();
    setRulerActive(true);
    setProgress((prev) => ({
      ...prev,
      consumables: {
        ...prev.consumables,
        ruler: Math.max(0, prev.consumables.ruler - 1),
      },
    }));
  }, [phase, rulerActive, progress.consumables.ruler, showToast, t.noStockToast]);

  const handleUseUndo = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (undoStack.length === 0) {
      showToast(t.nothingToUndoToast);
      return;
    }
    if ((progress.consumables.undo ?? 0) <= 0) {
      showToast(t.noStockToast);
      setShopOpen(true);
      return;
    }

    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setArrows(last.arrows);
    setHearts(last.hearts);
    setMistakes(last.mistakes);
    setCombo(last.combo);
    setMovesUsed(last.movesUsed);
    setBlockedArrowId(null);
    setBlockedPoint(null);
    soundEngine.playPurchase();
    showToast(last.kind === 'mistake' ? t.undoHeartRefundToast : t.undoUsedToast);

    setProgress((prev) => ({
      ...prev,
      consumables: {
        ...prev.consumables,
        undo: Math.max(0, (prev.consumables.undo ?? 0) - 1),
      },
    }));
  }, [phase, undoStack, progress.consumables.undo, showToast, t.nothingToUndoToast, t.noStockToast, t.undoHeartRefundToast, t.undoUsedToast]);

  const handleUseShield = useCallback(() => {
    if (phase !== 'PLAYING' || shieldActive) return;
    if (progress.consumables.shield <= 0) {
      showToast(t.noStockToast);
      setShopOpen(true);
      return;
    }
    soundEngine.playPurchase();
    setShieldActive(true);
    setProgress((prev) => ({
      ...prev,
      consumables: {
        ...prev.consumables,
        shield: Math.max(0, prev.consumables.shield - 1),
      },
    }));
  }, [phase, shieldActive, progress.consumables.shield, showToast, t.noStockToast]);

  const handleUseHeartPotion = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (hearts >= maxHearts) {
      showToast(t.heartFullToast);
      return;
    }
    if (progress.consumables.heart_potion <= 0) {
      showToast(t.noStockToast);
      setShopOpen(true);
      return;
    }
    soundEngine.playPurchase();
    setHearts((h) => Math.min(maxHearts, h + 1));
    setProgress((prev) => ({
      ...prev,
      consumables: {
        ...prev.consumables,
        heart_potion: Math.max(0, prev.consumables.heart_potion - 1),
      },
    }));
  }, [phase, hearts, maxHearts, progress.consumables.heart_potion, showToast, t.heartFullToast, t.noStockToast]);

  const handleUseShockwave = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (progress.consumables.shockwave <= 0) {
      showToast(t.noStockToast);
      setShopOpen(true);
      return;
    }

    let working = [...arrows];
    const removed: ArrowEntity[] = [];
    for (let step = 0; step < 3 && working.length > 0; step++) {
      const target = findHintTarget(working, boardCols, boardRows);
      if (!target || target.kind === 'pivot') break;
      removed.push(target);
      working = working.filter((a) => a.id !== target.id);
    }

    if (removed.length === 0) return;

    soundEngine.playSlide(5);
    showToast(t.shockwaveUsedToast);
    setArrows(working);
    setEscapingArrows((prev) => [
      ...prev,
      ...removed.map((a) => ({ arrow: a, startedAt: Date.now() })),
    ]);

    setProgress((prev) => ({
      ...prev,
      consumables: {
        ...prev.consumables,
        shockwave: Math.max(0, prev.consumables.shockwave - 1),
      },
    }));

    if (working.length === 0 && mode !== 'blitz' && mode !== 'endless') {
      window.setTimeout(() => {
        completeVictory(mistakes, hearts, totalArrowsCount, maxCombo);
      }, 520);
    }
  }, [
    phase,
    progress.consumables.shockwave,
    arrows,
    boardCols,
    boardRows,
    mode,
    showToast,
    t.noStockToast,
    t.shockwaveUsedToast,
    completeVictory,
    mistakes,
    hearts,
    totalArrowsCount,
    maxCombo,
  ]);

  const handleToggleRadar = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (!radarOwned) {
      setPremiumOpen(true);
      return;
    }
    soundEngine.playClick();
    setRadarActive((prev) => {
      const next = !prev;
      if (next) showToast(t.radarActiveToast);
      return next;
    });
  }, [phase, radarOwned, showToast, t.radarActiveToast]);

  const handleUseQuantumBoost = useCallback(() => {
    if (phase !== 'PLAYING') return;
    if (!quantumOwned) {
      setPremiumOpen(true);
      return;
    }
    if (quantumUsedThisLevel) {
      showToast(t.quantumAlreadyUsedToast);
      return;
    }

    let working = [...arrows];
    const removed: ArrowEntity[] = [];
    for (let step = 0; step < 5 && working.length > 0; step++) {
      const target = findHintTarget(working, boardCols, boardRows);
      if (!target || target.kind === 'pivot') break;
      removed.push(target);
      working = working.filter((a) => a.id !== target.id);
    }
    if (removed.length === 0) return;

    const nextCombo = combo + removed.length;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    const lastHead = removed[removed.length - 1].cells[removed[removed.length - 1].cells.length - 1];

    soundEngine.playSlide(Math.max(4, nextCombo));
    showToast(t.quantumUsedToast);
    setQuantumUsedThisLevel(true);
    setArrows(working);
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setEscapingArrows((prev) => [
      ...prev,
      ...removed.map((a) => ({ arrow: a, startedAt: Date.now() })),
    ]);
    triggerComboCheer(nextCombo, lastHead);

    if (mode === 'blitz') {
      setBlitzArrowsFreed((c) => c + removed.length);
    } else if (mode === 'endless') {
      setEndlessArrowsFreed((c) => c + removed.length);
    }

    if (working.length === 0) {
      if (mode === 'blitz') {
        const nextWave = blitzBoardsCleared + 2;
        setBlitzBoardsCleared((b) => b + 1);
        window.setTimeout(() => {
          const gen = generateBlitzLevel(nextWave);
          applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, 5, false);
        }, 340);
      } else if (mode === 'endless') {
        const nextWave = endlessWave + 1;
        setEndlessWave(nextWave);
        window.setTimeout(() => {
          const gen = generateEndlessLevel(nextWave, progress.selectedDifficulty);
          applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, false);
        }, 420);
      } else {
        window.setTimeout(() => {
          completeVictory(mistakes, hearts, totalArrowsCount, nextMaxCombo);
        }, 520);
      }
    }
  }, [
    phase,
    quantumOwned,
    quantumUsedThisLevel,
    arrows,
    boardCols,
    boardRows,
    combo,
    maxCombo,
    mode,
    blitzBoardsCleared,
    endlessWave,
    progress.selectedDifficulty,
    mistakes,
    hearts,
    totalArrowsCount,
    showToast,
    t.quantumAlreadyUsedToast,
    t.quantumUsedToast,
    triggerComboCheer,
    applyGeneratedBoard,
    completeVictory,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        levelsOpen ||
        shopOpen ||
        premiumOpen ||
        settingsOpen ||
        editorOpen ||
        trophiesOpen ||
        seasonOpen ||
        cloudOpen ||
        replayOpen
      ) {
        if (e.key === 'Escape') {
          setLevelsOpen(false);
          setShopOpen(false);
          setPremiumOpen(false);
          setSettingsOpen(false);
          setEditorOpen(false);
          setTrophiesOpen(false);
          setSeasonOpen(false);
          setCloudOpen(false);
          setReplayOpen(false);
        }
        return;
      }

      if (phase === 'TITLE_MENU') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startLevel(currentLevel);
        }
        return;
      }

      if (phase === 'PLAYING') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setPhase('PAUSED');
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleUseHint();
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          handleToggleRuler();
        } else if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          handleUseUndo();
        } else if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          setProgress((prev) => ({ ...prev, muted: !prev.muted }));
        }
        return;
      }

      if (phase === 'PAUSED' && (e.key === 'Escape' || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        setPhase('PLAYING');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    currentLevel,
    levelsOpen,
    shopOpen,
    premiumOpen,
    settingsOpen,
    editorOpen,
    trophiesOpen,
    seasonOpen,
    cloudOpen,
    replayOpen,
    startLevel,
    handleUseHint,
    handleToggleRuler,
    handleUseUndo,
  ]);

  const handleCycleDifficulty = () => {
    if (mode !== 'campaign' && mode !== 'daily' && mode !== 'weekly' && mode !== 'zen') return;
    const order: Difficulty[] = ['easy', 'normal', 'hard'];
    const next = order[(order.indexOf(progress.selectedDifficulty) + 1) % order.length];
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, selectedDifficulty: next }));
    if (phase === 'PLAYING') {
      if (mode === 'daily') {
        const gen = generateDailyLevel(getTodayIsoDate(), next);
        applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, true);
      } else if (mode === 'weekly') {
        const gen = generateWeeklyLevel(weekKey, next);
        applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, gen.maxHearts, true);
      } else if (mode === 'zen') {
        const gen = generateZenLevel(zenSeed, next);
        applyGeneratedBoard(gen.cols, gen.rows, gen.modelId, gen.arrows, 99, true);
      } else {
        startLevel(currentLevel, next);
      }
    }
  };

  const handleRetryCurrent = () => {
    if (mode === 'daily') {
      startDaily();
    } else if (mode === 'weekly') {
      startWeekly();
    } else if (mode === 'zen') {
      startZen(zenSeed);
    } else if (mode === 'blitz') {
      startBlitz();
    } else if (mode === 'endless') {
      startEndless();
    } else if (mode === 'custom' && customPayload) {
      startCustomLevel(customPayload.cols, customPayload.rows, customPayload.arrows);
    } else {
      startLevel(currentLevel);
    }
  };

  const handleRevive = () => {
    if (progress.coins < 40) return;
    soundEngine.playPurchase();
    setProgress((prev) => ({ ...prev, coins: prev.coins - 40 }));
    setHearts(1);
    setRunSummary(null);
    setPhase('PLAYING');
  };

  const handleCloudSignIn = async () => {
    setSyncBusy(true);
    try {
      const user = await signInWithGoogle();
      if (user.emailVerified) {
        const cloudDoc = await loadProgressFromCloud(user.uid);
        const finalProg = cloudDoc ? mergeProgress(progress, cloudDoc) : progress;
        setProgress(finalProg);
        await saveProgressToCloud(user.uid, finalProg);
        await publishLeaderboardEntry(
          user.uid,
          user.displayName ?? user.email ?? 'Stratège',
          finalProg
        );
        soundEngine.playPurchase();
        showToast(t.cloudSyncedToast);
      }
    } catch {
      showToast(t.cloudAuthErrorToast);
    } finally {
      setSyncBusy(false);
    }
  };

  const handleCloudSignOut = async () => {
    try {
      await signOutCloud();
      soundEngine.playClick();
    } catch {
      showToast(t.cloudAuthErrorToast);
    }
  };

  const handleCloudUpload = async () => {
    if (!cloudUser) return;
    setSyncBusy(true);
    try {
      await saveProgressToCloud(cloudUser.uid, progress);
      await publishLeaderboardEntry(
        cloudUser.uid,
        cloudUser.displayName ?? cloudUser.email ?? 'Stratège',
        progress
      );
      soundEngine.playPurchase();
      showToast(t.cloudSyncedToast);
    } catch {
      showToast(t.cloudAuthErrorToast);
    } finally {
      setSyncBusy(false);
    }
  };

  const handleCloudRestore = async () => {
    if (!cloudUser) return;
    setSyncBusy(true);
    try {
      const cloudDoc = await loadProgressFromCloud(cloudUser.uid);
      if (cloudDoc) {
        const merged = mergeProgress(progress, cloudDoc);
        setProgress(merged);
        await saveProgressToCloud(cloudUser.uid, merged);
        await publishLeaderboardEntry(
          cloudUser.uid,
          cloudUser.displayName ?? cloudUser.email ?? 'Stratège',
          merged
        );
      }
      soundEngine.playPurchase();
      showToast(t.cloudRestoredToast);
    } catch {
      showToast(t.cloudAuthErrorToast);
    } finally {
      setSyncBusy(false);
    }
  };

  const totalStars = useMemo(() => countTotalStars(progress), [progress]);
  const seasonTier = useMemo(() => getSeasonTier(progress.seasonXp), [progress.seasonXp]);
  const seasonClaimableCount = useMemo(() => {
    const vip = hasSeasonPremiumAccess(progress);
    let count = 0;
    for (const tierDef of SEASON_TIERS) {
      if (seasonTier >= tierDef.tier) {
        if (!progress.claimedSeasonFree.includes(tierDef.tier)) count++;
        if (vip && !progress.claimedSeasonPremium.includes(tierDef.tier)) count++;
      }
    }
    return count;
  }, [progress, seasonTier]);

  const claimableTrophies = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (a) => !progress.claimedAchievements.includes(a.id) && isAchievementUnlocked(progress, a.id)
      ).length,
    [progress]
  );

  return (
    <div
      className="w-full h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
    >
      {phase === 'TITLE_MENU' ? (
        <TitleScreen
          language={progress.language}
          difficulty={progress.selectedDifficulty}
          currentLevel={currentLevel}
          totalStars={totalStars}
          coins={progress.coins}
          credits={progress.credits}
          vipPass={progress.vipPass}
          dailyStreak={progress.stats.dailyStreak}
          claimableTrophies={claimableTrophies}
          seasonTier={seasonTier}
          seasonClaimableCount={seasonClaimableCount}
          cloudSignedIn={Boolean(cloudUser)}
          theme={theme}
          onStart={() => {
            soundEngine.playClick();
            startLevel(currentLevel);
          }}
          onStartDaily={() => {
            soundEngine.playClick();
            startDaily();
          }}
          onStartBlitz={() => {
            soundEngine.playClick();
            startBlitz();
          }}
          onStartEndless={() => {
            soundEngine.playClick();
            startEndless();
          }}
          onStartZen={() => {
            soundEngine.playClick();
            startZen();
          }}
          onOpenSeason={() => {
            soundEngine.playClick();
            setSeasonOpen(true);
          }}
          onOpenCloudLeaderboard={() => {
            soundEngine.playClick();
            setCloudOpen(true);
          }}
          onOpenLevels={() => {
            soundEngine.playClick();
            setLevelsOpen(true);
          }}
          onOpenShop={() => {
            soundEngine.playClick();
            setShopOpen(true);
          }}
          onOpenPremium={() => {
            soundEngine.playClick();
            setPremiumOpen(true);
          }}
          onOpenEditor={() => {
            soundEngine.playClick();
            setEditorOpen(true);
          }}
          onOpenTrophies={() => {
            soundEngine.playClick();
            setTrophiesOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          onSelectDifficulty={(d) => {
            soundEngine.playClick();
            setProgress((prev) => ({ ...prev, selectedDifficulty: d }));
          }}
          onSelectLanguage={(l: LanguageCode) => {
            soundEngine.playClick();
            setProgress((prev) => ({ ...prev, language: l }));
          }}
        />
      ) : (
        <div className="w-full h-full flex flex-col justify-between overflow-hidden">
          <GameHud
            mode={mode}
            language={progress.language}
            levelNumber={currentLevel}
            endlessWave={endlessWave}
            modelId={modelId}
            difficulty={progress.selectedDifficulty}
            arrowsRemaining={arrows.length}
            totalArrowsCount={totalArrowsCount}
            hearts={hearts}
            maxHearts={maxHearts}
            combo={combo}
            blitzSecondsLeft={blitzSecondsLeft}
            blitzBoardsCleared={blitzBoardsCleared}
            shieldActive={shieldActive}
            rulerActive={rulerActive}
            coins={progress.coins}
            credits={progress.credits}
            vipPass={progress.vipPass}
            overdriveOwned={overdriveOwned}
            radarOwned={radarOwned}
            radarActive={radarActive}
            quantumOwned={quantumOwned}
            quantumUsed={quantumUsedThisLevel}
            heartLossPulseKey={heartLossPulseKey}
            encouragement={encouragementBanner}
            muted={progress.muted}
            consumables={progress.consumables}
            isBoss={isBossLevelActive}
            movesUsed={movesUsed}
            moveLimit={moveLimit}
            ghostTargetSec={ghostTargetSec}
            elapsedSec={elapsedSec}
            theme={theme}
            toastMessage={toastMessage}
            activeTip={activeTip}
            onDismissTip={(tipId) => {
              soundEngine.playClick();
              setProgress((prev) => markTipSeen(prev, tipId));
            }}
            onBack={() => {
              soundEngine.playClick();
              setPhase('TITLE_MENU');
            }}
            onPause={() => {
              soundEngine.playClick();
              setPhase('PAUSED');
            }}
            onOpenLevels={() => {
              soundEngine.playClick();
              setLevelsOpen(true);
            }}
            onOpenShop={() => {
              soundEngine.playClick();
              setShopOpen(true);
            }}
            onOpenPremium={() => {
              soundEngine.playClick();
              setPremiumOpen(true);
            }}
            onOpenSettings={() => {
              soundEngine.playClick();
              setSettingsOpen(true);
            }}
            onToggleMute={() => {
              setProgress((prev) => ({ ...prev, muted: !prev.muted }));
            }}
            onToggleRadar={handleToggleRadar}
            onUseQuantum={handleUseQuantumBoost}
            onCycleDifficulty={handleCycleDifficulty}
            onTapCoach={handleTapHudCoach}
          />

          <PuzzleBoard
            cols={boardCols}
            rows={boardRows}
            modelId={modelId}
            arrows={arrows}
            escapingArrows={escapingArrows}
            particles={particles}
            blockedArrowId={blockedArrowId}
            blockedPoint={blockedPoint}
            hintedArrowId={hintedArrowId}
            rulerActive={rulerActive}
            radarActive={radarOwned && radarActive}
            tacticalScopeOwned={progress.equippedGear.includes('tactical_scope')}
            comboBurstPoint={comboBurstPoint}
            arrowStyle={progress.equippedArrowStyle}
            trailEffect={progress.equippedTrail}
            boardShakeKey={boardShakeKey}
            theme={theme}
            zoomResetLabel={t.zoomReset}
            onArrowClick={handleArrowClick}
          />

          <BottomToolsDock
            language={progress.language}
            consumables={progress.consumables}
            rulerActive={rulerActive}
            shieldActive={shieldActive}
            heartsFull={hearts >= maxHearts}
            canUndo={undoStack.length > 0}
            theme={theme}
            onUseHint={handleUseHint}
            onToggleRuler={handleToggleRuler}
            onUseUndo={handleUseUndo}
            onUseShield={handleUseShield}
            onUseHeartPotion={handleUseHeartPotion}
            onUseShockwave={handleUseShockwave}
          />
        </div>
      )}

      {/* Modals */}
      <LevelSelectModal
        open={levelsOpen}
        progress={progress}
        currentLevel={currentLevel}
        theme={theme}
        onClose={() => setLevelsOpen(false)}
        onSelectLevel={(lvl) => {
          soundEngine.playClick();
          startLevel(lvl);
        }}
        onSelectDifficulty={(d) => {
          soundEngine.playClick();
          setProgress((prev) => ({ ...prev, selectedDifficulty: d }));
          if (phase === 'PLAYING' && mode === 'campaign') {
            startLevel(currentLevel, d);
          }
        }}
        onToggleFreePlay={() => {
          soundEngine.playClick();
          setProgress((prev) => ({
            ...prev,
            freePlayAllLevels: !prev.freePlayAllLevels,
          }));
        }}
      />

      <ShopModal
        open={shopOpen}
        progress={progress}
        theme={theme}
        onClose={() => setShopOpen(false)}
        onBuyConsumable={(id: ConsumableId) => {
          const res = purchaseConsumable(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
          }
        }}
        onToggleOrBuyGear={(id: GearId) => {
          const res = purchaseOrToggleGear(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
          }
        }}
        onBuyOrEquipTheme={(id: ThemeId) => {
          const res = purchaseOrEquipTheme(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
          }
        }}
        onBuyOrEquipArrowStyle={(id: ArrowStyleId) => {
          const res = purchaseOrEquipArrowStyle(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
          }
        }}
        onBuyOrEquipTrail={(id: TrailEffectId) => {
          const res = purchaseOrEquipTrail(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
          }
        }}
      />

      <PremiumModal
        open={premiumOpen}
        progress={progress}
        theme={theme}
        onClose={() => setPremiumOpen(false)}
        onActivatePass={(id: Exclude<VipPassId, 'none'>, payWithCredits: boolean) => {
          const res = activateVipPass(progress, id, payWithCredits);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
            showToast(t.passActivatedToast);
          } else {
            showToast(t.notEnoughCredits);
          }
        }}
        onBuyFeature={(id: PremiumFeatureId) => {
          const res = purchasePremiumFeature(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
            showToast(t.featureUnlockedToast);
          } else {
            showToast(t.notEnoughCredits);
          }
        }}
        onBuyCreditPack={(id: CreditPackId) => {
          const res = purchaseCreditPack(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
            showToast(t.packPurchasedToast);
          }
        }}
        onConvertCoins={() => {
          const res = convertCoinsToCredits(progress);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
            showToast(t.coinsConvertedToast);
          }
        }}
      />

      <LevelEditorModal
        open={editorOpen}
        language={progress.language}
        theme={theme}
        onClose={() => setEditorOpen(false)}
        onPlayCustom={startCustomLevel}
      />

      <TrophiesModal
        open={trophiesOpen}
        progress={progress}
        theme={theme}
        onClose={() => setTrophiesOpen(false)}
        onClaimAchievement={(id: AchievementId) => {
          const res = claimAchievementReward(progress, id);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
          }
        }}
      />

      <SettingsModal
        open={settingsOpen}
        language={progress.language}
        muted={progress.muted}
        progress={progress}
        theme={theme}
        onClose={() => setSettingsOpen(false)}
        onSelectLanguage={(lang) => {
          soundEngine.playClick();
          setProgress((prev) => ({ ...prev, language: lang }));
        }}
        onToggleMute={() => {
          setProgress((prev) => ({ ...prev, muted: !prev.muted }));
        }}
        onImportProgress={(imported) => {
          soundEngine.playPurchase();
          setProgress(imported);
          setCurrentLevel((prevLvl) => Math.min(prevLvl, imported.highestUnlockedLevel));
        }}
        onResetProgress={() => {
          const fresh = clearProgress();
          setProgress(fresh);
          setCurrentLevel(1);
          setPhase('TITLE_MENU');
        }}
      />

      <PauseModal
        open={phase === 'PAUSED'}
        language={progress.language}
        levelNumber={mode === 'campaign' ? currentLevel : 0}
        theme={theme}
        onResume={() => setPhase('PLAYING')}
        onRestart={handleRetryCurrent}
        onBackToTitle={() => setPhase('TITLE_MENU')}
      />

      <OutcomeModal
        summary={phase === 'VICTORY' || phase === 'GAME_OVER' ? runSummary : null}
        language={progress.language}
        coins={progress.coins}
        theme={theme}
        onNextLevel={() => {
          if (mode === 'zen') {
            startZen(zenSeed + 1);
          } else {
            startLevel(Math.min(TOTAL_LEVELS, currentLevel + 1));
          }
        }}
        onRetry={handleRetryCurrent}
        onRevive={handleRevive}
        onOpenReplay={() => {
          soundEngine.playClick();
          setReplayOpen(true);
        }}
        onBackToTitle={() => {
          setRunSummary(null);
          setReplayOpen(false);
          setPhase('TITLE_MENU');
        }}
      />

      <SeasonModal
        open={seasonOpen}
        progress={progress}
        weekKey={weekKey}
        theme={theme}
        onClose={() => setSeasonOpen(false)}
        onStartWeekly={() => {
          soundEngine.playClick();
          startWeekly();
        }}
        onUnlockSeasonVip={() => {
          const res = unlockSeasonPremium(progress);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
            syncAfterProgressChange(res.next);
            showToast(t.seasonVipUnlockedToast);
          } else {
            showToast(t.notEnoughCredits);
          }
        }}
        onClaimReward={(tier, track) => {
          const res = claimSeasonReward(progress, tier, track);
          if (res.ok) {
            soundEngine.playPurchase();
            setProgress(res.next);
            syncAfterProgressChange(res.next);
            showToast(t.seasonRewardClaimedToast);
          }
        }}
      />

      <CloudLeaderboardModal
        open={cloudOpen}
        language={progress.language}
        user={cloudUser}
        authReady={authReady}
        syncBusy={syncBusy}
        progress={progress}
        theme={theme}
        onClose={() => setCloudOpen(false)}
        onSignIn={handleCloudSignIn}
        onSignOut={handleCloudSignOut}
        onSyncUpload={handleCloudUpload}
        onRestoreCloud={handleCloudRestore}
      />

      <VictoryReplayModal
        open={replayOpen}
        language={progress.language}
        cols={boardCols}
        rows={boardRows}
        initialArrows={replayInitialArrows}
        steps={replaySteps}
        theme={theme}
        onClose={() => setReplayOpen(false)}
      />
    </div>
  );
}

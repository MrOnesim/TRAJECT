import { PlayMode, RunSummary, VipPassId } from './types';

export type CoachMood =
  | 'idle'
  | 'happy'
  | 'hyped'
  | 'encouraging'
  | 'impressed'
  | 'zen'
  | 'cheeky';

export type CoachLineCategory =
  | 'titleGreeting'
  | 'titleStreak'
  | 'combo2'
  | 'combo5'
  | 'combo10'
  | 'mistake'
  | 'bossIntro'
  | 'zenCalm'
  | 'victoryFlawless'
  | 'victoryStandard'
  | 'victoryGhost'
  | 'defeatHumor'
  | 'bossDefeat';

export interface CoachReaction {
  mood: CoachMood;
  category: CoachLineCategory;
}

export function resolveTitleCoach(ctx: {
  currentLevel: number;
  dailyStreak: number;
  vipPass: VipPassId;
  seasonTier: number;
  tapCount?: number;
}): CoachReaction {
  const tap = ctx.tapCount ?? 0;
  if (tap > 0) {
    const tapMoods: CoachMood[] = ['cheeky', 'happy', 'hyped', 'impressed', 'zen'];
    const mood = tapMoods[tap % tapMoods.length];
    const category: CoachLineCategory =
      ctx.dailyStreak >= 2 && tap % 2 === 1 ? 'titleStreak' : 'titleGreeting';
    return { mood, category };
  }

  if (ctx.dailyStreak >= 3) {
    return { mood: 'impressed', category: 'titleStreak' };
  }
  if (ctx.vipPass === 'titan' || ctx.seasonTier >= 6 || ctx.currentLevel >= 100) {
    return { mood: 'hyped', category: 'titleGreeting' };
  }
  if (ctx.currentLevel > 1) {
    return { mood: 'happy', category: 'titleGreeting' };
  }
  return { mood: 'idle', category: 'titleGreeting' };
}

export function resolveComboCoach(combo: number, mode: PlayMode): CoachReaction {
  if (mode === 'zen') {
    return {
      mood: combo >= 6 ? 'happy' : 'zen',
      category: 'zenCalm',
    };
  }
  if (combo >= 10) {
    return { mood: 'hyped', category: 'combo10' };
  }
  if (combo >= 5) {
    return { mood: 'impressed', category: 'combo5' };
  }
  return { mood: 'happy', category: 'combo2' };
}

export function resolveIdleCoach(ctx: {
  mode: PlayMode;
  isBoss: boolean;
  combo: number;
}): CoachReaction {
  if (ctx.mode === 'zen') {
    return { mood: 'zen', category: 'zenCalm' };
  }
  if (ctx.isBoss) {
    return { mood: 'cheeky', category: 'bossIntro' };
  }
  if (ctx.combo >= 5) {
    return { mood: 'hyped', category: 'combo5' };
  }
  if (ctx.combo >= 2) {
    return { mood: 'happy', category: 'combo2' };
  }
  return { mood: 'idle', category: 'titleGreeting' };
}

export function resolveOutcomeCoach(summary: RunSummary): CoachReaction {
  if (!summary.won) {
    if (summary.bossMovesOut) {
      return { mood: 'cheeky', category: 'bossDefeat' };
    }
    return { mood: 'encouraging', category: 'defeatHumor' };
  }

  if (summary.mode === 'zen') {
    return { mood: 'zen', category: 'zenCalm' };
  }
  if (summary.ghostBeaten) {
    return { mood: 'hyped', category: 'victoryGhost' };
  }
  if (summary.mistakes === 0 && summary.starsEarned >= 3) {
    return { mood: 'impressed', category: 'victoryFlawless' };
  }
  if (summary.maxCombo >= 8) {
    return { mood: 'hyped', category: 'victoryStandard' };
  }
  return { mood: 'happy', category: 'victoryStandard' };
}

export function pickCoachLine(lines: string[], seed: number): string {
  if (!lines || lines.length === 0) return '';
  const safeIndex = Math.abs(Math.floor(seed)) % lines.length;
  return lines[safeIndex];
}

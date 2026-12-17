import React from 'react';
import { CoachMood } from '../game/coach';
import { BoardTheme } from '../game/types';

interface MascotAvatarProps {
  mood: CoachMood;
  theme: BoardTheme;
  size?: number;
  reactionKey?: number;
}

function resolveMoodAccent(mood: CoachMood, theme: BoardTheme): string {
  switch (mood) {
    case 'hyped':
      return '#FBBF24';
    case 'impressed':
      return '#38BDF8';
    case 'encouraging':
      return '#FB7185';
    case 'zen':
      return '#2DD4BF';
    case 'cheeky':
      return '#A78BFA';
    case 'happy':
    case 'idle':
    default:
      return theme.accentColor;
  }
}

export const MascotAvatar: React.FC<MascotAvatarProps> = ({
  mood,
  theme,
  size = 48,
  reactionKey = 0,
}) => {
  const glow = resolveMoodAccent(mood, theme);
  const animClass =
    reactionKey > 0
      ? mood === 'encouraging'
        ? 'animate-coach-nod'
        : 'animate-coach-hop'
      : 'animate-coach-float';

  const wingLiftY = mood === 'hyped' || mood === 'impressed' ? -3 : mood === 'zen' ? 2 : 0;
  const earTilt = mood === 'cheeky' ? 4 : mood === 'encouraging' ? -3 : 0;

  return (
    <svg
      key={`${mood}-${reactionKey}`}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 overflow-visible ${animClass}`}
      aria-hidden="true"
    >
      {/* Subtle geometric ground pulse */}
      <ellipse cx="32" cy="59" rx="14" ry="2.6" fill={glow} fillOpacity={0.22} />

      {/* Top crest chevron on hyped / impressed */}
      {(mood === 'hyped' || mood === 'impressed') && (
        <path
          d="M25 11 L32 4 L39 11"
          fill="none"
          stroke={glow}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Left & right geometric wing-fins */}
      <polygon
        points={`14,${33 + wingLiftY} 5,${40 + wingLiftY} 15,${47 + wingLiftY}`}
        fill={theme.surfaceBg}
        stroke={glow}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points={`50,${33 + wingLiftY} 59,${40 + wingLiftY} 49,${47 + wingLiftY}`}
        fill={theme.surfaceBg}
        stroke={glow}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Geometric owl-arrow silhouette body */}
      <polygon
        points={`19,16 14,${9 + earTilt} 26,15 38,15 50,${9 - earTilt} 45,16 50,36 32,55 14,36`}
        fill="#0F172A"
        stroke={glow}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Inner visor plate */}
      <polygon
        points="19,21 45,21 43,35 32,42 21,35"
        fill="#070D1F"
        stroke={theme.borderColor}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Chest directional arrow emblem */}
      <path
        d="M27 45 L32 50 L37 45"
        fill="none"
        stroke={glow}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Expressive eyes per CoachMood */}
      {mood === 'happy' && (
        <>
          <path
            d="M22.5 30 L26 26.2 L29.5 30"
            fill="none"
            stroke={glow}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M34.5 30 L38 26.2 L41.5 30"
            fill="none"
            stroke={glow}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {mood === 'hyped' && (
        <>
          <polygon points="26,23.5 29.8,28 26,32.5 22.2,28" fill={glow} />
          <polygon points="38,23.5 41.8,28 38,32.5 34.2,28" fill={glow} />
          <circle cx="26" cy="28" r="1.3" fill="#070D1F" />
          <circle cx="38" cy="28" r="1.3" fill="#070D1F" />
        </>
      )}

      {mood === 'impressed' && (
        <>
          <circle cx="26" cy="28" r="3.8" fill={glow} />
          <circle cx="38" cy="28" r="3.8" fill={glow} />
          <circle cx="27.1" cy="26.9" r="1.2" fill="#FFFFFF" />
          <circle cx="39.1" cy="26.9" r="1.2" fill="#FFFFFF" />
        </>
      )}

      {mood === 'encouraging' && (
        <>
          <path d="M22 25 L29.5 26.8" stroke={glow} strokeWidth="2" strokeLinecap="round" />
          <path d="M42 25 L34.5 26.8" stroke={glow} strokeWidth="2" strokeLinecap="round" />
          <circle cx="26" cy="29.5" r="2.7" fill={glow} />
          <circle cx="38" cy="29.5" r="2.7" fill={glow} />
        </>
      )}

      {mood === 'zen' && (
        <>
          <path
            d="M22.5 28.5 Q26 32 29.5 28.5"
            fill="none"
            stroke={glow}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M34.5 28.5 Q38 32 41.5 28.5"
            fill="none"
            stroke={glow}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {mood === 'cheeky' && (
        <>
          <circle cx="26" cy="28" r="3.1" fill={glow} />
          <circle cx="26.9" cy="27.1" r="1" fill="#FFFFFF" />
          <path
            d="M35 25.5 L40.5 28 L35 30.5"
            fill="none"
            stroke={glow}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {mood === 'idle' && (
        <>
          <rect x="23" y="25.2" width="5.8" height="5.8" rx="2.2" fill={glow} />
          <rect x="35.2" y="25.2" width="5.8" height="5.8" rx="2.2" fill={glow} />
          <circle cx="26.8" cy="27" r="1" fill="#FFFFFF" />
          <circle cx="39" cy="27" r="1" fill="#FFFFFF" />
        </>
      )}

      {/* Directional chevron beak */}
      <polygon points="29.5,33.5 34.5,33.5 32,38" fill="#F59E0B" stroke="#070D1F" strokeWidth="0.8" />
    </svg>
  );
};

interface MascotCoachCardProps {
  name: string;
  quote: string;
  mood: CoachMood;
  theme: BoardTheme;
  tapHint?: string;
  reactionKey?: number;
  variant: 'title' | 'outcome';
  testId?: string;
  onTap?: () => void;
}

export const MascotCoachCard: React.FC<MascotCoachCardProps> = ({
  name,
  quote,
  mood,
  theme,
  tapHint,
  reactionKey = 0,
  variant,
  testId,
  onTap,
}) => {
  const accent = resolveMoodAccent(mood, theme);

  return (
    <button
      type="button"
      onClick={onTap}
      data-testid={testId}
      data-coach-mood={mood}
      aria-label={`${name}: ${quote}`}
      className={`w-full flex items-center gap-3 text-left rounded-2xl border transition-transform active:scale-[0.985] cursor-pointer ${
        variant === 'title' ? 'max-w-[340px] px-3.5 py-2.5' : 'px-3.5 py-3'
      }`}
      style={{
        backgroundColor: variant === 'title' ? theme.surfaceBg : 'rgba(15, 23, 42, 0.55)',
        borderColor: `${accent}55`,
        boxShadow: `0 6px 20px ${accent}18`,
      }}
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${accent}1A` }}
      >
        <MascotAvatar mood={mood} theme={theme} size={44} reactionKey={reactionKey} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-bold uppercase tracking-wider"
            style={{ color: accent }}
          >
            {name}
          </span>
          {tapHint && (
            <span className="text-[10px] font-medium" style={{ color: theme.mutedTextColor }}>
              {tapHint}
            </span>
          )}
        </div>
        <p
          className="text-xs sm:text-[13px] font-medium leading-snug mt-0.5"
          style={{ color: theme.textColor }}
        >
          {quote}
        </p>
      </div>
    </button>
  );
};

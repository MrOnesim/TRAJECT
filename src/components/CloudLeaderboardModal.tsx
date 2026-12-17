import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Cloud, CloudDownload, CloudUpload, Crown, Globe, LogIn, LogOut, Trophy, X } from 'lucide-react';
import { BoardTheme, LanguageCode, LeaderboardEntry, PlayerProgress } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { LeaderboardSortField, fetchLeaderboard } from '../firebase';

interface CloudLeaderboardModalProps {
  open: boolean;
  language: LanguageCode;
  user: User | null;
  authReady: boolean;
  syncBusy: boolean;
  progress: PlayerProgress;
  theme: BoardTheme;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncUpload: () => void;
  onRestoreCloud: () => void;
}

export const CloudLeaderboardModal: React.FC<CloudLeaderboardModalProps> = ({
  open,
  language,
  user,
  authReady,
  syncBusy,
  theme,
  onClose,
  onSignIn,
  onSignOut,
  onSyncUpload,
  onRestoreCloud,
}) => {
  const [sortBy, setSortBy] = useState<LeaderboardSortField>('totalStars');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !authReady) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    fetchLeaderboard(sortBy)
      .then((list) => {
        if (!cancelled) {
          setEntries(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(TRANSLATIONS[language].cloudAuthErrorToast);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, authReady, sortBy, language]);

  if (!open) return null;

  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';

  const getScoreValue = (entry: LeaderboardEntry) => {
    if (sortBy === 'bestBlitzScore') return `${entry.bestBlitzScore}`;
    if (sortBy === 'bestEndlessWave') return `${entry.bestEndlessWave}`;
    return `★ ${entry.totalStars}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-label={t.cloudModalTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
        onClick={(e) => e.stopPropagation()}
        data-testid="cloud-leaderboard-modal"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b shrink-0"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(56, 189, 248, 0.16)', color: '#38BDF8' }}
            >
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold truncate">{t.cloudModalTitle}</h2>
              <p className="text-xs truncate" style={{ color: theme.mutedTextColor }}>
                {t.cloudModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border transition-transform active:scale-95 cursor-pointer"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Cloud Auth & Backup Card */}
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
          >
            {user ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                    style={{ backgroundColor: theme.accentColor, color: accentText }}
                  >
                    {(user.displayName ?? user.email ?? 'T')[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{user.displayName || 'Stratège'}</div>
                    <div className="text-xs flex items-center gap-1.5 text-emerald-400">
                      <Cloud className="w-3.5 h-3.5" />
                      <span>{t.cloudLastSynced}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={onSyncUpload}
                    data-testid="cloud-sync-upload-btn"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: theme.accentColor, color: accentText }}
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{t.cloudSyncNowBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={onRestoreCloud}
                    data-testid="cloud-restore-btn"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                  >
                    <CloudDownload className="w-3.5 h-3.5" />
                    <span>{t.cloudRestoreBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-rose-400 cursor-pointer"
                    style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.cloudSignOutBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs leading-relaxed" style={{ color: theme.mutedTextColor }}>
                  {t.cloudOfflineHint}
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  data-testid="cloud-google-signin-btn"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shrink-0 cursor-pointer hover:brightness-110"
                  style={{ backgroundColor: theme.accentColor, color: accentText }}
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.cloudSignInBtn}</span>
                </button>
              </div>
            )}
          </div>

          {/* Leaderboard Tabs */}
          <div className="space-y-3">
            <div
              className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border"
              style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
            >
              {(
                [
                  { id: 'totalStars', label: t.leaderboardTabStars },
                  { id: 'bestBlitzScore', label: t.leaderboardTabBlitz },
                  { id: 'bestEndlessWave', label: t.leaderboardTabEndless },
                ] as const
              ).map((tab) => {
                const active = sortBy === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSortBy(tab.id)}
                    data-testid={`leaderboard-tab-${tab.id}`}
                    className="py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? theme.accentColor : 'transparent',
                      color: active ? accentText : theme.mutedTextColor,
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Leaderboard List */}
            <div
              className="rounded-2xl border overflow-hidden"
              style={{ backgroundColor: theme.canvasBg, borderColor: theme.borderColor }}
              data-testid="leaderboard-list"
            >
              {loading ? (
                <div className="p-8 text-center text-xs font-medium" style={{ color: theme.mutedTextColor }}>
                  {t.leaderboardLoading}
                </div>
              ) : loadError ? (
                <div className="p-8 text-center text-xs font-medium text-rose-400">
                  {loadError}
                </div>
              ) : entries.length === 0 ? (
                <div className="p-8 text-center text-xs font-medium" style={{ color: theme.mutedTextColor }}>
                  <Trophy className="w-7 h-7 mx-auto mb-2 opacity-50" />
                  <p>{t.leaderboardEmpty}</p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: theme.borderColor }}>
                  <div
                    className="grid grid-cols-12 px-4 py-2 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: theme.mutedTextColor }}
                  >
                    <span className="col-span-2">{t.leaderboardRankCol}</span>
                    <span className="col-span-6">{t.leaderboardPlayerCol}</span>
                    <span className="col-span-2 text-center">{t.leaderboardLevelCol}</span>
                    <span className="col-span-2 text-right">{t.leaderboardScoreCol}</span>
                  </div>
                  {entries.map((entry, idx) => {
                    const isSelf = user?.uid === entry.ownerId;
                    return (
                      <div
                        key={entry.ownerId}
                        className="grid grid-cols-12 items-center px-4 py-2.5 text-xs sm:text-sm"
                        style={{
                          backgroundColor: isSelf ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
                          borderColor: theme.borderColor,
                        }}
                      >
                        <span
                          className="col-span-2 font-mono-num font-bold"
                          style={{ color: idx < 3 ? '#FBBF24' : theme.mutedTextColor }}
                        >
                          #{idx + 1}
                        </span>
                        <div className="col-span-6 flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold truncate">{entry.displayName}</span>
                          {entry.vipPass !== 'none' && (
                            <Crown
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: entry.vipPass === 'titan' ? '#FBBF24' : '#38BDF8' }}
                            />
                          )}
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400 text-[10px] font-bold shrink-0">
                              {t.leaderboardYouBadge}
                            </span>
                          )}
                        </div>
                        <span className="col-span-2 text-center font-mono-num text-xs" style={{ color: theme.mutedTextColor }}>
                          {entry.highestLevel}
                        </span>
                        <span className="col-span-2 text-right font-mono-num font-bold" style={{ color: theme.accentColor }}>
                          {getScoreValue(entry)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

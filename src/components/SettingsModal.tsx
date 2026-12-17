import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Download, RotateCcw, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { BoardTheme, LanguageCode, PlayerProgress } from '../game/types';
import { exportProgressCode, importProgressCode } from '../game/storage';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from '../i18n/translations';

interface SettingsModalProps {
  open: boolean;
  language: LanguageCode;
  muted: boolean;
  progress: PlayerProgress;
  theme: BoardTheme;
  onClose: () => void;
  onSelectLanguage: (lang: LanguageCode) => void;
  onToggleMute: () => void;
  onImportProgress: (next: PlayerProgress) => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  language,
  muted,
  progress,
  theme,
  onClose,
  onSelectLanguage,
  onToggleMute,
  onImportProgress,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportedCode, setExportedCode] = useState<string>('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [importInput, setImportInput] = useState<string>('');
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const t = TRANSLATIONS[language];
  const accentText = theme.isDark ? '#091022' : '#FFFFFF';

  if (!open) return null;

  const handleExport = () => {
    const code = exportProgressCode(progress);
    setExportedCode(code);
    setCopiedNotice(true);
    try {
      void navigator.clipboard?.writeText(code)?.catch(() => {});
    } catch {
      // Clipboard optional in sandboxed iframes
    }
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  const handleImport = () => {
    const parsed = importProgressCode(importInput);
    if (!parsed) {
      setImportStatus('err');
      return;
    }
    onImportProgress(parsed);
    setImportInput('');
    setImportStatus('ok');
    window.setTimeout(() => setImportStatus('idle'), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border shadow-xl animate-pop-in"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ borderColor: theme.borderColor }}
        >
          <h2 className="font-display text-xl font-bold">{t.settings}</h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              setImportStatus('idle');
              onClose();
            }}
            className="p-2 rounded-xl border cursor-pointer hover:opacity-80"
            style={{ borderColor: theme.borderColor, color: theme.mutedTextColor }}
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Language Selection */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: theme.mutedTextColor }}>
              {t.language}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = lang.code === language;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onSelectLanguage(lang.code)}
                    className="px-3.5 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? theme.accentColor : theme.canvasBg,
                      borderColor: active ? theme.accentColor : theme.borderColor,
                      color: active ? accentText : theme.textColor,
                    }}
                  >
                    <span>{lang.nativeName}</span>
                    <span className="text-xs opacity-75">{lang.shortCode}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio Toggle */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">{t.audioLabel}</span>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.canvasBg,
                borderColor: theme.borderColor,
                color: theme.textColor,
              }}
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-emerald-500" />}
              <span>{muted ? t.soundOff : t.soundOn}</span>
            </button>
          </div>

          {/* Save Export / Import */}
          <div className="pt-3 border-t space-y-3" style={{ borderColor: theme.borderColor }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.mutedTextColor }}>
                {t.saveTransferTitle}
              </span>
              <button
                type="button"
                onClick={handleExport}
                data-testid="export-save-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: theme.canvasBg,
                  borderColor: theme.borderColor,
                  color: theme.accentColor,
                }}
              >
                {copiedNotice ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Download className="w-3.5 h-3.5" />}
                <span>{copiedNotice ? t.exportedCopied : t.exportSaveBtn}</span>
              </button>
            </div>

            {exportedCode && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={exportedCode}
                  data-testid="exported-save-code"
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 px-3 py-1.5 rounded-xl border text-[11px] font-mono outline-none"
                  style={{
                    backgroundColor: theme.canvasBg,
                    borderColor: theme.borderColor,
                    color: theme.textColor,
                  }}
                />
                <button
                  type="button"
                  onClick={handleExport}
                  className="p-2 rounded-xl border cursor-pointer"
                  style={{ borderColor: theme.borderColor, color: theme.mutedTextColor }}
                  aria-label={t.exportSaveBtn}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={importInput}
                onChange={(e) => {
                  setImportInput(e.target.value);
                  if (importStatus !== 'idle') setImportStatus('idle');
                }}
                placeholder={t.importPlaceholder}
                data-testid="import-save-input"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: theme.canvasBg,
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              />
              <button
                type="button"
                onClick={handleImport}
                disabled={!importInput.trim()}
                data-testid="import-save-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-45 shrink-0"
                style={{ backgroundColor: theme.accentColor, color: accentText }}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.importSaveBtn}</span>
              </button>
            </div>

            {importStatus === 'ok' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500" data-testid="import-status-ok">
                <Check className="w-3.5 h-3.5" />
                <span>{t.importSuccess}</span>
              </p>
            )}
            {importStatus === 'err' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-500" data-testid="import-status-err">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{t.importError}</span>
              </p>
            )}
          </div>

          {/* Reset Progress */}
          <div className="pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: theme.borderColor }}>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetProgress}</span>
              </button>
            ) : (
              <div className="w-full flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-rose-500">{t.resetConfirm}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                    style={{ borderColor: theme.borderColor }}
                  >
                    {t.close}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

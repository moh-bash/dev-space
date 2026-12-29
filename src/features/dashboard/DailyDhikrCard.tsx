import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, RefreshCw, Settings2 } from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import { getDailyDhikr, getDhikrDisplayText, getNextDhikr } from '@/src/lib/dhikr';
import { t } from '@/src/lib/i18n';

export const DailyDhikrCard: React.FC = () => {
  const { preferences, openSettingsTab, addToast } = useAppStore();
  const lang = preferences.language ?? 'en';
  const copy = t(lang);

  const enabled = preferences.dhikrEnabled ?? true;
  const mode = preferences.dhikrMode ?? 'both';
  const customText = preferences.dhikrCustomText?.trim() ?? '';
  const customSource = preferences.dhikrCustomSource?.trim() ?? '';

  const initialDaily = useMemo(() => getDailyDhikr(mode), [mode]);
  const [currentId, setCurrentId] = useState<string>(initialDaily.id);
  const [copied, setCopied] = useState(false);

  if (!enabled) return null;

  const isCustom = mode === 'custom' && customText.length > 0;
  // Use clean deterministic selection for the currently selected id
  const display = isCustom
    ? { text: customText, source: customSource }
    : (() => {
        const daily = getDailyDhikr(mode);
        let item = daily;
        if (currentId !== daily.id) {
          let probe = daily;
          for (let i = 0; i < 20; i++) {
            probe = getNextDhikr(mode, probe.id);
            if (probe.id === currentId) {
              item = probe;
              break;
            }
          }
        }
        return getDhikrDisplayText(item, lang);
      })();

  const handleNext = () => {
    const next = getNextDhikr(mode, currentId);
    setCurrentId(next.id);
  };

  const handleCopy = () => {
    const full = display.source ? `${display.text} — ${display.source}` : display.text;
    void navigator.clipboard?.writeText(full);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
    addToast({ title: copy.dhikrCopied, variant: 'success' });
  };

  return (
    <section
      aria-label={copy.dhikrSettingsTitle}
      className="mx-auto w-full max-w-3xl text-center"
    >
      <div className="ds-glass group relative inline-flex max-w-full flex-col items-center gap-1 rounded-2xl px-5 py-2.5">
        <div className="flex items-center justify-center gap-2">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)] opacity-85" />
          <p className="text-xs sm:text-sm font-medium leading-relaxed text-[var(--text-primary)]">
            {display.text}
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] text-[var(--text-muted)]">
          {display.source && <span>{display.source}</span>}
          <div className="flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
            {!isCustom && (
              <button
                type="button"
                onClick={handleNext}
                title={copy.dhikrNext}
                aria-label={copy.dhikrNext}
                className="rounded p-1 hover:bg-white/10 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              title={copy.dhikrCopy}
              aria-label={copy.dhikrCopy}
              className="rounded p-1 hover:bg-white/10 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              {copied ? (
                <Check className="h-3 w-3 text-[var(--status-success)]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openSettingsTab('prayer')}
              title={copy.dhikrSettingsTitle}
              aria-label={copy.dhikrSettingsTitle}
              className="rounded p-1 hover:bg-white/10 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <Settings2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

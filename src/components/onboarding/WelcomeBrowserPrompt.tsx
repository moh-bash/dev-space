import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Chrome,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Languages,
  LocateFixed,
  MapPin,
  Puzzle,
  Sparkles,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  DEVSPACE_PUBLIC_URL,
  downloadChromeRedirectHtml,
  downloadChromeRedirectManifestJson,
} from '@/src/lib/chromeExtension';
import { POPULAR_COUNTRIES, detectUserLocation } from '@/src/lib/prayerTimes';
import { t } from '@/src/lib/i18n';
import { Button, Input } from '@/src/components/ui/Primitives';
import { isEscapeShortcut } from '@/src/lib/keyboard';
import { PWAInstallButton } from '@/src/components/ui/PWAInstallButton';

export const BROWSER_PROMPT_STORAGE_KEY = 'devspace.browserPromptSeen';

type PromptStep = 'choice' | 'guide';
type GuideTab = 'start-page' | 'new-tab';

export const WelcomeBrowserPrompt: React.FC = () => {
  const {
    preferences,
    updatePreferences,
    setLanguage,
    browserPromptOpen,
    setBrowserPromptOpen,
    addToast,
  } = useAppStore();

  const [step, setStep] = useState<PromptStep>('choice');
  const [guideTab, setGuideTab] = useState<GuideTab>('start-page');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [detectingLoc, setDetectingLoc] = useState(false);

  const lang = preferences.language ?? 'en';
  const isAr = lang === 'ar';
  const copy = t(lang);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const prayerCountry = preferences.prayerCountry || 'Saudi Arabia';
  const prayerCity = preferences.prayerCity || 'Makkah';
  const matchedCountry = POPULAR_COUNTRIES.find(
    (c) => c.country.toLowerCase() === prayerCountry.trim().toLowerCase(),
  );

  const handleAutoDetect = async () => {
    setDetectingLoc(true);
    try {
      const loc = await detectUserLocation();
      await updatePreferences({
        prayerLocationMode: 'auto',
        prayerLat: loc.lat,
        prayerLon: loc.lon,
        prayerCity: loc.city || prayerCity,
        prayerCountry: loc.country || prayerCountry,
      });
      addToast({
        title: isAr ? 'تم تحديد موقعك' : 'Location detected',
        description: loc.city
          ? `${loc.city}${loc.country ? `, ${loc.country}` : ''}`
          : `${loc.lat}, ${loc.lon}`,
        variant: 'success',
      });
    } catch {
      addToast({
        title: isAr ? 'تعذر تحديد الموقع تلقائياً' : 'Unable to detect location',
        description: isAr
          ? 'يمكنك اختيار الدولة والمدينة يدوياً.'
          : 'You can enter your country and city manually.',
        variant: 'warning',
      });
    } finally {
      setDetectingLoc(false);
    }
  };

  // Automatically ask first-time visitors if they want to add DevSpace to their browser
  useEffect(() => {
    try {
      const seen = localStorage.getItem(BROWSER_PROMPT_STORAGE_KEY);
      if (!seen) {
        setBrowserPromptOpen(true);
      }
    } catch {
      // Ignore storage access errors (e.g., restricted incognito policies)
    }
  }, [setBrowserPromptOpen]);

  const closeAndRemember = (value: 'dismissed' | 'configured') => {
    try {
      localStorage.setItem(BROWSER_PROMPT_STORAGE_KEY, value);
    } catch {
      // Ignore storage write errors
    }
    setBrowserPromptOpen(false);
    setStep('choice');
  };

  useEffect(() => {
    if (!browserPromptOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEscapeShortcut(e)) {
        closeAndRemember('dismissed');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!browserPromptOpen) return null;

  const copyText = (text: string, key: string, toastTitle?: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
    addToast({
      title: toastTitle ?? copy.chromeCopied,
      description: text,
      variant: 'success',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="devspace-welcome-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
        {/* Top bar controls inside prompt: Language switcher & Close */}
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="flex items-center gap-2">
            <img src="/icon.svg" alt="DevSpace" className="h-6 w-6 rounded-md" />
            <span className="font-display text-xs font-semibold tracking-tight text-[var(--text-primary)]">
              DevSpace
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void setLanguage(isAr ? 'en' : 'ar')}
              aria-label={copy.switchLanguage}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)]/70 px-2.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50 cursor-pointer transition-colors"
            >
              <Languages className="h-3 w-3" />
              <span>{isAr ? 'English' : 'العربية'}</span>
            </button>
            <button
              type="button"
              onClick={() => closeAndRemember('dismissed')}
              aria-label={copy.dismiss}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {step === 'choice' ? (
          <div className="p-6 pt-5 space-y-5">
            <div className="space-y-2 text-center">
              <h2
                id="devspace-welcome-title"
                className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]"
              >
                {copy.welcomeTitle}
              </h2>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                {copy.welcomeDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStep('guide')}
                className="group flex flex-col items-start gap-2.5 rounded-xl border border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/12 p-4 text-start hover:bg-[var(--accent-primary)]/18 hover:border-[var(--accent-primary)] cursor-pointer transition-all"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shadow-sm">
                  <Chrome className="h-4.5 w-4.5" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {copy.welcomeAddToBrowser}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {copy.welcomeAddToBrowserHint}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => closeAndRemember('dismissed')}
                className="group flex flex-col items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]/70 p-4 text-start hover:border-[var(--border-strong)] hover:bg-[var(--bg-card)] cursor-pointer transition-all"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-default)]">
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {copy.welcomeTryHere}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {copy.welcomeTryHereHint}
                  </p>
                </div>
              </button>
            </div>

            {/* Optional Prayer Location Setup right in the Welcome Prompt */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span>{copy.welcomeLocationTitle}</span>
                </div>
                <button
                  type="button"
                  disabled={detectingLoc}
                  onClick={() => void handleAutoDetect()}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-[11px] font-medium text-[var(--accent-primary)] hover:border-[var(--accent-primary)]/50 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <LocateFixed className={`h-3 w-3 ${detectingLoc ? 'animate-spin' : ''}`} />
                  <span>{detectingLoc ? copy.prayerDetecting : copy.prayerDetectLocation}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input
                  list="welcome-countries"
                  value={prayerCountry}
                  aria-label={copy.prayerCountryLabel}
                  placeholder={copy.prayerCountryLabel}
                  onChange={(e) => {
                    const val = e.target.value;
                    const preset = POPULAR_COUNTRIES.find(
                      (c) => c.country.toLowerCase() === val.trim().toLowerCase(),
                    );
                    void updatePreferences({
                      prayerLocationMode: 'manual',
                      prayerCountry: val,
                      ...(preset ? { prayerMethod: preset.defaultMethod } : {}),
                    });
                  }}
                  className="h-8 text-xs"
                />
                <datalist id="welcome-countries">
                  {POPULAR_COUNTRIES.map((c) => (
                    <option key={c.country} value={c.country}>
                      {isAr ? c.nameAr : c.country}
                    </option>
                  ))}
                </datalist>

                <Input
                  list="welcome-cities"
                  value={prayerCity}
                  aria-label={copy.prayerCityLabel}
                  placeholder={copy.prayerCityLabel}
                  onChange={(e) =>
                    void updatePreferences({
                      prayerLocationMode: 'manual',
                      prayerCity: e.target.value,
                    })
                  }
                  className="h-8 text-xs"
                />
                <datalist id="welcome-cities">
                  {(matchedCountry?.cities ?? []).map((ct) => (
                    <option key={ct.name} value={ct.name}>
                      {isAr ? ct.nameAr : ct.name}
                    </option>
                  ))}
                </datalist>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{copy.welcomeNoStoreNote}</span>
            </div>
          </div>
        ) : (
          <div className="p-6 pt-4 space-y-4">
            <div className="space-y-1">
              <h2
                id="devspace-welcome-title"
                className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
              >
                {copy.welcomeGuideTitle}
              </h2>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1.5">
                <a
                  href={DEVSPACE_PUBLIC_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 flex-1 items-center gap-1.5 truncate font-mono text-[11px] text-[var(--accent-primary)] hover:underline"
                  dir="ltr"
                >
                  <span className="truncate">{DEVSPACE_PUBLIC_URL}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[11px]"
                  onClick={() => copyText(DEVSPACE_PUBLIC_URL, 'url')}
                >
                  {copiedKey === 'url' ? (
                    <Check className="h-3 w-3 text-[var(--status-success)]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedKey === 'url' ? copy.chromeCopied : copy.chromeCopyUrl}
                </Button>
              </div>
            </div>

            {/* Method Toggle Tabs */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1">
              <button
                type="button"
                onClick={() => setGuideTab('start-page')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  guideTab === 'start-page'
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Chrome className="h-3.5 w-3.5" />
                <span>{copy.welcomeTabStartPage}</span>
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('new-tab')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  guideTab === 'new-tab'
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Puzzle className="h-3.5 w-3.5" />
                <span>{copy.welcomeTabNewTab}</span>
              </button>
            </div>

            {guideTab === 'start-page' ? (
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]/60 p-4 space-y-3">
                <ol className="list-decimal space-y-1.5 ps-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.welcomeStartSteps.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ol>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      copyText('chrome://settings/onStartup', 'startup', copy.chromeCopied)
                    }
                  >
                    {copiedKey === 'startup' ? (
                      <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copy.chromeSettingsStartup}
                  </Button>
                  <PWAInstallButton />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]/60 p-4 space-y-3">
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {copy.welcomeRedirectDesc}
                </p>
                <ol className="list-decimal space-y-1 ps-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.welcomeRedirectSteps.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ol>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      downloadChromeRedirectManifestJson();
                      addToast({
                        title: isAr ? 'تم تحميل manifest.json' : 'manifest.json downloaded',
                        variant: 'success',
                      });
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {copy.chromeDownloadRedirectManifest}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      downloadChromeRedirectHtml(DEVSPACE_PUBLIC_URL);
                      addToast({
                        title: isAr ? 'تم تحميل newtab.html' : 'newtab.html downloaded',
                        variant: 'success',
                      });
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {copy.chromeDownloadRedirectHtml}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      copyText('chrome://extensions', 'extensions', copy.chromeCopied)
                    }
                  >
                    {copiedKey === 'extensions' ? (
                      <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copy.chromeSettingsExtensions}
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <Button size="sm" variant="ghost" onClick={() => setStep('choice')}>
                <BackIcon className="h-3.5 w-3.5" />
                {copy.welcomeGuideBack}
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => closeAndRemember('configured')}
              >
                {copy.welcomeStartUsing}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

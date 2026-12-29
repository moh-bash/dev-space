import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  LocateFixed,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAppStore } from '@/src/stores/appStore';
import {
  POPULAR_COUNTRIES,
  PRAYER_METHODS,
  detectUserLocation,
} from '@/src/lib/prayerTimes';
import {
  ADHAN_VOICES,
  playAdhan,
  stopAdhan,
  subscribeAdhanPlaying,
  validateAudioFile,
} from '@/src/lib/adhanAudio';
import { readFileAsDataUrl } from '@/src/lib/wallpapers';
import { t } from '@/src/lib/i18n';
import { Button, Input } from '@/src/components/ui/Primitives';
import type { AdhanVoiceId, DhikrMode } from '@/src/types';

export const PrayerDhikrSettings: React.FC = () => {
  const {
    preferences,
    customAdhanAudio,
    updatePreferences,
    addCustomAdhanAudio,
    deleteCustomAdhanAudio,
    addToast,
  } = useAppStore();

  const lang = preferences.language ?? 'en';
  const isAr = lang === 'ar';
  const copy = t(lang);

  const [detecting, setDetecting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => subscribeAdhanPlaying(setPlaying), []);

  const prayerEnabled = preferences.prayerEnabled ?? true;
  const country = preferences.prayerCountry || 'Saudi Arabia';
  const city = preferences.prayerCity || 'Makkah';
  const method = preferences.prayerMethod ?? 4;
  const school = preferences.prayerSchool ?? 0;
  const adhanEnabled = preferences.adhanEnabled ?? true;
  const adhanVoice: AdhanVoiceId = preferences.adhanVoice ?? 'makkah';
  const adhanVolume = preferences.adhanVolume ?? 0.85;
  const customAudioId = preferences.adhanCustomAudioId;

  const dhikrEnabled = preferences.dhikrEnabled ?? true;
  const dhikrMode: DhikrMode = preferences.dhikrMode ?? 'both';
  const dhikrCustomText = preferences.dhikrCustomText ?? '';
  const dhikrCustomSource = preferences.dhikrCustomSource ?? '';

  const matchedCountry = useMemo(
    () =>
      POPULAR_COUNTRIES.find(
        (c) => c.country.toLowerCase() === country.trim().toLowerCase(),
      ),
    [country],
  );

  const activeCustomAudio = useMemo(
    () => customAdhanAudio.find((a) => a.id === customAudioId) ?? customAdhanAudio[0] ?? null,
    [customAdhanAudio, customAudioId],
  );

  const handleDetectLocation = async () => {
    setDetecting(true);
    try {
      const loc = await detectUserLocation();
      await updatePreferences({
        prayerLocationMode: 'auto',
        prayerLat: loc.lat,
        prayerLon: loc.lon,
        prayerCity: loc.city || city,
        prayerCountry: loc.country || country,
      });
      addToast({
        title: isAr ? 'تم تحديد موقعك بنجاح' : 'Location detected',
        description: loc.city
          ? `${loc.city}${loc.country ? `, ${loc.country}` : ''}`
          : `${loc.lat}, ${loc.lon}`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: isAr ? 'تعذر تحديد الموقع تلقائياً' : 'Unable to detect location',
        description:
          err instanceof Error
            ? err.message
            : isAr
              ? 'يرجى السماح بالوصول للموقع أو اختيار المدينة يدوياً.'
              : 'Allow browser location permission or enter your city manually.',
        variant: 'warning',
      });
    } finally {
      setDetecting(false);
    }
  };

  const handleUploadAudio = async (file?: File) => {
    if (!file) return;
    setAudioError(null);
    const check = validateAudioFile(file);
    if (!check.valid) {
      setAudioError(check.reason ?? 'Invalid audio file.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await addCustomAdhanAudio({
        name: file.name,
        mimeType: file.type || 'audio/mpeg',
        dataUrl,
        sizeBytes: file.size,
      });
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Unable to read audio file.');
    }
  };

  const handlePreview = async () => {
    if (playing) {
      stopAdhan();
      return;
    }
    const res = await playAdhan({
      voiceId: adhanVoice,
      volume: adhanVolume,
      customAudio: activeCustomAudio,
    });
    if (res.usedFallback) {
      addToast({
        title: isAr ? 'تم تشغيل نغمة التنبيه البديلة' : 'Offline chime fallback played',
        variant: 'info',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Prayer Times Location & Calculation */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {copy.prayerTabLabel}
            </h2>
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={prayerEnabled}
              onChange={(e) => void updatePreferences({ prayerEnabled: e.target.checked })}
            />
            {copy.prayerShowOnStart}
          </label>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-secondary)]">{copy.prayerSourceNote}</span>
            <Button
              size="sm"
              variant="secondary"
              disabled={detecting}
              onClick={() => void handleDetectLocation()}
            >
              <LocateFixed className={`h-3.5 w-3.5 ${detecting ? 'animate-spin' : ''}`} />
              {detecting ? copy.prayerDetecting : copy.prayerDetectLocation}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">{copy.prayerCountryLabel}</span>
              <Input
                list="devspace-countries"
                value={country}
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
                placeholder="Saudi Arabia"
                className="mt-1"
              />
              <datalist id="devspace-countries">
                {POPULAR_COUNTRIES.map((c) => (
                  <option key={c.country} value={c.country}>
                    {isAr ? c.nameAr : c.country}
                  </option>
                ))}
              </datalist>
            </label>

            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">{copy.prayerCityLabel}</span>
              <Input
                list="devspace-cities"
                value={city}
                onChange={(e) =>
                  void updatePreferences({
                    prayerLocationMode: 'manual',
                    prayerCity: e.target.value,
                  })
                }
                placeholder="Makkah"
                className="mt-1"
              />
              <datalist id="devspace-cities">
                {(matchedCountry?.cities ?? []).map((ct) => (
                  <option key={ct.name} value={ct.name}>
                    {isAr ? ct.nameAr : ct.name}
                  </option>
                ))}
              </datalist>
            </label>

            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">{copy.prayerMethodLabel}</span>
              <select
                value={method}
                onChange={(e) => void updatePreferences({ prayerMethod: Number(e.target.value) })}
                className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                {PRAYER_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {isAr ? m.nameAr : m.nameEn}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">{copy.prayerSchoolLabel}</span>
              <select
                value={school}
                onChange={(e) =>
                  void updatePreferences({ prayerSchool: Number(e.target.value) === 1 ? 1 : 0 })
                }
                className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                <option value={0}>{copy.prayerSchoolStandard}</option>
                <option value={1}>{copy.prayerSchoolHanafi}</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Adhan Audio */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {copy.adhanTitle}
            </h3>
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={adhanEnabled}
              onChange={(e) => void updatePreferences({ adhanEnabled: e.target.checked })}
            />
            {copy.adhanEnableToggle}
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs">
            <span className="text-[var(--text-secondary)]">{copy.adhanVoiceLabel}</span>
            <select
              value={adhanVoice}
              onChange={(e) =>
                void updatePreferences({ adhanVoice: e.target.value as AdhanVoiceId })
              }
              className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              {ADHAN_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {isAr ? v.labelAr : v.labelEn}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-2">
            <label className="flex-1 text-xs">
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>{copy.adhanVolumeLabel}</span>
                <span className="font-mono">{Math.round(adhanVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={adhanVolume}
                onChange={(e) => void updatePreferences({ adhanVolume: Number(e.target.value) })}
                className="mt-2.5 w-full accent-[var(--accent-primary)]"
              />
            </label>
            <Button
              size="sm"
              variant={playing ? 'danger' : 'primary'}
              onClick={() => void handlePreview()}
            >
              {playing ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? copy.adhanStop : copy.adhanTestPlay}
            </Button>
          </div>
        </div>

        {/* Custom Adhan Audio Upload */}
        <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                {copy.adhanUploadCustom}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{copy.adhanUploadHint}</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadAudio(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {copy.adhanUploadCustom}
            </Button>
          </div>

          {audioError && <p className="text-xs text-[var(--status-error)]">{audioError}</p>}

          {customAdhanAudio.length === 0 ? (
            <p className="text-[11px] text-[var(--text-muted)]">{copy.adhanNoCustomYet}</p>
          ) : (
            <div className="space-y-1.5">
              {customAdhanAudio.map((item) => {
                const selected = adhanVoice === 'custom' && customAudioId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void updatePreferences({
                          adhanVoice: 'custom',
                          adhanCustomAudioId: item.id,
                          adhanEnabled: true,
                        })
                      }
                      className="flex-1 truncate text-start text-[var(--text-primary)] cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <span className="shrink-0 text-[10px] text-[var(--text-muted)] font-mono">
                      {(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => void deleteCustomAdhanAudio(item.id)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quran Verse & Dhikr Customization */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {copy.dhikrSettingsTitle}
            </h3>
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={dhikrEnabled}
              onChange={(e) => void updatePreferences({ dhikrEnabled: e.target.checked })}
            />
            {copy.dhikrShowToggle}
          </label>
        </div>

        <label className="block text-xs">
          <span className="text-[var(--text-secondary)]">{copy.dhikrModeLabel}</span>
          <select
            value={dhikrMode}
            onChange={(e) => void updatePreferences({ dhikrMode: e.target.value as DhikrMode })}
            className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)]"
          >
            <option value="both">{copy.dhikrModeBoth}</option>
            <option value="quran">{copy.dhikrModeQuran}</option>
            <option value="dhikr">{copy.dhikrModeDhikr}</option>
            <option value="custom">{copy.dhikrModeCustom}</option>
          </select>
        </label>

        {dhikrMode === 'custom' && (
          <div className="grid grid-cols-1 gap-3">
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">{copy.dhikrCustomTextLabel}</span>
              <textarea
                rows={2}
                value={dhikrCustomText}
                onChange={(e) => void updatePreferences({ dhikrCustomText: e.target.value })}
                placeholder={copy.dhikrCustomTextPlaceholder}
                className="mt-1 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-card)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
            </label>
            <label className="text-xs">
              <span className="text-[var(--text-secondary)]">{copy.dhikrCustomSourceLabel}</span>
              <Input
                value={dhikrCustomSource}
                onChange={(e) => void updatePreferences({ dhikrCustomSource: e.target.value })}
                placeholder={copy.dhikrCustomSourcePlaceholder}
                className="mt-1"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

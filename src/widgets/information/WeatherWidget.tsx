import React, { useEffect, useState } from 'react';
import { Cloud, CloudLightning, CloudRain, CloudSnow, MapPin, Search, Sun, Wind } from 'lucide-react';
import {
  describeWeatherCode,
  fetchWeatherForecast,
  searchWeatherCities,
  type GeocodingCity,
  type WeatherForecast,
} from '@/src/integrations/weather';
import { useAppStore } from '@/src/stores/appStore';
import { ErrorState, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface WeatherWidgetSettings extends Record<string, unknown> {
  unit?: 'C' | 'F';
}

function WeatherGlyph({ kind }: { kind: 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' }) {
  if (kind === 'sun') return <Sun className="h-7 w-7 text-[var(--status-warning)]" />;
  if (kind === 'rain') return <CloudRain className="h-7 w-7 text-[var(--accent-cyan)]" />;
  if (kind === 'snow') return <CloudSnow className="h-7 w-7 text-[var(--text-primary)]" />;
  if (kind === 'storm') return <CloudLightning className="h-7 w-7 text-[var(--accent-secondary)]" />;
  return <Cloud className="h-7 w-7 text-[var(--text-secondary)]" />;
}

export const WeatherWidget: React.FC<WidgetProps<WeatherWidgetSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const unit = settings.unit ?? 'C';

  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<GeocodingCity[]>([]);

  const loadForecast = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWeatherForecast(preferences.weatherLat, preferences.weatherLon, force);
      setForecast(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch weather');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadForecast(refreshSignal > 0);
  }, [preferences.weatherLat, preferences.weatherLon, refreshSignal]);

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cityQuery.trim().length < 2) return;
    try {
      const matches = await searchWeatherCities(cityQuery);
      setCityResults(matches);
    } catch {
      setCityResults([]);
    }
  };

  const selectCity = async (city: GeocodingCity) => {
    await updatePreferences({
      weatherCity: city.name,
      weatherLat: city.latitude,
      weatherLon: city.longitude,
    });
    setSearching(false);
    setCityQuery('');
    setCityResults([]);
  };

  const requestLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void updatePreferences({
          weatherCity: 'Current Location',
          weatherLat: pos.coords.latitude,
          weatherLon: pos.coords.longitude,
        });
      },
      () => {
        setError('Location permission denied. Use city search instead.');
      },
    );
  };

  const fmtTemp = (c: number) =>
    unit === 'F' ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`;

  if (loading && !forecast) return <SkeletonRows rows={3} />;
  if (error && !forecast) return <ErrorState message={error} onRetry={() => void loadForecast(true)} />;
  if (!forecast) return null;

  const condition = describeWeatherCode(forecast.current.weather_code);

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSearching(!searching)}
          className="flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer truncate"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
          <span className="truncate">{preferences.weatherCity}</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={requestLocation}
            title="Use browser location"
            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            Locate
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ unit: unit === 'C' ? 'F' : 'C' })}
            className="font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            °{unit}
          </button>
        </div>
      </div>

      {searching ? (
        <div className="space-y-1.5">
          <form onSubmit={handleCitySearch} className="flex gap-1">
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Search city..."
              className="h-7 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              aria-label="Search city"
              className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-white cursor-pointer"
            >
              <Search className="h-3 w-3" />
            </button>
          </form>
          {cityResults.length > 0 && (
            <ul className="max-h-24 space-y-1 overflow-y-auto">
              {cityResults.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void selectCity(c)}
                    className="w-full rounded px-2 py-1 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                  >
                    {c.name}
                    {c.admin1 ? `, ${c.admin1}` : ''} {c.country ? `· ${c.country}` : ''}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <WeatherGlyph kind={condition.kind} />
              <div>
                <p className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                  {fmtTemp(forecast.current.temperature_2m)}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{condition.label}</p>
              </div>
            </div>
            <div className="text-right text-[11px] text-[var(--text-muted)] tabular-nums">
              <div className="flex items-center justify-end gap-1">
                <Wind className="h-3 w-3" />
                <span>{Math.round(forecast.current.wind_speed_10m)} km/h</span>
              </div>
              <div>Humidity {forecast.current.relative_humidity_2m}%</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 border-t border-[var(--border-subtle)] pt-2 text-center">
            {forecast.daily.time.slice(1, 4).map((day, idx) => (
              <div key={day} className="text-[11px] tabular-nums">
                <div className="text-[var(--text-muted)]">
                  {new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className="font-mono text-[var(--text-primary)]">
                  {fmtTemp(forecast.daily.temperature_2m_max[idx + 1] ?? 0)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

import { z } from 'zod';
import { fetchWithCache, type IntegrationResult } from '../client';

const WEATHER_TTL_MS = 30 * 60 * 1000;

const OpenMeteoForecastSchema = z.object({
  current: z.object({
    temperature_2m: z.number(),
    relative_humidity_2m: z.number(),
    apparent_temperature: z.number(),
    weather_code: z.number(),
    wind_speed_10m: z.number(),
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number()),
    temperature_2m_max: z.array(z.number()),
    temperature_2m_min: z.array(z.number()),
  }),
});

export type WeatherForecast = z.infer<typeof OpenMeteoForecastSchema>;

const GeocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        country: z.string().optional().default(''),
        admin1: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
      }),
    )
    .optional()
    .default([]),
});

export type GeocodingCity = z.infer<typeof GeocodingResponseSchema>['results'][number];

export function describeWeatherCode(code: number): { label: string; kind: 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' } {
  if (code === 0) return { label: 'Clear sky', kind: 'sun' };
  if (code <= 3) return { label: 'Partly cloudy', kind: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Foggy', kind: 'cloud' };
  if (code >= 51 && code <= 67) return { label: 'Rain', kind: 'rain' };
  if (code >= 71 && code <= 77) return { label: 'Snow', kind: 'snow' };
  if (code >= 80 && code <= 82) return { label: 'Showers', kind: 'rain' };
  if (code >= 95) return { label: 'Thunderstorm', kind: 'storm' };
  return { label: 'Cloudy', kind: 'cloud' };
}

export async function fetchWeatherForecast(
  lat: number,
  lon: number,
  forceRefresh = false,
): Promise<IntegrationResult<WeatherForecast>> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`;
  return fetchWithCache({
    key: `weather:${lat.toFixed(2)},${lon.toFixed(2)}`,
    url,
    ttlMs: WEATHER_TTL_MS,
    schema: OpenMeteoForecastSchema,
    forceRefresh,
  });
}

export async function searchWeatherCities(query: string): Promise<GeocodingCity[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`;
  const res = await fetchWithCache({
    key: `geo:${q.toLowerCase()}`,
    url,
    ttlMs: 24 * 60 * 60 * 1000,
    schema: GeocodingResponseSchema,
  });
  return res.data.results;
}

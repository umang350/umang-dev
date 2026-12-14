// Tokyo weather from Open-Meteo (free, no API key). Called by the server only.
import { cached, fetchWithTimeout } from "./cache";
import type { Weather } from "../live";

const LAT = Number(process.env.DASH_WEATHER_LAT ?? 35.6895);
const LON = Number(process.env.DASH_WEATHER_LON ?? 139.6917);
const TZ = "Asia/Tokyo";

export function describeCode(code: number): { label: string; kind: Weather["now"]["kind"] } {
  if (code === 0) return { label: "Clear", kind: "clear" };
  if (code <= 2) return { label: "Partly cloudy", kind: "partly" };
  if (code === 3) return { label: "Overcast", kind: "cloud" };
  if (code === 45 || code === 48) return { label: "Fog", kind: "fog" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", kind: "rain" };
  if (code >= 61 && code <= 67) return { label: code >= 65 ? "Heavy rain" : "Rain", kind: "rain" };
  if (code >= 71 && code <= 77) return { label: "Snow", kind: "snow" };
  if (code >= 80 && code <= 82) return { label: "Showers", kind: "rain" };
  if (code >= 85 && code <= 86) return { label: "Snow showers", kind: "snow" };
  if (code >= 95) return { label: "Thunderstorm", kind: "storm" };
  return { label: "Cloudy", kind: "cloud" };
}

export function getWeather(): Promise<Weather> {
  return cached("weather", 15 * 60_000, async () => {
    const url = "https://api.open-meteo.com/v1/forecast?" + new URLSearchParams({
      latitude: String(LAT), longitude: String(LON), timezone: TZ, forecast_days: "2",
      current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m",
      hourly: "temperature_2m,precipitation_probability,weather_code",
      daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,sunrise,sunset",
    });
    const res = await fetchWithTimeout(url);
    if (!res.ok) throw new Error(`weather ${res.status}`);
    const j = await res.json();
    const nowLocal: string = j.current.time; // "2026-12-14T13:00" in Tokyo
    const startIdx = Math.max(0, (j.hourly.time as string[]).findIndex((t) => t >= nowLocal.slice(0, 13)));
    const hours = (j.hourly.time as string[]).slice(startIdx, startIdx + 12).map((t, i) => ({
      time: t.slice(11, 16),
      temp: Math.round(j.hourly.temperature_2m[startIdx + i]),
      rain: j.hourly.precipitation_probability[startIdx + i] ?? 0,
      kind: describeCode(j.hourly.weather_code[startIdx + i]).kind,
    }));
    const today = {
      max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]),
      rain: j.daily.precipitation_probability_max[0] ?? 0,
      sunrise: String(j.daily.sunrise[0]).slice(11, 16), sunset: String(j.daily.sunset[0]).slice(11, 16),
    };
    const tomorrow = {
      max: Math.round(j.daily.temperature_2m_max[1]), min: Math.round(j.daily.temperature_2m_min[1]),
      rain: j.daily.precipitation_probability_max[1] ?? 0, ...describeCode(j.daily.weather_code[1]),
    };
    return {
      now: {
        temp: Math.round(j.current.temperature_2m), feels: Math.round(j.current.apparent_temperature),
        humidity: j.current.relative_humidity_2m, wind: Math.round(j.current.wind_speed_10m),
        ...describeCode(j.current.weather_code),
      },
      today, tomorrow, hours, fetchedAt: new Date().toISOString(),
    };
  });
}

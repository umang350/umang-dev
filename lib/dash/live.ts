// Shapes of the live data the server fetches for /dash (weather, calendar,
// creator stats). Types only, safe to import in the browser.

export type WeatherKind = "clear" | "partly" | "cloud" | "fog" | "rain" | "snow" | "storm";

export type Weather = {
  now: { temp: number; feels: number; humidity: number; wind: number; label: string; kind: WeatherKind };
  today: { max: number; min: number; rain: number; sunrise: string; sunset: string };
  tomorrow: { max: number; min: number; rain: number; label: string; kind: WeatherKind };
  hours: { time: string; temp: number; rain: number; kind: WeatherKind }[];
  fetchedAt: string;
};

export type CalEvent = {
  id: string;
  title: string;
  start: string; // ISO instant
  end: string; // ISO instant
  date: string; // YYYY-MM-DD in Tokyo
  allDay: boolean;
  location?: string;
  calendar: number; // index of the calendar URL it came from
};

export type Calendar = { configured: boolean; events: CalEvent[]; error?: string };

export type Creator = {
  youtube: null | {
    subscribers: number; views: number; videos: number;
    recent: { id: string; title: string; publishedAt: string; views: number; likes: number; thumb: string }[];
  };
  substack: { title: string; href: string; date: string }[];
  github: null | { followers: number; stars: number };
  fetchedAt: string;
};

export type Live = {
  weather: Weather | null;
  calendar: Calendar;
  creator: Creator | null;
};

// Creator numbers, using the same keys the public /stats page already uses
// (GOOGLE_API_KEY, YOUTUBE_CHANNEL_ID) plus the public Substack feed.
import { cached, fetchWithTimeout } from "./cache";
import { getSubstackPosts } from "../../substack";
import type { Creator } from "../live";

async function youtube(): Promise<Creator["youtube"]> {
  const key = process.env.GOOGLE_API_KEY;
  const id = process.env.YOUTUBE_CHANNEL_ID;
  if (!key || !id) return null;
  const base = "https://www.googleapis.com/youtube/v3";
  const ch = await (await fetchWithTimeout(`${base}/channels?part=statistics&id=${encodeURIComponent(id)}&key=${key}`)).json();
  const st = ch?.items?.[0]?.statistics;
  if (!st) return null;
  const uploads = id.startsWith("UC") ? `UU${id.slice(2)}` : null;
  let recent: NonNullable<Creator["youtube"]>["recent"] = [];
  if (uploads) {
    const pl = await (await fetchWithTimeout(`${base}/playlistItems?part=snippet,contentDetails&maxResults=6&playlistId=${uploads}&key=${key}`)).json();
    const items: any[] = pl?.items ?? [];
    const ids = items.map((i) => i.contentDetails.videoId).join(",");
    const stats = ids ? await (await fetchWithTimeout(`${base}/videos?part=statistics&id=${ids}&key=${key}`)).json() : { items: [] };
    recent = items.map((i) => {
      const s = stats.items?.find((x: any) => x.id === i.contentDetails.videoId)?.statistics ?? {};
      return {
        id: i.contentDetails.videoId, title: i.snippet.title, publishedAt: i.contentDetails.videoPublishedAt ?? i.snippet.publishedAt,
        views: Number(s.viewCount ?? 0), likes: Number(s.likeCount ?? 0),
        thumb: i.snippet.thumbnails?.medium?.url ?? i.snippet.thumbnails?.default?.url ?? "",
      };
    });
  }
  return { subscribers: Number(st.subscriberCount ?? 0), views: Number(st.viewCount ?? 0), videos: Number(st.videoCount ?? 0), recent };
}

async function github(): Promise<Creator["github"]> {
  const u = await fetchWithTimeout("https://api.github.com/users/umang350", 6000, { headers: { "User-Agent": "umang.dev" } });
  if (!u.ok) return null;
  const repos = await fetchWithTimeout("https://api.github.com/users/umang350/repos?per_page=100", 6000, { headers: { "User-Agent": "umang.dev" } });
  const list: any[] = repos.ok ? await repos.json() : [];
  return { followers: (await u.json()).followers ?? 0, stars: list.filter((r) => !r.fork).reduce((a, r) => a + (r.stargazers_count ?? 0), 0) };
}

export function getCreator(): Promise<Creator> {
  return cached("creator", 30 * 60_000, async () => {
    const [yt, ss, gh] = await Promise.allSettled([youtube(), getSubstackPosts(4), github()]);
    return {
      youtube: yt.status === "fulfilled" ? yt.value : null,
      substack: ss.status === "fulfilled" ? ss.value.map((p) => ({ title: p.title, href: p.href, date: p.date })) : [],
      github: gh.status === "fulfilled" ? gh.value : null,
      fetchedAt: new Date().toISOString(),
    };
  });
}

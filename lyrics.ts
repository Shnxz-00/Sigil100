/**
 * Short lyric previews, fetched at view time from LRCLIB (community-sourced).
 * Lyrics are copyrighted, so nothing is bundled or persisted: we show a few
 * lines and link out for the rest. Cached in memory for this visit only.
 */
import type { Track } from "./chart";

export type Lyrics =
  | { status: "ok"; lines: string[] }
  | { status: "instrumental" }
  | { status: "missing" }
  | { status: "error" };

const PREVIEW_LINES = 4;
const cache = new Map<string, Promise<Lyrics>>();

const cleanTitle = (title: string) =>
  title
    .replace(/\s*[([](feat\.?|with|from)\b[^)\]]*[)\]]/gi, "")
    .replace(/\s+-\s+from\b.*$/i, "")
    .trim();

const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

type Entry = {
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
};

async function load(track: Track): Promise<Lyrics> {
  const title = cleanTitle(track.title);
  const artist = track.artists[0].name;
  const query = new URLSearchParams({ track_name: title, artist_name: artist });
  const res = await fetch(`https://lrclib.net/api/search?${query}`, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`lrclib ${res.status}`);
  const list: unknown = await res.json();
  if (!Array.isArray(list)) throw new Error("unexpected lrclib response");

  // The search is fuzzy: insist on a matching title + artist, then closest length.
  const seconds = track.ms / 1000;
  const best = (list as Entry[])
    .filter(
      (e) =>
        e &&
        (e.instrumental || typeof e.plainLyrics === "string") &&
        norm(e.trackName).includes(norm(title)) &&
        (norm(e.artistName).includes(norm(artist)) || norm(artist).includes(norm(e.artistName))),
    )
    .sort((a, b) => Math.abs((a.duration ?? 0) - seconds) - Math.abs((b.duration ?? 0) - seconds))[0];

  if (!best) return { status: "missing" };
  if (best.instrumental) return { status: "instrumental" };
  const lines = (best.plainLyrics ?? "")
    .split("\n")
    .map((l) => l.trim().slice(0, 90))
    .filter(Boolean)
    .slice(0, PREVIEW_LINES);
  return lines.length ? { status: "ok", lines } : { status: "missing" };
}

export function getLyricsPreview(track: Track): Promise<Lyrics> {
  let hit = cache.get(track.id);
  if (!hit) {
    hit = load(track).catch((): Lyrics => {
      cache.delete(track.id); // let a later hover retry
      return { status: "error" };
    });
    cache.set(track.id, hit);
  }
  return hit;
}

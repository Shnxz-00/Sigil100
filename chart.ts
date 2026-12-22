import data from "../data/chart.json";

export type Artist = { name: string; id: string };

export type Track = {
  rank: number;
  id: string;
  title: string;
  artists: Artist[];
  ms: number;
  explicit: boolean;
  released: string | null;
  cover: string;
  palette: string[];
};

export const chart = data as {
  playlistId: string;
  name: string;
  owner: string;
  fetchedAt: string;
  tracks: Track[];
};

export const tracks = chart.tracks;

const SIZES = { sm: "ab67616d00004851", md: "ab67616d00001e02", lg: "ab67616d0000b273" };

export const coverUrl = (t: Track, size: keyof typeof SIZES = "md") =>
  `https://i.scdn.co/image/${t.cover.replace(SIZES.md, SIZES[size])}`;

export const artistLine = (t: Track) => t.artists.map((a) => a.name).join(", ");

// Every outbound URL is built from a fixed https origin + an encoded value.
export const links = {
  spotify: (t: Track) => `https://open.spotify.com/track/${encodeURIComponent(t.id)}`,
  artist: (a: Artist) => `https://open.spotify.com/artist/${encodeURIComponent(a.id)}`,
  playlist: () => `https://open.spotify.com/playlist/${encodeURIComponent(chart.playlistId)}`,
  youtube: (t: Track) =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${t.artists[0].name} ${t.title}`)}`,
  genius: (t: Track) => `https://genius.com/search?q=${encodeURIComponent(`${t.artists[0].name} ${t.title}`)}`,
};

export const duration = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** The most vivid, mid-bright colour of a cover palette. */
export function accentOf(palette: string[]) {
  let best = "#ff3355";
  let score = 0;
  for (const hex of palette) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const value = (max - min) * (0.4 + max);
    if (value > score && max > 0.35) {
      score = value;
      best = hex;
    }
  }
  return best;
}

const byArtist = new Map<string, { artist: Artist; songs: Track[] }>();
for (const track of tracks) {
  for (const artist of track.artists) {
    const entry = byArtist.get(artist.id) ?? { artist, songs: [] };
    entry.songs.push(track);
    byArtist.set(artist.id, entry);
  }
}

export const artistRanking = [...byArtist.values()].sort(
  (a, b) => b.songs.length - a.songs.length || a.songs[0].rank - b.songs[0].rank,
);

export const stats = {
  tracks: tracks.length,
  artists: byArtist.size,
  minutes: Math.round(tracks.reduce((sum, t) => sum + t.ms, 0) / 60000),
  explicit: tracks.filter((t) => t.explicit).length,
};

/** Oldest records still charting (by the album date Spotify lists). */
export const relics = tracks
  .filter((t) => t.released)
  .sort((a, b) => a.released!.localeCompare(b.released!))
  .slice(0, 6);

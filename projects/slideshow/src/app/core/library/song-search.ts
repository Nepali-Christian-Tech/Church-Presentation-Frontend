import { Song } from '../api';

/** Lowercase, drop hyphens/apostrophes/zero-width joiners and collapse whitespace. */
export function normalizeSearch(text: string | null | undefined): string {
    return (text ?? '')
        .toLowerCase()
        .replace(/[‌‍]/g, '')
        .replace(/['’`-]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

export interface SongIndexEntry {
    song: Song;
    title: string;
    code: string;
    lyrics: string;
}

export function buildSongIndex(songs: Song[]): SongIndexEntry[] {
    return songs.map((song) => ({
        song,
        title: normalizeSearch(song.title),
        code: normalizeSearch(song.songCode),
        lyrics: normalizeSearch(song.lyrics),
    }));
}

/**
 * Search by title, song code and lyric text. Results are ranked:
 * exact code, title prefix, title contains, code contains, lyrics contain.
 */
export function searchSongs(index: SongIndexEntry[], query: string, limit = 100): { results: Song[]; total: number } {
    const q = normalizeSearch(query);
    if (!q) return { results: index.slice(0, limit).map((e) => e.song), total: index.length };

    const ranked: { song: Song; rank: number }[] = [];
    for (const entry of index) {
        let rank = -1;
        if (entry.code === q) rank = 0;
        else if (entry.title.startsWith(q)) rank = 1;
        else if (entry.title.includes(q)) rank = 2;
        else if (entry.code.includes(q)) rank = 3;
        else if (entry.lyrics.includes(q)) rank = 4;
        if (rank !== -1) ranked.push({ song: entry.song, rank });
    }
    ranked.sort((a, b) => a.rank - b.rank);
    return { results: ranked.slice(0, limit).map((r) => r.song), total: ranked.length };
}

import { Song } from '../api';
import { buildSongIndex, normalizeSearch, searchSongs } from './song-search';

const songs: Song[] = [
    { id: 1, songCode: 'b402', title: 'masih-masihko laagi (stand up, stand up for jesus)', url: '', lyrics: 'मसीह-मसीहको लागि\nmasih-masih-ko laagi' },
    { id: 2, songCode: 'b403', title: 'ladaain hundai cha', url: '', lyrics: 'लडाइँ हुँदैछ\nyeshu-ko naam' },
    { id: 3, songCode: 'b040', title: 'yeshu mero', url: '', lyrics: 'येशू मेरो' },
];

describe('song search', () => {
    const index = buildSongIndex(songs);

    it('normalizes case, hyphens and whitespace', () => {
        expect(normalizeSearch('  Masih-Masih  KO ')).toBe('masihmasih ko');
        expect(normalizeSearch(undefined)).toBe('');
    });

    it('returns everything for an empty query', () => {
        expect(searchSongs(index, '').total).toBe(3);
    });

    it('finds by code, title and lyrics, ranked', () => {
        expect(searchSongs(index, 'B402').results.map((s) => s.id)).toEqual([1]);
        expect(searchSongs(index, 'yeshu').results.map((s) => s.id)).toEqual([3, 2]);
        expect(searchSongs(index, 'masihko').results.map((s) => s.id)).toEqual([1]);
        expect(searchSongs(index, 'लडाइँ').results.map((s) => s.id)).toEqual([2]);
    });

    it('limits results but reports the total', () => {
        const { results, total } = searchSongs(index, 'b4', 1);
        expect(results.length).toBe(1);
        expect(total).toBe(2);
    });
});

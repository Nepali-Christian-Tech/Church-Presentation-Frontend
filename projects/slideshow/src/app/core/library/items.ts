import { BibleInfo, Song } from '../api';
import { BiblePassage, passagesToSlides, passageTitle } from '../slides/bible';
import { lyricsToSlides } from '../slides/lyrics';
import { newItemId, ServiceItem } from '../slides/slide.model';

export function songToServiceItem(song: Song): ServiceItem {
    return {
        id: newItemId(),
        kind: 'song',
        title: song.title,
        ...(song.songCode ? { subtitle: song.songCode } : {}),
        slides: lyricsToSlides(song.lyrics),
    };
}

/** A Bible reading item from the selected passages of one chapter. */
export function passagesToServiceItem(book: BibleInfo, chapter: number, selected: BiblePassage[], allCount: number): ServiceItem {
    const sorted = [...selected].sort((a, b) => a.verse - b.verse);
    const { title, subtitle } = passageTitle(book, chapter, sorted.map((p) => p.verse), allCount);
    return { id: newItemId(), kind: 'verse', title, subtitle, slides: passagesToSlides(sorted, book, chapter) };
}

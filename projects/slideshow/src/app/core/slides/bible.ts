import { Bible } from '../../components/song-and-bible/models';
import { Slide } from './slide.model';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export const INTRODUCTION_NE = 'परिचय';

/** 316 -> "३१६" */
export function toNepaliDigits(value: number | string): string {
    return String(value).replace(/[0-9]/g, (digit) => NEPALI_DIGITS[Number(digit)]);
}

const ENTITIES: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
};

function decodeEntities(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, entity: string) => {
        if (entity[0] === '#') {
            const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
            return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
        }
        return ENTITIES[entity.toLowerCase()] ?? match;
    });
}

/**
 * Convert scripture HTML to plain text. Tags are removed (never interpreted),
 * <br> becomes a line break, entities are decoded and whitespace collapsed.
 * The result is rendered with Angular interpolation, so it is always escaped.
 */
export function stripHtml(html: string | null | undefined): string {
    if (!html) return '';
    const text = html
        .replace(/<\s*br\s*\/?\s*>/gi, '\n')
        .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
        .replace(/<[^>]*>/g, '')
        .replace(/</g, '');
    return decodeEntities(text)
        .split('\n')
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
}

/** A selectable passage: a verse, or a paragraph of a book introduction (chapter 0). */
export interface BiblePassage {
    /** Verse number, or paragraph number for introductions. */
    verse: number;
    text: string;
    /** Section heading shown before this passage, if any. */
    heading?: string;
}

const STRONG_ONLY = /^\s*<strong>([\s\S]*?)<\/strong>\s*$/i;

/** Split long introduction paragraphs at sentence ends so they fit on a slide. */
export function chunkText(text: string, maxLength = 320): string[] {
    if (text.length <= maxLength) return [text];
    const sentences = text.match(/[^।.!?]+[।.!?]*["”’)]?\s*/g) ?? [text];
    const chunks: string[] = [];
    let current = '';
    for (const sentence of sentences) {
        if (current && (current + sentence).length > maxLength) {
            chunks.push(current.trim());
            current = '';
        }
        current += sentence;
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
}

/**
 * Convert API rows of one chapter into passages.
 * - Chapter 0 is the book introduction: its HTML is split into paragraphs; bold-only
 *   paragraphs become headings, long paragraphs are chunked.
 * - Other chapters: rows with isTitle (or verse 0) are headings for the next verse.
 */
export function chapterToPassages(rows: Bible[], chapter: number): BiblePassage[] {
    const sorted = [...rows];
    const passages: BiblePassage[] = [];
    let heading: string | undefined;

    if (chapter === 0) {
        let n = 0;
        for (const row of sorted) {
            for (const piece of (row.scripture ?? '').split(/<\s*br\s*\/?\s*>/i)) {
                const strong = STRONG_ONLY.exec(piece);
                if (strong) {
                    heading = stripHtml(strong[1]) || heading;
                    continue;
                }
                // "<strong>Heading</strong> text" on one line: split the heading off.
                const leading = /^\s*<strong>([\s\S]*?)<\/strong>([\s\S]*)$/i.exec(piece);
                if (leading) heading = stripHtml(leading[1]) || heading;
                const text = stripHtml(leading ? leading[2] : piece).replace(/\n/g, ' ');
                if (!text) continue;
                for (const chunk of chunkText(text)) {
                    passages.push({ verse: ++n, text: chunk, ...(heading ? { heading } : {}) });
                    heading = undefined;
                }
            }
        }
        return passages;
    }

    for (const row of sorted) {
        const text = stripHtml(row.scripture).replace(/\n/g, ' ');
        if (row.isTitle || row.verse === 0) {
            if (text) heading = heading ? `${heading} — ${text}` : text;
            continue;
        }
        if (!text) continue;
        const previous = passages[passages.length - 1];
        if (previous && previous.verse === row.verse) {
            previous.text = `${previous.text} ${text}`;
            continue;
        }
        passages.push({ verse: row.verse, text, ...(heading ? { heading } : {}) });
        heading = undefined;
    }
    return passages;
}

export interface BookRef {
    bookNepali: string;
    bookEnglish: string;
}

/** "यूहन्ना ३:१६" / "John 3:16", or "यूहन्ना परिचय" / "John introduction" for chapter 0. */
export function verseReference(book: BookRef, chapter: number, verse?: number): { ne: string; en: string } {
    if (chapter === 0) {
        return { ne: `${book.bookNepali} ${INTRODUCTION_NE}`, en: `${book.bookEnglish} introduction` };
    }
    if (verse === undefined) {
        return { ne: `${book.bookNepali} ${toNepaliDigits(chapter)}`, en: `${book.bookEnglish} ${chapter}` };
    }
    return {
        ne: `${book.bookNepali} ${toNepaliDigits(chapter)}:${toNepaliDigits(verse)}`,
        en: `${book.bookEnglish} ${chapter}:${verse}`,
    };
}

/** [16,17,18,20] -> "16-18, 20" */
export function formatVerseRanges(verses: number[]): string {
    const sorted = [...new Set(verses)].sort((a, b) => a - b);
    const ranges: string[] = [];
    for (let i = 0; i < sorted.length; i++) {
        const start = sorted[i];
        while (i + 1 < sorted.length && sorted[i + 1] === sorted[i] + 1) i++;
        ranges.push(start === sorted[i] ? `${start}` : `${start}-${sorted[i]}`);
    }
    return ranges.join(', ');
}

/** One slide per passage. */
export function passagesToSlides(passages: BiblePassage[], book: BookRef, chapter: number): Slide[] {
    return passages.map((passage) => {
        const ref = verseReference(book, chapter, chapter === 0 ? undefined : passage.verse);
        return {
            label: chapter === 0 ? `${ref.ne} ${toNepaliDigits(passage.verse)}` : ref.ne,
            lines: [passage.text],
            romanLines: [],
            reference: ref.ne,
            referenceEn: ref.en,
        };
    });
}

/** Title and subtitle of a passage service item, e.g. "यूहन्ना ३:१६-१८" / "John 3:16-18". */
export function passageTitle(book: BookRef, chapter: number, verses: number[], allVerses: number): { title: string; subtitle: string } {
    if (chapter === 0) {
        const ref = verseReference(book, 0);
        return { title: ref.ne, subtitle: ref.en };
    }
    const whole = verses.length === allVerses;
    const ranges = formatVerseRanges(verses);
    const chapterRef = verseReference(book, chapter);
    return whole
        ? { title: chapterRef.ne, subtitle: chapterRef.en }
        : { title: `${chapterRef.ne}:${toNepaliDigits(ranges)}`, subtitle: `${chapterRef.en}:${ranges}` };
}

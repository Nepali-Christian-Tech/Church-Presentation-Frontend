/** A row of GET /bible/{book}/{chapter}. Scripture is HTML. */
export interface Bible {
    id: number;
    book: number;
    chapter: number;
    verse: number;
    scripture: string;
    testament: string;
    bookShort: string;
    bookNepali: string;
    bookEnglish: string;
    version: number;
    /** 1 for section headings (and chapter 0 introductions). */
    isTitle: number;
}

/** A row of GET /bible/book-info. */
export interface BibleInfo {
    bookId: number;
    /** "Old" / "New" (case varies: Jude is "NEW"). */
    testament: string;
    bookNepali: string;
    bookEnglish: string;
    bookShort: string;
    /** Number of distinct chapters INCLUDING chapter 0 (the book introduction). */
    chapter: number;
}

export type Testament = 'old' | 'new';

export function testamentOf(book: Pick<BibleInfo, 'testament'>): Testament {
    return book.testament?.trim().toLowerCase() === 'new' ? 'new' : 'old';
}

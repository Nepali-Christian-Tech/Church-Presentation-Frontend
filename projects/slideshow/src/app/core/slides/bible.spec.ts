import { Bible } from '../../components/song-and-bible/models';
import {
    chapterToPassages,
    chunkText,
    formatVerseRanges,
    passagesToSlides,
    passageTitle,
    stripHtml,
    toNepaliDigits,
    verseReference,
} from './bible';

const JOHN = { bookNepali: 'यूहन्ना', bookEnglish: 'John' };

function row(chapter: number, verse: number, scripture: string, isTitle = 0): Bible {
    return {
        id: chapter * 1000 + verse, book: 43, chapter, verse, scripture, testament: 'New',
        bookShort: 'JHN', bookNepali: 'यूहन्ना', bookEnglish: 'John', version: 1, isTitle,
    };
}

describe('toNepaliDigits', () => {
    it('converts ASCII digits', () => {
        expect(toNepaliDigits(316)).toBe('३१६');
        expect(toNepaliDigits('3:16-18')).toBe('३:१६-१८');
        expect(toNepaliDigits(0)).toBe('०');
    });
});

describe('stripHtml', () => {
    it('removes tags and keeps text', () => {
        expect(stripHtml('<fr>"किनभने परमेश्वरले</fr><br />')).toBe('"किनभने परमेश्वरले');
    });
    it('turns <br> into line breaks and collapses whitespace', () => {
        expect(stripHtml('<strong>शीर्षक</strong><br />पहिलो   लाइन<br/>दोस्रो')).toBe('शीर्षक\nपहिलो लाइन\nदोस्रो');
    });
    it('never keeps markup that could execute', () => {
        const out = stripHtml('<img src=x onerror="alert(1)">पद<script>alert(2)</script><b>x</b>');
        expect(out).toBe('पदx');
        expect(out).not.toContain('<');
    });
    it('decodes entities without re-creating tags', () => {
        expect(stripHtml('a &amp; b&nbsp;c &#2309;')).toBe('a & b c अ');
        expect(stripHtml('&lt;script&gt;')).toBe('<script>');
    });
    it('handles empty input', () => {
        expect(stripHtml('')).toBe('');
        expect(stripHtml(null)).toBe('');
    });
});

describe('chapterToPassages', () => {
    it('skips heading rows and attaches them to the next verse', () => {
        const passages = chapterToPassages([
            row(3, 0, '<strong>निकोदेमसलाई येशूको शिक्षा</strong><br />', 1),
            row(3, 1, 'फरिसीहरूमध्ये निकोदेमस नाउँ भएका एक जना मानिस थिए। '),
            row(3, 2, '<fr>तिनी राति येशूकहाँ आए</fr><br />'),
        ], 3);
        expect(passages).toEqual([
            { verse: 1, text: 'फरिसीहरूमध्ये निकोदेमस नाउँ भएका एक जना मानिस थिए।', heading: 'निकोदेमसलाई येशूको शिक्षा' },
            { verse: 2, text: 'तिनी राति येशूकहाँ आए' },
        ]);
    });

    it('turns chapter 0 (introduction) into paragraphs, using bold-only lines as headings', () => {
        const passages = chapterToPassages([
            row(0, 0, '<strong>पुस्तक परिचय</strong><br />यो सुसमाचार यूहन्नाले लेखेका हुन्।<br />यूहन्ना बुढेसकालसम्म बाँचे।', 1),
        ], 0);
        expect(passages).toEqual([
            { verse: 1, text: 'यो सुसमाचार यूहन्नाले लेखेका हुन्।', heading: 'पुस्तक परिचय' },
            { verse: 2, text: 'यूहन्ना बुढेसकालसम्म बाँचे।' },
        ]);
    });

    it('chunks long introduction paragraphs', () => {
        const long = 'यो वाक्य हो। '.repeat(60);
        const passages = chapterToPassages([row(0, 0, long, 1)], 0);
        expect(passages.length).toBeGreaterThan(1);
        expect(passages.every((p) => p.text.length <= 320)).toBeTrue();
        expect(passages.map((p) => p.verse)).toEqual(passages.map((_, i) => i + 1));
    });
});

describe('chunkText', () => {
    it('keeps short text whole', () => {
        expect(chunkText('छोटो।')).toEqual(['छोटो।']);
    });
    it('splits at sentence ends', () => {
        expect(chunkText('एक। दुई। तीन।', 8)).toEqual(['एक।', 'दुई।', 'तीन।']);
    });
});

describe('verse slides', () => {
    it('creates one slide per verse with Nepali and English references', () => {
        const slides = passagesToSlides([{ verse: 16, text: 'किनभने परमेश्वरले संसारलाई यस्तो प्रेम गर्नुभयो' }], JOHN, 3);
        expect(slides).toEqual([{
            label: 'यूहन्ना ३:१६',
            lines: ['किनभने परमेश्वरले संसारलाई यस्तो प्रेम गर्नुभयो'],
            romanLines: [],
            reference: 'यूहन्ना ३:१६',
            referenceEn: 'John 3:16',
        }]);
    });

    it('labels introduction slides', () => {
        const [slide] = passagesToSlides([{ verse: 2, text: 'पाठ' }], JOHN, 0);
        expect(slide.label).toBe('यूहन्ना परिचय २');
        expect(slide.reference).toBe('यूहन्ना परिचय');
        expect(slide.referenceEn).toBe('John introduction');
    });

    it('formats references and ranges', () => {
        expect(verseReference(JOHN, 3, 16)).toEqual({ ne: 'यूहन्ना ३:१६', en: 'John 3:16' });
        expect(formatVerseRanges([18, 16, 17, 20, 20])).toBe('16-18, 20');
        expect(passageTitle(JOHN, 3, [16, 17, 18], 36)).toEqual({ title: 'यूहन्ना ३:१६-१८', subtitle: 'John 3:16-18' });
        expect(passageTitle(JOHN, 3, [1, 2], 2)).toEqual({ title: 'यूहन्ना ३', subtitle: 'John 3' });
        expect(passageTitle(JOHN, 0, [1], 5).title).toBe('यूहन्ना परिचय');
    });
});

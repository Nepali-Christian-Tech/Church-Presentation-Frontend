import { isDevanagari, isSectionHeader, lyricsToSlides, splitStanza } from './lyrics';

// Shape of a real song from the API (b402), shortened.
const SONG = `

Verse 1:
मसीह-मसीहको लागि
विश्‍वासीले लडाइँ गर्नुछ
masih-masih-ko laagi
vishwaasi-le laDaaiň garnu-cha


जय पाउनुछ, उनले दिन्छन्‌
jai paaunu-cha, un-le dinchan


Chorus:
ख्रीष्ट हुन्‌ सबैका राजा
khrisT hun sabai-kaa raajaa


Verse 2:
येशूको लागि
yeshu-ko laagi`;

describe('isDevanagari', () => {
    it('detects Devanagari characters', () => {
        expect(isDevanagari('मसीह')).toBeTrue();
        expect(isDevanagari('masih मसीह')).toBeTrue();
        expect(isDevanagari('masih-masih-ko laagi')).toBeFalse();
        expect(isDevanagari('')).toBeFalse();
    });
});

describe('isSectionHeader', () => {
    it('recognises common headers', () => {
        for (const header of ['Verse 1:', 'Chorus:', 'Chorus 2:', 'Pre-Chorus:', 'Ending:', 'Soft echo:', 'Verse:', 'Verse 10:']) {
            expect(isSectionHeader(header)).withContext(header).toBeTrue();
        }
    });
    it('does not treat lyric lines as headers', () => {
        expect(isSectionHeader('masih-masih-ko laagi')).toBeFalse();
        expect(isSectionHeader('yeshu-le bhannu-bhayo:')).toBeFalse();
        expect(isSectionHeader('भजन:')).toBeFalse();
    });
});

describe('splitStanza', () => {
    it('separates header, Nepali lines and romanized lines', () => {
        const parts = splitStanza('Verse 1:\nमसीह-मसीहको लागि\nmasih-masih-ko laagi\n');
        expect(parts).toEqual({
            header: 'Verse 1',
            lines: ['मसीह-मसीहको लागि'],
            romanLines: ['masih-masih-ko laagi'],
        });
    });
    it('handles stanzas without header and with CRLF', () => {
        const parts = splitStanza('जय पाउनुछ\r\njai paaunu-cha\r\n');
        expect(parts.header).toBeNull();
        expect(parts.lines).toEqual(['जय पाउनुछ']);
        expect(parts.romanLines).toEqual(['jai paaunu-cha']);
    });
});

describe('lyricsToSlides', () => {
    it('makes one slide per stanza and drops header lines from the body', () => {
        const slides = lyricsToSlides(SONG);
        expect(slides.length).toBe(4);
        expect(slides.map((s) => s.label)).toEqual(['Verse 1', 'Verse 1 cont.', 'Chorus', 'Verse 2']);
        expect(slides[0].lines).toEqual(['मसीह-मसीहको लागि', 'विश्‍वासीले लडाइँ गर्नुछ']);
        expect(slides[0].romanLines).toEqual(['masih-masih-ko laagi', 'vishwaasi-le laDaaiň garnu-cha']);
        expect(slides.every((s) => !s.lines.concat(s.romanLines).some((l) => l.endsWith(':')))).toBeTrue();
    });

    it('does not stack "cont." suffixes', () => {
        const slides = lyricsToSlides('Chorus:\nएक\n\n\nदुई\n\n\nतीन');
        expect(slides.map((s) => s.label)).toEqual(['Chorus', 'Chorus cont.', 'Chorus cont.']);
    });

    it('splits on three or more newlines only', () => {
        expect(lyricsToSlides('एक\n\nदुई').length).toBe(1);
        expect(lyricsToSlides('एक\n\n\n\n\nदुई').length).toBe(2);
    });

    it('numbers unlabelled slides', () => {
        expect(lyricsToSlides('एक\n\n\nदुई').map((s) => s.label)).toEqual(['Slide 1', 'Slide 2']);
    });

    it('keeps Latin-only songs as main lines', () => {
        const [slide] = lyricsToSlides('Verse 1:\nAmazing grace\nhow sweet the sound');
        expect(slide.lines).toEqual(['Amazing grace', 'how sweet the sound']);
        expect(slide.romanLines).toEqual([]);
    });

    it('returns no slides for empty lyrics', () => {
        expect(lyricsToSlides('')).toEqual([]);
        expect(lyricsToSlides(null)).toEqual([]);
        expect(lyricsToSlides('\n\n\n\n')).toEqual([]);
    });
});

import { fitFontSize, MAX_FONT, MIN_FONT } from './fit';

describe('fitFontSize', () => {
    it('uses the largest size for a short stanza', () => {
        expect(fitFontSize(['मसीह-मसीहको लागि', 'विश्‍वासीले लडाइँ गर्नुछ'])).toBe(MAX_FONT);
    });
    it('shrinks when there are more lines or romanized lines', () => {
        const lines = ['एक दुई तीन चार पाँच', 'छ सात आठ नौ दस', 'एघार बाह्र तेह्र', 'चौध पन्ध्र सोह्र'];
        const plain = fitFontSize(lines);
        const withRoman = fitFontSize(lines, lines.map(() => 'ek dui tin char paanch'));
        expect(withRoman).toBeLessThan(plain);
    });
    it('shrinks long verse text but never below the minimum', () => {
        const verse = fitFontSize(['क'.repeat(400)]);
        expect(verse).toBeLessThan(MAX_FONT);
        expect(fitFontSize(['क'.repeat(5000)])).toBe(MIN_FONT);
    });
});

import { BibleInfo } from '../api';
import { passagesToServiceItem, songToServiceItem } from './items';

const john: BibleInfo = { bookId: 43, testament: 'New', bookNepali: 'यूहन्ना', bookEnglish: 'John', bookShort: 'JHN', chapter: 22 };

describe('service item builders', () => {
    it('builds a song item with code subtitle and slides', () => {
        const item = songToServiceItem({ id: 1, songCode: 'b402', title: 'masih', url: '', lyrics: 'Verse 1:\nएक\nek\n\n\nदुई' });
        expect(item.kind).toBe('song');
        expect(item.subtitle).toBe('b402');
        expect(item.slides.map((s) => s.label)).toEqual(['Verse 1', 'Verse 1 cont.']);
        expect(item.id).toBeTruthy();
    });

    it('builds a verse item in verse order with a range title', () => {
        const item = passagesToServiceItem(john, 3, [{ verse: 17, text: 'ख' }, { verse: 16, text: 'क' }], 36);
        expect(item.title).toBe('यूहन्ना ३:१६-१७');
        expect(item.subtitle).toBe('John 3:16-17');
        expect(item.slides.map((s) => s.label)).toEqual(['यूहन्ना ३:१६', 'यूहन्ना ३:१७']);
    });

    it('gives each item a unique id', () => {
        const a = passagesToServiceItem(john, 0, [{ verse: 1, text: 'क' }], 1);
        const b = passagesToServiceItem(john, 0, [{ verse: 1, text: 'क' }], 1);
        expect(a.id).not.toBe(b.id);
        expect(a.title).toBe('यूहन्ना परिचय');
    });
});

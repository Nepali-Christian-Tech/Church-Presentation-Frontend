import { TestBed } from '@angular/core/testing';
import { ServiceItem } from '../slides/slide.model';
import { SERVICE_STORAGE_KEY, ServiceOrderStore } from './service-order.store';

const song = (id: string): ServiceItem => ({
    id, kind: 'song', title: id, slides: [
        { label: 'Verse 1', lines: ['एक'], romanLines: ['ek'] },
        { label: 'Verse 2', lines: ['दुई'], romanLines: ['dui'] },
    ],
});

describe('ServiceOrderStore', () => {
    beforeEach(() => localStorage.removeItem(SERVICE_STORAGE_KEY));
    afterEach(() => localStorage.removeItem(SERVICE_STORAGE_KEY));

    function createStore(): ServiceOrderStore {
        TestBed.resetTestingModule();
        return TestBed.inject(ServiceOrderStore);
    }

    it('persists the service order to localStorage and restores it', () => {
        const store = createStore();
        store.add(song('a'));
        store.add(song('b'));
        store.goLive(1, 1);
        store.toggleRoman();
        TestBed.flushEffects();

        const restored = createStore();
        expect(restored.items().map((i) => i.id)).toEqual(['a', 'b']);
        expect(restored.liveIndex()).toBe(1);
        expect(restored.slideIndex()).toBe(1);
        expect(restored.showRoman()).toBeFalse();
    });

    it('ignores corrupt storage', () => {
        localStorage.setItem(SERVICE_STORAGE_KEY, '{not json');
        expect(createStore().items()).toEqual([]);
    });

    it('blank toggles the payload and navigation un-blanks', () => {
        const store = createStore();
        store.add(song('a'));
        store.toggleBlank();
        expect(store.payload().kind).toBe('blank');
        store.next();
        expect(store.blank()).toBeFalse();
        expect(store.payload()).toEqual(jasmine.objectContaining({ kind: 'song', label: 'Verse 2', index: 1, total: 2 }));
    });

    it('show now puts the new item live right after the current one', () => {
        const store = createStore();
        store.add(song('a'));
        store.add(song('b'));
        store.showNow(song('x'));
        expect(store.items().map((i) => i.id)).toEqual(['a', 'x', 'b']);
        expect(store.liveItem()?.id).toBe('x');
    });
});

import {
    addItem,
    EMPTY_SERVICE,
    goLive,
    insertAfterLive,
    isAtEnd,
    jumpToSlide,
    liveSlide,
    moveItem,
    nextItem,
    nextSlide,
    previousSlide,
    removeItem,
    restoreState,
    ServiceOrderState,
    toSlidePayload,
    upNext,
} from './service-order';
import { ServiceItem } from '../slides/slide.model';

function item(id: string, slides = 2, kind: 'song' | 'verse' = 'song'): ServiceItem {
    return {
        id,
        kind,
        title: `Item ${id}`,
        slides: Array.from({ length: slides }, (_, i) => ({ label: `${id}${i + 1}`, lines: [`${id} line ${i + 1}`], romanLines: [`${id} roman ${i + 1}`] })),
    };
}

function service(...items: ServiceItem[]): ServiceOrderState {
    return items.reduce(addItem, EMPTY_SERVICE);
}

const ids = (state: ServiceOrderState) => state.items.map((i) => i.id);

describe('service order', () => {
    describe('add', () => {
        it('makes the first item live', () => {
            const state = addItem(EMPTY_SERVICE, item('a'));
            expect(state.liveIndex).toBe(0);
            expect(state.slideIndex).toBe(0);
        });
        it('appends without changing what is live', () => {
            const state = addItem(goLive(service(item('a'), item('b')), 1, 1), item('c'));
            expect(ids(state)).toEqual(['a', 'b', 'c']);
            expect(state.liveIndex).toBe(1);
            expect(state.slideIndex).toBe(1);
        });
        it('"show now" inserts after the live item and makes it live', () => {
            const state = insertAfterLive(service(item('a'), item('b')), item('x'), true);
            expect(ids(state)).toEqual(['a', 'x', 'b']);
            expect(state.liveIndex).toBe(1);
            expect(state.slideIndex).toBe(0);
        });
        it('insert into an empty order makes it live', () => {
            const state = insertAfterLive(EMPTY_SERVICE, item('x'), false);
            expect(state.liveIndex).toBe(0);
        });
    });

    describe('remove', () => {
        it('removing the live item makes the next item live at slide 1', () => {
            const state = removeItem(jumpToSlide(goLive(service(item('a'), item('b'), item('c')), 1), 1), 'b');
            expect(ids(state)).toEqual(['a', 'c']);
            expect(state.liveIndex).toBe(1);
            expect(state.items[state.liveIndex].id).toBe('c');
            expect(state.slideIndex).toBe(0);
        });
        it('removing the live item when it is last makes the previous item live', () => {
            const state = removeItem(goLive(service(item('a'), item('b')), 1), 'b');
            expect(state.items[state.liveIndex].id).toBe('a');
        });
        it('removing an item before the live one keeps the same item live', () => {
            const state = removeItem(jumpToSlide(goLive(service(item('a'), item('b'), item('c')), 2), 1), 'a');
            expect(state.items[state.liveIndex].id).toBe('c');
            expect(state.slideIndex).toBe(1);
        });
        it('removing an item after the live one changes nothing else', () => {
            const before = service(item('a'), item('b'));
            const state = removeItem(before, 'b');
            expect(state.liveIndex).toBe(0);
        });
        it('removing the last remaining item empties the order', () => {
            expect(removeItem(service(item('a')), 'a')).toEqual(EMPTY_SERVICE);
        });
        it('ignores unknown ids', () => {
            const before = service(item('a'));
            expect(removeItem(before, 'zzz')).toBe(before);
        });
    });

    describe('reorder', () => {
        it('keeps the live item live when it moves', () => {
            const state = moveItem(goLive(service(item('a'), item('b'), item('c')), 0), 0, 2);
            expect(ids(state)).toEqual(['b', 'c', 'a']);
            expect(state.liveIndex).toBe(2);
        });
        it('keeps the live item live when another item moves past it', () => {
            const state = moveItem(goLive(service(item('a'), item('b'), item('c')), 1), 2, 0);
            expect(ids(state)).toEqual(['c', 'a', 'b']);
            expect(state.items[state.liveIndex].id).toBe('b');
        });
        it('ignores out-of-range moves', () => {
            const before = service(item('a'), item('b'));
            expect(moveItem(before, 5, 0)).toBe(before);
            expect(moveItem(before, 1, 1)).toBe(before);
        });
    });

    describe('navigation', () => {
        it('next slide advances inside an item, then across to the next item', () => {
            let state = service(item('a', 2), item('b', 3));
            state = nextSlide(state);
            expect([state.liveIndex, state.slideIndex]).toEqual([0, 1]);
            state = nextSlide(state);
            expect([state.liveIndex, state.slideIndex]).toEqual([1, 0]);
        });
        it('next slide stops at the very end', () => {
            const end = jumpToSlide(goLive(service(item('a'), item('b')), 1), 1);
            expect(isAtEnd(end)).toBeTrue();
            expect(nextSlide(end)).toBe(end);
        });
        it('previous slide goes back across items to the last slide', () => {
            let state = goLive(service(item('a', 3), item('b')), 1);
            state = previousSlide(state);
            expect([state.liveIndex, state.slideIndex]).toEqual([0, 2]);
            const start = goLive(state, 0);
            expect(previousSlide(start)).toBe(start);
        });
        it('next item jumps to slide 1 of the following item', () => {
            const state = nextItem(jumpToSlide(service(item('a'), item('b')), 1));
            expect([state.liveIndex, state.slideIndex]).toEqual([1, 0]);
        });
        it('jump ignores slides that do not exist', () => {
            const state = service(item('a', 2));
            expect(jumpToSlide(state, 5)).toBe(state);
            expect(jumpToSlide(state, 1).slideIndex).toBe(1);
        });
        it('navigation on an empty order is a no-op', () => {
            expect(nextSlide(EMPTY_SERVICE)).toBe(EMPTY_SERVICE);
            expect(previousSlide(EMPTY_SERVICE)).toBe(EMPTY_SERVICE);
            expect(liveSlide(EMPTY_SERVICE)).toBeNull();
        });
    });

    describe('up next', () => {
        it('shows the next slide label and first line', () => {
            expect(upNext(service(item('a')))).toEqual({ type: 'slide', label: 'a2', firstLine: 'a line 2' });
        });
        it('shows the next item at the end of an item', () => {
            expect(upNext(jumpToSlide(service(item('a'), item('b')), 1))).toEqual({ type: 'item', title: 'Item b' });
        });
        it('is null at the end of the service', () => {
            expect(upNext(jumpToSlide(service(item('a')), 1))).toBeNull();
        });
    });

    describe('payload', () => {
        it('describes the live slide', () => {
            const payload = toSlidePayload(jumpToSlide(service(item('a', 3)), 1), true, false);
            expect(payload).toEqual({
                kind: 'song', itemTitle: 'Item a', label: 'a2', lines: ['a line 2'], romanLines: ['a roman 2'],
                index: 1, total: 3, showRoman: true,
            });
        });
        it('is blank when blanked or empty', () => {
            expect(toSlidePayload(service(item('a')), true, true).kind).toBe('blank');
            expect(toSlidePayload(EMPTY_SERVICE, true, false).kind).toBe('blank');
        });
    });

    describe('restore', () => {
        it('round-trips through JSON', () => {
            const state = jumpToSlide(goLive(service(item('a'), item('b', 3)), 1), 2);
            expect(restoreState(JSON.parse(JSON.stringify(state)))).toEqual(state);
        });
        it('drops malformed data', () => {
            expect(restoreState(null)).toEqual(EMPTY_SERVICE);
            expect(restoreState({ items: 'nope' })).toEqual(EMPTY_SERVICE);
            const restored = restoreState({ items: [item('a'), { id: 1 }], liveIndex: 9, slideIndex: 9 });
            expect(ids(restored)).toEqual(['a']);
            expect([restored.liveIndex, restored.slideIndex]).toEqual([0, 1]);
        });
    });
});

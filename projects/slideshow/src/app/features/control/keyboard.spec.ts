import { controlKeyAction, isTypingTarget } from './keyboard';

function key(k: string, target: EventTarget | null = document.body, mods: Partial<KeyboardEvent> = {}) {
    return controlKeyAction({ key: k, target, ctrlKey: false, metaKey: false, altKey: false, ...mods });
}

describe('control keyboard shortcuts', () => {
    it('maps keys to actions', () => {
        expect(key('ArrowRight')).toEqual({ type: 'next' });
        expect(key('ArrowLeft')).toEqual({ type: 'previous' });
        expect(key('b')).toEqual({ type: 'blank' });
        expect(key('B')).toEqual({ type: 'blank' });
        expect(key('PageDown')).toEqual({ type: 'nextItem' });
        expect(key('1')).toEqual({ type: 'jump', slide: 0 });
        expect(key('9')).toEqual({ type: 'jump', slide: 8 });
        expect(key('0')).toBeNull();
        expect(key('x')).toBeNull();
    });

    it('ignores keys while typing or with modifiers', () => {
        const input = document.createElement('input');
        const textarea = document.createElement('textarea');
        expect(key('ArrowRight', input)).toBeNull();
        expect(key('b', textarea)).toBeNull();
        expect(key('ArrowRight', document.body, { ctrlKey: true })).toBeNull();
    });

    it('still works when a checkbox or button has focus', () => {
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        expect(isTypingTarget(checkbox)).toBe(false);
        expect(key('ArrowRight', document.createElement('button'))).toEqual({ type: 'next' });
    });
});

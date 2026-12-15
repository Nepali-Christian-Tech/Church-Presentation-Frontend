export type ControlKeyAction =
    | { type: 'next' }
    | { type: 'previous' }
    | { type: 'blank' }
    | { type: 'nextItem' }
    | { type: 'jump'; slide: number };

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** True when the key press is aimed at a text field and must not drive the slides. */
export function isTypingTarget(target: EventTarget | null): boolean {
    const element = target as HTMLElement | null;
    if (!element || typeof element.tagName !== 'string') return false;
    if (element.isContentEditable) return true;
    if (!TYPING_TAGS.has(element.tagName)) return false;
    // Checkboxes and buttons do not take text input.
    const type = (element as HTMLInputElement).type;
    return element.tagName !== 'INPUT' || !['checkbox', 'radio', 'button', 'submit', 'range'].includes(type);
}

/**
 * Map a key press on the control screen to an action:
 * ←/→ previous/next, B blank, 1–9 jump to slide, PageDown next item.
 */
export function controlKeyAction(event: Pick<KeyboardEvent, 'key' | 'target' | 'ctrlKey' | 'metaKey' | 'altKey'>): ControlKeyAction | null {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return null;
    switch (event.key) {
        case 'ArrowRight': return { type: 'next' };
        case 'ArrowLeft': return { type: 'previous' };
        case 'b':
        case 'B': return { type: 'blank' };
        case 'PageDown': return { type: 'nextItem' };
    }
    if (/^[1-9]$/.test(event.key)) return { type: 'jump', slide: Number(event.key) - 1 };
    return null;
}

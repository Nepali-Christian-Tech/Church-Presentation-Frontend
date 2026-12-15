import { BLANK_SLIDE, SlidePayload } from '@slideshow/lib';
import { ServiceItem, Slide } from '../slides/slide.model';

/** Immutable state of the service order. liveIndex is -1 when the order is empty. */
export interface ServiceOrderState {
    items: ServiceItem[];
    liveIndex: number;
    slideIndex: number;
}

export const EMPTY_SERVICE: ServiceOrderState = { items: [], liveIndex: -1, slideIndex: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const slideCount = (state: ServiceOrderState, index = state.liveIndex) => state.items[index]?.slides.length ?? 0;

/** Append an item. The first item added becomes live. */
export function addItem(state: ServiceOrderState, item: ServiceItem): ServiceOrderState {
    const items = [...state.items, item];
    return state.liveIndex === -1 ? { items, liveIndex: 0, slideIndex: 0 } : { ...state, items };
}

/** Insert an item right after the live item (or at the end), optionally making it live. */
export function insertAfterLive(state: ServiceOrderState, item: ServiceItem, makeLive: boolean): ServiceOrderState {
    const at = state.liveIndex === -1 ? state.items.length : state.liveIndex + 1;
    const items = [...state.items.slice(0, at), item, ...state.items.slice(at)];
    if (makeLive || state.liveIndex === -1) return { items, liveIndex: at, slideIndex: 0 };
    return { ...state, items };
}

/**
 * Remove an item by id.
 * Removing the live item makes the next item live (or the previous one if it was last), at slide 1.
 */
export function removeItem(state: ServiceOrderState, id: string): ServiceOrderState {
    const index = state.items.findIndex((item) => item.id === id);
    if (index === -1) return state;
    const items = state.items.filter((_, i) => i !== index);
    if (!items.length) return EMPTY_SERVICE;
    if (index < state.liveIndex) return { ...state, items, liveIndex: state.liveIndex - 1 };
    if (index > state.liveIndex) return { ...state, items };
    return { items, liveIndex: Math.min(index, items.length - 1), slideIndex: 0 };
}

/** Move an item (drag and drop). The live item stays live wherever it moves. */
export function moveItem(state: ServiceOrderState, from: number, to: number): ServiceOrderState {
    const count = state.items.length;
    if (from < 0 || from >= count || from === to) return state;
    to = clamp(to, 0, count - 1);
    const items = [...state.items];
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved);
    const liveId = state.items[state.liveIndex]?.id;
    const liveIndex = liveId === undefined ? -1 : items.findIndex((item) => item.id === liveId);
    return { ...state, items, liveIndex };
}

/** Make an item live at the given slide (default: first slide). */
export function goLive(state: ServiceOrderState, index: number, slideIndex = 0): ServiceOrderState {
    if (index < 0 || index >= state.items.length) return state;
    return { ...state, liveIndex: index, slideIndex: clamp(slideIndex, 0, Math.max(slideCount(state, index) - 1, 0)) };
}

/** Jump to a slide inside the live item. */
export function jumpToSlide(state: ServiceOrderState, slideIndex: number): ServiceOrderState {
    if (state.liveIndex === -1 || slideIndex < 0 || slideIndex >= slideCount(state)) return state;
    return { ...state, slideIndex };
}

/** Next slide; on the last slide of an item, the next item goes live. */
export function nextSlide(state: ServiceOrderState): ServiceOrderState {
    if (state.liveIndex === -1) return state;
    if (state.slideIndex < slideCount(state) - 1) return { ...state, slideIndex: state.slideIndex + 1 };
    return nextItem(state);
}

/** Previous slide; on the first slide of an item, the previous item's last slide goes live. */
export function previousSlide(state: ServiceOrderState): ServiceOrderState {
    if (state.liveIndex === -1) return state;
    if (state.slideIndex > 0) return { ...state, slideIndex: state.slideIndex - 1 };
    if (state.liveIndex === 0) return state;
    const liveIndex = state.liveIndex - 1;
    return { ...state, liveIndex, slideIndex: Math.max(slideCount(state, liveIndex) - 1, 0) };
}

/** Next item at slide 1 (no-op on the last item). */
export function nextItem(state: ServiceOrderState): ServiceOrderState {
    if (state.liveIndex === -1 || state.liveIndex >= state.items.length - 1) return state;
    return { ...state, liveIndex: state.liveIndex + 1, slideIndex: 0 };
}

export function liveItem(state: ServiceOrderState): ServiceItem | null {
    return state.items[state.liveIndex] ?? null;
}

export function liveSlide(state: ServiceOrderState): Slide | null {
    return liveItem(state)?.slides[state.slideIndex] ?? null;
}

export function isAtEnd(state: ServiceOrderState): boolean {
    return state.liveIndex === -1 || (state.liveIndex === state.items.length - 1 && state.slideIndex >= slideCount(state) - 1);
}

export type UpNext =
    | { type: 'slide'; label: string; firstLine: string }
    | { type: 'item'; title: string }
    | null;

/** What "Next slide" will show: the next slide of this item, or the next item. */
export function upNext(state: ServiceOrderState): UpNext {
    const item = liveItem(state);
    if (!item) return null;
    const next = item.slides[state.slideIndex + 1];
    if (next) return { type: 'slide', label: next.label, firstLine: next.lines[0] ?? next.romanLines[0] ?? '' };
    const following = state.items[state.liveIndex + 1];
    return following ? { type: 'item', title: following.title } : null;
}

/** Build the socket payload for what is on screen. */
export function toSlidePayload(state: ServiceOrderState, showRoman: boolean, blank: boolean): SlidePayload {
    const item = liveItem(state);
    const slide = liveSlide(state);
    if (blank || !item || !slide) return { ...BLANK_SLIDE };
    return {
        kind: item.kind,
        itemTitle: item.title,
        label: slide.label,
        lines: slide.lines,
        romanLines: slide.romanLines,
        ...(slide.reference !== undefined ? { reference: slide.reference } : {}),
        ...(slide.referenceEn !== undefined ? { referenceEn: slide.referenceEn } : {}),
        index: state.slideIndex,
        total: item.slides.length,
        showRoman,
    };
}

const isSlide = (value: unknown): value is Slide => {
    const slide = value as Slide;
    return !!slide && typeof slide.label === 'string' && Array.isArray(slide.lines) && Array.isArray(slide.romanLines);
};

const isItem = (value: unknown): value is ServiceItem => {
    const item = value as ServiceItem;
    return !!item && typeof item.id === 'string' && (item.kind === 'song' || item.kind === 'verse')
        && typeof item.title === 'string' && Array.isArray(item.slides) && item.slides.every(isSlide);
};

/** Restore a state saved in localStorage; anything malformed falls back to an empty service. */
export function restoreState(raw: unknown): ServiceOrderState {
    const value = raw as Partial<ServiceOrderState> | null;
    if (!value || !Array.isArray(value.items)) return EMPTY_SERVICE;
    const items = value.items.filter(isItem);
    if (!items.length) return EMPTY_SERVICE;
    const liveIndex = clamp(Number.isInteger(value.liveIndex) ? value.liveIndex! : 0, 0, items.length - 1);
    const max = Math.max(items[liveIndex].slides.length - 1, 0);
    const slideIndex = clamp(Number.isInteger(value.slideIndex) ? value.slideIndex! : 0, 0, max);
    return { items, liveIndex, slideIndex };
}

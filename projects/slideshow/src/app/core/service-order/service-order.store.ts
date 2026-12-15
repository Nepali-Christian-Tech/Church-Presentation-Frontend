import { computed, effect, Injectable, signal } from '@angular/core';
import { ServiceItem } from '../slides/slide.model';
import * as ops from './service-order';
import { EMPTY_SERVICE, ServiceOrderState } from './service-order';

export const SERVICE_STORAGE_KEY = 'church-presentation.service-order.v1';

interface SavedService extends ServiceOrderState {
    showRoman?: boolean;
}

function readStorage(): SavedService | null {
    try {
        const raw = globalThis.localStorage?.getItem(SERVICE_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as SavedService) : null;
    } catch {
        return null;
    }
}

/**
 * Signal based store for the service order. All logic lives in the pure
 * functions of ./service-order; this class only holds state and persists it.
 */
@Injectable({ providedIn: 'root' })
export class ServiceOrderStore {
    private readonly saved = readStorage();

    readonly state = signal<ServiceOrderState>(ops.restoreState(this.saved));
    /** Show romanized lines under the Nepali lines on the projector. */
    readonly showRoman = signal<boolean>(this.saved?.showRoman ?? true);
    /** Blank (black) projector screen. Not persisted. */
    readonly blank = signal(false);

    readonly items = computed(() => this.state().items);
    readonly liveIndex = computed(() => this.state().liveIndex);
    readonly slideIndex = computed(() => this.state().slideIndex);
    readonly liveItem = computed(() => ops.liveItem(this.state()));
    readonly liveSlide = computed(() => ops.liveSlide(this.state()));
    readonly upNext = computed(() => ops.upNext(this.state()));
    readonly isAtEnd = computed(() => ops.isAtEnd(this.state()));
    readonly payload = computed(() => ops.toSlidePayload(this.state(), this.showRoman(), this.blank()));

    constructor() {
        effect(() => {
            const data: SavedService = { ...this.state(), showRoman: this.showRoman() };
            try {
                globalThis.localStorage?.setItem(SERVICE_STORAGE_KEY, JSON.stringify(data));
            } catch {
                // Storage full or disabled: the service still works for this session.
            }
        });
    }

    add(item: ServiceItem): void {
        this.state.update((s) => ops.addItem(s, item));
    }

    /** Insert after the live item and put it on screen. */
    showNow(item: ServiceItem): void {
        this.blank.set(false);
        this.state.update((s) => ops.insertAfterLive(s, item, true));
    }

    remove(id: string): void {
        this.state.update((s) => ops.removeItem(s, id));
    }

    move(from: number, to: number): void {
        this.state.update((s) => ops.moveItem(s, from, to));
    }

    clear(): void {
        this.state.set(EMPTY_SERVICE);
    }

    goLive(index: number, slideIndex = 0): void {
        this.navigate((s) => ops.goLive(s, index, slideIndex));
    }

    jumpToSlide(slideIndex: number): void {
        this.navigate((s) => ops.jumpToSlide(s, slideIndex));
    }

    next(): void {
        this.navigate(ops.nextSlide);
    }

    previous(): void {
        this.navigate(ops.previousSlide);
    }

    nextItem(): void {
        this.navigate(ops.nextItem);
    }

    toggleBlank(): void {
        this.blank.update((value) => !value);
    }

    toggleRoman(): void {
        this.showRoman.update((value) => !value);
    }

    /** Moving to a slide always un-blanks the screen. */
    private navigate(change: (state: ServiceOrderState) => ServiceOrderState): void {
        this.blank.set(false);
        this.state.update(change);
    }
}

import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { Store } from '@ngrx/store';
import { BibleInfo, SongBibleService, Testament, testamentOf } from '../../../core/api';
import { passagesToServiceItem } from '../../../core/library/items';
import { ServiceOrderStore } from '../../../core/service-order/service-order.store';
import { BiblePassage, chapterToPassages, INTRODUCTION_NE, toNepaliDigits } from '../../../core/slides/bible';
import { loadBibleInfo, selectAllBibleInfo, selectBibleStatus } from '../../../components/store/bible';

@Component({
    selector: 'app-bible-library',
    standalone: true,
    imports: [MatIconModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './bible-library.component.html',
})
export class BibleLibraryComponent implements OnInit {
    private readonly store = inject(Store);
    private readonly api = inject(SongBibleService);
    private readonly order = inject(ServiceOrderStore);
    private readonly destroyRef = inject(DestroyRef);

    readonly toNepaliDigits = toNepaliDigits;
    readonly introduction = INTRODUCTION_NE;

    private readonly books = toSignal(this.store.select(selectAllBibleInfo), { initialValue: [] as BibleInfo[] });
    readonly status = toSignal(this.store.select(selectBibleStatus), { initialValue: 'idle' as const });

    readonly testament = signal<Testament>('old');
    readonly book = signal<BibleInfo | null>(null);
    readonly chapter = signal<number | null>(null);
    readonly passages = signal<BiblePassage[]>([]);
    readonly loading = signal(false);
    readonly error = signal<string | null>(null);
    readonly selected = signal<ReadonlySet<number>>(new Set());
    readonly announcement = signal('');

    readonly visibleBooks = computed(() => this.books().filter((b) => testamentOf(b) === this.testament()));
    /** book-info counts chapter 0 (the introduction) as a chapter. */
    readonly chapters = computed(() => {
        const book = this.book();
        return book ? Array.from({ length: Math.max(book.chapter - 1, 0) }, (_, i) => i + 1) : [];
    });
    readonly selectedCount = computed(() => this.selected().size);
    readonly allSelected = computed(() => this.passages().length > 0 && this.selected().size === this.passages().length);
    readonly chapterLabel = computed(() => {
        const chapter = this.chapter();
        if (chapter === null) return '';
        return chapter === 0 ? INTRODUCTION_NE : toNepaliDigits(chapter);
    });

    private request = 0;
    private lastClicked: number | null = null;

    ngOnInit(): void {
        if (this.status() === 'idle') this.reload();
    }

    reload(): void {
        this.store.dispatch(loadBibleInfo());
    }

    setTestament(testament: Testament): void {
        this.testament.set(testament);
    }

    openBook(book: BibleInfo): void {
        this.book.set(book);
        this.closeChapter();
    }

    backToBooks(): void {
        this.book.set(null);
        this.closeChapter();
    }

    closeChapter(): void {
        this.request++;
        this.chapter.set(null);
        this.passages.set([]);
        this.selected.set(new Set());
        this.error.set(null);
        this.loading.set(false);
    }

    openChapter(chapter: number): void {
        const book = this.book();
        if (!book) return;
        const request = ++this.request;
        this.chapter.set(chapter);
        this.passages.set([]);
        this.selected.set(new Set());
        this.error.set(null);
        this.loading.set(true);
        this.lastClicked = null;

        this.api.getBibleChapter(book.bookId, chapter)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (rows) => {
                    if (request !== this.request) return;
                    const passages = chapterToPassages(rows ?? [], chapter);
                    this.passages.set(passages);
                    // An introduction is usually shown whole.
                    if (chapter === 0) this.selected.set(new Set(passages.map((p) => p.verse)));
                    this.loading.set(false);
                },
                error: () => {
                    if (request !== this.request) return;
                    this.loading.set(false);
                    this.error.set("Couldn't load this chapter.");
                },
            });
    }

    isSelected(verse: number): boolean {
        return this.selected().has(verse);
    }

    /** Toggle a verse; shift-click selects the range from the last clicked verse. */
    toggleVerse(verse: number, event: Event): void {
        const next = new Set(this.selected());
        const shift = (event as MouseEvent).shiftKey;
        if (shift && this.lastClicked !== null) {
            const [from, to] = [Math.min(this.lastClicked, verse), Math.max(this.lastClicked, verse)];
            for (const p of this.passages()) if (p.verse >= from && p.verse <= to) next.add(p.verse);
        } else if (next.has(verse)) {
            next.delete(verse);
        } else {
            next.add(verse);
        }
        this.lastClicked = verse;
        this.selected.set(next);
    }

    toggleAll(): void {
        this.selected.set(this.allSelected() ? new Set() : new Set(this.passages().map((p) => p.verse)));
    }

    addToService(showNow: boolean): void {
        const book = this.book();
        const chapter = this.chapter();
        if (!book || chapter === null || !this.selected().size) return;
        const chosen = this.passages().filter((p) => this.selected().has(p.verse));
        const item = passagesToServiceItem(book, chapter, chosen, this.passages().length);
        if (showNow) this.order.showNow(item);
        else this.order.add(item);
        this.announcement.set(showNow ? `${item.title} is now on screen.` : `Added ${item.title} to the service.`);
        this.selected.set(new Set());
    }
}

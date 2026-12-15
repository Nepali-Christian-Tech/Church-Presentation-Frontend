import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { Store } from '@ngrx/store';
import { Song } from '../../../core/api';
import { songToServiceItem } from '../../../core/library/items';
import { buildSongIndex, searchSongs } from '../../../core/library/song-search';
import { ServiceOrderStore } from '../../../core/service-order/service-order.store';
import { loadSongs, selectAllSongList, selectSongStatus } from '../../../components/store/song';

@Component({
    selector: 'app-song-library',
    standalone: true,
    imports: [MatIconModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <label for="song-search" class="sr-only">Search songs by title, code or lyrics</label>
    <div class="relative">
      <mat-icon class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">search</mat-icon>
      <input id="song-search" type="search" autocomplete="off" placeholder="Search title, code or lyrics"
        class="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-3 text-base outline-none focus:border-brand"
        [value]="query()" (input)="query.set($any($event.target).value)" />
    </div>

    @switch (status()) {
      @case ('error') {
        <div class="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
          Couldn't load songs.
          <button type="button" class="ml-2 font-semibold underline" (click)="reload()">Try again</button>
        </div>
      }
      @case ('loading') { <p class="mt-4 text-sm text-gray-600" role="status">Loading songs…</p> }
    }

    @if (status() === 'loaded') {
      <p class="mt-3 text-xs text-gray-600" aria-live="polite">
        @if (search().total > search().results.length) {
          Showing {{ search().results.length }} of {{ search().total }} songs. Refine the search to see more.
        } @else {
          {{ search().total }} {{ search().total === 1 ? 'song' : 'songs' }}
        }
      </p>
      <ul class="mt-2 divide-y divide-line">
        @for (song of search().results; track song.id) {
          <li class="flex items-center gap-2 py-1.5">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium first-letter:uppercase">{{ song.title }}</p>
              @if (song.songCode) { <p class="text-xs uppercase tracking-wide text-gray-500">{{ song.songCode }}</p> }
            </div>
            <button type="button" (click)="add(song)"
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-brand hover:bg-brand-light"
              [attr.aria-label]="'Add ' + song.title + ' to the service'">
              <mat-icon aria-hidden="true">{{ lastAdded() === song.id ? 'check' : 'add' }}</mat-icon>
            </button>
          </li>
        } @empty {
          <li class="py-6 text-center text-sm text-gray-600">No songs match “{{ query() }}”.</li>
        }
      </ul>
    }
    <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
  `,
})
export class SongLibraryComponent implements OnInit {
    private readonly store = inject(Store);
    private readonly order = inject(ServiceOrderStore);

    private readonly songs = toSignal(this.store.select(selectAllSongList), { initialValue: [] as Song[] });
    readonly status = toSignal(this.store.select(selectSongStatus), { initialValue: 'idle' as const });

    readonly query = signal('');
    readonly lastAdded = signal<number | null>(null);
    readonly announcement = signal('');

    private readonly index = computed(() => buildSongIndex(this.songs()));
    readonly search = computed(() => searchSongs(this.index(), this.query()));

    ngOnInit(): void {
        if (this.status() === 'idle') this.reload();
    }

    reload(): void {
        this.store.dispatch(loadSongs());
    }

    add(song: Song): void {
        const item = songToServiceItem(song);
        if (!item.slides.length) {
            this.announcement.set(`${song.title} has no lyrics to show.`);
            return;
        }
        this.order.add(item);
        this.lastAdded.set(song.id);
        this.announcement.set(`Added ${song.title} to the service.`);
    }
}

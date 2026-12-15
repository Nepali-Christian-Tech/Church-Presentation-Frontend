import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BibleLibraryComponent } from './bible-library.component';
import { SongLibraryComponent } from './song-library.component';

type LibraryTab = 'bhajan' | 'bible';

@Component({
    selector: 'app-library-panel',
    standalone: true,
    imports: [SongLibraryComponent, BibleLibraryComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <section class="flex h-full flex-col" aria-labelledby="library-heading">
      <h2 id="library-heading" class="mb-3 text-lg font-semibold">Library</h2>
      <div class="mb-3 flex gap-1 border-b border-line" role="tablist" aria-label="Library">
        @for (t of tabs; track t.id) {
          <button type="button" role="tab" [id]="'tab-' + t.id" [attr.aria-controls]="'panel-' + t.id"
            [attr.aria-selected]="tab() === t.id" [tabIndex]="tab() === t.id ? 0 : -1"
            class="-mb-px h-11 border-b-2 px-4 font-medium"
            [class]="tab() === t.id ? 'border-brand text-brand' : 'border-transparent text-gray-600 hover:text-gray-900'"
            (click)="select(t.id)">{{ t.label }}</button>
        }
      </div>
      <div id="panel-bhajan" role="tabpanel" aria-labelledby="tab-bhajan" [hidden]="tab() !== 'bhajan'" class="min-h-0 flex-1">
        <app-song-library />
      </div>
      <div id="panel-bible" role="tabpanel" aria-labelledby="tab-bible" [hidden]="tab() !== 'bible'" class="min-h-0 flex-1">
        @if (bibleOpened()) { <app-bible-library /> }
      </div>
    </section>
  `,
})
export class LibraryPanelComponent {
    readonly tabs: { id: LibraryTab; label: string }[] = [
        { id: 'bhajan', label: 'Bhajan' },
        { id: 'bible', label: 'Bible' },
    ];
    readonly tab = signal<LibraryTab>('bhajan');
    /** The Bible tab loads its data the first time it is opened, then stays alive. */
    readonly bibleOpened = signal(false);

    select(tab: LibraryTab): void {
        if (tab === 'bible') this.bibleOpened.set(true);
        this.tab.set(tab);
    }
}

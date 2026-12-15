import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ServiceOrderStore } from '../../core/service-order/service-order.store';
import { ServiceItem } from '../../core/slides/slide.model';

@Component({
    selector: 'app-service-order-panel',
    standalone: true,
    imports: [CdkDropList, CdkDrag, CdkDragHandle, MatIconModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <section aria-labelledby="service-heading">
      <div class="mb-3 flex items-baseline justify-between">
        <h2 id="service-heading" class="text-lg font-semibold">Service order</h2>
        @if (order.items().length) {
          <span class="text-sm text-gray-500">{{ order.items().length }} {{ order.items().length === 1 ? 'item' : 'items' }}</span>
        }
      </div>

      @if (!order.items().length) {
        <p class="rounded-lg border border-dashed border-line p-6 text-center text-sm text-gray-600">
          Add songs or verses from the library.
        </p>
      }

      <ol class="flex flex-col gap-2" cdkDropList (cdkDropListDropped)="drop($event)" aria-label="Service items">
        @for (item of order.items(); track item.id; let i = $index) {
          <li cdkDrag cdkDragLockAxis="y"
            class="flex items-stretch rounded-lg border-2"
            [class]="i === order.liveIndex() ? 'border-live bg-live-bg' : 'border-transparent bg-white'">
            <span cdkDragHandle class="flex w-7 shrink-0 cursor-grab items-center justify-center text-gray-400" title="Drag to reorder">
              <mat-icon class="!text-xl" aria-hidden="true">drag_indicator</mat-icon>
            </span>
            <button type="button" class="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 py-2 pr-1 text-left"
              (click)="order.goLive(i)" [attr.aria-current]="i === order.liveIndex() ? 'true' : null">
              <span class="w-5 shrink-0 text-right font-semibold text-gray-500">{{ i + 1 }}</span>
              <span class="min-w-0 flex-1">
                <span class="flex items-center gap-1.5">
                  <mat-icon class="!h-4 !w-4 shrink-0 !text-base text-gray-500" aria-hidden="true">{{ item.kind === 'song' ? 'music_note' : 'menu_book' }}</mat-icon>
                  <span class="truncate font-medium first-letter:uppercase" [attr.lang]="item.kind === 'verse' ? 'ne' : null">{{ item.title }}</span>
                </span>
                <span class="block truncate text-xs text-gray-500">
                  {{ item.kind === 'song' ? 'Song' : 'Bible' }}@if (item.subtitle) { · {{ item.subtitle }} } · {{ item.slides.length }} {{ item.slides.length === 1 ? 'slide' : 'slides' }}
                </span>
              </span>
              @if (i === order.liveIndex()) {
                <span class="shrink-0 rounded-full bg-live px-2 py-0.5 text-xs font-semibold text-white">Live</span>
              }
            </button>
            @if (order.items().length > 1) {
              <button type="button" class="flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-700"
                [attr.aria-label]="'Remove ' + item.title + ' from the service'" (click)="remove(item)">
                <mat-icon aria-hidden="true">close</mat-icon>
              </button>
            }
          </li>
        }
      </ol>
      <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
    </section>
  `,
})
export class ServiceOrderPanelComponent {
    readonly order = inject(ServiceOrderStore);
    readonly announcement = signal('');

    drop(event: CdkDragDrop<ServiceItem[]>): void {
        this.order.move(event.previousIndex, event.currentIndex);
    }

    remove(item: ServiceItem): void {
        this.order.remove(item.id);
        this.announcement.set(`Removed ${item.title} from the service.`);
    }
}

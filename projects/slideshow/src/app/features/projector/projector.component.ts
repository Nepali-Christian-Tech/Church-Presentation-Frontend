import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { SlidePayload } from '@slideshow/lib';
import { LiveSocketService } from '../../core/socket/live-socket.service';
import { SlideStageComponent } from '../shared/slide-stage.component';

const IDLE_MS = 2500;

/** Full-screen audience display. Shows whatever the control screen sends. */
@Component({
    selector: 'app-projector',
    standalone: true,
    imports: [SlideStageComponent, MatIconModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <main class="fixed inset-0 bg-ink" [class.cursor-none]="!active()" aria-label="Projector display">
      <app-slide-stage [slide]="slide()" />
      @if (active()) {
        <div class="absolute right-4 top-4 flex items-center gap-3 text-sm text-muted">
          <span role="status">{{ socket.connected() ? 'Connected' : 'Connecting to control…' }}</span>
          @if (fullscreenSupported) {
            <button type="button" (click)="toggleFullscreen()"
              class="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              [attr.aria-label]="isFullscreen() ? 'Exit full screen' : 'Enter full screen'">
              <mat-icon aria-hidden="true">{{ isFullscreen() ? 'fullscreen_exit' : 'fullscreen' }}</mat-icon>
            </button>
          }
        </div>
      }
    </main>
  `,
})
export class ProjectorComponent implements OnInit {
    readonly socket = inject(LiveSocketService);
    private readonly destroyRef = inject(DestroyRef);

    readonly slide = signal<SlidePayload | null>(null);
    readonly active = signal(true);
    readonly isFullscreen = signal(!!document.fullscreenElement);
    readonly fullscreenSupported = !!document.documentElement.requestFullscreen;

    private idleTimer: ReturnType<typeof setTimeout> | undefined;

    ngOnInit(): void {
        this.socket.slides$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((slide) => this.slide.set(slide));
        this.socket.connect('projector');
        this.destroyRef.onDestroy(() => {
            this.socket.disconnect();
            clearTimeout(this.idleTimer);
        });
        this.wake();
    }

    @HostListener('document:mousemove')
    @HostListener('document:touchstart')
    @HostListener('document:keydown')
    wake(): void {
        this.active.set(true);
        clearTimeout(this.idleTimer);
        this.idleTimer = setTimeout(() => this.active.set(false), IDLE_MS);
    }

    @HostListener('document:fullscreenchange')
    onFullscreenChange(): void {
        this.isFullscreen.set(!!document.fullscreenElement);
    }

    async toggleFullscreen(): Promise<void> {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
        } catch {
            // The browser refused (e.g. not triggered by a user gesture); nothing to do.
        }
    }
}

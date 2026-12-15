import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, HostListener, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ServiceOrderStore } from '../../core/service-order/service-order.store';
import { LiveSocketService } from '../../core/socket/live-socket.service';
import { controlKeyAction } from './keyboard';
import { LibraryPanelComponent } from './library/library-panel.component';
import { LivePanelComponent } from './live-panel.component';
import { ServiceOrderPanelComponent } from './service-order-panel.component';

/** Operator screen: service order, live slide controls and library. */
@Component({
    selector: 'app-control-page',
    standalone: true,
    imports: [ServiceOrderPanelComponent, LivePanelComponent, LibraryPanelComponent, MatIconModule, FormsModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './control-page.component.html',
})
export class ControlPageComponent implements OnInit {
    readonly order = inject(ServiceOrderStore);
    readonly socket = inject(LiveSocketService);
    private readonly destroyRef = inject(DestroyRef);

    pin = '';

    readonly status = computed(() => {
        if (!this.socket.connected()) {
            return this.socket.pinRejected()
                ? { tone: 'error', text: 'PIN required' }
                : { tone: 'error', text: 'Projector server offline' };
        }
        const count = this.socket.projectorCount();
        return count > 0
            ? { tone: 'ok', text: `Projector connected · ${count} ${count === 1 ? 'screen' : 'screens'}` }
            : { tone: 'idle', text: 'No projector connected' };
    });

    constructor() {
        // Send what is on screen whenever it changes, and again after every (re)connect.
        effect(() => {
            const payload = this.order.payload();
            if (this.socket.connected()) this.socket.sendSlide(payload);
        });
    }

    ngOnInit(): void {
        this.socket.connect('control');
        this.destroyRef.onDestroy(() => this.socket.disconnect());
    }

    submitPin(): void {
        if (this.pin.trim()) this.socket.setPin(this.pin);
        this.pin = '';
    }

    @HostListener('window:keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        const action = controlKeyAction(event);
        if (!action) return;
        event.preventDefault();
        switch (action.type) {
            case 'next': this.order.next(); break;
            case 'previous': this.order.previous(); break;
            case 'blank': this.order.toggleBlank(); break;
            case 'nextItem': this.order.nextItem(); break;
            case 'jump': this.order.jumpToSlide(action.slide); break;
        }
    }
}

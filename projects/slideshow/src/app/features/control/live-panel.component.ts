import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ServiceOrderStore } from '../../core/service-order/service-order.store';
import { SlideStageComponent } from '../shared/slide-stage.component';

@Component({
    selector: 'app-live-panel',
    standalone: true,
    imports: [SlideStageComponent, MatIconModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './live-panel.component.html',
})
export class LivePanelComponent {
    readonly order = inject(ServiceOrderStore);
}

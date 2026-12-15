import { CommonModule } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Observable } from 'rxjs';

@Component({
    selector: 'lib-spinner',
    imports: [CommonModule],
    templateUrl: './spinner.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './spinner.component.css'
})
export class SpinnerComponent {

  @Input()
  loaderStatus$!: Observable<boolean>;
}

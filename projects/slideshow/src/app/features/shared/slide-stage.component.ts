import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SlidePayload } from '@slideshow/lib';
import { fitFontSize, ROMAN_SCALE } from '../../core/slides/fit';

/**
 * Renders a SlidePayload on a dark stage. Sizes are relative to the stage
 * (container query units), so the same component is the projector screen
 * and the operator's "On screen now" preview.
 */
@Component({
    selector: 'app-slide-stage',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <div class="stage" [style.--size]="size()" [style.--roman]="romanSize()">
      @if (visible(); as s) {
        <div class="body" [attr.lang]="'ne'">
          @if (s.kind === 'verse' && s.reference) {
            <p class="ref">{{ s.reference }}@if (s.referenceEn) {<span class="ref-en"> · {{ s.referenceEn }}</span>}</p>
          }
          <div class="lines">
            @for (line of s.lines; track $index) { <p>{{ line }}</p> }
          </div>
          @if (showRoman()) {
            <div class="roman" lang="en">
              @for (line of s.romanLines; track $index) { <p>{{ line }}</p> }
            </div>
          }
        </div>
        <footer class="footer">
          <span class="title">{{ s.itemTitle }}</span>
          <span>{{ s.index + 1 }} / {{ s.total }}</span>
        </footer>
      }
    </div>
  `,
    styles: [`
    :host { display: block; width: 100%; height: 100%; }
    .stage {
      container-type: size; position: relative; width: 100%; height: 100%;
      background: #101218; color: #fff; overflow: hidden;
      font-family: Mukta, "Noto Sans Devanagari", sans-serif;
    }
    .body {
      position: absolute; inset: 4cqw 5cqw 7cqw; display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center; gap: 1.2cqw;
    }
    .lines p {
      margin: 0; font-weight: 600; line-height: 1.3;
      font-size: min(calc(var(--size) * 1cqw), calc(var(--size) * 1.78cqh));
    }
    .roman p {
      margin: 0; color: #A9ACB8; line-height: 1.3;
      font-size: min(calc(var(--roman) * 1cqw), calc(var(--roman) * 1.78cqh));
    }
    .ref {
      margin: 0; color: #E0A43A; font-weight: 600;
      font-size: min(2.6cqw, 4.6cqh);
    }
    .ref-en { color: #A9ACB8; font-weight: 400; }
    .footer {
      position: absolute; left: 4cqw; right: 4cqw; bottom: 2cqw; display: flex;
      justify-content: space-between; gap: 2cqw; color: #A9ACB8; font-size: min(1.5cqw, 2.7cqh);
    }
    .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `],
})
export class SlideStageComponent {
    readonly slide = input<SlidePayload | null>(null);

    readonly visible = computed(() => {
        const slide = this.slide();
        return slide && slide.kind !== 'blank' ? slide : null;
    });

    readonly showRoman = computed(() => {
        const slide = this.visible();
        return !!slide && slide.showRoman && slide.romanLines.length > 0;
    });

    readonly size = computed(() => {
        const slide = this.visible();
        if (!slide) return 6;
        return fitFontSize(slide.lines, this.showRoman() ? slide.romanLines : []);
    });

    readonly romanSize = computed(() => Math.round(this.size() * ROMAN_SCALE * 100) / 100);
}

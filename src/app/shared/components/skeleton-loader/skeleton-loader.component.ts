import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (type === 'room') {
      @for (i of items; track i) {
        <div style="display:flex;align-items:center;gap:0.75rem;padding:0.625rem 0.75rem;border-radius:12px;">
          <div class="shimmer" style="width:40px;height:40px;border-radius:50%;flex-shrink:0;"></div>
          <div style="flex:1;">
            <div class="shimmer" style="height:13px;border-radius:6px;width:60%;margin-bottom:6px;"></div>
            <div class="shimmer" style="height:11px;border-radius:6px;width:80%;"></div>
          </div>
          <div class="shimmer" style="height:10px;width:32px;border-radius:6px;"></div>
        </div>
      }
    } @else if (type === 'message') {
      @for (i of items; track i) {
        <div [style.display]="'flex'" [style.flex-direction]="i % 2 === 0 ? 'row' : 'row-reverse'" style="align-items:flex-end;gap:0.5rem;margin-bottom:0.5rem;">
          <div class="shimmer" style="width:32px;height:32px;border-radius:50%;flex-shrink:0;"></div>
          <div class="shimmer" [style.width]="(i % 3 === 0 ? '55%' : '40%')" style="height:38px;border-radius:16px;"></div>
        </div>
      }
    } @else {
      @for (i of items; track i) {
        <div class="shimmer" style="height:16px;border-radius:8px;margin-bottom:0.5rem;width:100%;"></div>
      }
    }
  `,
})
export class SkeletonLoaderComponent {
  @Input() type: 'room' | 'message' | 'text' = 'room';
  @Input() count = 6;

  get items() { return Array.from({ length: this.count }, (_, i) => i); }
}

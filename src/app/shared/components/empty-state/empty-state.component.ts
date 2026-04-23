import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty-state">
      <div class="empty-icon">
        <i [class]="'bi bi-' + icon"></i>
      </div>
      <div class="empty-title">{{ title }}</div>
      <div class="empty-desc">{{ description }}</div>
      <ng-content></ng-content>
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input() title = 'Không có dữ liệu';
  @Input() description = '';
}

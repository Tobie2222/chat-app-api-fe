import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button class="btn btn-icon" (click)="theme.toggle()" [title]="theme.theme() === 'light' ? 'Chuyển dark mode' : 'Chuyển light mode'">
      @if (theme.theme() === 'light') {
        <i class="bi bi-moon-stars-fill" style="color:var(--text-secondary);font-size:0.9rem;"></i>
      } @else {
        <i class="bi bi-sun-fill" style="color:#F59E0B;font-size:0.9rem;"></i>
      }
    </button>
  `,
})
export class ThemeToggleComponent {
  theme = inject(ThemeService);
}

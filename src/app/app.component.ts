import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastService } from './core/services/toast.service';
import { LoadingService } from './core/services/loading.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  template: `
    <!-- Loading Overlay -->
    @if (loading.loading()) {
      <div class="loading-overlay">
        <div class="spinner"></div>
      </div>
    }

    <!-- Toast Container -->
    <div class="toast-container-custom">
      @for (toast of toastSvc.toasts(); track toast.id) {
        <div class="toast-item toast-{{ toast.type }}" [class.toast-exit]="toast.exiting">
          <div class="toast-icon">
            @if (toast.type === 'success') { <i class="bi bi-check-lg"></i> }
            @else if (toast.type === 'error') { <i class="bi bi-x-lg"></i> }
            @else { <i class="bi bi-info-lg"></i> }
          </div>
          <div class="toast-body">
            <div class="toast-title">{{ toast.title }}</div>
            @if (toast.message) {
              <div class="toast-message">{{ toast.message }}</div>
            }
          </div>
          <button class="toast-close" (click)="toastSvc.remove(toast.id)">
            <i class="bi bi-x"></i>
          </button>
        </div>
      }
    </div>

    <router-outlet />
  `,
})
export class AppComponent implements OnInit {
  readonly toastSvc = inject(ToastService);
  readonly loading = inject(LoadingService);
  private theme = inject(ThemeService);

  ngOnInit() {
    // ThemeService initializes theme via effect in constructor
  }
}

import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { User, getUserInitials, getUserFullName } from '../../../core/models/user.model';

const COLORS = ['#1A73E8','#0EA5E9','#14B8A6','#10B981','#F59E0B','#EF4444','#EC4899','#8B5CF6'];

function stableColor(str: string): string {
  let hash = 0;
  for (const c of str) hash = (hash * 31 + c.charCodeAt(0)) & 0xffffffff;
  return COLORS[Math.abs(hash) % COLORS.length];
}

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="avatar-container" [class]="'avatar-' + size" [style.position]="'relative'">
      @if (user?.avatar) {
        <img [src]="user!.avatar" [alt]="displayName"
          class="avatar-img"
          (error)="imgError = true"
          [style.display]="imgError ? 'none' : 'block'">
        @if (imgError) {
          <div class="avatar-fallback" [style.background]="color">{{ initials }}</div>
        }
      } @else {
        <div class="avatar-fallback" [style.background]="color">{{ initials }}</div>
      }

      @if (showStatus) {
        <div class="avatar-status-dot" [class.online]="user?.isOnline"></div>
      }
    </div>
  `,
  styles: [`
    .avatar-container { display: inline-block; flex-shrink: 0; }

    .avatar-img, .avatar-fallback {
      border-radius: 50%;
      width: 100%; height: 100%;
      display: flex; align-items: center; justify-content: center;
      object-fit: cover;
      font-weight: 600;
      color: white;
      user-select: none;
    }

    .avatar-sm { width: 32px; height: 32px; font-size: 0.7rem; }
    .avatar-md { width: 40px; height: 40px; font-size: 0.875rem; }
    .avatar-lg { width: 48px; height: 48px; font-size: 1rem; }
    .avatar-xl { width: 64px; height: 64px; font-size: 1.25rem; }
    .avatar-2xl { width: 80px; height: 80px; font-size: 1.5rem; }
    .avatar-3xl { width: 96px; height: 96px; font-size: 1.75rem; }

    .avatar-status-dot {
      position: absolute;
      bottom: 0; right: 0;
      width: 10px; height: 10px;
      border-radius: 50%;
      background: #94A3B8;
      border: 2px solid var(--bg-surface);
      &.online { background: #10B981; }
    }

    .avatar-sm .avatar-status-dot { width: 8px; height: 8px; }
    .avatar-lg .avatar-status-dot { width: 12px; height: 12px; }
    .avatar-xl .avatar-status-dot { width: 13px; height: 13px; }
  `],
})
export class AvatarComponent implements OnChanges {
  @Input() user?: User | null;
  @Input() name?: string;
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' = 'md';
  @Input() showStatus = false;

  initials = '?';
  displayName = '';
  color = '#6366F1';
  imgError = false;

  ngOnChanges() {
    this.imgError = false;
    if (this.user) {
      this.displayName = getUserFullName(this.user);
      this.initials = getUserInitials(this.user);
      this.color = stableColor(this.user.email ?? this.displayName);
    } else if (this.name) {
      const parts = this.name.trim().split(' ');
      this.displayName = this.name;
      this.initials = parts.map(p => p[0]).join('').slice(0, 2).toUpperCase() || '?';
      this.color = stableColor(this.name);
    }
  }
}

import { Component, inject, signal, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject, switchMap } from 'rxjs';
import { ChatService } from '../../../core/services/chat.service';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { User, getUserFullName } from '../../../core/models/user.model';
import { RoomType } from '../../../core/models/room.model';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-create-room',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, AvatarComponent],
  template: `
    <div style="position:fixed;inset:0;z-index:1050;display:flex;align-items:center;justify-content:center;padding:1rem;">
      <div style="position:absolute;inset:0;background:rgba(0,0,0,0.4);backdrop-filter:blur(4px);" (click)="close.emit()"></div>

      <div style="position:relative;background:var(--bg-surface);border-radius:16px;width:100%;max-width:480px;box-shadow:var(--shadow-lg);animation:scaleIn 0.2s ease;">
        <!-- Header -->
        <div style="padding:1.25rem 1.5rem;border-bottom:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;">
          <h5 style="margin:0;font-size:1rem;font-weight:700;">Cuộc trò chuyện mới</h5>
          <button class="btn btn-icon" (click)="close.emit()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <!-- Body -->
        <div style="padding:1.25rem 1.5rem;">
          <!-- Type selector -->
          <div style="display:flex;gap:0.75rem;margin-bottom:1.25rem;">
            <button
              class="type-btn"
              [class.active]="roomType() === 0"
              (click)="roomType.set(0)"
              style="flex:1;padding:0.75rem;border-radius:12px;border:2px solid;text-align:center;cursor:pointer;font-size:0.875rem;font-weight:500;transition:all 0.2s;"
              [style.border-color]="roomType() === 0 ? 'var(--primary)' : 'var(--border-color)'"
              [style.background]="roomType() === 0 ? 'var(--primary-bg)' : 'var(--bg-surface-2)'"
              [style.color]="roomType() === 0 ? 'var(--primary)' : 'var(--text-secondary)'"
            >
              <i class="bi bi-person d-block mb-1" style="font-size:1.25rem;"></i>
              Cá nhân
            </button>
            <button
              class="type-btn"
              [class.active]="roomType() === 1"
              (click)="roomType.set(1)"
              style="flex:1;padding:0.75rem;border-radius:12px;border:2px solid;text-align:center;cursor:pointer;font-size:0.875rem;font-weight:500;transition:all 0.2s;"
              [style.border-color]="roomType() === 1 ? 'var(--primary)' : 'var(--border-color)'"
              [style.background]="roomType() === 1 ? 'var(--primary-bg)' : 'var(--bg-surface-2)'"
              [style.color]="roomType() === 1 ? 'var(--primary)' : 'var(--text-secondary)'"
            >
              <i class="bi bi-people d-block mb-1" style="font-size:1.25rem;"></i>
              Nhóm
            </button>
          </div>

          <!-- Group name -->
          @if (roomType() === 1) {
            <div class="mb-3">
              <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">
                Tên nhóm <span style="color:var(--danger)">*</span>
              </label>
              <input type="text" class="form-control" placeholder="Tên nhóm..." [(ngModel)]="groupName">
            </div>
          }

          <!-- Search Users -->
          <div class="mb-3">
            <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">
              {{ roomType() === 0 ? 'Chọn người dùng' : 'Thêm thành viên' }}
            </label>
            <div class="search-wrapper">
              <i class="bi bi-search search-icon"></i>
              <input type="text" class="form-control" placeholder="Tìm tên hoặc email..."
                [ngModel]="searchQuery()"
                (ngModelChange)="onSearch($event)">
            </div>
          </div>

          <!-- Selected chips -->
          @if (selectedUsers().length > 0) {
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.875rem;">
              @for (u of selectedUsers(); track u.id) {
                <div class="chip">
                  <app-avatar [user]="u" size="sm"></app-avatar>
                  <span>{{ u.firstName }}</span>
                  <button class="chip-close" (click)="removeUser(u)">
                    <i class="bi bi-x"></i>
                  </button>
                </div>
              }
            </div>
          }

          <!-- Search results -->
          @if (searching()) {
            <div style="text-align:center;padding:1rem;color:var(--text-muted);font-size:0.8rem;">
              <span class="spinner-border spinner-border-sm me-2"></span>Đang tìm...
            </div>
          } @else if (searchResults().length > 0) {
            <div style="max-height:200px;overflow-y:auto;border:1px solid var(--border-color);border-radius:12px;">
              @for (user of searchResults(); track user.id) {
                <div
                  style="display:flex;align-items:center;gap:0.75rem;padding:0.625rem 0.875rem;cursor:pointer;transition:background 0.15s;"
                  [style.background]="isSelected(user) ? 'var(--bg-active)' : 'transparent'"
                  (click)="toggleUser(user)"
                  (mouseenter)="onRowHover($event, user, true)"
                  (mouseleave)="onRowHover($event, user, false)"
                >
                  <app-avatar [user]="user" size="sm" [showStatus]="true"></app-avatar>
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:0.875rem;font-weight:500;color:var(--text-primary);">{{ getUserFullName(user) }}</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">{{ user.email }}</div>
                  </div>
                  @if (isSelected(user)) {
                    <i class="bi bi-check-circle-fill" style="color:var(--primary);"></i>
                  }
                </div>
              }
            </div>
          } @else if (searchQuery() && !searching()) {
            <div style="text-align:center;padding:1rem;color:var(--text-muted);font-size:0.8rem;">
              Không tìm thấy người dùng
            </div>
          }
        </div>

        <!-- Footer -->
        <div style="padding:1rem 1.5rem;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:0.75rem;">
          <button class="btn btn-ghost" (click)="close.emit()">Huỷ</button>
          <button
            class="btn btn-primary"
            style="justify-content:center;min-width:100px;"
            [disabled]="!canCreate() || loading()"
            (click)="onCreate()"
          >
            @if (loading()) {
              <span class="spinner-border spinner-border-sm me-2"></span>
            } @else {
              <i class="bi bi-plus-lg me-1"></i>
            }
            Tạo
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CreateRoomComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<number>();

  private chatSvc = inject(ChatService);
  private userSvc = inject(UserService);
  private toastSvc = inject(ToastService);
  private authSvc = inject(AuthService);

  roomType = signal<RoomType>(0);
  groupName = '';
  searchQuery = signal('');
  searchResults = signal<User[]>([]);
  selectedUsers = signal<User[]>([]);
  searching = signal(false);
  loading = signal(false);

  private searchSubject = new Subject<string>();

  getUserFullName = getUserFullName;

  onRowHover(e: MouseEvent, user: User, enter: boolean) {
    const el = e.currentTarget as HTMLElement;
    el.style.background = enter
      ? (this.isSelected(user) ? 'var(--bg-active)' : 'var(--bg-hover)')
      : (this.isSelected(user) ? 'var(--bg-active)' : 'transparent');
  }

  ngOnInit() {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => {
        if (!q.trim()) { this.searchResults.set([]); return []; }
        this.searching.set(true);
        return this.userSvc.searchUsers(q);
      })
    ).subscribe({
      next: (res: any) => {
        if (res?.data) {
          const me = this.authSvc.currentUser();
          this.searchResults.set(res.data.filter((u: User) => u.id !== me?.id));
        }
        this.searching.set(false);
      },
      error: () => { this.searching.set(false); },
    });
  }

  onSearch(q: string) {
    this.searchQuery.set(q);
    this.searchSubject.next(q);
  }

  isSelected(user: User): boolean {
    return this.selectedUsers().some(u => u.id === user.id);
  }

  toggleUser(user: User) {
    if (this.roomType() === 0) {
      this.selectedUsers.set([user]);
    } else {
      if (this.isSelected(user)) this.removeUser(user);
      else this.selectedUsers.update(list => [...list, user]);
    }
  }

  removeUser(user: User) {
    this.selectedUsers.update(list => list.filter(u => u.id !== user.id));
  }

  canCreate(): boolean {
    if (this.selectedUsers().length === 0) return false;
    if (this.roomType() === 1 && !this.groupName.trim()) return false;
    return true;
  }

  onCreate() {
    if (!this.canCreate()) return;
    this.loading.set(true);

    const dto = {
      type: this.roomType(),
      memberIds: this.selectedUsers().map(u => u.id),
      ...(this.roomType() === 1 ? { name: this.groupName.trim() } : {}),
    };

    this.chatSvc.createRoom(dto).subscribe({
      next: (res) => {
        this.toastSvc.success('Tạo thành công!');
        this.created.emit(res.data.id);
      },
      error: (err: HttpErrorResponse) => {
        const msg = err.error?.message ?? 'Không thể tạo phòng chat';
        this.toastSvc.error('Lỗi', Array.isArray(msg) ? msg[0] : msg);
        this.loading.set(false);
      },
    });
  }
}

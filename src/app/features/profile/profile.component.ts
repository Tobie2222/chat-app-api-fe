import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { ChatService } from '../../core/services/chat.service';
import { ToastService } from '../../core/services/toast.service';
import { ThemeService } from '../../core/services/theme.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';
import { HttpErrorResponse } from '@angular/common/http';

type TabType = 'info' | 'password' | 'settings';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AvatarComponent, ThemeToggleComponent],
  template: `
    <div style="min-height:100dvh;background:var(--bg-base);">
      <!-- Top bar -->
      <div style="background:var(--bg-surface);border-bottom:1px solid var(--border-color);padding:0.875rem 1.5rem;display:flex;align-items:center;gap:0.75rem;">
        <a routerLink="/chat" class="btn btn-icon">
          <i class="bi bi-arrow-left"></i>
        </a>
        <h5 style="margin:0;font-size:1rem;font-weight:700;">Hồ sơ cá nhân</h5>
      </div>

      <div style="max-width:680px;margin:0 auto;padding:1.5rem 1rem;">
        <!-- Profile Card -->
        <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:16px;overflow:hidden;margin-bottom:1.5rem;">
          <!-- Cover -->
          <div class="profile-cover"></div>

          <!-- Avatar -->
          <div style="padding:0 1.5rem 1.5rem;position:relative;">
            <div class="profile-avatar-wrapper" style="position:relative;margin-top:-40px;display:inline-block;bottom:auto;left:auto;">
              <app-avatar [user]="currentUser()" size="3xl" [showStatus]="true"></app-avatar>
              <div class="avatar-overlay" (click)="triggerAvatarUpload()">
                <i class="bi bi-camera-fill"></i>
              </div>
            </div>
            <input type="file" #fileInput style="display:none;" accept="image/*" (change)="onAvatarChange($event)">

            <div style="margin-top:0.75rem;">
              <h3 style="font-size:1.25rem;font-weight:700;margin-bottom:0.2rem;">
                {{ currentUser()?.firstName }} {{ currentUser()?.lastName }}
              </h3>
              <div style="font-size:0.8125rem;color:var(--text-muted);">{{ currentUser()?.email }}</div>
              <div style="display:flex;gap:1rem;margin-top:0.875rem;">
                <div style="text-align:center;">
                  <div style="font-size:1.1rem;font-weight:700;color:var(--text-primary);">{{ directCount() }}</div>
                  <div style="font-size:0.72rem;color:var(--text-muted);">Cuộc trò chuyện</div>
                </div>
                <div style="text-align:center;">
                  <div style="font-size:1.1rem;font-weight:700;color:var(--text-primary);">{{ groupsCount() }}</div>
                  <div style="font-size:0.72rem;color:var(--text-muted);">Nhóm</div>
                </div>
                <div style="display:flex;align-items:center;gap:0.375rem;margin-left:auto;">
                  <div class="online-dot"></div>
                  <span style="font-size:0.8rem;color:var(--accent);font-weight:500;">Online</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Tabs -->
        <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:16px;overflow:hidden;">
          <div class="nav-tabs-custom">
            @for (tab of tabs; track tab.key) {
              <button class="nav-tab" [class.active]="activeTab() === tab.key" (click)="activeTab.set(tab.key)">
                <i [class]="'bi bi-' + tab.icon + ' me-1'"></i>{{ tab.label }}
              </button>
            }
          </div>

          <div style="padding:1.5rem;">
            <!-- Info Tab -->
            @if (activeTab() === 'info') {
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                <div class="row g-3 mb-3">
                  <div class="col-md-6">
                    <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">Họ</label>
                    <input type="text" class="form-control" formControlName="firstName">
                  </div>
                  <div class="col-md-6">
                    <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">Tên</label>
                    <input type="text" class="form-control" formControlName="lastName">
                  </div>
                </div>

                <div class="mb-3">
                  <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">Email</label>
                  <input type="email" class="form-control" [value]="currentUser()?.email" disabled
                    style="background:var(--bg-surface-2);cursor:not-allowed;">
                </div>

                <div class="mb-4">
                  <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">Số điện thoại</label>
                  <div class="input-group-icon">
                    <i class="bi bi-telephone field-icon"></i>
                    <input type="tel" class="form-control" formControlName="phoneNumber" placeholder="0901234567">
                  </div>
                </div>

                <button type="submit" class="btn btn-primary" style="justify-content:center;" [disabled]="savingProfile()">
                  @if (savingProfile()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>Đang lưu...
                  } @else {
                    <i class="bi bi-check2 me-1"></i>Lưu thay đổi
                  }
                </button>
              </form>
            }

            <!-- Password Tab -->
            @if (activeTab() === 'password') {
              <form [formGroup]="pwdForm" (ngSubmit)="changePassword()">
                <div class="mb-3">
                  <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">
                    Mật khẩu mới
                  </label>
                  <div class="input-group-icon icon-right">
                    <i class="bi bi-lock field-icon"></i>
                    <input [type]="showNewPwd() ? 'text' : 'password'" class="form-control"
                      formControlName="newPassword" placeholder="Tối thiểu 8 ký tự">
                    <i class="bi field-icon" [class.bi-eye]="!showNewPwd()" [class.bi-eye-slash]="showNewPwd()"
                      (click)="showNewPwd.set(!showNewPwd())"></i>
                  </div>
                </div>

                <div class="mb-4">
                  <label style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);display:block;margin-bottom:0.375rem;">
                    Xác nhận mật khẩu mới
                  </label>
                  <div class="input-group-icon">
                    <i class="bi bi-lock-fill field-icon"></i>
                    <input type="password" class="form-control"
                      formControlName="confirm" placeholder="Nhập lại mật khẩu">
                  </div>
                  @if (pwdForm.get('confirm')?.dirty && pwdForm.errors?.['mismatch']) {
                    <div class="error-message">Mật khẩu không khớp</div>
                  }
                </div>

                <button type="submit" class="btn btn-primary" style="justify-content:center;" [disabled]="savingPwd()">
                  @if (savingPwd()) {
                    <span class="spinner-border spinner-border-sm me-2"></span>Đang đổi...
                  } @else {
                    <i class="bi bi-shield-lock me-1"></i>Đổi mật khẩu
                  }
                </button>
              </form>
            }

            <!-- Settings Tab -->
            @if (activeTab() === 'settings') {
              <div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:0.875rem;background:var(--bg-surface-2);border-radius:12px;margin-bottom:0.75rem;">
                  <div>
                    <div style="font-size:0.875rem;font-weight:500;color:var(--text-primary);">Dark Mode</div>
                    <div style="font-size:0.775rem;color:var(--text-muted);">Chuyển sang giao diện tối</div>
                  </div>
                  <app-theme-toggle />
                </div>

                <div style="padding:0.875rem;background:var(--bg-surface-2);border-radius:12px;margin-bottom:0.75rem;">
                  <div style="font-size:0.875rem;font-weight:500;color:var(--text-primary);margin-bottom:0.25rem;">Tài khoản</div>
                  <div style="font-size:0.775rem;color:var(--text-muted);">Ngày tham gia: {{ formatDate(currentUser()?.createdAt) }}</div>
                </div>

                <div style="margin-top:1.5rem;padding-top:1.25rem;border-top:1px solid var(--border-color);">
                  <button class="btn" style="color:var(--danger);background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.15);border-radius:10px;justify-content:center;width:100%;"
                    (click)="logout()">
                    <i class="bi bi-box-arrow-right me-2"></i>Đăng xuất
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authSvc = inject(AuthService);
  private userSvc = inject(UserService);
  private toastSvc = inject(ToastService);
  theme = inject(ThemeService);

  private chatSvc = inject(ChatService);

  currentUser = this.authSvc.currentUser;
  activeTab = signal<TabType>('info');

  groupsCount = computed(() => {
    const rooms = this.chatSvc['roomsSubject'].getValue();
    return rooms.filter(r => r.type === 1).length;
  });

  directCount = computed(() => {
    const rooms = this.chatSvc['roomsSubject'].getValue();
    return rooms.filter(r => r.type === 0).length;
  });
  savingProfile = signal(false);
  savingPwd = signal(false);
  showNewPwd = signal(false);

  tabs = [
    { key: 'info' as TabType, icon: 'person', label: 'Thông tin' },
    { key: 'password' as TabType, icon: 'shield-lock', label: 'Mật khẩu' },
    { key: 'settings' as TabType, icon: 'gear', label: 'Cài đặt' },
  ];

  profileForm = this.fb.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phoneNumber: [''],
  });

  pwdForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirm: ['', Validators.required],
  }, { validators: this.matchPwd });

  ngOnInit() {
    const u = this.currentUser();
    if (u) {
      this.profileForm.patchValue({
        firstName: u.firstName,
        lastName: u.lastName,
        phoneNumber: u.phoneNumber ?? '',
      });
    }
    if (this.chatSvc['roomsSubject'].getValue().length === 0) {
      this.chatSvc.getRooms().subscribe();
    }
  }

  private matchPwd(group: any) {
    const p = group.get('newPassword')?.value;
    const c = group.get('confirm')?.value;
    if (p && c && p !== c) return { mismatch: true };
    return null;
  }

  saveProfile() {
    if (this.profileForm.invalid) return;
    this.savingProfile.set(true);

    this.userSvc.updateProfile({
      firstName: this.profileForm.value.firstName!,
      lastName: this.profileForm.value.lastName!,
      phoneNumber: this.profileForm.value.phoneNumber ?? undefined,
    }).subscribe({
      next: (res) => {
        this.authSvc['currentUser'].set(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
        this.toastSvc.success('Đã lưu', 'Thông tin đã được cập nhật');
        this.savingProfile.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.toastSvc.error('Lỗi', err.error?.message ?? 'Cập nhật thất bại');
        this.savingProfile.set(false);
      },
    });
  }

  changePassword() {
    if (this.pwdForm.invalid || this.pwdForm.errors?.['mismatch']) return;
    this.savingPwd.set(true);

    this.userSvc.updatePassword(this.pwdForm.value.newPassword!).subscribe({
      next: () => {
        this.toastSvc.success('Đổi thành công', 'Mật khẩu đã được cập nhật');
        this.pwdForm.reset();
        this.savingPwd.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.toastSvc.error('Lỗi', err.error?.message ?? 'Đổi mật khẩu thất bại');
        this.savingPwd.set(false);
      },
    });
  }

  triggerAvatarUpload() {
    document.querySelector<HTMLInputElement>('input[type=file]')?.click();
  }

  onAvatarChange(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const ext = '.' + file.name.split('.').pop();

    this.userSvc.getAvatarUploadUrl(ext).subscribe({
      next: (res) => {
        fetch(res.uploadUrl, { method: 'PUT', body: file }).then(() => {
          this.userSvc.updateAvatar(res.avatarUrl).subscribe({
            next: (r) => {
              this.authSvc['currentUser'].set(r.data);
              localStorage.setItem('user', JSON.stringify(r.data));
              this.toastSvc.success('Cập nhật ảnh', 'Avatar đã được thay đổi');
            },
          });
        });
      },
      error: () => this.toastSvc.error('Lỗi', 'Không thể upload ảnh'),
    });
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  logout() { this.authSvc.logout(); }
}

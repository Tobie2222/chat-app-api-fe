import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div>
      @if (!sent()) {
        <div>
          <div style="width:48px;height:48px;background:var(--primary-bg);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;margin-bottom:1rem;">
            🔑
          </div>
          <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:0.25rem;">Quên mật khẩu</h2>
          <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;">
            Nhập email để nhận liên kết đặt lại mật khẩu.
          </p>

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="mb-4">
              <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Email</label>
              <div class="input-group-icon">
                <i class="bi bi-envelope field-icon"></i>
                <input type="email" class="form-control" [class.is-invalid]="isInvalid('email')"
                  formControlName="email" placeholder="you@example.com">
              </div>
              @if (isInvalid('email')) {
                <div class="error-message">Email không hợp lệ</div>
              }
            </div>

            @if (errorMsg()) {
              <div class="alert" style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:0.625rem 0.875rem;font-size:0.8125rem;color:var(--danger);margin-bottom:1rem;">
                {{ errorMsg() }}
              </div>
            }

            <button type="submit" class="btn btn-primary w-100"
              style="padding:0.7rem;justify-content:center;"
              [disabled]="loading()">
              @if (loading()) {
                <span class="spinner-border spinner-border-sm me-2"></span>Đang gửi...
              } @else {
                <i class="bi bi-send me-1"></i>Gửi liên kết
              }
            </button>
          </form>

          <p style="text-align:center;font-size:0.875rem;color:var(--text-secondary);margin-top:1.25rem;">
            <a routerLink="/auth/login" style="color:var(--primary);font-weight:500;">
              <i class="bi bi-arrow-left me-1"></i>Quay lại đăng nhập
            </a>
          </p>
        </div>
      } @else {
        <div style="text-align:center;animation:scaleIn 0.3s ease;">
          <div style="width:64px;height:64px;background:rgba(16,185,129,0.1);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 1.25rem;font-size:2rem;">
            ✉️
          </div>
          <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:0.5rem;">Kiểm tra hộp thư!</h2>
          <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;line-height:1.6;">
            Chúng tôi đã gửi liên kết đặt lại mật khẩu đến<br>
            <strong style="color:var(--text-primary);">{{ form.value.email }}</strong>
          </p>
          <a routerLink="/auth/login" class="btn btn-primary" style="justify-content:center;">
            <i class="bi bi-arrow-left me-1"></i>Về trang đăng nhập
          </a>
        </div>
      }
    </div>
  `,
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  loading = signal(false);
  sent = signal(false);
  errorMsg = signal('');

  form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });

  isInvalid(f: string) {
    const c = this.form.get(f);
    return !!(c?.invalid && (c?.dirty || c?.touched));
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMsg.set('');

    this.auth.forgotPassword(this.form.value.email!).subscribe({
      next: () => { this.sent.set(true); this.loading.set(false); },
      error: (err: HttpErrorResponse) => {
        this.errorMsg.set(err.error?.message ?? 'Có lỗi xảy ra');
        this.loading.set(false);
      },
    });
  }
}

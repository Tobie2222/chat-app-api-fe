import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div>
      <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:0.375rem;">Đăng nhập</h2>
      <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;">
        Chào mừng trở lại! Vui lòng đăng nhập.
      </p>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <!-- Email -->
        <div class="mb-3">
          <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">
            Email
          </label>
          <div class="input-group-icon">
            <i class="bi bi-envelope field-icon"></i>
            <input
              type="email"
              class="form-control"
              [class.is-invalid]="isInvalid('email')"
              formControlName="email"
              placeholder="you@example.com"
              autocomplete="email"
            >
          </div>
          @if (isInvalid('email')) {
            <div class="error-message">
              @if (f['email'].errors?.['required']) { Email là bắt buộc }
              @else if (f['email'].errors?.['email']) { Email không hợp lệ }
            </div>
          }
        </div>

        <!-- Password -->
        <div class="mb-4">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <label class="form-label mb-0" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">
              Mật khẩu
            </label>
            <a routerLink="/auth/forgot-password" style="font-size:0.8rem;color:var(--primary);">
              Quên mật khẩu?
            </a>
          </div>
          <div class="input-group-icon icon-right">
            <i class="bi bi-lock field-icon"></i>
            <input
              [type]="showPwd() ? 'text' : 'password'"
              class="form-control"
              [class.is-invalid]="isInvalid('password')"
              formControlName="password"
              placeholder="••••••••"
              autocomplete="current-password"
            >
            <i
              class="bi field-icon"
              [class.bi-eye]="!showPwd()"
              [class.bi-eye-slash]="showPwd()"
              (click)="showPwd.set(!showPwd())"
            ></i>
          </div>
          @if (isInvalid('password')) {
            <div class="error-message">Mật khẩu là bắt buộc</div>
          }
        </div>

        <!-- Error -->
        @if (errorMsg()) {
          <div class="alert" style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:0.625rem 0.875rem;font-size:0.8125rem;color:var(--danger);margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            <i class="bi bi-exclamation-circle-fill"></i>
            {{ errorMsg() }}
          </div>
        }

        <button
          type="submit"
          class="btn btn-primary w-100"
          style="padding:0.7rem;font-size:0.9375rem;justify-content:center;"
          [disabled]="loading()"
        >
          @if (loading()) {
            <span class="spinner-border spinner-border-sm me-2"></span>
            Đang đăng nhập...
          } @else {
            <i class="bi bi-box-arrow-in-right me-1"></i>
            Đăng nhập
          }
        </button>
      </form>

      <div class="divider" style="margin:1.5rem 0;position:relative;text-align:center;">
        <span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:var(--bg-surface);padding:0 0.75rem;font-size:0.8rem;color:var(--text-muted);">
          hoặc
        </span>
      </div>

      <p style="text-align:center;font-size:0.875rem;color:var(--text-secondary);">
        Chưa có tài khoản?
        <a routerLink="/auth/register" style="font-weight:600;">Đăng ký ngay</a>
      </p>
    </div>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  showPwd = signal(false);
  errorMsg = signal('');

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  get f() { return this.form.controls; }

  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && (c?.dirty || c?.touched));
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMsg.set('');

    this.auth.login({ email: this.f['email'].value!, password: this.f['password'].value! }).subscribe({
      next: () => {
        this.toast.success('Đăng nhập thành công', 'Chào mừng trở lại!');
        this.router.navigate(['/chat']);
      },
      error: (err: HttpErrorResponse) => {
        const msg = err.error?.message ?? 'Email hoặc mật khẩu không đúng';
        this.errorMsg.set(Array.isArray(msg) ? msg[0] : msg);
        this.loading.set(false);
      },
    });
  }
}

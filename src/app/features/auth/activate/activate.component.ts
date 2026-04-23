import { Component, inject, signal, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-activate',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div style="text-align:center;">
      @if (status() === 'input') {
        <div>
          <div style="width:48px;height:48px;background:var(--primary-bg);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;margin:0 auto 1rem;">
            📧
          </div>
          <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:0.5rem;">Kích hoạt tài khoản</h2>
          <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;line-height:1.6;">
            Nhập mã kích hoạt đã được gửi đến email của bạn.
          </p>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" style="text-align:left;">
            <div class="mb-4">
              <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Mã kích hoạt</label>
              <input type="text" class="form-control" [class.is-invalid]="isInvalid('codeId')"
                formControlName="codeId" placeholder="Nhập mã từ email..."
                style="text-align:center;font-size:1.1rem;letter-spacing:2px;">
              @if (isInvalid('codeId')) {
                <div class="error-message">Mã kích hoạt là bắt buộc</div>
              }
            </div>

            @if (errorMsg()) {
              <div class="alert" style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:0.625rem 0.875rem;font-size:0.8125rem;color:var(--danger);margin-bottom:1rem;text-align:center;">
                {{ errorMsg() }}
              </div>
            }

            <button type="submit" class="btn btn-primary w-100"
              style="padding:0.7rem;justify-content:center;"
              [disabled]="loading()">
              @if (loading()) {
                <span class="spinner-border spinner-border-sm me-2"></span>Đang xác minh...
              } @else {
                <i class="bi bi-shield-check me-1"></i>Kích hoạt
              }
            </button>
          </form>

          <div style="margin-top:1.25rem;font-size:0.8125rem;color:var(--text-muted);">
            Không nhận được mã?
            @if (countdown() > 0) {
              <span style="color:var(--text-muted);margin-left:4px;">Gửi lại sau {{ countdown() }}s</span>
            } @else {
              <button class="btn" style="padding:0;font-size:0.8125rem;color:var(--primary);font-weight:500;margin-left:4px;"
                [disabled]="resending()" (click)="resendCode()">
                @if (resending()) {
                  <span class="spinner-border spinner-border-sm"></span>
                } @else {
                  Gửi lại
                }
              </button>
            }
          </div>
        </div>
      } @else if (status() === 'success') {
        <div style="animation:scaleIn 0.3s ease;">
          <div style="width:64px;height:64px;background:rgba(16,185,129,0.12);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 1.25rem;font-size:2rem;">
            ✅
          </div>
          <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:0.5rem;">Kích hoạt thành công!</h2>
          <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;">
            Tài khoản của bạn đã được kích hoạt. Hãy đăng nhập để bắt đầu.
          </p>
          <a routerLink="/auth/login" class="btn btn-primary" style="justify-content:center;">
            <i class="bi bi-box-arrow-in-right me-1"></i>Đăng nhập ngay
          </a>
        </div>
      } @else {
        <div style="animation:scaleIn 0.3s ease;">
          <div style="width:64px;height:64px;background:rgba(239,68,68,0.1);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 1.25rem;font-size:2rem;">
            ❌
          </div>
          <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:0.5rem;">Kích hoạt thất bại</h2>
          <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;">
            {{ errorMsg() || 'Mã không hợp lệ hoặc đã hết hạn.' }}
          </p>
          <button class="btn btn-primary" (click)="status.set('input')" style="justify-content:center;">
            <i class="bi bi-arrow-clockwise me-1"></i>Thử lại
          </button>
        </div>
      }
    </div>
  `,
})
export class ActivateComponent implements OnDestroy {
  @Input() id!: string;
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  status = signal<'input' | 'success' | 'error'>('input');
  loading = signal(false);
  errorMsg = signal('');
  resending = signal(false);
  countdown = signal(0);

  private countdownTimer: ReturnType<typeof setInterval> | null = null;

  form = this.fb.group({ codeId: ['', Validators.required] });

  ngOnDestroy() {
    if (this.countdownTimer) clearInterval(this.countdownTimer);
  }

  isInvalid(f: string) {
    const c = this.form.get(f);
    return !!(c?.invalid && (c?.dirty || c?.touched));
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMsg.set('');
    const userId = parseInt(this.id, 10);

    this.auth.activateAccount(userId, this.form.value.codeId!).subscribe({
      next: () => {
        this.status.set('success');
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.errorMsg.set(err.error?.message ?? 'Mã không hợp lệ');
        this.status.set('error');
        this.loading.set(false);
      },
    });
  }

  resendCode() {
    this.resending.set(true);
    const userId = parseInt(this.id, 10);
    this.auth.resendCode(userId).subscribe({
      next: () => {
        this.resending.set(false);
        this.toast.success('Đã gửi lại', 'Kiểm tra email của bạn');
        this.startCountdown(60);
      },
      error: (err: HttpErrorResponse) => {
        this.resending.set(false);
        this.toast.error('Lỗi', err.error?.message ?? 'Không thể gửi lại mã');
      },
    });
  }

  private startCountdown(seconds: number) {
    this.countdown.set(seconds);
    if (this.countdownTimer) clearInterval(this.countdownTimer);
    this.countdownTimer = setInterval(() => {
      const next = this.countdown() - 1;
      this.countdown.set(next);
      if (next <= 0 && this.countdownTimer) {
        clearInterval(this.countdownTimer);
        this.countdownTimer = null;
      }
    }, 1000);
  }
}

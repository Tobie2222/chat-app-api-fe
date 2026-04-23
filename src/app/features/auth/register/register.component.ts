import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';

function passwordStrength(pwd: string): { score: number; label: string; color: string; width: string } {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[@$!%*#?&]/.test(pwd)) score++;
  const map = [
    { label: '', color: 'transparent', width: '0%' },
    { label: 'Yếu', color: '#EF4444', width: '25%' },
    { label: 'Trung bình', color: '#F59E0B', width: '50%' },
    { label: 'Khá', color: '#10B981', width: '75%' },
    { label: 'Mạnh', color: '#059669', width: '100%' },
  ];
  return { score, ...map[score] };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div>
      <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:0.25rem;">Tạo tài khoản</h2>
      <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.5rem;">
        Điền thông tin để bắt đầu trải nghiệm
      </p>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="row g-3 mb-3">
          <div class="col-6">
            <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Họ</label>
            <input type="text" class="form-control" [class.is-invalid]="isInvalid('firstName')"
              formControlName="firstName" placeholder="Nguyễn">
            @if (isInvalid('firstName')) {
              <div class="error-message">Bắt buộc</div>
            }
          </div>
          <div class="col-6">
            <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Tên</label>
            <input type="text" class="form-control" [class.is-invalid]="isInvalid('lastName')"
              formControlName="lastName" placeholder="Văn A">
            @if (isInvalid('lastName')) {
              <div class="error-message">Bắt buộc</div>
            }
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Email</label>
          <div class="input-group-icon">
            <i class="bi bi-envelope field-icon"></i>
            <input type="email" class="form-control" [class.is-invalid]="isInvalid('email')"
              formControlName="email" placeholder="you@example.com" autocomplete="email">
          </div>
          @if (isInvalid('email')) {
            <div class="error-message">
              @if (f['email'].errors?.['required']) { Email là bắt buộc }
              @else { Email không hợp lệ }
            </div>
          }
        </div>

        <div class="mb-3">
          <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Số điện thoại</label>
          <div class="input-group-icon">
            <i class="bi bi-telephone field-icon"></i>
            <input type="tel" class="form-control" [class.is-invalid]="isInvalid('phoneNumber')"
              formControlName="phoneNumber" placeholder="0901234567">
          </div>
          @if (isInvalid('phoneNumber')) {
            <div class="error-message">Bắt buộc</div>
          }
        </div>

        <div class="mb-3">
          <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Mật khẩu</label>
          <div class="input-group-icon icon-right">
            <i class="bi bi-lock field-icon"></i>
            <input [type]="showPwd() ? 'text' : 'password'" class="form-control"
              [class.is-invalid]="isInvalid('password')"
              formControlName="password" placeholder="Min 8 ký tự, chữ + số + ký tự đặc biệt"
              autocomplete="new-password">
            <i class="bi field-icon" [class.bi-eye]="!showPwd()" [class.bi-eye-slash]="showPwd()"
              (click)="showPwd.set(!showPwd())"></i>
          </div>
          <!-- Strength Meter -->
          @if (f['password'].value) {
            <div class="strength-meter mt-1">
              <div class="strength-bar" [style.width]="pwdStrength().width" [style.background]="pwdStrength().color"></div>
            </div>
            <div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">
              Độ mạnh: <span [style.color]="pwdStrength().color">{{ pwdStrength().label }}</span>
            </div>
          }
          @if (isInvalid('password')) {
            <div class="error-message">
              @if (f['password'].errors?.['required']) { Bắt buộc }
              @else { Tối thiểu 8 ký tự, chứa chữ, số và ký tự đặc biệt }
            </div>
          }
        </div>

        <div class="mb-4">
          <label class="form-label" style="font-size:0.8125rem;font-weight:500;color:var(--text-secondary);">Xác nhận mật khẩu</label>
          <div class="input-group-icon icon-right">
            <i class="bi bi-lock-fill field-icon"></i>
            <input [type]="showConfirm() ? 'text' : 'password'" class="form-control"
              [class.is-invalid]="isInvalid('confirm')"
              formControlName="confirm" placeholder="Nhập lại mật khẩu" autocomplete="new-password">
            <i class="bi field-icon" [class.bi-eye]="!showConfirm()" [class.bi-eye-slash]="showConfirm()"
              (click)="showConfirm.set(!showConfirm())"></i>
          </div>
          @if (isInvalid('confirm')) {
            <div class="error-message">
              @if (f['confirm'].errors?.['required']) { Bắt buộc }
              @else { Mật khẩu không khớp }
            </div>
          }
        </div>

        @if (errorMsg()) {
          <div class="alert" style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:0.625rem 0.875rem;font-size:0.8125rem;color:var(--danger);margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            <i class="bi bi-exclamation-circle-fill"></i>
            {{ errorMsg() }}
          </div>
        }

        <button type="submit" class="btn btn-primary w-100"
          style="padding:0.7rem;font-size:0.9375rem;justify-content:center;"
          [disabled]="loading()">
          @if (loading()) {
            <span class="spinner-border spinner-border-sm me-2"></span>
            Đang tạo tài khoản...
          } @else {
            <i class="bi bi-person-plus me-1"></i>
            Đăng ký
          }
        </button>
      </form>

      <p style="text-align:center;font-size:0.875rem;color:var(--text-secondary);margin-top:1.25rem;">
        Đã có tài khoản?
        <a routerLink="/auth/login" style="font-weight:600;">Đăng nhập</a>
      </p>
    </div>
  `,
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  showPwd = signal(false);
  showConfirm = signal(false);
  errorMsg = signal('');
  registeredId = signal<number | null>(null);

  form = this.fb.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/)
    ]],
    confirm: ['', Validators.required],
  }, { validators: this.matchPasswords });

  get f() { return this.form.controls; }

  get pwdStrength() {
    return () => passwordStrength(this.f['password'].value ?? '');
  }

  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && (c?.dirty || c?.touched));
  }

  private matchPasswords(group: AbstractControl) {
    const pwd = group.get('password')?.value;
    const confirm = group.get('confirm')?.value;
    if (pwd && confirm && pwd !== confirm) {
      group.get('confirm')?.setErrors({ mismatch: true });
    }
    return null;
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMsg.set('');

    this.auth.register({
      firstName: this.f['firstName'].value!,
      lastName: this.f['lastName'].value!,
      email: this.f['email'].value!,
      password: this.f['password'].value!,
      phoneNumber: this.f['phoneNumber'].value!,
    }).subscribe({
      next: (res) => {
        this.toast.success('Đăng ký thành công!', 'Kiểm tra email để kích hoạt tài khoản.');
        this.router.navigate(['/auth/activate', res.data.id]);
      },
      error: (err: HttpErrorResponse) => {
        const msg = err.error?.message ?? 'Đăng ký thất bại';
        this.errorMsg.set(Array.isArray(msg) ? msg[0] : msg);
        this.loading.set(false);
      },
    });
  }
}

import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { ToastService } from './toast.service';

interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

interface LoginDto { email: string; password: string; }
interface RegisterDto { email: string; password: string; firstName: string; lastName: string; phoneNumber: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toast = inject(ToastService);
  private api = environment.apiUrl;

  readonly currentUser = signal<User | null>(null);
  readonly isLoggedIn = signal(false);

  constructor() {
    this.loadUserFromStorage();
  }

  login(dto: LoginDto) {
    return this.http.post<AuthTokens>(`${this.api}/auth/login`, dto).pipe(
      tap(res => this.handleAuthSuccess(res))
    );
  }

  register(dto: RegisterDto) {
    return this.http.post<{ message: string; data: { id: number } }>(`${this.api}/auth/register`, dto);
  }

  activateAccount(id: number, codeId: string) {
    return this.http.post(`${this.api}/auth/activate-account/${id}`, { codeId });
  }

  resendCode(id: number) {
    return this.http.post(`${this.api}/auth/resend-code/${id}`, {});
  }

  forgotPassword(email: string) {
    return this.http.post(`${this.api}/auth/forgot-password`, { email });
  }

  refresh() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) return throwError(() => new Error('No refresh token'));
    return this.http.post<AuthTokens>(`${this.api}/auth/refresh`, {}, {
      headers: { Authorization: `Bearer ${refreshToken}` }
    }).pipe(
      tap(res => {
        localStorage.setItem('access_token', res.access_token);
        localStorage.setItem('refresh_token', res.refresh_token);
      })
    );
  }

  logout() {
    const token = localStorage.getItem('access_token');
    if (token) {
      this.http.post(`${this.api}/auth/logout`, {}).subscribe({
        error: () => {}
      });
    }
    this.clearAuth();
    this.router.navigate(['/auth/login']);
  }

  getMe() {
    return this.http.get<{ status: string; data: User }>(`${this.api}/auth/me`).pipe(
      tap(res => {
        this.currentUser.set(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
      })
    );
  }

  getAccessToken() { return localStorage.getItem('access_token'); }
  getRefreshToken() { return localStorage.getItem('refresh_token'); }

  private handleAuthSuccess(res: AuthTokens) {
    localStorage.setItem('access_token', res.access_token);
    localStorage.setItem('refresh_token', res.refresh_token);
    this.isLoggedIn.set(true);
    this.getMe().subscribe();
  }

  private loadUserFromStorage() {
    const token = localStorage.getItem('access_token');
    const userStr = localStorage.getItem('user');
    if (token) {
      this.isLoggedIn.set(true);
      if (userStr) {
        try { this.currentUser.set(JSON.parse(userStr)); } catch {}
      }
      this.getMe().subscribe({ error: () => this.clearAuth() });
    }
  }

  private clearAuth() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    this.currentUser.set(null);
    this.isLoggedIn.set(false);
  }
}

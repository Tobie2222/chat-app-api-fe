import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/auth/refresh') && !req.url.includes('/auth/login')) {
        return auth.refresh().pipe(
          switchMap(() => {
            const token = auth.getAccessToken();
            const retried = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
            return next(retried);
          }),
          catchError(refreshErr => {
            auth.logout();
            return throwError(() => refreshErr);
          })
        );
      }

      if (err.status === 0) {
        toast.error('Lỗi kết nối', 'Không thể kết nối đến server');
      } else if (err.status >= 500) {
        toast.error('Lỗi server', err.error?.message ?? 'Vui lòng thử lại sau');
      }

      return throwError(() => err);
    })
  );
};

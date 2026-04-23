import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

const SKIP_URLS = ['/messages/', '/auth/me'];

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  const skip = SKIP_URLS.some(u => req.url.includes(u));
  if (skip) return next(req);

  loading.show();
  return next(req).pipe(finalize(() => loading.hide()));
};

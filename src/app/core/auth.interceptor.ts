import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_BASE_URL } from './api.config';
import { ApiService } from './api.service';
import { AuthState } from '../service/auth.state';
import { LoginResponse } from './api.models';

let refreshRequest$: Observable<LoginResponse> | null = null;

function refreshAccessToken(api: ApiService, authState: AuthState): Observable<LoginResponse> {
  const refreshToken = authState.session()?.refreshToken;
  if (!refreshToken) {
    authState.clearSession();
    return throwError(() => new Error('There is no refresh token for this session.'));
  }

  if (!refreshRequest$) {
    refreshRequest$ = api.refresh(refreshToken).pipe(
      tap(session => authState.setSession(session)),
      catchError(error => {
        if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
          authState.clearSession();
        }
        return throwError(() => error);
      }),
      finalize(() => refreshRequest$ = null),
      shareReplay({ bufferSize: 1, refCount: false })
    );
  }
  return refreshRequest$;
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authState = inject(AuthState);
  const api = inject(ApiService);
  const session = authState.session();
  const token = session?.accessToken;
  const tokenType = session?.tokenType || 'Bearer';
  const isApiRequest = request.url.startsWith(`${API_BASE_URL}/`) || request.url.startsWith('/api/');
  const isRefreshRequest = request.url === `${API_BASE_URL}/auth/refresh`;
  const isPasswordRecoveryRequest = request.url === `${API_BASE_URL}/auth/forgot-password`
    || request.url === `${API_BASE_URL}/auth/reset-password-token`;
  if (!token || !isApiRequest || isRefreshRequest || isPasswordRecoveryRequest) {
    return next(request);
  }

  const authorizedRequest = request.clone({
    setHeaders: { Authorization: `${tokenType} ${token}` }
  });
  return next(authorizedRequest).pipe(
    catchError(error => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      const currentSession = authState.session();
      if (currentSession && currentSession.accessToken !== token) {
        return next(request.clone({
          setHeaders: {
            Authorization: `${currentSession.tokenType || 'Bearer'} ${currentSession.accessToken}`
          }
        })).pipe(
          catchError(retryError => {
            if (retryError instanceof HttpErrorResponse && retryError.status === 401) {
              authState.clearSession();
            }
            return throwError(() => retryError);
          })
        );
      }

      return refreshAccessToken(api, authState).pipe(
        switchMap(refreshedSession => next(request.clone({
          setHeaders: {
            Authorization: `${refreshedSession.tokenType || 'Bearer'} ${refreshedSession.accessToken}`
          }
        })).pipe(
          catchError(retryError => {
            if (retryError instanceof HttpErrorResponse && retryError.status === 401) {
              authState.clearSession();
            }
            return throwError(() => retryError);
          })
        ))
      );
    })
  );
};

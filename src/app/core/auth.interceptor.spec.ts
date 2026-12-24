import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api.config';
import { ApiService } from './api.service';
import { AuthState } from '../service/auth.state';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('vidya-setu.session');
  });

  it('sends the stored bearer token with absolute backend API requests', () => {
    TestBed.inject(AuthState).setSession({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: 'user-id',
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }
    });

    it('sends password recovery requests without a session token or refresh on failure', () => {
      const authState = TestBed.inject(AuthState);
      authState.setSession({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        user: { id: 'user-id', fullName: 'Test Student', email: 'student@example.com', role: 'STUDENT' }
      });

      api.forgotPassword('student@example.com').subscribe();
      const forgotRequest = http.expectOne(`${API_BASE_URL}/auth/forgot-password`);
      expect(forgotRequest.request.method).toBe('POST');
      expect(forgotRequest.request.body).toEqual({ email: 'student@example.com' });
      expect(forgotRequest.request.headers.has('Authorization')).toBeFalse();
      forgotRequest.flush(null);

      let failed = false;
      api.resetPasswordWithToken('reset-token', 'password1', 'password1').subscribe({ error: () => failed = true });
      const resetRequest = http.expectOne(`${API_BASE_URL}/auth/reset-password-token`);
      expect(resetRequest.request.method).toBe('POST');
      expect(resetRequest.request.body).toEqual({ token: 'reset-token', newPassword: 'password1', confirmPassword: 'password1' });
      expect(resetRequest.request.headers.has('Authorization')).toBeFalse();
      resetRequest.flush({ message: 'Invalid token.' }, { status: 401, statusText: 'Unauthorized' });
      http.expectNone(`${API_BASE_URL}/auth/refresh`);
      expect(failed).toBeTrue();
      expect(authState.isAuthenticated()).toBeTrue();
    });

    api.getOwnProfile().subscribe();

    const request = http.expectOne(`${API_BASE_URL}/profiles/me`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    request.flush({ success: true, message: 'Retrieved.', data: {} });
  });

  it('refreshes an expired access token and retries the failed request', () => {
    const authState = TestBed.inject(AuthState);
    authState.setSession({
      accessToken: 'expired-access-token',
      refreshToken: 'valid-refresh-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: 'user-id',
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }
    });

    api.getOwnProfile().subscribe();

    const firstRequest = http.expectOne(`${API_BASE_URL}/profiles/me`);
    expect(firstRequest.request.headers.get('Authorization')).toBe('Bearer expired-access-token');
    firstRequest.flush({ message: 'Token expired.' }, { status: 401, statusText: 'Unauthorized' });

    const refreshRequest = http.expectOne(`${API_BASE_URL}/auth/refresh`);
    expect(refreshRequest.request.body).toEqual({ refreshToken: 'valid-refresh-token' });
    expect(refreshRequest.request.headers.has('Authorization')).toBeFalse();
    refreshRequest.flush({
      accessToken: 'new-access-token',
      refreshToken: 'rotated-refresh-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: 'user-id',
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }
    });

    const retriedRequest = http.expectOne(`${API_BASE_URL}/profiles/me`);
    expect(retriedRequest.request.headers.get('Authorization')).toBe('Bearer new-access-token');
    retriedRequest.flush({ success: true, message: 'Retrieved.', data: {} });
    expect(authState.accessToken()).toBe('new-access-token');
  });

  it('keeps the session when token refresh fails with a temporary server error', () => {
    const authState = TestBed.inject(AuthState);
    authState.setSession({
      accessToken: 'expired-access-token',
      refreshToken: 'valid-refresh-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: 'user-id',
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }
    });

    let requestFailed = false;
    api.getOwnProfile().subscribe({ error: () => requestFailed = true });
    http.expectOne(`${API_BASE_URL}/profiles/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(`${API_BASE_URL}/auth/refresh`).flush(
      { message: 'Temporary server error.' },
      { status: 503, statusText: 'Service Unavailable' }
    );

    expect(requestFailed).toBeTrue();
    expect(authState.isAuthenticated()).toBeTrue();
    expect(localStorage.getItem('vidya-setu.session')).not.toBeNull();
  });

  it('clears the session when the refresh token is rejected', () => {
    const authState = TestBed.inject(AuthState);
    authState.setSession({
      accessToken: 'expired-access-token',
      refreshToken: 'invalid-refresh-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: 'user-id',
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }
    });

    api.getOwnProfile().subscribe({ error: () => undefined });
    http.expectOne(`${API_BASE_URL}/profiles/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(`${API_BASE_URL}/auth/refresh`).flush(
      { message: 'Invalid refresh token.' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(authState.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('vidya-setu.session')).toBeNull();
  });
});

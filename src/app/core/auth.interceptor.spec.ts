import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api.config';
import { ApiService } from './api.service';
import { AuthState } from './auth.state';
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
});

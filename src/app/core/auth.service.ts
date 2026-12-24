import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { LoginResponse, UserResponse } from './api.models';
import { AuthState } from '../service/auth.state';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly state = inject(AuthState);

  readonly session = this.state.session;
  readonly user = this.state.user;
  readonly isAuthenticated = this.state.isAuthenticated;
  readonly accessToken = this.state.accessToken;

  login(email: string, password: string): Observable<LoginResponse> {
    return this.api.login(email, password).pipe(tap(session => this.state.setSession(session)));
  }

  register(request: {
    fullName: string;
    phoneNumber: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: 'STUDENT' | 'TEACHER';
  }): Observable<UserResponse> {
    return this.api.register(request);
  }

  refresh(): Observable<LoginResponse> {
    const refreshToken = this.state.session()?.refreshToken;
    if (!refreshToken) {
      throw new Error('There is no refresh token for this session.');
    }
    return this.api.refresh(refreshToken).pipe(tap(session => this.state.setSession(session)));
  }

  logout(): void {
    this.state.clearSession();
  }
}

import { Injectable, computed, signal } from '@angular/core';
import { LoginResponse, UserRole } from '../core/api.models';

const SESSION_KEY = 'vidya-setu.session';

function parseSession(value: unknown): LoginResponse | null {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('accessToken' in value) ||
    typeof value.accessToken !== 'string' ||
    !('refreshToken' in value) ||
    typeof value.refreshToken !== 'string' ||
    !('user' in value) ||
    typeof value.user !== 'object' ||
    value.user === null ||
    !('id' in value.user) ||
    typeof value.user.id !== 'string' ||
    !('fullName' in value.user) ||
    typeof value.user.fullName !== 'string' ||
    !('email' in value.user) ||
    typeof value.user.email !== 'string' ||
    !('role' in value.user) ||
    !isUserRole(value.user.role)
  ) {
    return null;
  }
  return {
    accessToken: value.accessToken,
    refreshToken: value.refreshToken,
    tokenType: 'tokenType' in value && typeof value.tokenType === 'string' ? value.tokenType : 'Bearer',
    expiresIn: 'expiresIn' in value && typeof value.expiresIn === 'number' ? value.expiresIn : 0,
    user: {
      id: value.user.id,
      fullName: value.user.fullName,
      email: value.user.email,
      role: value.user.role
    }
  };
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'ADMIN' || value === 'STUDENT' || value === 'TEACHER';
}

@Injectable({ providedIn: 'root' })
export class AuthState {
  private readonly sessionState = signal<LoginResponse | null>(this.readSession());

  readonly session = this.sessionState.asReadonly();
  readonly user = computed(() => this.sessionState()?.user ?? null);
  readonly isAuthenticated = computed(() => this.sessionState() !== null);
  readonly accessToken = computed(() => this.sessionState()?.accessToken ?? null);

  setSession(session: LoginResponse): void {
    this.sessionState.set(session);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  clearSession(): void {
    this.sessionState.set(null);
    localStorage.removeItem(SESSION_KEY);
  }

  private readSession(): LoginResponse | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const session: unknown = JSON.parse(raw);
      const parsed = parseSession(session);
      if (parsed) return parsed;
      localStorage.removeItem(SESSION_KEY);
      return null;
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  }
}

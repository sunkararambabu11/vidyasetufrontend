import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthState } from './auth.state';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'vidya-setu.theme';

function initialTheme(): ThemeMode {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

@Injectable({ providedIn: 'root' })
export class ApplicationState {
  private readonly router = inject(Router);
  private readonly themeState = signal<ThemeMode>(initialTheme());
  private readonly mobileOpenState = signal(false);
  private readonly desktopCollapsedState = signal(false);

  readonly theme = this.themeState.asReadonly();
  readonly isDark = computed(() => this.themeState() === 'dark');
  readonly isAuthenticated = inject(AuthState).isAuthenticated;
  readonly showPublicHeader = toSignal(this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    startWith(null),
    map(() => {
      let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
      while (route) {
        if (route.data['hidePublicHeader'] === true) return false;
        route = route.firstChild;
      }
      return true;
    })
  ), { initialValue: true });
  readonly mobileOpen = this.mobileOpenState.asReadonly();
  readonly desktopCollapsed = this.desktopCollapsedState.asReadonly();
  readonly approvedProfileUpdateConfirmationOpen = signal(false);
  readonly pendingCount = signal(0);

  constructor() {
    this.applyTheme(this.themeState());
  }

  toggle(): void {
    const nextTheme = this.isDark() ? 'light' : 'dark';
    this.themeState.set(nextTheme);
    this.applyTheme(nextTheme);
  }

  setMobileOpen(open: boolean): void {
    this.mobileOpenState.set(open);
  }

  setDesktopCollapsed(collapsed: boolean): void {
    this.desktopCollapsedState.set(collapsed);
  }

  resetSidebar(): void {
    this.mobileOpenState.set(false);
    this.desktopCollapsedState.set(false);
  }

  openApprovedProfileUpdateConfirmation(): void {
    this.approvedProfileUpdateConfirmationOpen.set(true);
  }

  closeApprovedProfileUpdateConfirmation(): void {
    this.approvedProfileUpdateConfirmationOpen.set(false);
  }

  private applyTheme(theme: ThemeMode): void {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }
}

import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { ApiService } from './core/api.service';
import { AuthService } from './core/auth.service';
import { WorkspaceLayoutComponent } from './layout/workspace-layout.component';
import { routes } from './app.routes';

@Component({ standalone: true, template: '<p>Workspace page</p>' })
class TestWorkspacePageComponent {}

@Component({ standalone: true, template: '<p>Sign in</p>' })
class TestSignInComponent {}

describe('password recovery routes', () => {
  it('exposes lazy-loaded public recovery pages', () => {
    for (const path of ['forgot-password', 'reset-password']) {
      const route = routes.find(candidate => candidate.path === path);
      expect(route?.loadComponent).toBeDefined();
      expect(route?.canActivate).toBeUndefined();
      expect(route?.data?.['robots']).toBe('noindex, nofollow');
    }
  });
});

describe('lazy workspace route', () => {
  const isAuthenticated = signal(false);

  beforeEach(() => {
    isAuthenticated.set(false);
    const workspaceRoute = routes.find(route => route.children);
    if (!workspaceRoute) throw new Error('Workspace route not found');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: TestSignInComponent },
          {
            ...workspaceRoute,
            children: [{ path: 'workspace', component: TestWorkspacePageComponent }]
          }
        ]),
        { provide: ApiService, useValue: { getOwnProfile: () => of({ profileStatus: 'PENDING' }) } },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated,
            user: () => ({ fullName: 'Test Student', role: 'STUDENT' })
          }
        }
      ]
    });
  });

  it('redirects signed-out visitors to sign in', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/workspace', TestSignInComponent);
    expect(harness.routeNativeElement?.textContent).toContain('Sign in');
  });

  it('loads the workspace layout for signed-in visitors', async () => {
    isAuthenticated.set(true);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/workspace', WorkspaceLayoutComponent);
    expect(harness.routeNativeElement?.querySelector('aside')).not.toBeNull();
    expect(harness.routeNativeElement?.textContent).toContain('Workspace page');
  });
});

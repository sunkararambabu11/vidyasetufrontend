import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ApplicationState } from '../service/application.state';
import { WorkspaceLayoutComponent } from './workspace-layout.component';

describe('workspace aside', () => {
  let user: { fullName: string; role: 'STUDENT' | 'ADMIN' };

  beforeEach(async () => {
    user = { fullName: 'Test Student', role: 'STUDENT' };
    await TestBed.configureTestingModule({
      imports: [WorkspaceLayoutComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: () => user, logout: jasmine.createSpy('logout') } }
      ]
    }).compileComponents();
  });

  it('opens the mobile menu and forwards profile and logout actions to the layout', () => {
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();

    const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
    (aside.querySelector('.mobile-nav-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(aside.classList.contains('mobile-nav-open')).toBeTrue();
    expect(fixture.componentInstance.sidebar.mobileOpen()).toBeTrue();
    expect(fixture.nativeElement.querySelector('.mobile-nav-backdrop')).not.toBeNull();

    (aside.querySelector('.profile-overview-nav') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/profile']);
    expect(aside.classList.contains('mobile-nav-open')).toBeFalse();

    (aside.querySelector('.logout-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Do you really want to log out?');
  });

  it('renders the admin navigation and pending count', () => {
    user = { fullName: 'Test Admin', role: 'ADMIN' };
    TestBed.inject(ApplicationState).pendingCount.set(3);
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();

    const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
    expect(aside.classList.contains('admin-sidebar')).toBeTrue();
    expect(aside.querySelector('.nav-count')?.textContent?.trim()).toBe('3');
    expect(aside.textContent).toContain('Manage password');
    expect(aside.querySelector('.profile-overview-nav')).toBeNull();
  });

  it('collapses and expands the desktop sidebar', () => {
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();

    const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
    const toggle = aside.querySelector<HTMLButtonElement>('.desktop-nav-toggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.textContent?.trim()).toBe('☰');

    toggle.click();
    fixture.detectChanges();
    expect(aside.classList.contains('desktop-nav-collapsed')).toBeTrue();
    expect(fixture.componentInstance.sidebar.desktopCollapsed()).toBeTrue();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Expand sidebar');
    expect(toggle.textContent?.trim()).toBe('☰');

    toggle.click();
    fixture.detectChanges();
    expect(aside.classList.contains('desktop-nav-collapsed')).toBeFalse();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('resets sidebar state when the workspace layout is destroyed', () => {
    const first = TestBed.createComponent(WorkspaceLayoutComponent);
    first.componentInstance.sidebar.setMobileOpen(true);
    first.componentInstance.sidebar.setDesktopCollapsed(true);
    expect(first.componentInstance.sidebar.desktopCollapsed()).toBeTrue();

    first.destroy();
    const second = TestBed.createComponent(WorkspaceLayoutComponent);
    expect(second.componentInstance.sidebar.mobileOpen()).toBeFalse();
    expect(second.componentInstance.sidebar.desktopCollapsed()).toBeFalse();
  });
});

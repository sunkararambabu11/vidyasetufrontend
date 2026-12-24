import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ApplicationState } from '../service/application.state';
import { WorkspaceLayoutComponent } from './workspace-layout.component';

describe('workspace aside', () => {
  let user: { fullName: string; role: 'STUDENT' | 'TEACHER' | 'ADMIN' };
  let getOwnProfile: jasmine.Spy;

  beforeEach(async () => {
    user = { fullName: 'Test Student', role: 'STUDENT' };
    getOwnProfile = jasmine.createSpy('getOwnProfile').and.returnValue(of({ profileStatus: 'PENDING' }));
    await TestBed.configureTestingModule({
      imports: [WorkspaceLayoutComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getOwnProfile } },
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
    expect(aside.querySelector('.payment-nav')).toBeNull();
    expect(getOwnProfile).not.toHaveBeenCalled();
  });

  for (const role of ['STUDENT', 'TEACHER'] as const) {
    it(`opens payment details for an approved ${role.toLowerCase()}`, () => {
      user = { fullName: 'Test User', role };
      getOwnProfile.and.returnValue(of({ profileStatus: 'APPROVED' }));
      const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
      fixture.detectChanges();

      const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
      const button = aside.querySelector<HTMLButtonElement>('.payment-nav')!;
      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.payment-dialog');
      expect(button.getAttribute('aria-haspopup')).toBe('dialog');
      expect(dialog.open).toBeFalse();
      button.click();
      fixture.detectChanges();
      expect(dialog.open).toBeTrue();
      expect(dialog.textContent).toContain('Edvancedacademics@ybl');
      expect(dialog.textContent).toContain('payment reference ID / screenshot');
      dialog.close();
    });
  }

  it('highlights My profile and temporarily highlights Payment while its dialog is open', () => {
    getOwnProfile.and.returnValue(of({ profileStatus: 'APPROVED' }));
    const isActive = spyOn(TestBed.inject(Router), 'isActive').and.returnValue(true);
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();

    const profile: HTMLButtonElement = fixture.nativeElement.querySelector('.profile-overview-nav');
    const payment: HTMLButtonElement = fixture.nativeElement.querySelector('.payment-nav');
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('.payment-dialog');
    expect(profile.classList.contains('active')).toBeTrue();
    expect(profile.getAttribute('aria-current')).toBe('page');
    payment.click();
    fixture.detectChanges();
    expect(payment.classList.contains('active')).toBeTrue();
    expect(profile.classList.contains('active')).toBeFalse();
    dialog.close();
    dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(payment.classList.contains('active')).toBeFalse();
    expect(profile.classList.contains('active')).toBeTrue();

    isActive.and.returnValue(false);
    fixture.detectChanges();
    expect(profile.classList.contains('active')).toBeFalse();
  });

  it('copies the UPI ID and reports success', async () => {
    const clipboard = jasmine.createSpyObj<Clipboard>('Clipboard', ['writeText']);
    clipboard.writeText.and.returnValue(Promise.resolve());
    spyOnProperty(window.navigator, 'clipboard', 'get').and.returnValue(clipboard);
    const component = TestBed.createComponent(WorkspaceLayoutComponent).componentInstance;

    await component.copyUpiId();
    expect(clipboard.writeText).toHaveBeenCalledWith('Edvancedacademics@ybl');
    expect(component.copyStatus).toBe('UPI ID copied.');
    expect(component.copyError).toBeFalse();
  });

  it('reports a clipboard failure and offers manual copying', async () => {
    const clipboard = jasmine.createSpyObj<Clipboard>('Clipboard', ['writeText']);
    clipboard.writeText.and.returnValue(Promise.reject(new Error('Clipboard denied')));
    spyOnProperty(window.navigator, 'clipboard', 'get').and.returnValue(clipboard);
    const component = TestBed.createComponent(WorkspaceLayoutComponent).componentInstance;

    await component.copyUpiId();
    expect(component.copyError).toBeTrue();
    expect(component.copyStatus).toContain('copy it manually');
  });

  it('hides Payment while approval is pending or being rechecked', () => {
    const pending = new Subject<{ profileStatus: string }>();
    getOwnProfile.and.returnValue(pending);
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.payment-nav')).toBeNull();

    pending.next({ profileStatus: 'APPROVED' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.payment-nav')).not.toBeNull();

    const recheck = new Subject<{ profileStatus: string }>();
    getOwnProfile.and.returnValue(recheck);
    fixture.componentInstance.refreshProfileStatus();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.payment-nav')).toBeNull();
    recheck.next({ profileStatus: 'PENDING' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.payment-nav')).toBeNull();
  });

  it('shows a retryable error when approval cannot be checked', () => {
    getOwnProfile.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();
    const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
    expect(aside.querySelector('.payment-nav')).toBeNull();
    expect(aside.querySelector('[role="alert"]')?.textContent).toContain('Unable to check payment availability');

    getOwnProfile.and.returnValue(of({ profileStatus: 'APPROVED' }));
    aside.querySelector<HTMLButtonElement>('.payment-status-error button')!.click();
    fixture.detectChanges();
    expect(aside.querySelector('[role="alert"]')).toBeNull();
    expect(aside.querySelector('.payment-nav')).not.toBeNull();
  });

  it('hides Payment when the user has no profile', () => {
    getOwnProfile.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const fixture = TestBed.createComponent(WorkspaceLayoutComponent);
    fixture.detectChanges();
    const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
    expect(aside.querySelector('.payment-nav')).toBeNull();
    expect(aside.querySelector('.payment-status-error')).toBeNull();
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

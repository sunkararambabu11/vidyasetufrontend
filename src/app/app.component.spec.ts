import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';
import { AuthState } from './service/auth.state';

@Component({ standalone: true, template: '<main>Page content</main>' })
class TestPageComponent {}

@Component({ standalone: true, template: '<header class="workspace-topbar">Workspace</header><main>Page content</main>' })
class TestWorkspaceComponent {}

describe('AppComponent', () => {
  const authenticated = signal(false);

  beforeEach(async () => {
    authenticated.set(false);
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), { provide: AuthState, useValue: { isAuthenticated: authenticated } }],
    }).compileComponents();
  });

  describe('application layout', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [AppComponent],
        providers: [provideRouter([
          { path: 'login', component: TestPageComponent },
          { path: '', data: { hidePublicHeader: true }, children: [
            { path: 'workspace', component: TestWorkspaceComponent },
            { path: 'profile/edit', component: TestWorkspaceComponent }
          ] }
        ])]
      }).compileComponents();
    });

    it('uses the public header only on pages without a workspace header', async () => {
      const fixture = TestBed.createComponent(AppComponent);
      const router = TestBed.inject(Router);
      fixture.detectChanges();

      await router.navigateByUrl('/login');
      fixture.detectChanges();
      const root: HTMLElement = fixture.nativeElement;
      const header = root.querySelector('header.public-header');
      const footer = root.querySelector('footer.public-footer');
      expect(header).not.toBeNull();
      expect(footer).not.toBeNull();
      expect(root.querySelector('main')?.textContent).toContain('Page content');

      authenticated.set(true);
      await router.navigateByUrl('/workspace');
      fixture.detectChanges();
      expect(root.querySelector('header.public-header')).toBeNull();
      expect(root.querySelectorAll('header.workspace-topbar').length).toBe(1);
      expect(root.querySelector('footer.public-footer')).toBeNull();

      await router.navigateByUrl('/profile/edit');
      fixture.detectChanges();
      expect(root.querySelector('header.public-header')).toBeNull();

      await router.navigateByUrl('/login');
      fixture.detectChanges();
      expect(root.querySelectorAll('header.public-header').length).toBe(1);
      expect(root.querySelector('header.workspace-topbar')).toBeNull();
      expect(root.querySelector('footer.public-footer')).toBeNull();

      authenticated.set(false);
      fixture.detectChanges();
      expect(root.querySelectorAll('footer.public-footer').length).toBe(1);
    });

    it('uses the organized image path for route Open Graph metadata', async () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      await TestBed.inject(Router).navigateByUrl('/login');

      const image = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
      expect(image?.content).toBe(window.location.origin + '/images/tuitionly-icon.png');
    });
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'Edvanced Academics' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.titleText).toEqual('Edvanced Academics');
  });

  it('should render the application router outlet', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('should link to the supplied WhatsApp contact', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('.whatsapp-float');

    expect(link?.getAttribute('href')).toBe('https://wa.me/917396894221');
    expect(link?.getAttribute('target')).toBe('_blank');
  });
});

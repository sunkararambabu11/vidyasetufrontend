import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthPageComponent } from './auth-page.component';

describe('AuthPageComponent', () => {
  let routeSnapshot: {
    routeConfig: { path: string };
    queryParamMap: { has: (name: string) => boolean };
  };

  beforeEach(async () => {
    routeSnapshot = {
      routeConfig: { path: 'register' },
      queryParamMap: { has: () => false }
    };
    await TestBed.configureTestingModule({
      imports: [AuthPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: routeSnapshot }
        },
        { provide: AuthService, useValue: { register: jasmine.createSpy('register'), login: jasmine.createSpy('login') } }
      ]
    }).compileComponents();
  });

  it('shows required signup validation messages after an empty submit', () => {
    const fixture = TestBed.createComponent(AuthPageComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();

    const messages = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.field-error'))
      .map(message => message.textContent?.trim());
    expect(messages).toContain('Enter your full name.');
    expect(messages).toContain('Enter your phone number.');
    expect(messages).toContain('Enter your email address.');
    expect(messages).toContain('Enter your password.');
    expect(messages).toContain('Confirm your password.');
  });

  it('shows email, minimum password length, and password mismatch errors', () => {
    const fixture = TestBed.createComponent(AuthPageComponent);
    const component = fixture.componentInstance;
    component.form.controls.fullName.setValue('Student');
    component.form.controls.email.setValue('not-an-email');
    component.form.controls.password.setValue('short');
    component.form.controls.confirmPassword.setValue('different');
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();

    const messages = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.field-error'))
      .map(message => message.textContent?.trim());
    expect(messages).toContain('Enter a valid email address with @ and a .com domain (e.g. name@example.com).');
    expect(messages).toContain('Password must be at least 8 characters.');
    expect(messages).toContain('Passwords do not match.');
  });

  it('requires an @ and a .com domain for email addresses', () => {
    const component = TestBed.createComponent(AuthPageComponent).componentInstance;
    const email = component.form.controls.email;

    email.setValue('student@example.org');
    expect(email.invalid).toBeTrue();

    email.setValue('studentexample.com');
    expect(email.invalid).toBeTrue();

    email.setValue('student@.com');
    expect(email.invalid).toBeTrue();

    email.setValue('student@EXAMPLE.COM');
    expect(email.valid).toBeTrue();
  });

  it('requires 10 signup phone digits because the +91 country code is fixed', () => {
    const component = TestBed.createComponent(AuthPageComponent).componentInstance;
    const phoneNumber = component.form.controls.phoneNumber;

    phoneNumber.setValue('123456789');
    expect(phoneNumber.hasError('phoneNumber')).toBeTrue();

    phoneNumber.setValue('12345abc90');
    expect(phoneNumber.hasError('phoneNumber')).toBeTrue();

    phoneNumber.setValue('12345678901');
    expect(phoneNumber.hasError('maxlength')).toBeTrue();

    phoneNumber.setValue('1234567890');
    expect(phoneNumber.valid).toBeTrue();

    phoneNumber.setValue('+91 98765 43210');
    expect(phoneNumber.invalid).toBeTrue();
  });

  it('shows required email and password errors on login', () => {
    routeSnapshot.routeConfig.path = 'login';
    const fixture = TestBed.createComponent(AuthPageComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();

    const messages = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.field-error'))
      .map(message => message.textContent?.trim());
    expect(messages).toContain('Enter your email address.');
    expect(messages).toContain('Enter your password.');
  });

  it('opens the forgot password dialog with email and WhatsApp support links', () => {
    routeSnapshot.routeConfig.path = 'login';
    const fixture = TestBed.createComponent(AuthPageComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.forgot-password-trigger')?.click();
    fixture.detectChanges();

    const dialog = (fixture.nativeElement as HTMLElement).querySelector('[role="dialog"]');
    expect(dialog?.textContent).toContain('suppot@gmail.com');
    expect(dialog?.querySelector<HTMLAnchorElement>('a[href^="mailto:"]')?.getAttribute('href'))
      .toContain('mailto:suppot@gmail.com');
    expect(dialog?.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')).not.toBeNull();
  });
});

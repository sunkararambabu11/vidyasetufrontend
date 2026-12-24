import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ForgotPasswordComponent } from './forgot-password.component';
import { ResetPasswordComponent } from './reset-password.component';
import { SignInComponent } from './sign-in.component';
import { SignUpComponent } from './sign-up.component';

describe('authentication components', () => {
  let routeSnapshot: {
    routeConfig: { path: string };
    queryParamMap: ReturnType<typeof convertToParamMap>;
  };

  beforeEach(async () => {
    routeSnapshot = {
      routeConfig: { path: 'register' },
      queryParamMap: convertToParamMap({})
    };
    await TestBed.configureTestingModule({
      imports: [SignInComponent, SignUpComponent, ForgotPasswordComponent, ResetPasswordComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: routeSnapshot }
        },
        { provide: AuthService, useValue: { register: jasmine.createSpy('register'), login: jasmine.createSpy('login') } },
        { provide: ApiService, useValue: { forgotPassword: jasmine.createSpy('forgotPassword'), resetPasswordWithToken: jasmine.createSpy('resetPasswordWithToken') } }
      ]
    }).compileComponents();
  });

  it('shows required signup validation messages after an empty submit', () => {
    const fixture = TestBed.createComponent(SignUpComponent);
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
    const fixture = TestBed.createComponent(SignUpComponent);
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
    const component = TestBed.createComponent(SignUpComponent).componentInstance;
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
    const component = TestBed.createComponent(SignUpComponent).componentInstance;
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
    const fixture = TestBed.createComponent(SignInComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();

    const messages = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.field-error'))
      .map(message => message.textContent?.trim());
    expect(messages).toContain('Enter your email address.');
    expect(messages).toContain('Enter your password.');
  });

  it('links to the forgot password page from sign in', () => {
    routeSnapshot.routeConfig.path = 'login';
    const fixture = TestBed.createComponent(SignInComponent);
    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.forgot-password-trigger');
    expect(link?.getAttribute('href')).toBe('/forgot-password');
  });

  it('shows the password reset success message on sign in', () => {
    routeSnapshot.queryParamMap = convertToParamMap({ passwordChanged: 'true' });
    const fixture = TestBed.createComponent(SignInComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Password changed. Please login.');
  });

  it('sends a reset link request and displays its success message', () => {
    const api = TestBed.inject(ApiService);
    const response = new Subject<void>();
    (api.forgotPassword as jasmine.Spy).and.returnValue(response);
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    const component = fixture.componentInstance;
    component.form.controls.email.setValue('student@example.org');
    component.submit();
    component.submit();
    expect(api.forgotPassword).toHaveBeenCalledOnceWith('student@example.org');
    expect(component.busy).toBeTrue();

    response.next();
    response.complete();
    fixture.detectChanges();
    expect(component.busy).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Reset link sent. Please check your email.');
  });

  it('shows an error when the reset link request fails', () => {
    const api = TestBed.inject(ApiService);
    (api.forgotPassword as jasmine.Spy).and.returnValue(throwError(() => new Error('Try again.')));
    const component = TestBed.createComponent(ForgotPasswordComponent).componentInstance;
    component.form.controls.email.setValue('student@example.com');
    component.submit();
    expect(component.error).toBe('Try again.');
    expect(component.busy).toBeFalse();
  });

  it('prevents reset submissions without a token or with mismatched passwords', () => {
    const api = TestBed.inject(ApiService);
    const missingToken = TestBed.createComponent(ResetPasswordComponent).componentInstance;
    missingToken.form.setValue({ password: 'password1', confirmPassword: 'password1' });
    missingToken.submit();
    expect(missingToken.error).toContain('missing a token');

    routeSnapshot.queryParamMap = convertToParamMap({ token: 'reset-token' });
    const mismatch = TestBed.createComponent(ResetPasswordComponent).componentInstance;
    mismatch.form.setValue({ password: 'password1', confirmPassword: 'password2' });
    mismatch.submit();
    expect(mismatch.form.hasError('passwordMismatch')).toBeTrue();
    expect(api.resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it('submits the token and redirects to sign in on success', () => {
    routeSnapshot.queryParamMap = convertToParamMap({ token: 'reset-token' });
    const api = TestBed.inject(ApiService);
    const router = TestBed.inject(Router);
    (api.resetPasswordWithToken as jasmine.Spy).and.returnValue(of(undefined));
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const component = TestBed.createComponent(ResetPasswordComponent).componentInstance;
    component.form.setValue({ password: 'password1', confirmPassword: 'password1' });
    component.submit();
    expect(api.resetPasswordWithToken).toHaveBeenCalledOnceWith('reset-token', 'password1', 'password1');
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { passwordChanged: 'true' }, replaceUrl: true });
  });

  it('shows an API error for an expired reset token', () => {
    routeSnapshot.queryParamMap = convertToParamMap({ token: 'expired-token' });
    const api = TestBed.inject(ApiService);
    (api.resetPasswordWithToken as jasmine.Spy).and.returnValue(throwError(() => new Error('Reset link expired.')));
    const component = TestBed.createComponent(ResetPasswordComponent).componentInstance;
    component.form.setValue({ password: 'password1', confirmPassword: 'password1' });
    component.submit();
    expect(component.error).toBe('Reset link expired.');
    expect(component.busy).toBeFalse();
  });

  it('signs in and opens the workspace', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    (auth.login as jasmine.Spy).and.returnValue(of(undefined));
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const component = TestBed.createComponent(SignInComponent).componentInstance;
    component.form.setValue({ email: 'student@example.com', password: 'password' });

    component.submit();

    expect(auth.login).toHaveBeenCalledWith('student@example.com', 'password');
    expect(router.navigate).toHaveBeenCalledWith(['/workspace']);
  });

  it('registers with the country code and returns to sign in', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    (auth.register as jasmine.Spy).and.returnValue(of(undefined));
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const component = TestBed.createComponent(SignUpComponent).componentInstance;
    component.form.setValue({
      fullName: 'Test Student',
      phoneNumber: '9876543210',
      email: 'student@example.com',
      password: 'password',
      confirmPassword: 'password',
      role: 'STUDENT'
    });

    component.submit();

    expect(auth.register).toHaveBeenCalledWith({
      fullName: 'Test Student',
      phoneNumber: '+919876543210',
      email: 'student@example.com',
      password: 'password',
      confirmPassword: 'password',
      role: 'STUDENT'
    });
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { registered: 'true' } });
  });
});

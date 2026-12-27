import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ForgotPasswordComponent } from './forgot-password.component';
import { ResetPasswordComponent } from './reset-password.component';
import { SignInComponent } from './sign-in.component';
import { SignUpComponent } from './sign-up.component';
import { OtpVerificationComponent } from './otp-verification.component';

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
      imports: [SignInComponent, SignUpComponent, OtpVerificationComponent, ForgotPasswordComponent, ResetPasswordComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: routeSnapshot }
        },
        { provide: AuthService, useValue: { register: jasmine.createSpy('register'), verifyRegistration: jasmine.createSpy('verifyRegistration'), login: jasmine.createSpy('login') } },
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

  it('validates email before requesting a password reset', () => {
    const api = TestBed.inject(ApiService);
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    const component = fixture.componentInstance;
    for (const email of ['', 'not-an-email']) {
      component.form.controls.email.setValue(email);
      component.submit();
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.field-error')?.textContent)
        .toContain('Enter a valid email address.');
    }
    expect(api.forgotPassword).not.toHaveBeenCalled();
  });

  it('prevents duplicate reset requests and shows a masked, non-disclosing confirmation', () => {
    const api = TestBed.inject(ApiService);
    const response = new Subject<void>();
    (api.forgotPassword as jasmine.Spy).and.returnValue(response);
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    const component = fixture.componentInstance;
    component.form.controls.email.setValue(' student@example.org ');
    component.submit();
    component.submit();
    expect(api.forgotPassword).toHaveBeenCalledOnceWith('student@example.org');
    expect(component.busy).toBeTrue();
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBeTrue();
    expect(element.querySelector<HTMLInputElement>('input[type="email"]')?.readOnly).toBeTrue();
    expect(element.textContent).toContain('Sending');

    response.next();
    response.complete();
    fixture.detectChanges();
    expect(component.busy).toBeFalse();
    expect(element.textContent).toContain('If this email is registered, a reset link will be sent. Please check your inbox and spam folder.');
    expect(element.textContent).toContain('s***@example.org');
    expect(element.textContent).not.toContain('student@example.org');
    component.submit();
    expect(api.forgotPassword).toHaveBeenCalledTimes(1);

    element.querySelector<HTMLButtonElement>('button[type="button"]')?.click();
    fixture.detectChanges();
    expect(element.querySelector<HTMLInputElement>('input[type="email"]')?.value).toBe('student@example.org');
    expect(element.querySelector('[role="status"]')).toBeNull();
  });

  it('shows a rate-limit error or a generic retry message without exposing API details', () => {
    const api = TestBed.inject(ApiService);
    const component = TestBed.createComponent(ForgotPasswordComponent).componentInstance;
    component.form.controls.email.setValue('student@example.com');
    for (const [status, message] of [
      [429, 'Too many requests. Please try again later.'],
      [0, 'Unable to process your request. Please try again.'],
      [500, 'Unable to process your request. Please try again.']
    ] as const) {
      (api.forgotPassword as jasmine.Spy).and.returnValue(throwError(() => new HttpErrorResponse({
        status, error: { message: 'Sensitive server response' }
      })));
      component.submit();
      expect(component.error).toBe(message);
      expect(component.busy).toBeFalse();
    }
  });

  it('masks a single-character email local part', () => {
    const api = TestBed.inject(ApiService);
    (api.forgotPassword as jasmine.Spy).and.returnValue(of(undefined));
    const component = TestBed.createComponent(ForgotPasswordComponent).componentInstance;
    component.form.controls.email.setValue('a@example.org');
    component.submit();
    expect(component.maskedEmail).toBe('****@example.org');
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

  it('registers with the country code and navigates to the OTP page', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    (auth.register as jasmine.Spy).and.returnValue(of(undefined));
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(SignUpComponent);
    const component = fixture.componentInstance;
    component.form.setValue({
      fullName: 'Test Student',
      phoneNumber: '9876543210',
      email: 'student@example.com',
      password: 'password',
      confirmPassword: 'password',
      role: 'STUDENT'
    });

    component.submit();
    fixture.detectChanges();

    expect(auth.register).toHaveBeenCalledWith({
      fullName: 'Test Student',
      phoneNumber: '+919876543210',
      email: 'student@example.com',
      password: 'password',
      confirmPassword: 'password',
      role: 'STUDENT'
    });
    expect(router.navigate).toHaveBeenCalledWith(['/verify-registration'], {
      state: {
        registrationRequest: {
          fullName: 'Test Student',
          phoneNumber: '+919876543210',
          email: 'student@example.com',
          password: 'password',
          confirmPassword: 'password',
          role: 'STUDENT'
        }
      }
    });
  });

  it('verifies a 6-digit registration code on the separate OTP page', () => {
    history.replaceState({
      registrationRequest: {
        fullName: 'Test Student',
        phoneNumber: '+919876543210',
        email: 'student@example.com',
        password: 'password',
        confirmPassword: 'password',
        role: 'STUDENT'
      }
    }, '');
    const auth = TestBed.inject(AuthService);
    (auth.verifyRegistration as jasmine.Spy).and.returnValue(of(undefined));
    const fixture = TestBed.createComponent(OtpVerificationComponent);
    const component = fixture.componentInstance;
    component.form.controls.code.setValue('123456');
    component.submit();
    fixture.detectChanges();

    expect(auth.verifyRegistration).toHaveBeenCalledOnceWith('student@example.com', '123456');
    expect(component.success).toBeTrue();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Account created successfully');
  });

  it('keeps the OTP code and page after a verification error', () => {
    history.replaceState({
      registrationRequest: {
        fullName: 'Test Student',
        phoneNumber: '+919876543210',
        email: 'student@example.com',
        password: 'password',
        confirmPassword: 'password',
        role: 'STUDENT'
      }
    }, '');
    const auth = TestBed.inject(AuthService);
    (auth.verifyRegistration as jasmine.Spy).and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Verification code is invalid or expired.' } }))
    );
    const fixture = TestBed.createComponent(OtpVerificationComponent);
    const component = fixture.componentInstance;
    component.form.controls.code.setValue('111111');
    component.submit();
    fixture.detectChanges();

    expect(component.email).toBe('student@example.com');
    expect(component.form.controls.code.value).toBe('111111');
    expect(component.error).toBe('Verification code is invalid or expired.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Verification code is invalid or expired.');
  });
});

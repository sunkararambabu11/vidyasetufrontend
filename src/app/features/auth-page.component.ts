import { Component, HostListener, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import {
  emailAddressValidator,
  MIN_PASSWORD_LENGTH,
  nonWhitespaceValidator,
  passwordsMatchValidator,
  phoneNumberValidator,
  withIndiaCountryCode
} from '../core/validation.utils';
import { PasswordVisibilityComponent } from '../shared/password-visibility.component';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PasswordVisibilityComponent, ThemeToggleComponent],
  templateUrl: './auth-page.component.html'
})
export class AuthPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);

  readonly isRegister = this.route.snapshot.routeConfig?.path === 'register';
  readonly form = this.formBuilder.group({
    fullName: this.formBuilder.nonNullable.control('', this.isRegister
      ? [Validators.required, Validators.maxLength(120), nonWhitespaceValidator]
      : []),
    phoneNumber: this.formBuilder.nonNullable.control('', this.isRegister
      ? [Validators.required, Validators.maxLength(10), phoneNumberValidator]
      : []),
    email: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(254),
      emailAddressValidator
    ]),
    password: this.formBuilder.nonNullable.control('', this.isRegister
      ? [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]
      : Validators.required),
    confirmPassword: this.formBuilder.nonNullable.control('', this.isRegister ? Validators.required : []),
    role: this.formBuilder.nonNullable.control<'STUDENT' | 'TEACHER'>('STUDENT', Validators.required)
  }, { validators: passwordsMatchValidator });
  passwordVisible = false;
  confirmPasswordVisible = false;
  submitted = false;
  busy = false;
  error = '';
  showForgotPassword = false;
  readonly supportEmail = 'suppot@gmail.com';
  readonly whatsappSupportUrl = `https://wa.me/?text=${encodeURIComponent('Hello, I need help resetting my password.')}`;
  success = this.route.snapshot.queryParamMap.has('registered')
    ? 'Account created successfully. Sign in with your new credentials.'
    : '';

  @HostListener('document:keydown.escape')
  closeForgotPassword(): void {
    this.showForgotPassword = false;
  }

  isInvalid(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted);
  }

  showPasswordMismatch(): boolean {
    return this.form.hasError('passwordMismatch')
      && (this.form.controls.confirmPassword.touched || this.submitted);
  }

  submit(): void {
    this.error = '';
    this.success = '';
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { fullName, phoneNumber, email, password, confirmPassword, role } = this.form.getRawValue();
    this.busy = true;
    if (this.isRegister) {
      this.auth.register({
        fullName: fullName.trim(),
        phoneNumber: withIndiaCountryCode(phoneNumber),
        email: email.trim(),
        password,
        confirmPassword,
        role
      }).subscribe({
        next: () => {
          this.busy = false;
          void this.router.navigate(['/login'], { queryParams: { registered: 'true' } });
        },
        error: err => {
          this.busy = false;
          this.error = errorMessage(err);
        }
      });
      return;
    }
    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        this.busy = false;
        void this.router.navigate(['/workspace']);
      },
      error: err => {
        this.busy = false;
        this.error = errorMessage(err);
      }
    });
  }
}

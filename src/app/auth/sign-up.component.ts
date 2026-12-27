import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { emailAddressValidator, MIN_PASSWORD_LENGTH, nonWhitespaceValidator, passwordsMatchValidator, phoneNumberValidator, withIndiaCountryCode } from '../core/validation.utils';
import { AuthShellComponent } from './auth-shell.component';
import { PasswordVisibilityComponent } from './password-visibility.component';

@Component({
  selector: 'app-sign-up',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, PasswordVisibilityComponent],
  templateUrl: './sign-up.component.html'
})
export class SignUpComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private registrationRequest: import('../core/api.models').RegistrationRequest | null = null;

  readonly form = this.formBuilder.group({
    fullName: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(120), nonWhitespaceValidator]),
    phoneNumber: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(10), phoneNumberValidator]),
    email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(254), emailAddressValidator]),
    password: this.formBuilder.nonNullable.control('', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]),
    confirmPassword: this.formBuilder.nonNullable.control('', Validators.required),
    role: this.formBuilder.nonNullable.control<'STUDENT' | 'TEACHER'>('STUDENT', Validators.required)
  }, { validators: passwordsMatchValidator });
  passwordVisible = false;
  confirmPasswordVisible = false;
  submitted = false;
  busy = false;
  error = '';
  isInvalid(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted);
  }

  showPasswordMismatch(): boolean {
    return this.form.hasError('passwordMismatch')
      && (this.form.controls.confirmPassword.touched || this.submitted);
  }

  submit(): void {
    this.error = '';
    if (this.busy) return;
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { fullName, phoneNumber, email, password, confirmPassword, role } = this.form.getRawValue();
    this.registrationRequest = {
      fullName: fullName.trim(),
      phoneNumber: withIndiaCountryCode(phoneNumber),
      email: email.trim(),
      password,
      confirmPassword,
      role
    };
    this.busy = true;
    this.auth.register(this.registrationRequest).subscribe({
      next: () => {
        this.busy = false;
        void this.router.navigate(['/verify-registration'], {
          state: { registrationRequest: this.registrationRequest }
        });
      },
      error: err => {
        this.busy = false;
        this.registrationRequest = null;
        this.error = errorMessage(err);
      }
    });
  }
}

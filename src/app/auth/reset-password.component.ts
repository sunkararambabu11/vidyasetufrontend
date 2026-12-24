import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/error-message';
import { MIN_PASSWORD_LENGTH, passwordsMatchValidator } from '../core/validation.utils';
import { AuthShellComponent } from './auth-shell.component';
import { PasswordVisibilityComponent } from './password-visibility.component';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, PasswordVisibilityComponent],
  templateUrl: './reset-password.component.html'
})
export class ResetPasswordComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  readonly form = this.formBuilder.group({
    password: this.formBuilder.nonNullable.control('', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]),
    confirmPassword: this.formBuilder.nonNullable.control('', Validators.required)
  }, { validators: passwordsMatchValidator });
  passwordVisible = false;
  confirmPasswordVisible = false;
  submitted = false;
  busy = false;
  error = '';

  submit(): void {
    if (this.busy) return;
    this.error = '';
    this.submitted = true;
    if (!this.token.trim()) {
      this.error = 'This reset link is missing a token. Request a new reset link.';
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { password, confirmPassword } = this.form.getRawValue();
    this.busy = true;
    this.api.resetPasswordWithToken(this.token, password, confirmPassword).subscribe({
      next: () => {
        this.busy = false;
        void this.router.navigate(['/login'], { queryParams: { passwordChanged: 'true' }, replaceUrl: true });
      },
      error: err => {
        this.busy = false;
        this.error = errorMessage(err);
      }
    });
  }
}

import { Component, HostListener, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { emailAddressValidator } from '../core/validation.utils';
import { AuthShellComponent } from './auth-shell.component';
import { PasswordVisibilityComponent } from './password-visibility.component';

@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent, PasswordVisibilityComponent],
  templateUrl: './sign-in.component.html'
})
export class SignInComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);

  readonly form = this.formBuilder.group({
    email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(254), emailAddressValidator]),
    password: this.formBuilder.nonNullable.control('', Validators.required)
  });
  passwordVisible = false;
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

  submit(): void {
    this.error = '';
    this.success = '';
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.busy = true;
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

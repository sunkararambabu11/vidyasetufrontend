import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { PasswordVisibilityComponent } from '../shared/password-visibility.component';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [FormsModule, RouterLink, PasswordVisibilityComponent, ThemeToggleComponent],
  templateUrl: './auth-page.component.html'
})
export class AuthPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly isRegister = this.route.snapshot.routeConfig?.path === 'register';
  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';
  passwordVisible = false;
  confirmPasswordVisible = false;
  role: 'STUDENT' | 'TEACHER' = 'STUDENT';
  busy = false;
  error = '';
  success = this.route.snapshot.queryParamMap.has('registered')
    ? 'Account created successfully. Sign in with your new credentials.'
    : '';

  submit(): void {
    this.error = '';
    this.success = '';
    if (!this.email.trim() || !this.password) {
      this.error = 'Enter your email and password.';
      return;
    }
    if (this.isRegister && this.password !== this.confirmPassword) {
      this.error = 'The passwords do not match.';
      return;
    }
    this.busy = true;
    if (this.isRegister) {
      this.auth.register({
        fullName: this.fullName.trim(),
        email: this.email.trim(),
        password: this.password,
        confirmPassword: this.confirmPassword,
        role: this.role
      }).subscribe({
        next: user => {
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
    this.auth.login(this.email.trim(), this.password).subscribe({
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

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
  template: `
    <main class="auth-page">
      <div class="auth-topbar"><a routerLink="/" class="brand auth-brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt="">Edvanced Academics</a><app-theme-toggle></app-theme-toggle></div>
      <section class="auth-card">
        <div class="auth-intro">
          <span class="feature-icon auth-icon"> <img class="brand-cap" src="/tuitionly-mark.svg" alt=""></span>
          <span class="eyebrow">{{ isRegister ? 'START YOUR JOURNEY' : 'WELCOME BACK' }}</span>
          @if (isRegister) {
            <h1>Create your account</h1>
          } @else {
            <h1><br>Edvanced Academics</h1>
          }
          <p>{{ isRegister ? 'Join a learning community built around your goals.' : 'Continue your learning journey.' }}</p>
        </div>
        <form #authForm="ngForm" (ngSubmit)="submit()" novalidate>
          @if (isRegister) {
            <label>Full name<input name="fullName" [(ngModel)]="fullName" required maxlength="120" autocomplete="name" placeholder="Your full name"></label>
          }
          <label>Email address<input name="email" [(ngModel)]="email" required type="email" autocomplete="email" placeholder="name@example.com"></label>
          <label>Password<span class="password-field"><input name="password" [(ngModel)]="password" required [type]="passwordVisible ? 'text' : 'password'" [minlength]="isRegister ? 8 : 1" autocomplete="{{ isRegister ? 'new-password' : 'current-password' }}" placeholder="Enter your password"><app-password-visibility [visible]="passwordVisible" (visibilityChange)="passwordVisible = $event"></app-password-visibility></span></label>
          @if (isRegister) {
            <label>Confirm password<span class="password-field"><input name="confirmPassword" [(ngModel)]="confirmPassword" required [type]="confirmPasswordVisible ? 'text' : 'password'" minlength="8" autocomplete="new-password" placeholder="Re-enter your password"><app-password-visibility [visible]="confirmPasswordVisible" (visibilityChange)="confirmPasswordVisible = $event"></app-password-visibility></span></label>
            <fieldset class="role-options"><legend>I’m joining as</legend>
              <label class="role-option" [class.selected]="role === 'STUDENT'"><input type="radio" name="role" [(ngModel)]="role" value="STUDENT"><span>Student</span><small>Find a tutor</small></label>
              <label class="role-option" [class.selected]="role === 'TEACHER'"><input type="radio" name="role" [(ngModel)]="role" value="TEACHER"><span>Teacher</span><small>Share your expertise</small></label>
            </fieldset>
          } @else {
            <div class="forgot-note">Use the email and password associated with your account.</div>
          }
          @if (error) { <div class="alert alert-error" role="alert">{{ error }}</div> }
          @if (success) { <div class="alert alert-success" role="status">{{ success }}</div> }
          <button class="button button-primary button-full" type="submit" [disabled]="busy || !authForm.valid">
            {{ busy ? 'Please wait…' : (isRegister ? 'Create account' : 'Sign in') }} <span aria-hidden="true">→</span>
          </button>
        </form>
        <p class="auth-switch">
          {{ isRegister ? 'Already have an account?' : 'New toEdvanced Academics?' }}
          <a [routerLink]="isRegister ? '/login' : '/register'">{{ isRegister ? 'Sign in' : 'Create an account' }}</a>
        </p>
      </section>
      <p class="auth-footnote">By continuing, you agree to useEdvanced Academics respectfully and keep account details secure.</p>
    </main>
  `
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

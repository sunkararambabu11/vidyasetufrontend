import { Component, OnDestroy, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { RegistrationRequest } from '../core/api.models';
import { errorMessage } from '../core/error-message';
import { AuthShellComponent } from './auth-shell.component';

@Component({
  selector: 'app-otp-verification',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  templateUrl: './otp-verification.component.html'
})
export class OtpVerificationComponent implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  readonly registrationRequest: RegistrationRequest | null =
    history.state?.['registrationRequest'] ?? null;
  readonly email = this.registrationRequest?.email ?? '';

  readonly form = this.formBuilder.group({
    code: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.pattern(/^\d{6}$/)
    ])
  });

  submitted = false;
  busy = false;
  resendBusy = false;
  resendSeconds = 30;
  error = '';
  success = false;

  constructor() {
    if (!this.registrationRequest) {
      void this.router.navigate(['/register'], { replaceUrl: true });
      return;
    }
    this.startResendCooldown();
  }

  ngOnDestroy(): void {
    this.stopResendCooldown();
  }

  otpInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 6);
    input.value = digits;
    this.form.controls.code.setValue(digits);
  }

  submit(): void {
    this.error = '';
    this.submitted = true;
    if (this.busy || !this.registrationRequest) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.busy = true;
    this.auth.verifyRegistration(this.registrationRequest.email, this.form.controls.code.value).subscribe({
      next: () => {
        this.busy = false;
        this.success = true;
        this.stopResendCooldown();
      },
      error: err => {
        this.busy = false;
        this.error = errorMessage(err);
      }
    });
  }

  resendCode(): void {
    if (this.resendBusy || this.resendSeconds > 0 || !this.registrationRequest) return;

    this.resendBusy = true;
    this.error = '';
    this.auth.register(this.registrationRequest).subscribe({
      next: () => {
        this.resendBusy = false;
        this.startResendCooldown();
      },
      error: err => {
        this.resendBusy = false;
        this.error = errorMessage(err);
      }
    });
  }

  continueToLogin(): void {
    void this.router.navigate(['/login'], { queryParams: { registered: 'true' } });
  }

  private startResendCooldown(): void {
    this.stopResendCooldown();
    this.resendSeconds = 30;
    this.cooldownTimer = setInterval(() => {
      this.resendSeconds -= 1;
      if (this.resendSeconds <= 0) this.stopResendCooldown();
    }, 1000);
  }

  private stopResendCooldown(): void {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }
}

import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthShellComponent } from './auth-shell.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  templateUrl: './forgot-password.component.html'
})
export class ForgotPasswordComponent {
  private readonly api = inject(ApiService);
  private readonly formBuilder = inject(FormBuilder);
  readonly form = this.formBuilder.group({
    email: this.formBuilder.nonNullable.control('', [Validators.required, Validators.email, Validators.maxLength(254)])
  });
  submitted = false;
  busy = false;
  error = '';
  maskedEmail = '';

  submit(): void {
    if (this.busy || this.maskedEmail) return;
    this.error = '';
    this.submitted = true;
    const email = this.form.controls.email.value.trim();
    this.form.controls.email.setValue(email);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.busy = true;
    this.api.forgotPassword(email).subscribe({
      next: () => {
        this.busy = false;
        const [local, domain] = email.split('@');
        this.maskedEmail = `${local.length > 1 ? local[0] : '*'}***@${domain}`;
      },
      error: (err: unknown) => {
        this.busy = false;
        this.error = err instanceof HttpErrorResponse && err.status === 429
          ? 'Too many requests. Please try again later.'
          : 'Unable to process your request. Please try again.';
      }
    });
  }

  editEmail(): void {
    this.maskedEmail = '';
    this.error = '';
    this.submitted = false;
  }
}

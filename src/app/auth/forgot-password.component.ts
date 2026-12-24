import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/error-message';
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
  success = '';

  submit(): void {
    if (this.busy) return;
    this.error = '';
    this.success = '';
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.busy = true;
    this.api.forgotPassword(this.form.controls.email.value.trim()).subscribe({
      next: () => {
        this.busy = false;
        this.success = 'Reset link sent. Please check your email.';
      },
      error: err => {
        this.busy = false;
        this.error = errorMessage(err);
      }
    });
  }
}

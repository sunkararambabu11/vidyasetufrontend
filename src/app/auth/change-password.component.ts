import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/error-message';
import { isValidPassword, passwordsMatch } from '../core/validation.utils';
import { PasswordVisibilityComponent } from './password-visibility.component';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [FormsModule, PasswordVisibilityComponent],
  templateUrl: './change-password.component.html'
})
export class ChangePasswordComponent {
  private readonly api = inject(ApiService);
  @Input() busy = false;
  @Input() refreshing = false;
  @Output() readonly refreshSession = new EventEmitter<void>();

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  currentPasswordVisible = false;
  newPasswordVisible = false;
  confirmPasswordVisible = false;
  saving = false;
  error = '';
  message = '';

  changePassword(): void {
    this.error = '';
    this.message = '';
    if (!this.currentPassword || !isValidPassword(this.newPassword) || !passwordsMatch(this.newPassword, this.confirmPassword)) {
      this.error = 'Enter your current password and a matching new password of at least 8 characters.';
      return;
    }
    this.saving = true;
    this.api.resetPassword(this.currentPassword, this.newPassword, this.confirmPassword).subscribe({
      next: () => {
        this.saving = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.message = 'Your password has been updated.';
      },
      error: err => { this.error = errorMessage(err); this.saving = false; }
    });
  }
}

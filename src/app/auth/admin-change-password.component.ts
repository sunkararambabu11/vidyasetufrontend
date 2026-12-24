import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminUserPasswordRequest } from '../core/api.models';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/error-message';
import { isValidEmailAddress, isValidPassword, passwordsMatch } from '../core/validation.utils';
import { PasswordVisibilityComponent } from './password-visibility.component';

type AdminPasswordIdentifier = 'email' | 'profileId' | 'userId';

@Component({
  selector: 'app-admin-change-password',
  standalone: true,
  imports: [FormsModule, PasswordVisibilityComponent],
  templateUrl: './admin-change-password.component.html'
})
export class AdminChangePasswordComponent {
  private readonly api = inject(ApiService);
  identifier: AdminPasswordIdentifier = 'email';
  target = '';
  newPassword = '';
  confirmPassword = '';
  newPasswordVisible = false;
  confirmPasswordVisible = false;
  busy = false;
  error = '';
  message = '';

  setIdentifier(identifier: AdminPasswordIdentifier): void {
    this.identifier = identifier;
    this.target = '';
    this.error = '';
    this.message = '';
  }

  changePassword(): void {
    this.error = '';
    this.message = '';
    const target = this.target.trim();
    if (!target) {
      this.error = `Enter the user's ${this.identifier === 'profileId' ? 'profile ID' : this.identifier === 'userId' ? 'user ID' : 'email'}.`;
      return;
    }
    if (this.identifier === 'email' && !isValidEmailAddress(target)) {
      this.error = 'Enter a valid .com email address.';
      return;
    }
    if (!isValidPassword(this.newPassword) || !passwordsMatch(this.newPassword, this.confirmPassword)) {
      this.error = 'Enter a matching password of at least 8 characters.';
      return;
    }

    const credentials = { newPassword: this.newPassword, confirmPassword: this.confirmPassword };
    let request: AdminUserPasswordRequest;
    if (this.identifier === 'email') request = { ...credentials, email: target };
    else if (this.identifier === 'profileId') request = { ...credentials, profileId: target };
    else request = { ...credentials, userId: target };

    this.busy = true;
    this.api.updateAdminUserPassword(request).subscribe({
      next: () => {
        this.busy = false;
        this.newPassword = '';
        this.confirmPassword = '';
        this.message = 'Password updated successfully.';
      },
      error: err => { this.error = errorMessage(err); this.busy = false; }
    });
  }
}

import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AdminChangePasswordComponent } from './admin-change-password.component';
import { ChangePasswordComponent } from './change-password.component';

describe('password change components', () => {
  let api: { resetPassword: jasmine.Spy; updateAdminUserPassword: jasmine.Spy };

  beforeEach(async () => {
    api = {
      resetPassword: jasmine.createSpy('resetPassword').and.returnValue(of(undefined)),
      updateAdminUserPassword: jasmine.createSpy('updateAdminUserPassword').and.returnValue(of(undefined))
    };
    await TestBed.configureTestingModule({
      imports: [ChangePasswordComponent, AdminChangePasswordComponent],
      providers: [{ provide: ApiService, useValue: api }]
    }).compileComponents();
  });

  it('validates and updates the current account password', () => {
    const component = TestBed.createComponent(ChangePasswordComponent).componentInstance;
    component.changePassword();
    expect(api.resetPassword).not.toHaveBeenCalled();
    expect(component.error).toContain('current password');

    component.currentPassword = 'OldPassword';
    component.newPassword = 'NewPassword';
    component.confirmPassword = 'NewPassword';
    component.changePassword();
    expect(api.resetPassword).toHaveBeenCalledWith('OldPassword', 'NewPassword', 'NewPassword');
    expect(component.currentPassword).toBe('');
    expect(component.message).toBe('Your password has been updated.');
  });

  it('surfaces password update errors', () => {
    api.resetPassword.and.returnValue(throwError(() => new Error('Update failed')));
    const component = TestBed.createComponent(ChangePasswordComponent).componentInstance;
    component.currentPassword = 'OldPassword';
    component.newPassword = 'NewPassword';
    component.confirmPassword = 'NewPassword';
    component.changePassword();
    expect(component.error).not.toBe('');
    expect(component.saving).toBeFalse();
  });

  it('sends only the selected admin account identifier', () => {
    const component = TestBed.createComponent(AdminChangePasswordComponent).componentInstance;
    expect(component.identifier).toBe('email');
    for (const [identifier, target] of [
      ['email', 'user@example.com'],
      ['userId', 'user-1'],
      ['profileId', 'profile-1']
    ] as const) {
      component.setIdentifier(identifier);
      component.target = target;
      component.newPassword = 'NewPassword@123';
      component.confirmPassword = 'NewPassword@123';
      component.changePassword();
      expect(api.updateAdminUserPassword).toHaveBeenCalledWith({
        [identifier]: target,
        newPassword: 'NewPassword@123',
        confirmPassword: 'NewPassword@123'
      });
    }
  });
});

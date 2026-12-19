import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { UserRole } from './api.models';

export const authenticatedGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() || inject(Router).createUrlTree(['/login']);
};

export const roleGuard: CanActivateFn = route => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const configuredRoles: unknown = route.data['roles'];
  const roles = Array.isArray(configuredRoles)
    ? configuredRoles.filter((candidate): candidate is UserRole =>
      candidate === 'ADMIN' || candidate === 'STUDENT' || candidate === 'TEACHER')
    : undefined;
  const role = auth.user()?.role;
  if (role && (!roles || roles.includes(role))) return true;
  return role ? router.createUrlTree(['/workspace']) : router.createUrlTree(['/login']);
};

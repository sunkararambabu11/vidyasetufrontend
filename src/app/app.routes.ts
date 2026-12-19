import { Routes } from '@angular/router';
import { authenticatedGuard, roleGuard } from './core/auth.guards';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/public-home.component').then(module => module.PublicHomeComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth-page.component').then(module => module.AuthPageComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth-page.component').then(module => module.AuthPageComponent)
  },
  {
    path: 'workspace',
    canActivate: [authenticatedGuard],
    loadComponent: () => import('./features/workspace.component').then(module => module.WorkspaceComponent)
  },
  {
    path: 'profile',
    canActivate: [authenticatedGuard, roleGuard],
    data: { roles: ['STUDENT', 'TEACHER'] },
    loadComponent: () => import('./features/profile-wizard.component').then(module => module.ProfileWizardComponent)
  },
  {
    path: 'teachers',
    canActivate: [authenticatedGuard],
    loadComponent: () => import('./features/teacher-directory.component').then(module => module.TeacherDirectoryComponent)
  },
  { path: '**', redirectTo: '' }
];

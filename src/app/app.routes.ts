import { Routes } from '@angular/router';
import { authenticatedGuard, roleGuard } from './core/auth.guards';

export const routes: Routes = [
  {
    path: '',
    data: {
      title: 'Edvanced Academics | Personal Tutors and Better Learning',
      description: 'Edvanced Academics connects students with verified teachers for personalised home tuition, online learning, exam preparation, and skill development.'
    },
    loadComponent: () => import('./features/public-home.component').then(module => module.PublicHomeComponent)
  },
  {
    path: 'login',
    data: {
      title: 'Sign In | Edvanced Academics',
      description: 'Sign in to your Edvanced Academics account.',
      robots: 'noindex, follow'
    },
    loadComponent: () => import('./features/auth-page.component').then(module => module.AuthPageComponent)
  },
  {
    path: 'register',
    data: {
      title: 'Create Your Account | Edvanced Academics',
      description: 'Create a student or teacher account on Edvanced Academics.',
      robots: 'noindex, follow'
    },
    loadComponent: () => import('./features/auth-page.component').then(module => module.AuthPageComponent)
  },
  {
    path: 'workspace',
    data: { robots: 'noindex, nofollow' },
    canActivate: [authenticatedGuard],
    loadComponent: () => import('./features/workspace.component').then(module => module.WorkspaceComponent)
  },
  {
    path: 'profile',
    canActivate: [authenticatedGuard, roleGuard],
    data: { roles: ['STUDENT', 'TEACHER'], robots: 'noindex, nofollow' },
    loadComponent: () => import('./features/profile-wizard.component').then(module => module.ProfileWizardComponent)
  },
  {
    path: 'teachers',
    data: { robots: 'noindex, nofollow' },
    canActivate: [authenticatedGuard],
    loadComponent: () => import('./features/teacher-directory.component').then(module => module.TeacherDirectoryComponent)
  },
  { path: '**', redirectTo: '' }
];

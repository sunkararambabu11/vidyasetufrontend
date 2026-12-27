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
    loadComponent: () => import('./auth/sign-in.component').then(module => module.SignInComponent)
  },
  {
    path: 'forgot-password',
    data: { title: 'Forgot Password | Edvanced Academics', robots: 'noindex, nofollow' },
    loadComponent: () => import('./auth/forgot-password.component').then(module => module.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    data: { title: 'Reset Password | Edvanced Academics', robots: 'noindex, nofollow' },
    loadComponent: () => import('./auth/reset-password.component').then(module => module.ResetPasswordComponent)
  },
  {
    path: 'register',
    data: {
      title: 'Create Your Account | Edvanced Academics',
      description: 'Create a student or teacher account on Edvanced Academics.',
      robots: 'noindex, follow'
    },
    loadComponent: () => import('./auth/sign-up.component').then(module => module.SignUpComponent)
  },
  {
    path: 'verify-registration',
    data: {
      title: 'Verify Your Account | Edvanced Academics',
      robots: 'noindex, nofollow'
    },
    loadComponent: () => import('./auth/otp-verification.component').then(module => module.OtpVerificationComponent)
  },
  {
    path: 'profile/edit',
    canActivate: [authenticatedGuard, roleGuard],
    data: { roles: ['STUDENT', 'TEACHER'], robots: 'noindex, nofollow', hidePublicHeader: true },
    loadComponent: () => import('./features/profile-wizard.component').then(module => module.ProfileWizardComponent)
  },
  {
    path: '',
    loadComponent: () => import('./layout/workspace-layout.component').then(module => module.WorkspaceLayoutComponent),
    canActivate: [authenticatedGuard],
    data: { hidePublicHeader: true },
    children: [
      {
        path: 'workspace',
        data: { robots: 'noindex, nofollow' },
        loadComponent: () => import('./features/workspace.component').then(module => module.WorkspaceComponent)
      },
      {
        path: 'profile',
        canActivate: [roleGuard],
        data: { roles: ['STUDENT', 'TEACHER'], robots: 'noindex, nofollow' },
        loadComponent: () => import('./shared/profile-overview.component').then(module => module.ProfileOverviewComponent)
      },
      {
        path: 'teachers',
        data: { robots: 'noindex, nofollow' },
        loadComponent: () => import('./features/teacher-directory.component').then(module => module.TeacherDirectoryComponent)
      },
      { path: 'my-profile', redirectTo: 'profile', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: '' }
];

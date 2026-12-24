import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterOutlet, ActivatedRoute } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { UserRole } from '../core/api.models';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { AsideComponent } from './aside.component';
import { ApplicationState } from '../service/application.state';

type AdminSection = 'pending' | 'teachers' | 'students' | 'announcements' | 'catalog' | 'password';

@Component({
  selector: 'app-workspace-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, ConfirmDialogComponent, AsideComponent],
  templateUrl: './workspace-layout.component.html'
})
export class WorkspaceLayoutComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly layoutState = inject(ApplicationState);
  readonly sidebar = this.layoutState;

  readonly role: UserRole = this.auth.user()?.role ?? 'STUDENT';
  readonly isAdmin = this.role === 'ADMIN';
  readonly isStudent = this.role === 'STUDENT';
  readonly userName = this.auth.user()?.fullName ?? 'Member';
  showLogoutConfirm = false;
  adminSection: AdminSection = 'pending';

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.adminSection = this.parseAdminSection(params.get('section'));
    });
  }

  ngOnDestroy(): void {
    this.sidebar.resetSidebar();
  }

  openProfileOverview(): void {
    this.layoutState.closeApprovedProfileUpdateConfirmation();
    this.sidebar.setMobileOpen(false);
    void this.router.navigate(['/profile']);
  }

  openWorkspaceSection(section: AdminSection): void {
    this.sidebar.setMobileOpen(false);
    void this.router.navigate(['/workspace'], { queryParams: { section } });
  }

  requestLogout(): void {
    this.sidebar.setMobileOpen(false);
    this.showLogoutConfirm = true;
  }

  cancelLogout(): void {
    this.showLogoutConfirm = false;
  }

  confirmLogout(): void {
    this.showLogoutConfirm = false;
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  proceedWithApprovedProfileUpdate(): void {
    this.layoutState.closeApprovedProfileUpdateConfirmation();
    void this.router.navigate(['/profile/edit']);
  }

  cancelApprovedProfileUpdate(): void {
    this.layoutState.closeApprovedProfileUpdateConfirmation();
  }

  private parseAdminSection(value: string | null): AdminSection {
    return value === 'teachers' || value === 'students' || value === 'announcements' || value === 'catalog' || value === 'password'
      ? value
      : 'pending';
  }
}

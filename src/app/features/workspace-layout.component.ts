import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, ActivatedRoute } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { UserRole } from '../core/api.models';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { WorkspaceLayoutStateService } from './workspace-layout-state.service';

type AdminSection = 'pending' | 'teachers' | 'students' | 'announcements' | 'catalog' | 'password';

@Component({
  selector: 'app-workspace-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, ConfirmDialogComponent],
  templateUrl: './workspace-layout.component.html'
})
export class WorkspaceLayoutComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly layoutState = inject(WorkspaceLayoutStateService);

  readonly role: UserRole = this.auth.user()?.role ?? 'STUDENT';
  readonly isAdmin = this.role === 'ADMIN';
  readonly isStudent = this.role === 'STUDENT';
  readonly userName = this.auth.user()?.fullName ?? 'Member';
  mobileNavOpen = false;
  showLogoutConfirm = false;
  adminSection: AdminSection = 'pending';

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.adminSection = this.parseAdminSection(params.get('section'));
    });
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'VS';
  }

  openProfileOverview(): void {
    this.layoutState.closeApprovedProfileUpdateConfirmation();
    this.mobileNavOpen = false;
    void this.router.navigate(['/profile']);
  }

  openWorkspaceSection(section: AdminSection): void {
    this.mobileNavOpen = false;
    void this.router.navigate(['/workspace'], { queryParams: { section } });
  }

  requestLogout(): void {
    this.mobileNavOpen = false;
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

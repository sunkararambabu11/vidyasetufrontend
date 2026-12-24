import { CommonModule, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet, ActivatedRoute, NavigationEnd } from '@angular/router';
import { EMPTY, Subject, catchError, filter, merge, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ProfileStatus, UserRole } from '../core/api.models';
import { errorMessage } from '../core/error-message';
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
  private readonly api = inject(ApiService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly approvalRefresh = new Subject<void>();
  @ViewChild('paymentDialog', { static: true }) private paymentDialog!: ElementRef<HTMLDialogElement>;
  readonly layoutState = inject(ApplicationState);
  readonly sidebar = this.layoutState;

  readonly role: UserRole = this.auth.user()?.role ?? 'STUDENT';
  readonly isAdmin = this.role === 'ADMIN';
  readonly isStudent = this.role === 'STUDENT';
  readonly userName = this.auth.user()?.fullName ?? 'Member';
  showLogoutConfirm = false;
  adminSection: AdminSection = 'pending';
  profileStatus: ProfileStatus | null = null;
  profileStatusError = '';
  paymentOpen = false;
  readonly upiId = 'Edvancedacademics@ybl';
  copyStatus = '';
  copyError = false;

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.adminSection = this.parseAdminSection(params.get('section'));
    });
    if (!this.isAdmin) {
      merge(
        of(null),
        this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
        this.approvalRefresh
      ).pipe(
        switchMap(() => {
          if (this.paymentDialog.nativeElement.open) this.paymentDialog.nativeElement.close();
          this.paymentOpen = false;
          this.profileStatus = null;
          this.profileStatusError = '';
          return this.api.getOwnProfile().pipe(catchError(error => {
            if (!(error instanceof HttpErrorResponse && error.status === 404)) {
              this.profileStatusError = `Unable to check payment availability: ${errorMessage(error)}`;
            }
            return EMPTY;
          }));
        }),
        takeUntilDestroyed(this.destroyRef)
      ).subscribe(profile => this.profileStatus = profile.profileStatus);
    }
  }

  refreshProfileStatus(): void {
    this.approvalRefresh.next();
  }

  openPayment(): void {
    if (this.profileStatus === 'APPROVED') {
      this.paymentDialog.nativeElement.showModal();
      this.paymentOpen = true;
    }
  }

  async copyUpiId(): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    this.copyStatus = '';
    this.copyError = false;
    if (!clipboard) {
      this.copyError = true;
      this.copyStatus = 'Unable to copy. Select the UPI ID and copy it manually.';
      return;
    }
    try {
      await clipboard.writeText(this.upiId);
      this.copyStatus = 'UPI ID copied.';
    } catch {
      this.copyError = true;
      this.copyStatus = 'Unable to copy. Select the UPI ID and copy it manually.';
    }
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

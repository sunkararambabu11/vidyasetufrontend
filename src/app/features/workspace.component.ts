import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { defer, finalize } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import {
  isValidPhoneNumber,
  toNationalPhoneNumber,
  withIndiaCountryCode
} from '../core/validation.utils';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { LoadingSkeletonComponent } from '../shared/loading-skeleton.component';
import { AdminChangePasswordComponent } from '../auth/admin-change-password.component';
import { ChangePasswordComponent } from '../auth/change-password.component';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
import { WorkspaceProfileDetailComponent } from './workspace-profile-detail.component';
import { WorkspaceProfileListComponent } from './workspace-profile-list.component';
import { ApplicationState } from '../service/application.state';
import {
  Announcement,
  Category,
  ProfileStatus,
  ProfileSummary,
  StudentProfile,
  StudentProfilePayload,
  Subcategory,
  TeacherProfile,
  TeacherProfilePayload,
  UserRole,
  UserResponse
} from '../core/api.models';

type AdminSection = 'pending' | 'teachers' | 'students' | 'announcements' | 'catalog' | 'password';
export type ProfileType = 'students' | 'teachers';

export interface AdminListItem {
  type: ProfileType;
  summary: ProfileSummary;
  displayName?: string;
  profile?: StudentProfile | TeacherProfile;
}

@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ConfirmDialogComponent, LoadingSkeletonComponent, AdminChangePasswordComponent, ChangePasswordComponent, ThemeToggleComponent, WorkspaceProfileDetailComponent, WorkspaceProfileListComponent],
  templateUrl: './workspace.component.html'
})
export class WorkspaceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly layoutState = inject(ApplicationState);

  readonly role: UserRole = this.auth.user()?.role ?? 'STUDENT';
  readonly isAdmin = this.role === 'ADMIN';
  readonly isStudent = this.role === 'STUDENT';
  readonly userName = this.auth.user()?.fullName ?? 'Member';
  readonly userEmail = this.auth.user()?.email ?? '';
  readonly querySubmitted = this.route.snapshot.queryParamMap.get('submitted') === 'true';

  profile: StudentProfile | TeacherProfile | null = null;
  announcements: Announcement[] = [];
  accountProfile: UserResponse | null = null;
  accountProfileLoading = false;
  accountError = '';
  loading = false;
  busy = false;
  error = '';
  showAccount = false;
  showProfileCard = false;
  showLogoutConfirm = false;
  statusMenuOpen = false;
  announcementsLoading = false;
  activeAdminAction: 'approve' | 'reject' | 'submit' | 'save' | 'delete' | 'category' | 'subcategory' | null = null;
  profileLoadingId: string | null = null;
  private catalogRequests = 0;
  get catalogLoading(): boolean { return this.catalogRequests > 0; }
  categoryLoadingId: string | null = null;
  categoryToggleId: string | null = null;
  subcategoryToggleId: string | null = null;
  sessionRefreshing = false;
  deletingAnnouncement = false;

  adminSection: AdminSection = 'pending';
  readonly adminStatuses: ProfileStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'DRAFT'];
  adminStatus: ProfileStatus = 'PENDING';
  adminItems: AdminListItem[] = [];
  selectedItem: AdminListItem | null = null;
  selectedProfile: StudentProfile | TeacherProfile | null = null;
  adminReviewNeedsRefresh = false;
  selectedCategory: Category | null = null;
  categories: Category[] = [];
  subcategories: Subcategory[] = [];
  searchTerm = '';
  rejectionReason = '';
  editMode = false;
  showDeleteConfirm = false;
  editor = { fullName: '', email: '', phoneNumber: '', address: '', qualification: '', specialization: '' };
  announcementsAdmin: Announcement[] = [];
  announcementToDelete: Announcement | null = null;
  announcementDraft = '';
  editingAnnouncementId: string | null = null;
  categoryDraft = { code: '', name: '', description: '' };
  editingCategoryId: string | null = null;
  subcategoryDraft = { code: '', name: '', description: '' };
  editingSubcategoryId: string | null = null;

  get pendingCount(): number {
    return this.adminItems.filter(item =>
      item.summary.profileStatus === 'PENDING' || item.summary.profileStatus === 'UNDER_REVIEW'
    ).length;
  }

  private setAdminItems(items: AdminListItem[]): void {
    this.adminItems = items;
    this.layoutState.pendingCount.set(this.pendingCount);
  }

  get adminTitle(): string {
    const titles: Record<AdminSection, string> = {
      pending: 'Pending review',
      teachers: 'Teachers',
      students: 'Students',
      announcements: 'Announcements',
      catalog: 'Learning catalog',
      password: 'Manage password'
    };
    return titles[this.adminSection];
  }

  get adminDescription(): string {
    if (this.adminSection === 'pending') return 'Review new student and teacher profile submissions.';
    if (this.adminSection === 'password') return 'Set a new password for a student or teacher account.';
    if (this.adminSection === 'catalog') return 'Manage categories and subjects used by profiles.';
    return `Manage ${this.adminSection} profiles.`;
  }

  get filteredAdminItems(): AdminListItem[] {
    const query = this.searchTerm.trim().toLowerCase();
    if (!query) return this.adminItems;
    return this.adminItems.filter(item =>
      item.displayName?.toLowerCase().includes(query) ||
      item.summary.profileId.toLowerCase().includes(query) ||
      item.summary.userId.toLowerCase().includes(query)
    );
  }

  get selectedStudent(): StudentProfile | null {
    return this.selectedProfile && 'learningNeeds' in this.selectedProfile ? this.selectedProfile : null;
  }

  get selectedTeacher(): TeacherProfile | null {
    return this.selectedProfile && 'teachingExpertise' in this.selectedProfile ? this.selectedProfile : null;
  }

  get accountPhoneNumber(): string {
    return this.accountProfile?.phoneNumber?.trim()
      || this.profile?.personalDetails.phoneNumber.trim()
      || 'Not provided';
  }

  ngOnInit(): void {
    this.loadAccountProfile();
    if (this.isAdmin) {
      const initialSection = this.parseAdminSection(this.route.snapshot.queryParamMap.get('section'));
      this.activateAdminSection(initialSection);
      this.route.queryParamMap.subscribe(params => {
        const section = this.parseAdminSection(params.get('section'));
        if (section !== this.adminSection) this.activateAdminSection(section);
      });
      return;
    }
    this.loadMyProfile();
    this.loadAnnouncements();
  }

  statusTitle(status: ProfileStatus): string {
    const labels: Record<ProfileStatus, string> = {
      DRAFT: 'Profile draft',
      PENDING: 'Your profile is under review',
      UNDER_REVIEW: 'Your profile is under review',
      APPROVED: 'Your profile is approved',
      REJECTED: 'Profile needs an update'
    };
    return labels[status];
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'VS';
  }

  teacherExperience(profile: TeacherProfile): string {
    return profile.teachingExpertise.areas.map(area => `${area.experienceYears} years`).join(', ') || 'Not specified';
  }

  learningAreas(profile: StudentProfile): Array<{ categoryId: string; categoryName?: string; subcategoryId?: string; subcategoryIds?: string[]; subcategoryName?: string; subcategoryNames?: string[] }> {
    if (profile.learningNeeds.areas?.length) return profile.learningNeeds.areas;
    if (profile.learningNeeds.categoryId || profile.learningNeeds.subcategoryId) {
      return [{
        categoryId: profile.learningNeeds.categoryId,
        categoryName: profile.learningNeeds.categoryName,
        subcategoryId: profile.learningNeeds.subcategoryId,
        subcategoryIds: profile.learningNeeds.subcategoryId ? [profile.learningNeeds.subcategoryId] : [],
        subcategoryName: profile.learningNeeds.subcategoryName
      }];
    }
    return [];
  }

  learningCategoryName(area: { categoryName?: string; categoryId: string }): string {
    return area.categoryName?.trim() || area.categoryId?.trim() || 'Not provided';
  }

  learningSubjectNames(area: { subcategoryId?: string; subcategoryIds?: string[]; subcategoryName?: string; subcategoryNames?: string[] }): string {
    const names = area.subcategoryNames?.map(name => name.trim()).filter(Boolean) ?? [];
    if (names.length) return names.join(', ');
    if (area.subcategoryName?.trim()) return area.subcategoryName.trim();
    const ids = area.subcategoryIds?.length ? area.subcategoryIds : (area.subcategoryId ? [area.subcategoryId] : []);
    return ids.map(id => id.trim()).filter(Boolean).join(', ') || 'Not provided';
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  requestLogout(): void {
    this.showLogoutConfirm = true;
  }

  cancelLogout(): void {
    this.showLogoutConfirm = false;
  }

  confirmLogout(): void {
    this.showLogoutConfirm = false;
    this.logout();
  }

  openProfileEditor(): void {
    if (this.profile?.profileStatus === 'APPROVED') {
      this.layoutState.openApprovedProfileUpdateConfirmation();
      return;
    }
    void this.router.navigate(['/profile/edit']);
  }

  toggleProfileCard(): void {
    this.showProfileCard = !this.showProfileCard;
    if (this.showProfileCard) this.loadAccountProfile();
  }

  openAccountSettings(): void {
    this.showProfileCard = false;
    this.showAccount = !this.showAccount;
    if (!this.showAccount) return;
    this.loadAccountProfile();
  }

  private loadAccountProfile(): void {
    if (this.accountProfileLoading || this.accountProfile) return;
    this.accountError = '';
    this.accountProfileLoading = true;
    this.api.getAuthProfile().subscribe({
      next: profile => {
        this.accountProfile = profile;
        this.accountProfileLoading = false;
      },
      error: err => {
        this.accountError = errorMessage(err);
        this.accountProfileLoading = false;
      }
    });
  }

  private activateAdminSection(section: AdminSection): void {
    this.adminSection = section;
    this.error = '';
    this.selectedItem = null;
    this.selectedProfile = null;
    this.editMode = false;
    this.adminStatus = section === 'pending' ? 'PENDING' : 'APPROVED';
    if (section === 'pending' || section === 'teachers' || section === 'students') {
      this.loadAdminProfiles();
    } else if (section === 'announcements') {
      this.loadAnnouncements();
    } else if (section === 'catalog') {
      this.loadCatalog();
    }
  }

  private parseAdminSection(value: string | null): AdminSection {
    return value === 'teachers' || value === 'students' || value === 'announcements' || value === 'catalog' || value === 'password'
      ? value
      : 'pending';
  }

  setAdminStatus(status: ProfileStatus): void {
    this.statusMenuOpen = false;
    if (this.adminStatus === status) return;
    this.adminStatus = status;
    this.loadAdminProfiles();
  }

  loadAdminProfiles(): void {
    if (!this.isAdmin) return;
    this.error = '';
    this.loading = true;
    const status = this.adminStatus;
    if (this.adminSection === 'pending') {
      let studentProfiles: ProfileSummary[] = [];
      let teacherProfiles: ProfileSummary[] = [];
      let finished = 0;
      const done = (): void => {
        finished += 1;
        if (finished === 2) {
          this.setAdminItems([
            ...studentProfiles.map(summary => ({ type: 'students' as const, summary, displayName: summary.fullName })),
            ...teacherProfiles.map(summary => ({ type: 'teachers' as const, summary, displayName: summary.fullName }))
          ]);
          this.loading = false;
        }
      };
      this.api.getStudentProfiles(status).subscribe({
        next: result => { studentProfiles = result; done(); },
        error: err => { this.error = errorMessage(err); done(); }
      });
      this.api.getTeacherProfiles(status).subscribe({
        next: result => { teacherProfiles = result; done(); },
        error: err => { this.error = errorMessage(err); done(); }
      });
      return;
    }
    const request = this.adminSection === 'students'
      ? this.api.getStudentProfiles(status)
      : this.api.getTeacherProfiles(status);
    request.subscribe({
      next: summaries => {
        this.setAdminItems(summaries.map(summary => ({
          type: this.adminSection === 'students' ? 'students' : 'teachers',
          summary,
          displayName: summary.fullName
        })));
        this.loading = false;
      },
      error: err => { this.error = errorMessage(err); this.loading = false; }
    });
  }

  selectAdminProfile(item: AdminListItem): void {
    if (this.busy) return;
    this.error = '';
    this.adminReviewNeedsRefresh = false;
    this.selectedItem = item;
    this.editMode = false;
    if (item.profile) {
      this.presentAdminProfile(item.profile);
      return;
    }
    this.selectedProfile = null;
    this.profileLoadingId = item.summary.profileId;
    if (item.type === 'students') {
      this.api.getAdminStudentProfile(item.summary.profileId).pipe(finalize(() => this.profileLoadingId = null)).subscribe({
        next: profile => {
          item.profile = profile;
          this.presentAdminProfile(profile);
        },
        error: err => this.error = errorMessage(err)
      });
    } else {
      this.api.getAdminTeacherProfile(item.summary.profileId).pipe(finalize(() => this.profileLoadingId = null)).subscribe({
        next: profile => {
          item.profile = profile;
          this.presentAdminProfile(profile);
        },
        error: err => this.error = errorMessage(err)
      });
    }
  }

  closeAdminDetail(): void {
    this.selectedItem = null;
    this.selectedProfile = null;
    this.editMode = false;
    this.showDeleteConfirm = false;
  }

  reviewSelected(decision: 'APPROVE' | 'REJECT'): void {
    if (!this.selectedItem || !this.selectedProfile || this.busy || this.adminReviewNeedsRefresh) return;
    const selectedItem = this.selectedItem;
    if (decision === 'REJECT' && !this.rejectionReason.trim()) {
      this.error = 'Add a reason before rejecting this profile.';
      return;
    }
    this.busy = true;
    this.activeAdminAction = decision === 'APPROVE' ? 'approve' : 'reject';
    this.error = '';
    const rejectionReason = decision === 'REJECT' ? this.rejectionReason.trim() : undefined;

    if (selectedItem.type === 'students') {
      this.api.getAdminStudentProfile(selectedItem.summary.profileId).subscribe({
        next: profile => this.submitDraftOrReviewLatest(selectedItem, profile, decision, rejectionReason),
        error: err => { this.error = errorMessage(err); this.busy = false; }
      });
    } else {
      this.api.getAdminTeacherProfile(selectedItem.summary.profileId).subscribe({
        next: profile => this.submitDraftOrReviewLatest(selectedItem, profile, decision, rejectionReason),
        error: err => { this.error = errorMessage(err); this.busy = false; }
      });
    }
  }

  private submitDraftOrReviewLatest(
    item: AdminListItem,
    profile: StudentProfile | TeacherProfile,
    decision: 'APPROVE' | 'REJECT',
    rejectionReason?: string
  ): void {
    item.profile = profile;
    item.displayName = profile.personalDetails.fullName;
    if (this.selectedItem?.summary.profileId === profile.profileId) this.selectedProfile = profile;

    if (profile.profileStatus === 'DRAFT') {
      if (item.type === 'students') {
        this.api.submitAdminStudentProfile(profile.profileId, profile.version).subscribe({
          next: submitted => this.reviewSubmittedProfile(item, submitted, decision, rejectionReason),
          error: err => { this.error = errorMessage(err); this.busy = false; }
        });
      } else {
        this.api.submitAdminTeacherProfile(profile.profileId, profile.version).subscribe({
          next: submitted => this.reviewSubmittedProfile(item, submitted, decision, rejectionReason),
          error: err => { this.error = errorMessage(err); this.busy = false; }
        });
      }
      return;
    }

    if (profile.profileStatus === 'PENDING' || profile.profileStatus === 'UNDER_REVIEW') {
      this.sendAdminReview(item, profile, decision, rejectionReason);
      return;
    }

    this.busy = false;
    this.error = `This profile cannot be reviewed while its status is ${profile.profileStatus}.`;
  }

  private reviewSubmittedProfile(
    item: AdminListItem,
    profile: StudentProfile | TeacherProfile,
    decision: 'APPROVE' | 'REJECT',
    rejectionReason?: string
  ): void {
    item.profile = profile;
    item.displayName = profile.personalDetails.fullName;
    if (this.selectedItem?.summary.profileId === profile.profileId) this.selectedProfile = profile;

    if (profile.profileStatus !== 'PENDING' && profile.profileStatus !== 'UNDER_REVIEW') {
      this.busy = false;
      this.error = `The profile was submitted, but its new status is ${profile.profileStatus}; it was not reviewed.`;
      return;
    }

    this.sendAdminReview(item, profile, decision, rejectionReason);
  }

  private sendAdminReview(
    item: AdminListItem,
    profile: StudentProfile | TeacherProfile,
    decision: 'APPROVE' | 'REJECT',
    rejectionReason?: string
  ): void {
    this.api.reviewAdminProfile(item.type, profile.profileId, profile.version, decision, rejectionReason).subscribe({
      next: reviewedProfile => {
        item.profile = reviewedProfile;
        item.displayName = reviewedProfile.personalDetails.fullName;
        if (this.selectedItem?.summary.profileId === reviewedProfile.profileId) {
          this.selectedProfile = reviewedProfile;
        }
        this.completeProfileActionAndClose();
      },
      error: err => {
        this.busy = false;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.refreshAdminProfileAfterConflict(item);
          return;
        }
        this.error = errorMessage(err);
      }
    });
  }

  private refreshAdminProfileAfterConflict(item: AdminListItem): void {
    this.adminReviewNeedsRefresh = true;
    this.busy = true;
    item.profile = undefined;

    const handleRefreshedProfile = (profile: StudentProfile | TeacherProfile): void => {
      item.profile = profile;
      item.displayName = profile.personalDetails.fullName;
      item.summary.profileStatus = profile.profileStatus;
      item.summary.version = profile.version;
      const currentItem = this.adminItems.find(candidate => candidate.summary.profileId === profile.profileId);
      if (currentItem) {
        currentItem.profile = profile;
        currentItem.displayName = profile.personalDetails.fullName;
        currentItem.summary.profileStatus = profile.profileStatus;
        currentItem.summary.version = profile.version;
      }
      if (this.selectedItem?.summary.profileId === profile.profileId) this.selectedProfile = profile;
      this.busy = false;
      this.adminReviewNeedsRefresh = false;
      this.error = 'This profile changed before the review was saved. Latest details are loaded; review it again.';
    };
    const handleRefreshError = (error: unknown): void => {
      this.busy = false;
      if (this.selectedItem?.summary.profileId === item.summary.profileId) this.selectedProfile = null;
      this.error = errorMessage(error);
    };

    if (item.type === 'students') {
      this.api.getAdminStudentProfile(item.summary.profileId).subscribe({
        next: handleRefreshedProfile,
        error: handleRefreshError
      });
    } else {
      this.api.getAdminTeacherProfile(item.summary.profileId).subscribe({
        next: handleRefreshedProfile,
        error: handleRefreshError
      });
    }
  }

  private completeProfileActionAndClose(): void {
    this.busy = false;
    this.activeAdminAction = null;
    this.closeAdminDetail();
    this.adminSection = 'pending';
    this.adminStatus = 'PENDING';
    this.loading = true;
    this.error = '';

    let studentProfiles: ProfileSummary[] = [];
    let teacherProfiles: ProfileSummary[] = [];
    let finished = 0;
    const done = (): void => {
      finished += 1;
      if (finished !== 2) return;
      this.setAdminItems([
        ...studentProfiles.map(summary => ({ type: 'students' as const, summary, displayName: summary.fullName })),
        ...teacherProfiles.map(summary => ({ type: 'teachers' as const, summary, displayName: summary.fullName }))
      ]);
      this.loading = false;
    };

    this.api.getStudentProfiles('PENDING').subscribe({
      next: profiles => { studentProfiles = profiles; done(); },
      error: err => { this.error = errorMessage(err); done(); }
    });
    this.api.getTeacherProfiles('PENDING').subscribe({
      next: profiles => { teacherProfiles = profiles; done(); },
      error: err => { this.error = errorMessage(err); done(); }
    });
  }

  submitStudentForReview(): void {
    if (!this.selectedItem || this.selectedItem.type !== 'students' || !this.selectedStudent) return;
    const item = this.selectedItem;
    const profile = this.selectedStudent;
    if (profile.profileStatus !== 'DRAFT') return;

    this.busy = true;
    this.activeAdminAction = 'submit';
    this.error = '';
    this.api.submitAdminStudentProfile(profile.profileId, profile.version).subscribe({
      next: submittedProfile => {
        item.profile = submittedProfile;
        item.displayName = submittedProfile.personalDetails.fullName;
        if (this.selectedItem?.summary.profileId === submittedProfile.profileId) {
          this.selectedProfile = submittedProfile;
        }
        this.completeProfileActionAndClose();
      },
      error: err => {
        this.error = errorMessage(err);
        this.busy = false;
      }
    });
  }

  submitTeacherForReview(): void {
    if (!this.selectedItem || this.selectedItem.type !== 'teachers' || !this.selectedTeacher) return;
    const item = this.selectedItem;
    const profile = this.selectedTeacher;
    if (profile.profileStatus !== 'DRAFT') return;

    this.busy = true;
    this.activeAdminAction = 'submit';
    this.error = '';
    this.api.submitAdminTeacherProfile(profile.profileId, profile.version).subscribe({
      next: submittedProfile => {
        item.profile = submittedProfile;
        item.displayName = submittedProfile.personalDetails.fullName;
        if (this.selectedItem?.summary.profileId === submittedProfile.profileId) {
          this.selectedProfile = submittedProfile;
        }
        this.completeProfileActionAndClose();
      },
      error: err => {
        this.error = errorMessage(err);
        this.busy = false;
      }
    });
  }

  startEditing(): void {
    if (!this.selectedProfile) return;
    this.editMode = true;
  }

  isPhoneNumberInvalid(value: string): boolean {
    return Boolean(value) && !isValidPhoneNumber(value);
  }

  saveAdminProfile(): void {
    if (!this.selectedItem || !this.selectedProfile) return;
    if (!isValidPhoneNumber(this.editor.phoneNumber)) {
      this.error = 'Enter exactly 10 digits after +91 for the phone number.';
      return;
    }
    const selectedItem = this.selectedItem;
    const selectedProfile = this.selectedProfile;
    this.busy = true;
    this.activeAdminAction = 'save';
    this.error = '';
    if (selectedItem.type === 'students' && 'learningNeeds' in selectedProfile) {
      const profile = selectedProfile;
      const payload: StudentProfilePayload = {
        personalDetails: { ...profile.personalDetails, fullName: this.editor.fullName, email: this.editor.email, phoneNumber: withIndiaCountryCode(this.editor.phoneNumber), address: this.editor.address },
        educationDetails: profile.educationDetails,
        learningNeeds: profile.learningNeeds,
        availability: profile.availability
      };
      this.api.updateAdminStudentProfile(profile.profileId, profile.version, payload).subscribe({
        next: saved => {
          selectedItem.profile = saved;
          if (this.selectedItem?.summary.profileId === saved.profileId) {
            this.selectedProfile = saved;
            this.editMode = false;
          }
          this.completeProfileActionAndClose();
        },
        error: err => { this.error = errorMessage(err); this.busy = false; }
      });
      return;
    }
    if (selectedItem.type === 'teachers' && 'teachingExpertise' in selectedProfile) {
      const profile = selectedProfile;
      const payload: TeacherProfilePayload = {
        personalDetails: { ...profile.personalDetails, fullName: this.editor.fullName, email: this.editor.email, phoneNumber: withIndiaCountryCode(this.editor.phoneNumber), address: this.editor.address },
        educationDetails: {
          ...profile.educationDetails,
          highestQualification: this.editor.qualification,
          specialization: this.editor.specialization
        },
        teachingExpertise: profile.teachingExpertise,
        availability: profile.availability
      };
      this.api.updateAdminTeacherProfile(profile.profileId, profile.version, payload).subscribe({
        next: saved => {
          selectedItem.profile = saved;
          if (this.selectedItem?.summary.profileId === saved.profileId) {
            this.selectedProfile = saved;
            this.editMode = false;
          }
          this.completeProfileActionAndClose();
        },
        error: err => { this.error = errorMessage(err); this.busy = false; }
      });
    }
  }

  deleteSelected(): void {
    if (!this.selectedItem || !this.selectedProfile || this.busy) return;
    this.busy = true;
    this.activeAdminAction = 'delete';
    this.api.deleteAdminProfile(this.selectedItem.type, this.selectedProfile.profileId, this.selectedProfile.version).subscribe({
      next: () => {
        this.showDeleteConfirm = false;
        this.completeProfileActionAndClose();
      },
      error: err => { this.error = errorMessage(err); this.busy = false; this.showDeleteConfirm = false; }
    });
  }

  loadAnnouncements(): void {
    this.announcementsLoading = true;
    this.api.getAnnouncements().subscribe({
      next: announcements => {
        if (this.isAdmin) this.announcementsAdmin = announcements;
        else this.announcements = announcements;
        this.announcementsLoading = false;
      },
      error: err => {
        this.error = errorMessage(err);
        this.announcementsLoading = false;
      }
    });
  }

  saveAnnouncement(): void {
    const description = this.announcementDraft.trim();
    if (!description) return;
    this.busy = true;
    const request = this.editingAnnouncementId
      ? this.api.updateAnnouncement(this.editingAnnouncementId, description)
      : this.api.createAnnouncement(description);
    request.subscribe({
      next: () => { this.busy = false; this.resetAnnouncementForm(); this.loadAnnouncements(); },
      error: err => { this.error = errorMessage(err); this.busy = false; }
    });
  }

  editAnnouncement(announcement: Announcement): void {
    this.editingAnnouncementId = announcement.announcementId;
    this.announcementDraft = announcement.description;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  removeAnnouncement(announcement: Announcement): void {
    this.announcementToDelete = announcement;
  }

  cancelRemoveAnnouncement(): void {
    this.announcementToDelete = null;
  }

  confirmRemoveAnnouncement(): void {
    const announcement = this.announcementToDelete;
    if (!announcement || this.deletingAnnouncement) return;
    this.deletingAnnouncement = true;
    this.api.deleteAnnouncement(announcement.announcementId).pipe(finalize(() => this.deletingAnnouncement = false)).subscribe({
      next: () => { this.announcementToDelete = null; this.loadAnnouncements(); },
      error: err => { this.announcementToDelete = null; this.error = errorMessage(err); }
    });
  }

  resetAnnouncementForm(): void {
    this.editingAnnouncementId = null;
    this.announcementDraft = '';
  }

  loadCatalog(): void {
    this.catalogRequests++;
    this.api.getCategories().pipe(finalize(() => this.catalogRequests--)).subscribe({
      next: categories => {
        this.categories = categories;
        if (this.selectedCategory) this.selectCategory(this.categories.find(item => item.id === this.selectedCategory?.id) ?? this.selectedCategory);
      },
      error: err => this.error = errorMessage(err)
    });
  }

  selectCategory(category: Category): void {
    this.selectedCategory = category;
    this.categoryLoadingId = category.id;
    this.api.getSubcategories(category.id).pipe(finalize(() => {
      if (this.categoryLoadingId === category.id) this.categoryLoadingId = null;
    })).subscribe({
      next: subcategories => this.subcategories = subcategories,
      error: err => this.error = errorMessage(err)
    });
  }

  editCategory(category: Category): void {
    this.editingCategoryId = category.id;
    this.categoryDraft = { code: category.code, name: '', description: '' };
  }

  saveCategory(): void {
    const code = this.categoryDraft.code.trim();
    const request = { code, name: code, description: '' };
    this.busy = true;
    this.activeAdminAction = 'category';
    const operation = this.editingCategoryId
      ? this.api.updateCategory(this.editingCategoryId, request)
      : this.api.createCategory(request);
    operation.subscribe({
      next: category => {
        this.busy = false;
        this.editingCategoryId = null;
        this.categoryDraft = { code: '', name: '', description: '' };
        this.selectedCategory = category;
        this.loadCatalog();
      },
      error: err => { this.error = errorMessage(err); this.busy = false; }
    });
  }

  toggleCategory(category: Category): void {
    if (this.categoryToggleId) return;
    this.categoryToggleId = category.id;
    this.api.setCategoryStatus(category.id, !category.active).pipe(finalize(() => this.categoryToggleId = null)).subscribe({
      next: () => this.loadCatalog(),
      error: err => this.error = errorMessage(err)
    });
  }

  editSubcategory(subcategory: Subcategory): void {
    this.editingSubcategoryId = subcategory.id;
    this.subcategoryDraft = { code: subcategory.code, name: '', description: '' };
  }

  saveSubcategory(): void {
    if (!this.selectedCategory) return;
    const code = this.subcategoryDraft.code.trim();
    const request = {
      code,
      name: code,
      description: '',
      categoryId: this.selectedCategory.id
    };
    this.busy = true;
    this.activeAdminAction = 'subcategory';
    const operation = this.editingSubcategoryId
      ? this.api.updateSubcategory(this.editingSubcategoryId, request)
      : this.api.createSubcategory(request);
    operation.subscribe({
      next: () => {
        this.busy = false;
        this.editingSubcategoryId = null;
        this.subcategoryDraft = { code: '', name: '', description: '' };
        if (this.selectedCategory) this.selectCategory(this.selectedCategory);
      },
      error: err => { this.error = errorMessage(err); this.busy = false; }
    });
  }

  toggleSubcategory(subcategory: Subcategory): void {
    if (this.subcategoryToggleId) return;
    this.subcategoryToggleId = subcategory.id;
    this.api.setSubcategoryStatus(subcategory.id, !subcategory.active).pipe(finalize(() => this.subcategoryToggleId = null)).subscribe({
      next: () => { if (this.selectedCategory) this.selectCategory(this.selectedCategory); },
      error: err => this.error = errorMessage(err)
    });
  }

  refreshSession(): void {
    if (this.sessionRefreshing) return;
    this.sessionRefreshing = true;
    defer(() => this.auth.refresh()).pipe(finalize(() => this.sessionRefreshing = false)).subscribe({
      next: () => this.showAccount = false,
      error: err => {
        this.error = errorMessage(err);
        if (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403)) this.logout();
      }
    });
  }

  private loadMyProfile(): void {
    if (this.isStudent) {
      this.api.getStudentProfile().subscribe({
        next: profile => this.profile = profile,
        error: err => this.handleOwnProfileError(err)
      });
    } else {
      this.api.getTeacherProfile().subscribe({
        next: profile => this.profile = profile,
        error: err => this.handleOwnProfileError(err)
      });
    }
  }

  private handleOwnProfileError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse && error.status === 404)) this.error = errorMessage(error);
  }

  private presentAdminProfile(profile: StudentProfile | TeacherProfile): void {
    this.selectedProfile = profile;
    if (this.selectedItem) this.selectedItem.displayName = profile.personalDetails.fullName;
    this.editor = {
      fullName: profile.personalDetails.fullName,
      email: profile.personalDetails.email,
      phoneNumber: toNationalPhoneNumber(profile.personalDetails.phoneNumber),
      address: profile.personalDetails.address,
      qualification: 'teachingExpertise' in profile ? profile.educationDetails.highestQualification : '',
      specialization: 'teachingExpertise' in profile ? profile.educationDetails.specialization : ''
    };
    this.rejectionReason = '';
  }
}

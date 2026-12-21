import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { PasswordVisibilityComponent } from '../shared/password-visibility.component';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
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

type AdminSection = 'pending' | 'teachers' | 'students' | 'announcements' | 'catalog';
type ProfileType = 'students' | 'teachers';

interface AdminListItem {
  type: ProfileType;
  summary: ProfileSummary;
}

@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PasswordVisibilityComponent, ThemeToggleComponent],
  template: `
    @if (isAdmin) {
      <div class="workspace-shell">
        <aside class="admin-sidebar">
          <a routerLink="/" class="brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt=""> Tuitionly</a>
          <span class="workspace-tag">ADMIN WORKSPACE</span>
          <nav class="side-nav">
            <button [class.active]="adminSection === 'pending'" (click)="openAdminSection('pending')"><span>◷</span> Pending review @if (pendingCount > 0) { <b class="nav-count">{{ pendingCount }}</b> }</button>
            <button [class.active]="adminSection === 'teachers'" (click)="openAdminSection('teachers')"><span>♙</span> Teachers</button>
            <button [class.active]="adminSection === 'students'" (click)="openAdminSection('students')"><span>♧</span> Students</button>
            <button [class.active]="adminSection === 'announcements'" (click)="openAdminSection('announcements')"><span>▤</span> Announcements</button>
            <button [class.active]="adminSection === 'catalog'" (click)="openAdminSection('catalog')"><span>▦</span> Learning catalog</button>
          </nav>
          <div class="sidebar-user"><span class="user-avatar">AD</span><div><strong>{{ userName }}</strong><small>Administrator</small></div><button class="logout-button" (click)="requestLogout()">Logout</button></div>
        </aside>
        <div class="workspace-main">
          <header class="workspace-topbar"><span>Workspace / {{ adminTitle }}</span><div><app-theme-toggle></app-theme-toggle><button class="text-link workspace-action" (click)="openAdminSection('announcements')">Announcements</button><span class="account-menu"><button type="button" class="user-avatar small-avatar account-avatar" (click)="toggleProfileCard()" [attr.aria-expanded]="showProfileCard" aria-controls="account-profile-card" aria-label="Open profile details">{{ initials(userName) }}</button>
            @if (showProfileCard) {
              <div id="account-profile-card" class="account-popover" role="dialog" aria-label="Profile details">
                <div class="account-popover-heading">
                  <div class="account-popover-identity">
                    <span class="account-popover-avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.25"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg></span>
                    <div><strong>Profile</strong><small>Account details</small></div>
                  </div>
                  <button type="button" class="icon-button" (click)="showProfileCard = false" aria-label="Close profile details">×</button>
                </div>
                @if (accountProfileLoading) { <p class="account-profile-loading">Loading profile…</p> }
                @else if (accountError) { <div class="alert alert-error account-profile-error" role="alert">{{ accountError }}</div> }
                @else if (accountProfile) {
                  <div class="account-popover-details">
                    <div><small>Name</small><strong>{{ accountProfile.fullName }}</strong></div>
                    <div><small>Email</small><strong>{{ accountProfile.email }}</strong></div>
                    @if (accountPhoneNumber !== 'Not provided') { <div><small>Phone number</small><strong>{{ accountPhoneNumber }}</strong></div> }
                    <div><small>Role</small><span class="account-role-badge">{{ accountProfile.role }}</span></div>
                  </div>
                }
                <div class="account-popover-footer">
                  <button type="button" class="account-popover-settings" (click)="openAccountSettings()">Account settings</button>
                  <button type="button" class="account-popover-logout" (click)="requestLogout()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"></path></svg>Logout</button>
                </div>
              </div>
            }
          </span></div></header>
          <main class="workspace-content">
            @if (showAccount) {
              <section id="account-settings-panel" class="panel-card account-panel">
                <div class="panel-title-row"><div><h2>Account settings</h2><p>Manage your account details and password.</p></div><button class="icon-button" (click)="showAccount = false" aria-label="Close account settings">×</button></div>
                <div class="account-profile-grid">
                  <div><small>Name</small><strong>{{ accountProfile?.fullName ?? userName }}</strong></div>
                  <div><small>Email</small><strong>{{ accountProfile?.email ?? userEmail }}</strong></div>
                  <div><small>Phone number</small><strong>{{ accountPhoneNumber }}</strong></div>
                  <div><small>Role</small><strong>{{ accountProfile?.role ?? role }}</strong></div>
                </div>
                <div class="form-grid compact-grid">
                  <label>Current password<span class="password-field"><input [(ngModel)]="currentPassword" [type]="currentPasswordVisible ? 'text' : 'password'" autocomplete="current-password"><app-password-visibility [visible]="currentPasswordVisible" (visibilityChange)="currentPasswordVisible = $event"></app-password-visibility></span></label>
                  <label>New password<span class="password-field"><input [(ngModel)]="newPassword" [type]="newPasswordVisible ? 'text' : 'password'" minlength="8" autocomplete="new-password"><app-password-visibility [visible]="newPasswordVisible" (visibilityChange)="newPasswordVisible = $event"></app-password-visibility></span></label>
                  <label>Confirm new password<span class="password-field"><input [(ngModel)]="confirmPassword" [type]="confirmPasswordVisible ? 'text' : 'password'" minlength="8" autocomplete="new-password"><app-password-visibility [visible]="confirmPasswordVisible" (visibilityChange)="confirmPasswordVisible = $event"></app-password-visibility></span></label>
                </div>
                @if (accountError) { <div class="alert alert-error" role="alert">{{ accountError }}</div> }
                @if (accountMessage) { <div class="alert alert-success">{{ accountMessage }}</div> }
                <div class="editor-actions"><button class="button button-outline" (click)="refreshSession()">Refresh session</button><button class="button button-primary" (click)="changePassword()" [disabled]="busy">Change password</button></div>
                <div class="account-panel-footer"><button class="button button-danger-light" (click)="requestLogout()">Logout</button></div>
              </section>
            }
            @if (adminSection === 'pending' || adminSection === 'teachers' || adminSection === 'students') {
              <div class="page-heading"><div><h1>{{ adminTitle }}</h1><p>{{ adminDescription }}</p></div><span class="status-chip" [class.status-pending]="adminStatus === 'PENDING'">{{ adminStatus }}</span></div>
              <div class="toolbar">
                <label class="search-box"><span>⌕</span><input [(ngModel)]="searchTerm" placeholder="Search by profile or user ID"></label>
                <select [(ngModel)]="adminStatus" (ngModelChange)="loadAdminProfiles()">
                  <option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="DRAFT">Draft</option>
                </select>
                <button class="button button-outline" (click)="loadAdminProfiles()">↻ Refresh</button>
              </div>
              @if (error) { <div class="alert alert-error">{{ error }}</div> }
              @if (loading) { <div class="loading-card">Loading profiles…</div> }
              @else {
                <div class="admin-review-layout">
                  <section class="profile-list-card">
                    <div class="list-card-heading"><strong>{{ filteredAdminItems.length }} profiles</strong><span>Updated recently</span></div>
                    @for (item of filteredAdminItems; track item.summary.profileId) {
                      <button class="profile-list-row" [class.selected]="selectedItem?.summary?.profileId === item.summary.profileId" (click)="selectAdminProfile(item)">
                        <span class="user-avatar">{{ item.type === 'students' ? 'ST' : 'TE' }}</span>
                        <span class="row-main"><strong>{{ item.summary.profileId.slice(0, 8) }}…</strong><small>{{ item.type === 'students' ? 'Student' : 'Teacher' }} · {{ item.summary.userId.slice(0, 8) }}…</small></span>
                        <span class="status-chip" [ngClass]="'status-' + item.summary.profileStatus.toLowerCase()">{{ item.summary.profileStatus }}</span><span>›</span>
                      </button>
                    } @empty {
                      <div class="empty-state"><span class="feature-icon">✓</span><h3>No matching profiles</h3><p>Try another status or check back later.</p></div>
                    }
                    <div class="list-card-footer">Showing {{ filteredAdminItems.length }} result(s)</div>
                  </section>
                  <section class="profile-detail-card">
                    @if (selectedItem && selectedProfile) {
                      @if (!editMode) {
                        <div class="detail-profile-head">
                          <span class="user-avatar large-avatar">{{ initials(selectedProfile.personalDetails.fullName) }}</span>
                          <div><h2>{{ selectedProfile.personalDetails.fullName }}</h2><p>{{ selectedItem.type === 'students' ? 'Student' : 'Teacher' }} profile · {{ selectedProfile.profileId }}</p></div>
                          <span class="status-chip" [ngClass]="'status-' + selectedProfile.profileStatus.toLowerCase()">{{ selectedProfile.profileStatus }}</span>
                        </div>
                        <div class="detail-section">
                          <h3>Profile information</h3>
                          <div class="detail-grid">
                            <div><small>Email</small><strong>{{ selectedProfile.personalDetails.email }}</strong></div>
                            <div><small>Phone</small><strong>{{ selectedProfile.personalDetails.phoneNumber }}</strong></div>
                            <div><small>Locality / address</small><strong>{{ selectedProfile.personalDetails.address }}</strong></div>
                            @if (selectedStudent; as student) {
                              <div><small>Education</small><strong>{{ student.educationDetails.educationLevel }} · {{ student.educationDetails.classGrade }}</strong></div>
                              <div><small>Learning needs</small><strong>{{ student.learningNeeds.description }}</strong></div>
                              <div><small>Availability</small><strong>{{ student.availability.preferredDays.join(', ') }} · {{ student.availability.startTime }}–{{ student.availability.endTime }}</strong></div>
                            } @else {
                              @if (selectedTeacher; as teacher) {
                              <div><small>Qualification</small><strong>{{ teacher.educationDetails.highestQualification }}</strong></div>
                              <div><small>Specialization</small><strong>{{ teacher.educationDetails.specialization }}</strong></div>
                              <div><small>Experience</small><strong>{{ teacherExperience(teacher) }}</strong></div>
                              <div><small>Teaching mode</small><strong>{{ teacher.teachingExpertise.teachingMode }}</strong></div>
                              }
                            }
                          </div>
                        </div>
                        @if (selectedProfile.rejectionReason) { <div class="notice notice-danger"><strong>Review note</strong><p>{{ selectedProfile.rejectionReason }}</p></div> }
                        @if (selectedProfile.profileStatus === 'PENDING') {
                          <label class="admin-label">Rejection reason (required to reject)<textarea [(ngModel)]="rejectionReason" maxlength="1000" rows="2" placeholder="Describe what needs to be corrected"></textarea></label>
                        }
                        <div class="detail-actions">
                          <button class="button button-outline" (click)="startEditing()">Edit profile</button>
                          @if (selectedProfile.profileStatus === 'PENDING') {
                            <button class="button button-primary" (click)="reviewSelected('APPROVE')">Approve</button>
                            <button class="button button-danger" (click)="reviewSelected('REJECT')" [disabled]="!rejectionReason.trim()">Reject</button>
                          }
                          <button class="button button-danger-light" (click)="showDeleteConfirm = true">Delete profile</button>
                        </div>
                        @if (showDeleteConfirm) {
                          <div class="confirm-overlay">
                            <div class="confirm-dialog"><span class="confirm-icon">!</span><h2>Delete this profile?</h2><p>This permanently deletes the selected profile and its revision history. The user account remains.</p>
                              <div class="dialog-actions"><button class="button button-outline" (click)="showDeleteConfirm = false">Cancel</button><button class="button button-danger" (click)="deleteSelected()">Delete permanently</button></div>
                            </div>
                          </div>
                        }
                      } @else {
                        <div class="editor-heading"><div><h2>Edit profile</h2><p>Save a new draft revision for admin review.</p></div><button class="icon-button" (click)="editMode = false" aria-label="Close">×</button></div>
                        <div class="form-grid compact-grid">
                          <label>Full name<input [(ngModel)]="editor.fullName" maxlength="120"></label>
                          <label>Email<input [(ngModel)]="editor.email" type="email" maxlength="254"></label>
                          <label>Phone number<input [(ngModel)]="editor.phoneNumber" maxlength="20"></label>
                          <label>Address<input [(ngModel)]="editor.address" maxlength="500"></label>
                          @if (selectedItem.type === 'teachers') {
                            <label>Qualification<input [(ngModel)]="editor.qualification" maxlength="120"></label>
                            <label>Specialization<input [(ngModel)]="editor.specialization" maxlength="160"></label>
                          }
                        </div>
                        <div class="editor-actions"><button class="button button-outline" (click)="editMode = false">Cancel</button><button class="button button-primary" (click)="saveAdminProfile()" [disabled]="busy">{{ busy ? 'Saving…' : 'Save changes' }}</button></div>
                      }
                    } @else {
                      <div class="empty-state detail-empty"><span class="feature-icon">⌕</span><h3>Select a profile</h3><p>Choose an entry to review profile information and take action.</p></div>
                    }
                  </section>
                </div>
              }
            }
            @if (adminSection === 'announcements') {
              <div class="page-heading"><div><h1>Announcements</h1><p>Share updates with students and teachers.</p></div></div>
              <div class="two-column-panel">
                <section class="panel-card">
                  <h2>{{ editingAnnouncementId ? 'Edit announcement' : 'Create announcement' }}</h2>
                  <label class="admin-label">Announcement text<textarea [(ngModel)]="announcementDraft" rows="6" maxlength="5000" placeholder="Write an update for all dashboards…"></textarea></label>
                  @if (error) { <div class="alert alert-error">{{ error }}</div> }
                  <div class="editor-actions"><button class="button button-outline" (click)="resetAnnouncementForm()">Clear</button><button class="button button-primary" [disabled]="busy || !announcementDraft.trim()" (click)="saveAnnouncement()">{{ busy ? 'Saving…' : (editingAnnouncementId ? 'Save changes' : 'Publish announcement') }}</button></div>
                </section>
                <section class="panel-card"><div class="list-card-heading"><h2>Recent posts</h2><button class="text-link" (click)="loadAnnouncements()">Refresh</button></div>
                  @for (announcement of announcementsAdmin; track announcement.announcementId) {
                    <article class="announcement-admin-row"><p>{{ announcement.description }}</p><small>{{ announcement.createdAt | date:'medium' }}</small><div><button class="text-link" (click)="editAnnouncement(announcement)">Edit</button><button class="text-link danger-link" (click)="removeAnnouncement(announcement)">Delete</button></div></article>
                  } @empty { <div class="empty-state"><p>No announcements have been published.</p></div> }
                </section>
              </div>
            }
            @if (adminSection === 'catalog') {
              <div class="page-heading"><div><h1>Learning catalog</h1><p>Manage categories and subjects used by student and teacher profiles.</p></div></div>
              <div class="two-column-panel catalog-panel">
                <section class="panel-card">
                  <div class="list-card-heading"><h2>Categories</h2><button class="text-link" (click)="loadCatalog()">Refresh</button></div>
                  @for (category of categories; track category.id) {
                    <div class="catalog-row" [class.selected]="selectedCategory?.id === category.id">
                      <button class="catalog-name" (click)="selectCategory(category)"><strong>{{ category.name }}</strong><small>{{ category.code }} · {{ category.active ? 'Active' : 'Inactive' }}</small></button>
                      <button class="text-link" (click)="editCategory(category)">Edit</button>
                      <button class="text-link" (click)="toggleCategory(category)">{{ category.active ? 'Deactivate' : 'Activate' }}</button>
                    </div>
                  }
                  <h3>{{ editingCategoryId ? 'Edit category' : 'Add category' }}</h3>
                  <div class="form-grid compact-grid">
                    <label>Code<input [(ngModel)]="categoryDraft.code" maxlength="50"></label><label>Name<input [(ngModel)]="categoryDraft.name" maxlength="120"></label>
                    <label class="span-two">Description<input [(ngModel)]="categoryDraft.description" maxlength="1000"></label>
                  </div>
                  <button class="button button-primary top-gap" (click)="saveCategory()" [disabled]="busy || !categoryDraft.code.trim() || !categoryDraft.name.trim()">{{ editingCategoryId ? 'Save category' : 'Add category' }}</button>
                </section>
                <section class="panel-card">
                  <div class="list-card-heading"><h2>{{ selectedCategory ? selectedCategory.name + ' subjects' : 'Subjects' }}</h2></div>
                  @if (!selectedCategory) { <div class="empty-state"><p>Select a category to manage its subjects.</p></div> }
                  @else {
                    @for (subcategory of subcategories; track subcategory.id) {
                      <div class="catalog-row">
                        <button class="catalog-name" (click)="editSubcategory(subcategory)"><strong>{{ subcategory.name }}</strong><small>{{ subcategory.code }} · {{ subcategory.active ? 'Active' : 'Inactive' }}</small></button>
                        <button class="text-link" (click)="editSubcategory(subcategory)">Edit</button>
                        <button class="text-link" (click)="toggleSubcategory(subcategory)">{{ subcategory.active ? 'Deactivate' : 'Activate' }}</button>
                      </div>
                    }
                    <h3>{{ editingSubcategoryId ? 'Edit subject' : 'Add subject' }}</h3>
                    <div class="form-grid compact-grid">
                      <label>Code<input [(ngModel)]="subcategoryDraft.code" maxlength="50"></label><label>Name<input [(ngModel)]="subcategoryDraft.name" maxlength="120"></label>
                      <label class="span-two">Description<input [(ngModel)]="subcategoryDraft.description" maxlength="1000"></label>
                    </div>
                    <button class="button button-primary top-gap" (click)="saveSubcategory()" [disabled]="busy || !subcategoryDraft.code.trim() || !subcategoryDraft.name.trim()">{{ editingSubcategoryId ? 'Save subject' : 'Add subject' }}</button>
                  }
                </section>
              </div>
              @if (error) { <div class="alert alert-error">{{ error }}</div> }
            }
          </main>
        </div>
      </div>
    } @else {
      <div class="workspace-shell">
        <aside class="user-sidebar">
          <a routerLink="/" class="brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt=""> Tuitionly</a>
          <span class="workspace-tag">{{ isStudent ? 'STUDENT SPACE' : 'TEACHER SPACE' }}</span>
          <nav class="side-nav">
            <a routerLink="/workspace" class="active"><span>⌂</span> Dashboard</a>
            @if (isStudent) { <a routerLink="/teachers"><span>♙</span> Find teachers</a> }
            @if (!isStudent) { <a routerLink="/teachers"><span>♧</span> Teacher directory</a> }
            <a routerLink="/profile"><span>▤</span> My profile</a>
          </nav>
          <div class="sidebar-user"><span class="user-avatar">{{ initials(userName) }}</span><div><strong>{{ userName }}</strong><small>{{ isStudent ? 'Student' : 'Teacher' }}</small></div><button class="logout-button" (click)="requestLogout()">Logout</button></div>
        </aside>
        <div class="workspace-main">
          <header class="workspace-topbar"><span>Workspace / Dashboard</span><div><app-theme-toggle></app-theme-toggle><span class="account-menu"><button type="button" class="user-avatar small-avatar account-avatar" (click)="toggleProfileCard()" [attr.aria-expanded]="showProfileCard" aria-controls="account-profile-card" aria-label="Open profile details">{{ initials(userName) }}</button>
            @if (showProfileCard) {
              <div id="account-profile-card" class="account-popover" role="dialog" aria-label="Profile details">
                <div class="account-popover-heading">
                  <div class="account-popover-identity">
                    <span class="account-popover-avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.25"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg></span>
                    <div><strong>Profile</strong><small>Account details</small></div>
                  </div>
                  <button type="button" class="icon-button" (click)="showProfileCard = false" aria-label="Close profile details">×</button>
                </div>
                @if (accountProfileLoading) { <p class="account-profile-loading">Loading profile…</p> }
                @else if (accountError) { <div class="alert alert-error account-profile-error" role="alert">{{ accountError }}</div> }
                @else if (accountProfile) {
                  <div class="account-popover-details">
                    <div><small>Name</small><strong>{{ accountProfile.fullName }}</strong></div>
                    <div><small>Email</small><strong>{{ accountProfile.email }}</strong></div>
                    @if (accountPhoneNumber !== 'Not provided') { <div><small>Phone number</small><strong>{{ accountPhoneNumber }}</strong></div> }
                    <div><small>Role</small><span class="account-role-badge">{{ accountProfile.role }}</span></div>
                  </div>
                }
                <div class="account-popover-footer">
                  <button type="button" class="account-popover-settings" (click)="openAccountSettings()">Account settings</button>
                  <button type="button" class="account-popover-logout" (click)="requestLogout()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"></path></svg>Logout</button>
                </div>
              </div>
            }
          </span></div></header>
          <main class="workspace-content">
            <div class="page-heading"><div><span class="eyebrow">{{ isStudent ? 'YOUR LEARNING SPACE' : 'YOUR TEACHING SPACE' }}</span><h1>Welcome, {{ userName.split(' ')[0] }}</h1><p>{{ isStudent ? 'Your learning journey, all in one place.' : 'Manage your teaching profile and stay connected.' }}</p></div>
              @if (isStudent) { <a routerLink="/teachers" class="button button-primary">Explore teachers <span>→</span></a> }
              @else if (profile && profile.profileStatus !== 'DRAFT') { <a routerLink="/profile" class="button button-primary">Update profile <span>→</span></a> }
            </div>
            @if (querySubmitted) { <div class="alert alert-success">Your profile was submitted. You can follow its review status below.</div> }
            @if (error) { <div class="alert alert-error">{{ error }}</div> }
            <section class="user-dashboard-grid">
              <article class="panel-card status-card">
                <div class="panel-title-row"><div><span class="eyebrow">PROFILE STATUS</span><h2>{{ profile ? statusTitle(profile.profileStatus) : 'Complete your profile' }}</h2></div>
                  @if (profile) { <span class="status-chip" [ngClass]="'status-' + profile.profileStatus.toLowerCase()">{{ profile.profileStatus }}</span> }
                </div>
                @if (profile) {
                  @if (profile.profileStatus === 'PENDING') {
                    <p>Your profile is under review. Our team will notify you when the review is complete or if more information is needed.</p>
                    <div class="progress-track"><span class="complete">✓ Profile submitted</span><span class="current">◷ Admin review</span><span>○ Approval</span></div>
                  } @else if (profile.profileStatus === 'APPROVED') {
                    <p>Your profile has been approved. {{ isStudent ? 'Browse approved teachers to find a learning match.' : 'Students can now discover your public teacher profile.' }}</p>
                    @if (profile.rejectionReason) { <div class="notice">{{ profile.rejectionReason }}</div> }
                  } @else if (profile.profileStatus === 'REJECTED') {
                    <p>Your application needs an update before it can be approved.</p>
                    @if (profile.rejectionReason) { <div class="notice notice-danger"><strong>Review note</strong><p>{{ profile.rejectionReason }}</p></div> }
                  } @else {
                    <p>Your profile is saved as a draft. Continue where you left off and submit it for review.</p>
                  }
                  <a routerLink="/profile" class="button button-outline top-gap">{{ profile.profileStatus === 'PENDING' ? 'View / edit profile' : 'Continue profile' }}</a>
                } @else {
                  <p>Add your details and preferences. You can review everything before submitting for admin approval.</p>
                  <a routerLink="/profile" class="button button-primary top-gap">Create your profile <span>→</span></a>
                }
              </article>
              <article class="panel-card quick-card"><span class="feature-icon">{{ isStudent ? '⌕' : '✦' }}</span><span class="eyebrow">{{ isStudent ? 'DISCOVER' : 'GROW YOUR PROFILE' }}</span><h2>{{ isStudent ? 'Meet your next teacher' : 'Help students find you' }}</h2><p>{{ isStudent ? 'Compare approved tutors, explore their expertise, and read student reviews.' : 'Keep your subjects, teaching approach, and availability up to date.' }}</p><a [routerLink]="isStudent ? '/teachers' : '/profile'" class="text-link">{{ isStudent ? 'Browse teacher profiles →' : 'Review your profile →' }}</a></article>
            </section>
            @if (showAccount) {
              <section id="account-settings-panel" class="panel-card account-panel">
                <div class="panel-title-row"><div><h2>Account settings</h2><p>Manage your account details and password.</p></div><button class="icon-button" (click)="showAccount = false" aria-label="Close account settings">×</button></div>
                <div class="account-profile-grid">
                  <div><small>Name</small><strong>{{ accountProfile?.fullName ?? userName }}</strong></div>
                  <div><small>Email</small><strong>{{ accountProfile?.email ?? userEmail }}</strong></div>
                  <div><small>Phone number</small><strong>{{ accountPhoneNumber }}</strong></div>
                  <div><small>Role</small><strong>{{ accountProfile?.role ?? role }}</strong></div>
                </div>
                <div class="form-grid compact-grid">
                  <label>Current password<span class="password-field"><input [(ngModel)]="currentPassword" [type]="currentPasswordVisible ? 'text' : 'password'" autocomplete="current-password"><app-password-visibility [visible]="currentPasswordVisible" (visibilityChange)="currentPasswordVisible = $event"></app-password-visibility></span></label>
                  <label>New password<span class="password-field"><input [(ngModel)]="newPassword" [type]="newPasswordVisible ? 'text' : 'password'" minlength="8" autocomplete="new-password"><app-password-visibility [visible]="newPasswordVisible" (visibilityChange)="newPasswordVisible = $event"></app-password-visibility></span></label>
                  <label>Confirm new password<span class="password-field"><input [(ngModel)]="confirmPassword" [type]="confirmPasswordVisible ? 'text' : 'password'" minlength="8" autocomplete="new-password"><app-password-visibility [visible]="confirmPasswordVisible" (visibilityChange)="confirmPasswordVisible = $event"></app-password-visibility></span></label>
                </div>
                @if (accountError) { <div class="alert alert-error" role="alert">{{ accountError }}</div> }
                @if (accountMessage) { <div class="alert alert-success">{{ accountMessage }}</div> }
                <div class="editor-actions"><button class="button button-outline" (click)="refreshSession()">Refresh session</button><button class="button button-primary" (click)="changePassword()" [disabled]="busy">Change password</button></div>
                <div class="account-panel-footer"><button class="button button-danger-light" (click)="requestLogout()">Logout</button></div>
              </section>
            }
            <section class="panel-card announcements-panel">
              <div class="panel-title-row"><div><span class="eyebrow">STAY IN THE LOOP</span><h2>Announcements</h2></div><button class="text-link" (click)="loadAnnouncements()">Refresh</button></div>
              @for (announcement of announcements; track announcement.announcementId) {
                <article class="announcement-row"><span class="announcement-mark">✦</span><div><p>{{ announcement.description }}</p><small>{{ announcement.createdAt | date:'medium' }}</small></div></article>
              } @empty { <div class="empty-state compact-empty"><p>No announcements right now. Check back for updates.</p></div> }
            </section>
          </main>
        </div>
      </div>
    }
    @if (showLogoutConfirm) {
      <div class="logout-confirm-overlay">
        <section class="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-description">
          <span class="confirm-icon">!</span>
          <h2 id="logout-confirm-title">Do you really want to log out?</h2>
          <p id="logout-confirm-description">You will need to log in again to access your workspace.</p>
          <div class="dialog-actions">
            <button type="button" class="button button-outline" (click)="cancelLogout()">Cancel</button>
            <button type="button" class="button button-danger" (click)="confirmLogout()">Yes, log out</button>
          </div>
        </section>
      </div>
    }
  `
})
export class WorkspaceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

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
  accountMessage = '';
  loading = false;
  busy = false;
  error = '';
  showAccount = false;
  showProfileCard = false;
  showLogoutConfirm = false;
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  currentPasswordVisible = false;
  newPasswordVisible = false;
  confirmPasswordVisible = false;

  adminSection: AdminSection = 'pending';
  adminStatus = 'PENDING';
  adminItems: AdminListItem[] = [];
  selectedItem: AdminListItem | null = null;
  selectedProfile: StudentProfile | TeacherProfile | null = null;
  selectedCategory: Category | null = null;
  categories: Category[] = [];
  subcategories: Subcategory[] = [];
  searchTerm = '';
  rejectionReason = '';
  editMode = false;
  showDeleteConfirm = false;
  editor = { fullName: '', email: '', phoneNumber: '', address: '', qualification: '', specialization: '' };
  announcementsAdmin: Announcement[] = [];
  announcementDraft = '';
  editingAnnouncementId: string | null = null;
  categoryDraft = { code: '', name: '', description: '' };
  editingCategoryId: string | null = null;
  subcategoryDraft = { code: '', name: '', description: '' };
  editingSubcategoryId: string | null = null;

  get pendingCount(): number {
    return this.adminItems.filter(item => item.summary.profileStatus === 'PENDING').length;
  }

  get adminTitle(): string {
    const titles: Record<AdminSection, string> = {
      pending: 'Pending review',
      teachers: 'Teachers',
      students: 'Students',
      announcements: 'Announcements',
      catalog: 'Learning catalog'
    };
    return titles[this.adminSection];
  }

  get adminDescription(): string {
    if (this.adminSection === 'pending') return 'Review new student and teacher profile submissions.';
    return `Manage ${this.adminSection} profiles.`;
  }

  get filteredAdminItems(): AdminListItem[] {
    const query = this.searchTerm.trim().toLowerCase();
    if (!query) return this.adminItems;
    return this.adminItems.filter(item =>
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

  toggleProfileCard(): void {
    this.showProfileCard = !this.showProfileCard;
    if (this.showProfileCard) this.loadAccountProfile();
  }

  openAccountSettings(): void {
    this.showProfileCard = false;
    this.showAccount = !this.showAccount;
    this.accountMessage = '';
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

  openAdminSection(section: AdminSection): void {
    this.activateAdminSection(section);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { section },
      queryParamsHandling: 'merge'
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
    } else {
      this.loadCatalog();
    }
  }

  private parseAdminSection(value: string | null): AdminSection {
    return value === 'teachers' || value === 'students' || value === 'announcements' || value === 'catalog'
      ? value
      : 'pending';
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
          this.adminItems = [
            ...studentProfiles.map(summary => ({ type: 'students' as const, summary })),
            ...teacherProfiles.map(summary => ({ type: 'teachers' as const, summary }))
          ];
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
        this.adminItems = summaries.map(summary => ({
          type: this.adminSection === 'students' ? 'students' : 'teachers',
          summary
        }));
        this.loading = false;
      },
      error: err => { this.error = errorMessage(err); this.loading = false; }
    });
  }

  selectAdminProfile(item: AdminListItem): void {
    this.error = '';
    this.selectedItem = item;
    this.selectedProfile = null;
    this.editMode = false;
    if (item.type === 'students') {
      this.api.getAdminStudentProfile(item.summary.profileId).subscribe({
        next: profile => this.presentAdminProfile(profile),
        error: err => this.error = errorMessage(err)
      });
    } else {
      this.api.getAdminTeacherProfile(item.summary.profileId).subscribe({
        next: profile => this.presentAdminProfile(profile),
        error: err => this.error = errorMessage(err)
      });
    }
  }

  reviewSelected(decision: 'APPROVE' | 'REJECT'): void {
    if (!this.selectedItem || !this.selectedProfile) return;
    if (decision === 'REJECT' && !this.rejectionReason.trim()) {
      this.error = 'Add a reason before rejecting this profile.';
      return;
    }
    this.busy = true;
    this.api.reviewAdminProfile(
      this.selectedItem.type,
      this.selectedProfile.profileId,
      this.selectedProfile.version,
      decision,
      decision === 'REJECT' ? this.rejectionReason.trim() : undefined
    ).subscribe({
      next: profile => {
        this.selectedProfile = profile;
        this.busy = false;
        this.loadAdminProfiles();
      },
      error: err => { this.error = errorMessage(err); this.busy = false; }
    });
  }

  startEditing(): void {
    if (!this.selectedProfile) return;
    this.editMode = true;
  }

  saveAdminProfile(): void {
    if (!this.selectedItem || !this.selectedProfile) return;
    this.busy = true;
    this.error = '';
    if (this.selectedItem.type === 'students' && 'learningNeeds' in this.selectedProfile) {
      const profile = this.selectedProfile;
      const payload: StudentProfilePayload = {
        personalDetails: { ...profile.personalDetails, fullName: this.editor.fullName, email: this.editor.email, phoneNumber: this.editor.phoneNumber, address: this.editor.address },
        educationDetails: profile.educationDetails,
        learningNeeds: profile.learningNeeds,
        availability: profile.availability
      };
      this.api.updateAdminStudentProfile(profile.profileId, profile.version, payload).subscribe({
        next: saved => { this.selectedProfile = saved; this.editMode = false; this.busy = false; this.loadAdminProfiles(); },
        error: err => { this.error = errorMessage(err); this.busy = false; }
      });
      return;
    }
    if (this.selectedItem.type === 'teachers' && 'teachingExpertise' in this.selectedProfile) {
      const profile = this.selectedProfile;
      const payload: TeacherProfilePayload = {
        personalDetails: { ...profile.personalDetails, fullName: this.editor.fullName, email: this.editor.email, phoneNumber: this.editor.phoneNumber, address: this.editor.address },
        educationDetails: {
          ...profile.educationDetails,
          highestQualification: this.editor.qualification,
          specialization: this.editor.specialization
        },
        teachingExpertise: profile.teachingExpertise,
        availability: profile.availability
      };
      this.api.updateAdminTeacherProfile(profile.profileId, profile.version, payload).subscribe({
        next: saved => { this.selectedProfile = saved; this.editMode = false; this.busy = false; this.loadAdminProfiles(); },
        error: err => { this.error = errorMessage(err); this.busy = false; }
      });
    }
  }

  deleteSelected(): void {
    if (!this.selectedItem || !this.selectedProfile) return;
    this.busy = true;
    this.api.deleteAdminProfile(this.selectedItem.type, this.selectedProfile.profileId, this.selectedProfile.version).subscribe({
      next: () => {
        this.busy = false;
        this.showDeleteConfirm = false;
        this.selectedItem = null;
        this.selectedProfile = null;
        this.loadAdminProfiles();
      },
      error: err => { this.error = errorMessage(err); this.busy = false; this.showDeleteConfirm = false; }
    });
  }

  loadAnnouncements(): void {
    this.api.getAnnouncements().subscribe({
      next: announcements => {
        if (this.isAdmin) this.announcementsAdmin = announcements;
        else this.announcements = announcements;
      },
      error: err => this.error = errorMessage(err)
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
    if (!window.confirm('Permanently delete this announcement?')) return;
    this.api.deleteAnnouncement(announcement.announcementId).subscribe({
      next: () => this.loadAnnouncements(),
      error: err => this.error = errorMessage(err)
    });
  }

  resetAnnouncementForm(): void {
    this.editingAnnouncementId = null;
    this.announcementDraft = '';
  }

  loadCatalog(): void {
    this.api.getCategories().subscribe({
      next: categories => {
        this.categories = categories;
        if (this.selectedCategory) this.selectCategory(this.categories.find(item => item.id === this.selectedCategory?.id) ?? this.selectedCategory);
      },
      error: err => this.error = errorMessage(err)
    });
  }

  selectCategory(category: Category): void {
    this.selectedCategory = category;
    this.api.getSubcategories(category.id).subscribe({
      next: subcategories => this.subcategories = subcategories,
      error: err => this.error = errorMessage(err)
    });
  }

  editCategory(category: Category): void {
    this.editingCategoryId = category.id;
    this.categoryDraft = { code: category.code, name: category.name, description: category.description };
  }

  saveCategory(): void {
    const request = { ...this.categoryDraft, code: this.categoryDraft.code.trim(), name: this.categoryDraft.name.trim() };
    this.busy = true;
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
    this.api.setCategoryStatus(category.id, !category.active).subscribe({
      next: () => this.loadCatalog(),
      error: err => this.error = errorMessage(err)
    });
  }

  editSubcategory(subcategory: Subcategory): void {
    this.editingSubcategoryId = subcategory.id;
    this.subcategoryDraft = { code: subcategory.code, name: subcategory.name, description: subcategory.description };
  }

  saveSubcategory(): void {
    if (!this.selectedCategory) return;
    const request = {
      ...this.subcategoryDraft,
      code: this.subcategoryDraft.code.trim(),
      name: this.subcategoryDraft.name.trim(),
      categoryId: this.selectedCategory.id
    };
    this.busy = true;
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
    this.api.setSubcategoryStatus(subcategory.id, !subcategory.active).subscribe({
      next: () => { if (this.selectedCategory) this.selectCategory(this.selectedCategory); },
      error: err => this.error = errorMessage(err)
    });
  }

  changePassword(): void {
    this.error = '';
    if (!this.currentPassword || this.newPassword.length < 8 || this.newPassword !== this.confirmPassword) {
      this.error = 'Enter your current password and a matching new password of at least 8 characters.';
      return;
    }
    this.busy = true;
    this.api.resetPassword(this.currentPassword, this.newPassword, this.confirmPassword).subscribe({
      next: () => {
        this.busy = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.accountMessage = 'Your password has been updated.';
      },
      error: err => { this.error = errorMessage(err); this.busy = false; }
    });
  }

  refreshSession(): void {
    this.auth.refresh().subscribe({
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
    this.editor = {
      fullName: profile.personalDetails.fullName,
      email: profile.personalDetails.email,
      phoneNumber: profile.personalDetails.phoneNumber,
      address: profile.personalDetails.address,
      qualification: 'teachingExpertise' in profile ? profile.educationDetails.highestQualification : '',
      specialization: 'teachingExpertise' in profile ? profile.educationDetails.specialization : ''
    };
    this.rejectionReason = '';
  }
}

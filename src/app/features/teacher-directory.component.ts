import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
import { DirectoryTeacher, DirectoryTeacherDetails, TeacherReview, TeacherReviewFeed, UserRole } from '../core/api.models';

@Component({
  selector: 'app-teacher-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <div class="workspace-shell">
      <aside class="user-sidebar">
        <a routerLink="/" class="brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt=""> Edvanced Academics</a>
        <span class="workspace-tag">{{ role === 'STUDENT' ? 'STUDENT SPACE' : role === 'ADMIN' ? 'ADMIN WORKSPACE' : 'TEACHER SPACE' }}</span>
        <nav class="side-nav">
          <a routerLink="/workspace"><span>⌂</span> Dashboard</a>
          <a routerLink="/teachers" class="active"><span>♙</span> Teacher directory</a>
          @if (role !== 'ADMIN') { <a routerLink="/profile"><span>▤</span> My profile</a> }
        </nav>
        <div class="sidebar-user"><span class="user-avatar">{{ initials(userName) }}</span><div><strong>{{ userName }}</strong><small>{{ role }}</small></div></div>
      </aside>
      <div class="workspace-main">
        <header class="workspace-topbar"><span>Workspace / Teacher directory</span><div><app-theme-toggle></app-theme-toggle><a routerLink="/workspace" class="text-link">← Dashboard</a></div></header>
        <main class="workspace-content directory-content">
          <div class="page-heading"><div><span class="eyebrow">APPROVED TEACHERS</span><h1>Find your learning match</h1><p>Explore approved teacher profiles. Contact details remain private.</p></div></div>
          <div class="toolbar"><label class="search-box"><span>⌕</span><input [(ngModel)]="search" placeholder="Search name or specialization"></label><button class="button button-outline" (click)="loadTeachers()">↻ Refresh</button></div>
          @if (error) { <div class="alert alert-error">{{ error }}</div> }
          <div class="directory-layout">
            <section class="directory-list">
              @if (loading) { <div class="loading-card">Loading approved teachers…</div> }
              @for (teacher of filteredTeachers; track teacher.profileId) {
                <button class="teacher-card" [class.selected]="selected?.profileId === teacher.profileId" (click)="selectTeacher(teacher)">
                  <span class="user-avatar large-avatar">{{ initials(teacher.fullName) }}</span>
                  <span class="teacher-card-copy"><strong>{{ teacher.fullName }}</strong><small>{{ teacher.specialization }} · {{ teacher.highestQualification }}</small><span class="rating-line"><b>★ {{ teacher.averageRating | number:'1.1-1' }}</b><small>{{ teacher.reviewCount }} reviews</small></span></span>
                  <span class="teacher-arrow">›</span>
                </button>
              } @empty {
                @if (!loading) { <div class="empty-state"><span class="feature-icon">⌕</span><h3>No teachers found</h3><p>Try a different search or check back later.</p></div> }
              }
            </section>
            <section class="directory-detail">
              @if (details) {
                <div class="detail-profile-head">
                  <span class="user-avatar large-avatar">{{ initials(details.fullName) }}</span>
                  <div><h2>{{ details.fullName }}</h2><p>{{ details.educationDetails.highestQualification }} · {{ details.educationDetails.specialization }}</p></div>
                  <span class="rating-badge">★ {{ details.averageRating | number:'1.1-1' }} <small>({{ details.reviewCount }})</small></span>
                </div>
                <div class="privacy-note"><span>◉</span> Teacher contact details are private. Reviews are shared without personal contact information.</div>
                <div class="detail-section"><h3>Subjects and experience</h3>
                  @for (area of details.teachingExpertise.areas; track $index) {
                    <article class="subject-detail"><strong>{{ subjectName(area.subcategoryId) }}</strong><span>{{ area.experienceYears }} years experience</span><p>{{ area.description }}</p><small>{{ area.classGrades.join(', ') }}</small></article>
                  }
                </div>
                <div class="detail-section detail-grid">
                  <div><small>Graduation year</small><strong>{{ details.educationDetails.graduationYear }}</strong></div>
                  <div><small>Teaching mode</small><strong>{{ details.teachingExpertise.teachingMode }}</strong></div>
                  <div><small>Available days</small><strong>{{ details.availability.availableDays.join(', ') }}</strong></div>
                  <div><small>Available time</small><strong>{{ details.availability.startTime }}–{{ details.availability.endTime }}</strong></div>
                </div>
                <div class="detail-section">
                  <div class="panel-title-row"><div><h3>Student reviews</h3><p>{{ reviews?.reviewCount ?? details.reviewCount }} reviews · average {{ reviews?.averageRating ?? details.averageRating | number:'1.1-1' }} / 5</p></div></div>
                  @if (role === 'STUDENT') {
                    <form class="review-form" (ngSubmit)="saveReview()">
                      <label>Your rating<select name="rating" [(ngModel)]="rating"><option [ngValue]="5">★★★★★ — Excellent</option><option [ngValue]="4">★★★★ — Very good</option><option [ngValue]="3">★★★ — Good</option><option [ngValue]="2">★★ — Fair</option><option [ngValue]="1">★ — Needs improvement</option></select></label>
                      <label>Your review<textarea name="reviewText" [(ngModel)]="reviewText" required maxlength="2000" rows="3" placeholder="Share your experience (up to 2,000 characters)"></textarea></label>
                      <button class="button button-primary" [disabled]="savingReview || !reviewText.trim()">{{ savingReview ? 'Saving…' : (myReview ? 'Update my review' : 'Post review') }}</button>
                    </form>
                  }
                  @for (review of reviews?.reviews ?? []; track review.reviewId) {
                    <article class="review-row"><div class="review-stars" [attr.aria-label]="review.rating + ' out of 5 stars'">{{ stars(review.rating) }}</div><p>{{ review.reviewText }}</p><small>{{ review.createdAt | date:'mediumDate' }}</small></article>
                  } @empty { <div class="empty-state compact-empty"><p>No reviews yet. Be the first to share feedback.</p></div> }
                </div>
              } @else {
                <div class="empty-state detail-empty"><span class="feature-icon">♙</span><h3>Choose a teacher</h3><p>Select an approved profile to explore subjects, availability, and student reviews.</p></div>
              }
            </section>
          </div>
        </main>
      </div>
    </div>
  `
})
export class TeacherDirectoryComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly role: UserRole = this.auth.user()?.role ?? 'STUDENT';
  readonly userName = this.auth.user()?.fullName ?? 'Member';
  teachers: DirectoryTeacher[] = [];
  details: DirectoryTeacherDetails | null = null;
  selected: DirectoryTeacher | null = null;
  reviews: TeacherReviewFeed | null = null;
  myReview: TeacherReview | null = null;
  subcategoryNames = new Map<string, string>();
  search = '';
  rating = 5;
  reviewText = '';
  loading = false;
  savingReview = false;
  error = '';

  get filteredTeachers(): DirectoryTeacher[] {
    const query = this.search.trim().toLowerCase();
    return query
      ? this.teachers.filter(teacher => `${teacher.fullName} ${teacher.specialization} ${teacher.highestQualification}`.toLowerCase().includes(query))
      : this.teachers;
  }

  ngOnInit(): void {
    this.loadTeachers();
  }

  loadTeachers(): void {
    this.loading = true;
    this.error = '';
    this.api.getTeachers().subscribe({
      next: teachers => {
        this.teachers = teachers;
        this.loading = false;
        if (this.selected) {
          const current = teachers.find(teacher => teacher.profileId === this.selected?.profileId);
          if (current) this.selectTeacher(current);
        }
      },
      error: err => { this.error = errorMessage(err); this.loading = false; }
    });
  }

  selectTeacher(teacher: DirectoryTeacher): void {
    this.selected = teacher;
    this.details = null;
    this.reviews = null;
    this.myReview = null;
    this.reviewText = '';
    this.rating = 5;
    this.error = '';
    this.api.getTeacherDetails(teacher.profileId).subscribe({
      next: details => {
        this.details = details;
        details.teachingExpertise.areas.forEach(area => this.loadSubjectName(area.categoryId, area.subcategoryId));
      },
      error: err => this.error = errorMessage(err)
    });
    this.api.getTeacherReviews(teacher.profileId).subscribe({
      next: reviews => this.reviews = reviews,
      error: err => this.error = errorMessage(err)
    });
    if (this.role === 'STUDENT') {
      this.api.getMyTeacherReview(teacher.profileId).subscribe({
        next: review => {
          this.myReview = review;
          this.reviewText = review.reviewText;
          this.rating = review.rating;
        },
        error: err => {
          if (!(err instanceof HttpErrorResponse && err.status === 404)) this.error = errorMessage(err);
        }
      });
    }
  }

  subjectName(subcategoryId: string): string {
    return this.subcategoryNames.get(subcategoryId) ?? 'Subject';
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'T';
  }

  stars(value: number): string {
    return '★'.repeat(value) + '☆'.repeat(5 - value);
  }

  saveReview(): void {
    const selected = this.selected;
    if (!selected || !this.reviewText.trim()) return;
    this.savingReview = true;
    this.error = '';
    const request = this.myReview
      ? this.api.updateMyTeacherReview(selected.profileId, this.rating, this.reviewText.trim())
      : this.api.createTeacherReview(selected.profileId, this.rating, this.reviewText.trim());
    request.subscribe({
      next: review => {
        this.myReview = review;
        this.savingReview = false;
        this.api.getTeacherReviews(selected.profileId).subscribe({
          next: feed => this.reviews = feed,
          error: err => this.error = errorMessage(err)
        });
      },
      error: err => { this.error = errorMessage(err); this.savingReview = false; }
    });
  }

  private loadSubjectName(categoryId: string, subcategoryId: string): void {
    this.api.getSubcategories(categoryId).subscribe({
      next: subjects => {
        const subject = subjects.find(item => item.id === subcategoryId);
        if (subject) this.subcategoryNames.set(subcategoryId, subject.name);
      },
      error: err => this.error = errorMessage(err)
    });
  }
}

import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
import { LoadingSkeletonComponent } from '../shared/loading-skeleton.component';
import { DirectoryTeacher, DirectoryTeacherDetails, TeacherReview, TeacherReviewFeed, UserRole } from '../core/api.models';
import { TeacherDirectoryDetailComponent } from './teacher-directory-detail.component';

@Component({
  selector: 'app-teacher-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LoadingSkeletonComponent, ThemeToggleComponent, TeacherDirectoryDetailComponent],
  templateUrl: './teacher-directory.component.html'
})
export class TeacherDirectoryComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly role: UserRole = this.auth.user()?.role ?? 'STUDENT';
  teachers: DirectoryTeacher[] = [];
  details: DirectoryTeacherDetails | null = null;
  selected: DirectoryTeacher | null = null;
  reviews: TeacherReviewFeed | null = null;
  myReview: TeacherReview | null = null;
  subcategoryNames = new Map<string, string>();
  categoryNames = new Map<string, string>();
  search = '';
  rating = 5;
  reviewText = '';
  loading = false;
  detailsLoading = false;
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
    this.detailsLoading = true;
    this.reviews = null;
    this.myReview = null;
    this.reviewText = '';
    this.rating = 5;
    this.error = '';
    this.api.getTeacherDetails(teacher.profileId).subscribe({
      next: details => {
        this.details = details;
        this.detailsLoading = false;
        details.teachingExpertise.areas.forEach(area => {
          this.loadCategoryName(area.categoryId);
          const ids = area.subcategoryIds?.length ? area.subcategoryIds : (area.subcategoryId ? [area.subcategoryId] : []);
          ids.forEach(id => this.loadSubjectName(area.categoryId, id));
        });
      },
      error: err => {
        this.detailsLoading = false;
        this.error = errorMessage(err);
      }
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

  closeTeacherDetails(): void {
    this.selected = null;
    this.details = null;
    this.detailsLoading = false;
    this.reviews = null;
    this.myReview = null;
    this.reviewText = '';
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'T';
  }
  saveReview(review: { rating: number; reviewText: string }): void {
    const selected = this.selected;
    if (!selected || !review.reviewText.trim()) return;
    this.rating = review.rating;
    this.reviewText = review.reviewText;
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

  private loadCategoryName(categoryId: string): void {
    if (!categoryId || this.categoryNames.has(categoryId)) return;
    this.api.getCategories().subscribe({
      next: categories => {
        const category = categories.find(item => item.id === categoryId);
        if (category) this.categoryNames.set(categoryId, category.name);
      },
      error: err => this.error = errorMessage(err)
    });
  }
}

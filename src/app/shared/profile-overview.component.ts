import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/error-message';
import { LoadingSkeletonComponent } from './loading-skeleton.component';
import { StudentProfile, TeacherProfile } from '../core/api.models';

@Component({
  selector: 'app-profile-overview',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingSkeletonComponent],
  templateUrl: './profile-overview.component.html'
})
export class ProfileOverviewComponent implements OnInit {
  private readonly api = inject(ApiService);

  profile: StudentProfile | TeacherProfile | null = null;
  loading = true;
  error = '';

  get studentProfile(): StudentProfile | null {
    return this.profile && 'learningNeeds' in this.profile ? this.profile : null;
  }

  get teacherProfile(): TeacherProfile | null {
    return this.profile && 'teachingExpertise' in this.profile ? this.profile : null;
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

  ngOnInit(): void {
    this.api.getOwnProfile().subscribe({
      next: profile => {
        this.profile = profile;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        if (!(error instanceof HttpErrorResponse && error.status === 404)) this.error = errorMessage(error);
      }
    });
  }

  display(value: string | number | null | undefined): string {
    if (value === null || value === undefined) return 'Not provided';
    if (typeof value === 'string') return value.trim() || 'Not provided';
    return String(value);
  }

  displayList(values: string[]): string {
    return values.length ? values.join(', ') : 'None specified';
  }

  learningSubjectNames(area: { subcategoryIds?: string[]; subcategoryNames?: string[]; subcategoryId?: string; subcategoryName?: string }): string {
    const names = area.subcategoryNames?.map(name => name.trim()).filter(Boolean) ?? [];
    if (names.length) return names.join(', ');
    if (area.subcategoryName?.trim()) return area.subcategoryName.trim();
    const ids = area.subcategoryIds?.length ? area.subcategoryIds : (area.subcategoryId ? [area.subcategoryId] : []);
    return ids.map(id => id.trim()).filter(Boolean).join(', ') || 'Not provided';
  }

  learningCategoryName(area: { categoryName?: string; categoryId: string }): string {
    return area.categoryName?.trim() || area.categoryId?.trim() || 'Not provided';
  }

  teachingSubjectNames(area: { subcategoryIds?: string[]; subcategoryNames?: string[]; subcategoryId: string; subcategoryName?: string }): string {
    return this.learningSubjectNames(area);
  }

  teachingCategoryName(area: { categoryName?: string; categoryId: string }): string {
    return this.learningCategoryName(area);
  }
}

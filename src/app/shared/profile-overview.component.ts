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
}

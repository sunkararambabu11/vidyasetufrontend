import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DirectoryTeacher,
  DirectoryTeacherDetails,
  TeacherReview,
  TeacherReviewFeed,
  UserRole
} from '../core/api.models';

@Component({
  selector: 'app-teacher-directory-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './teacher-directory-detail.component.html',
  styleUrl: './teacher-directory-detail.component.scss'
})
export class TeacherDirectoryDetailComponent implements OnChanges {
  @Input() selected: DirectoryTeacher | null = null;
  @Input() details: DirectoryTeacherDetails | null = null;
  @Input() reviews: TeacherReviewFeed | null = null;
  @Input() myReview: TeacherReview | null = null;
  @Input() role: UserRole = 'STUDENT';
  @Input() detailsLoading = false;
  @Input() savingReview = false;
  @Input() error = '';
  @Input() rating = 5;
  @Input() reviewText = '';
  @Input() subcategoryNames = new Map<string, string>();
  @Input() categoryNames = new Map<string, string>();

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly reviewSaved = new EventEmitter<{ rating: number; reviewText: string }>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['rating']) {
      this.rating = changes['rating'].currentValue;
    }
    if (changes['reviewText']) {
      this.reviewText = changes['reviewText'].currentValue ?? '';
    }
  }

  teachingSubjectNames(area: { subcategoryId: string; subcategoryIds?: string[]; subcategoryName?: string; subcategoryNames?: string[] }): string {
    const names = area.subcategoryNames?.map(name => name.trim()).filter(Boolean) ?? [];
    if (names.length) return names.join(', ');
    if (area.subcategoryName?.trim()) return area.subcategoryName.trim();
    const ids = area.subcategoryIds?.length ? area.subcategoryIds : (area.subcategoryId ? [area.subcategoryId] : []);
    return ids.map(id => this.subcategoryNames.get(id) ?? id).join(', ') || 'Subject';
  }

  teachingCategoryName(area: { categoryId: string; categoryName?: string }): string {
    return area.categoryName?.trim() || this.categoryNames.get(area.categoryId) || area.categoryId?.trim() || 'Category';
  }

  teachingAreaLabel(area: { categoryId: string; categoryName?: string; subcategoryId: string; subcategoryIds?: string[]; subcategoryName?: string; subcategoryNames?: string[] }): string {
    return `${this.teachingCategoryName(area)} - ${this.teachingSubjectNames(area)}`;
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'T';
  }

  stars(value: number): string {
    return '★'.repeat(value) + '☆'.repeat(5 - value);
  }

  saveReview(): void {
    if (!this.reviewText.trim()) return;
    this.reviewSaved.emit({ rating: this.rating, reviewText: this.reviewText.trim() });
  }
}

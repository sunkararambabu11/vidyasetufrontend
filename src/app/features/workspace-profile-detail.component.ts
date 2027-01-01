import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { isValidPhoneNumber } from '../core/validation.utils';
import {
  StudentProfile,
  TeacherProfile
} from '../core/api.models';
import type { AdminListItem } from './workspace.component';

export interface WorkspaceProfileEditor {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  qualification: string;
  specialization: string;
}

@Component({
  selector: 'app-workspace-profile-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './workspace-profile-detail.component.html',
  styleUrl: './workspace-profile-detail.component.scss'
})
export class WorkspaceProfileDetailComponent {
  @Input() selectedItem: AdminListItem | null = null;
  @Input() selectedProfile: StudentProfile | TeacherProfile | null = null;
  @Input() busy = false;
  @Input() activeAdminAction: 'approve' | 'reject' | 'submit' | 'save' | 'delete' | 'category' | 'subcategory' | null = null;
  @Input() adminReviewNeedsRefresh = false;
  @Input() rejectionReason = '';
  @Input() editMode = false;
  @Input() showDeleteConfirm = false;
  @Input() editor: WorkspaceProfileEditor = {
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    qualification: '',
    specialization: ''
  };

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly editingStarted = new EventEmitter<void>();
  @Output() readonly editCancelled = new EventEmitter<void>();
  @Output() readonly editModeChanged = new EventEmitter<boolean>();
  @Output() readonly rejectionReasonChanged = new EventEmitter<string>();
  @Output() readonly editorChanged = new EventEmitter<WorkspaceProfileEditor>();
  @Output() readonly studentSubmitted = new EventEmitter<void>();
  @Output() readonly teacherSubmitted = new EventEmitter<void>();
  @Output() readonly reviewed = new EventEmitter<'APPROVE' | 'REJECT'>();
  @Output() readonly deleteRequested = new EventEmitter<boolean>();
  @Output() readonly deleted = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<void>();

  get selectedStudent(): StudentProfile | null {
    return this.selectedProfile && 'learningNeeds' in this.selectedProfile ? this.selectedProfile : null;
  }

  get selectedTeacher(): TeacherProfile | null {
    return this.selectedProfile && 'teachingExpertise' in this.selectedProfile ? this.selectedProfile : null;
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

  isPhoneNumberInvalid(value: string): boolean {
    return Boolean(value) && !isValidPhoneNumber(value);
  }

  updateEditor(field: keyof WorkspaceProfileEditor, value: string): void {
    this.editorChanged.emit({ ...this.editor, [field]: value });
  }

  cancelEdit(): void {
    this.editModeChanged.emit(false);
    this.editCancelled.emit();
  }
}

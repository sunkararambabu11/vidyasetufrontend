import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
import {
  Category,
  StudentProfile,
  StudentProfilePayload,
  Subcategory,
  TeacherProfile,
  TeacherProfilePayload
} from '../core/api.models';

const DAYS = [
  ['MONDAY', 'Mon'], ['TUESDAY', 'Tue'], ['WEDNESDAY', 'Wed'], ['THURSDAY', 'Thu'],
  ['FRIDAY', 'Fri'], ['SATURDAY', 'Sat'], ['SUNDAY', 'Sun']
] as const;

@Component({
  selector: 'app-profile-wizard',
  standalone: true,
  imports: [FormsModule, RouterLink, ThemeToggleComponent],
  templateUrl: './profile-wizard.component.html'
})
export class ProfileWizardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly days = DAYS;
  readonly isStudent = this.auth.user()?.role === 'STUDENT';
  readonly stepLabels = this.isStudent
    ? ['Personal details', 'Education', 'Learning needs', 'Schedule', 'Review']
    : ['Personal details', 'Education', 'Teaching', 'Availability', 'Review'];

  categories: Category[] = [];
  subcategories: Subcategory[] = [];
  teacherSubcategories = new Map<number, Subcategory[]>();
  existing: StudentProfile | TeacherProfile | null = null;
  loading = true;
  busy = false;
  error = '';
  step = 1;
  confirmed = false;
  startTime = '18:00';
  endTime = '19:30';

  personal = {
    fullName: this.auth.user()?.fullName ?? '',
    email: this.auth.user()?.email ?? '',
    phoneNumber: '',
    alternatePhoneNumber: null as string | null,
    address: ''
  };
  student: StudentProfilePayload = {
    personalDetails: {
      ...this.personal,
      profileFor: 'MYSELF',
      guardianName: null,
      guardianPhoneNumber: null
    },
    educationDetails: {
      educationCategory: 'SCHOOL',
      educationLevel: 'SECONDARY',
      classGrade: 'Class 10',
      degree: null,
      branch: null,
      currentYearSemester: null,
      preferredLanguage: 'English'
    },
    learningNeeds: {
      categoryId: '',
      subcategoryId: '',
      description: '',
      preferredLearningMode: 'ONLINE',
      jobPreparationInterests: [],
      sportsAndActivities: []
    },
    availability: {
      preferredDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
      preferredSession: 'EVENING',
      startTime: this.startTime,
      endTime: this.endTime,
      learningMode: 'ONLINE'
    }
  };
  teacher: TeacherProfilePayload = {
    personalDetails: {
      fullName: this.personal.fullName,
      email: this.personal.email,
      phoneNumber: '',
      alternatePhoneNumber: null,
      address: ''
    },
    educationDetails: {
      highestQualification: '',
      specialization: '',
      graduationYear: new Date().getFullYear()
    },
    teachingExpertise: {
      areas: [{
        categoryId: '',
        subcategoryId: '',
        description: '',
        experienceYears: 0,
        classGrades: [],
        degreeCourses: [],
        degreeBranches: []
      }],
      teachingMode: 'ONLINE'
    },
    availability: {
      availableDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
      startTime: this.startTime,
      endTime: '21:00',
      additionalTimeSlots: [],
      teachingMode: 'ONLINE'
    }
  };

  get asideTitle(): string {
    return this.step === 5 ? 'Ready for review' : this.step === 2 ? 'Build trust with learners' : 'Learning that fits your life';
  }

  get asideText(): string {
    return this.step === 5
      ? 'Our team will review your submission. You can track the status from your dashboard.'
      : 'Your profile helps us find the right learning match while keeping private details secure.';
  }

  get selectedDaysLabel(): string {
    const selected = this.isStudent ? this.student.availability.preferredDays : this.teacher.availability.availableDays;
    return this.days.filter(([value]) => selected.includes(value)).map(([, label]) => label).join(', ') || 'No days selected';
  }

  get teachingSummary(): string {
    return this.teacher.teachingExpertise.areas.map(area => {
      const subject = this.subcategories.find(item => item.id === area.subcategoryId)?.name ?? 'Subject';
      return `${subject} · ${area.experienceYears} years`;
    }).join('; ');
  }

  ngOnInit(): void {
    this.api.getCategories().subscribe({
      next: categories => {
        this.categories = categories.filter(category => category.active);
        if (this.isStudent && this.student.learningNeeds.categoryId) {
          this.loadSubcategories(this.student.learningNeeds.categoryId);
        }
        if (!this.isStudent) {
          this.teacher.teachingExpertise.areas.forEach((area, index) => {
            if (area.categoryId) this.loadTeacherSubcategories(index, area.categoryId);
          });
        }
        this.loading = false;
      },
      error: err => {
        this.error = errorMessage(err);
        this.loading = false;
      }
    });
    this.api.getOwnProfile().subscribe({
      next: profile => this.handleLoadedProfile(profile),
      error: err => this.handleProfileLoadError(err)
    });
  }

  loadSubcategories(categoryId: string): void {
    if (!categoryId) {
      this.subcategories = [];
      return;
    }
    this.api.getSubcategories(categoryId).subscribe({
      next: subjects => {
        this.subcategories = subjects.filter(subject => subject.active);
        if (this.isStudent && !this.subcategories.some(item => item.id === this.student.learningNeeds.subcategoryId)) {
          this.student.learningNeeds.subcategoryId = '';
        }
      },
      error: err => this.error = errorMessage(err)
    });
  }

  loadTeacherSubcategories(index: number, categoryId: string): void {
    if (!categoryId) {
      this.teacherSubcategories.delete(index);
      return;
    }
    this.api.getSubcategories(categoryId).subscribe({
      next: subjects => {
        const activeSubjects = subjects.filter(subject => subject.active);
        this.teacherSubcategories.set(index, activeSubjects);
        const area = this.teacher.teachingExpertise.areas[index];
        if (area && !activeSubjects.some(item => item.id === area.subcategoryId)) area.subcategoryId = '';
      },
      error: err => this.error = errorMessage(err)
    });
  }

  nextStep(): void {
    this.error = '';
    if (this.step === 1) {
      if (!this.personal.fullName.trim() || !this.personal.email.trim() || !this.personal.phoneNumber.trim() || !this.personal.address.trim()) {
        this.error = 'Complete your name, email, phone number, and address before continuing.';
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.personal.email.trim()) || !/^[+0-9() .-]{7,20}$/.test(this.personal.phoneNumber.trim())) {
        this.error = 'Enter a valid email address and phone number.';
        return;
      }
    }
    if (this.step === 2 && this.isStudent && !this.student.educationDetails.educationLevel.trim()) {
      this.error = 'Enter your current education level.';
      return;
    }
    if (this.step === 2 && !this.isStudent && (!this.teacher.educationDetails.highestQualification.trim() || !this.teacher.educationDetails.specialization.trim())) {
      this.error = 'Enter your qualification and specialization.';
      return;
    }
    if (this.step === 3 && this.isStudent && (!this.student.learningNeeds.categoryId || !this.student.learningNeeds.subcategoryId || !this.student.learningNeeds.description.trim())) {
      this.error = 'Choose a subject and describe the learning support you need.';
      return;
    }
    if (this.step === 3 && !this.isStudent && this.teacher.teachingExpertise.areas.some(area => !area.categoryId || !area.subcategoryId || !area.description.trim())) {
      this.error = 'Complete the category, subject, and teaching approach for each subject.';
      return;
    }
    if (this.step === 4) {
      const chosenDays = this.isStudent ? this.student.availability.preferredDays : this.teacher.availability.availableDays;
      if (!chosenDays.length || this.startTime >= this.endTime) {
        this.error = 'Choose at least one day and a valid time range.';
        return;
      }
      if (!this.isStudent && this.teacher.availability.additionalTimeSlots.some(slot => !slot.startTime || !slot.endTime || slot.startTime >= slot.endTime)) {
        this.error = 'Check that every additional time slot has a valid start and end time.';
        return;
      }
    }
    this.step = Math.min(5, this.step + 1);
  }

  toggleDay(day: string): void {
    if (this.isStudent) {
      this.student.availability.preferredDays = this.toggleValue(this.student.availability.preferredDays, day);
    } else {
      this.teacher.availability.availableDays = this.toggleValue(this.teacher.availability.availableDays, day);
    }
  }

  isDaySelected(day: string): boolean {
    return (this.isStudent ? this.student.availability.preferredDays : this.teacher.availability.availableDays).includes(day);
  }

  addTeachingArea(): void {
    this.teacher.teachingExpertise.areas.push({
      categoryId: '',
      subcategoryId: '',
      description: '',
      experienceYears: 0,
      classGrades: [],
      degreeCourses: [],
      degreeBranches: []
    });
  }

  removeTeachingArea(index: number): void {
    this.teacher.teachingExpertise.areas.splice(index, 1);
    this.teacherSubcategories = new Map(
      [...this.teacherSubcategories.entries()]
        .filter(([areaIndex]) => areaIndex !== index)
        .map(([areaIndex, subjects]) => [areaIndex > index ? areaIndex - 1 : areaIndex, subjects])
    );
  }

  addTimeSlot(): void {
    this.teacher.availability.additionalTimeSlots.push({ startTime: '19:30', endTime: '20:30' });
  }

  removeTimeSlot(index: number): void {
    this.teacher.availability.additionalTimeSlots.splice(index, 1);
  }

  splitList(value: string): string[] {
    return value.split(',').map(item => item.trim()).filter(Boolean);
  }

  submitProfile(): void {
    this.error = '';
    if (!this.confirmed) {
      this.error = 'Confirm your profile details before submission.';
      return;
    }
    this.busy = true;
    this.syncPersonalDetails();
    if (this.isStudent) {
      this.student.availability.startTime = this.startTime;
      this.student.availability.endTime = this.endTime;
      const save = this.existing
        ? this.api.updateStudentProfile(this.existing.version, this.student)
        : this.api.createStudentProfile(this.student);
      save.subscribe({
        next: profile => this.submitForReview(profile),
        error: err => this.fail(err)
      });
      return;
    }
    this.teacher.availability.startTime = this.startTime;
    this.teacher.availability.endTime = this.endTime;
    const save = this.existing
      ? this.api.updateTeacherProfile(this.existing.version, this.teacher)
      : this.api.createTeacherProfile(this.teacher);
    save.subscribe({
      next: profile => this.submitForReview(profile),
      error: err => this.fail(err)
    });
  }

  private submitForReview(profile: StudentProfile | TeacherProfile): void {
    this.existing = profile;
    this.api.submitProfile(profile.version).subscribe({
      next: () => {
        this.busy = false;
        void this.router.navigate(['/workspace'], { queryParams: { submitted: 'true' } });
      },
      error: err => this.fail(err)
    });
  }

  private fail(error: unknown): void {
    this.busy = false;
    this.error = errorMessage(error);
  }

  private populate(profile: StudentProfile | TeacherProfile): void {
    this.personal = { ...profile.personalDetails };
    if ('learningNeeds' in profile) {
      this.student = {
        personalDetails: { ...profile.personalDetails },
        educationDetails: { ...profile.educationDetails },
        learningNeeds: { ...profile.learningNeeds },
        availability: { ...profile.availability, preferredDays: [...profile.availability.preferredDays] }
      };
      this.startTime = profile.availability.startTime;
      this.endTime = profile.availability.endTime;
    } else {
      this.teacher = {
        personalDetails: { ...profile.personalDetails },
        educationDetails: { ...profile.educationDetails },
        teachingExpertise: { ...profile.teachingExpertise, areas: profile.teachingExpertise.areas.map(area => ({ ...area })) },
        availability: { ...profile.availability, availableDays: [...profile.availability.availableDays] }
      };
      this.startTime = profile.availability.startTime;
      this.endTime = profile.availability.endTime;
    }
  }

  private handleLoadedProfile(profile: StudentProfile | TeacherProfile): void {
    this.existing = profile;
    this.populate(profile);
    if ('learningNeeds' in profile) {
      this.loadSubcategories(profile.learningNeeds.categoryId);
    } else {
      this.teacherSubcategories.clear();
      profile.teachingExpertise.areas.forEach((area, index) => {
        this.loadTeacherSubcategories(index, area.categoryId);
      });
    }
  }

  private handleProfileLoadError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse && error.status === 404)) this.error = errorMessage(error);
  }

  private syncPersonalDetails(): void {
    if (this.isStudent) {
      this.student.personalDetails = {
        ...this.student.personalDetails,
        ...this.personal,
        phoneNumber: this.personal.phoneNumber.trim(),
        alternatePhoneNumber: this.personal.alternatePhoneNumber?.trim() || null
      };
      return;
    }
    this.teacher.personalDetails = {
      ...this.personal,
      phoneNumber: this.personal.phoneNumber.trim(),
      alternatePhoneNumber: this.personal.alternatePhoneNumber?.trim() || null
    };
  }

  private toggleValue(values: string[], value: string): string[] {
    return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
  }
}

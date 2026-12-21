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
  template: `
    <header class="wizard-header">
      <a routerLink="/workspace" class="brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt=""> Edvanced Academics</a>
      <div class="wizard-header-actions"><app-theme-toggle></app-theme-toggle><a routerLink="/workspace" class="text-link">Save &amp; exit <span aria-hidden="true">×</span></a></div>
    </header>
    <main class="wizard-page">
      <div class="wizard-steps">
        @for (label of stepLabels; track label; let i = $index) {
          <div class="wizard-step" [class.active]="step === i + 1" [class.done]="step > i + 1">
            <span>{{ step > i + 1 ? '✓' : i + 1 }}</span><strong>{{ label }}</strong>
          </div>
        }
      </div>
      @if (loading) {
        <div class="loading-card">Loading your profile…</div>
      } @else {
        <div class="wizard-layout">
          <section class="wizard-card">
            @if (step === 1) {
              <h1>Let’s get to know you</h1>
              <p class="lead">Add your contact details and location. Your private details will not appear on public profiles.</p>
              <div class="form-grid">
                <label>Full name<input name="fullName" [(ngModel)]="personal.fullName" required maxlength="120" placeholder="Your full name"></label>
                <label>Email address<input name="email" [(ngModel)]="personal.email" required type="email" maxlength="254" placeholder="name@example.com"></label>
                <label>Phone number<input name="phone" [(ngModel)]="personal.phoneNumber" required maxlength="20" placeholder="+91 98765 43210"></label>
                <label>Alternative phone (optional)<input name="alternate" [(ngModel)]="personal.alternatePhoneNumber" maxlength="20" placeholder="Alternate number"></label>
                <label class="span-two">Locality / address<input name="address" [(ngModel)]="personal.address" required maxlength="500" placeholder="Area, city"></label>
                @if (isStudent) {
                  <label class="span-two">Profile for
                    <select name="profileFor" [(ngModel)]="student.personalDetails.profileFor"><option value="MYSELF">Myself</option><option value="MY_CHILD">My child</option></select>
                  </label>
                  @if (student.personalDetails.profileFor === 'MY_CHILD') {
                    <label>Parent / guardian name<input name="guardianName" [(ngModel)]="student.personalDetails.guardianName" required maxlength="120"></label>
                    <label>Guardian phone<input name="guardianPhone" [(ngModel)]="student.personalDetails.guardianPhoneNumber" required maxlength="20"></label>
                  }
                }
              </div>
              <p class="form-hint">{{ isStudent ? 'For learners under 18, a parent or guardian should complete registration.' : 'Your phone number and address are not shown publicly.' }}</p>
            }
            @if (step === 2 && isStudent) {
              <h1>Tell us about your education</h1><p class="lead">Help us understand your current learning level.</p>
              <div class="form-grid">
                <label>Who is this profile for?
                  <select name="profileFor" [(ngModel)]="student.personalDetails.profileFor"><option value="MYSELF">Myself</option><option value="MY_CHILD">My child</option></select>
                </label>
                <label>Education level<input name="educationLevel" [(ngModel)]="student.educationDetails.educationLevel" required maxlength="80" placeholder="School, college, or professional"></label>
                <label>Class / grade<input name="classGrade" [(ngModel)]="student.educationDetails.classGrade" maxlength="40" placeholder="Class 10"></label>
                <label>Board / curriculum<input name="educationCategory" [(ngModel)]="student.educationDetails.educationCategory" required maxlength="80" placeholder="CBSE, State board…"></label>
                <label>Degree (optional)<input name="degree" [(ngModel)]="student.educationDetails.degree" maxlength="120"></label>
                <label>Branch / course (optional)<input name="branch" [(ngModel)]="student.educationDetails.branch" maxlength="120"></label>
                <label>Preferred language<input name="language" [(ngModel)]="student.educationDetails.preferredLanguage" required maxlength="80"></label>
              </div>
              <p class="form-hint">Share the learning level that best describes the student.</p>
            }
            @if (step === 2 && !isStudent) {
              <h1>Your education and qualifications</h1><p class="lead">Tell us about your academic background.</p>
              <div class="form-grid">
                <label>Highest qualification<input name="qualification" [(ngModel)]="teacher.educationDetails.highestQualification" required maxlength="120" placeholder="B.Ed, M.Sc…"></label>
                <label>Specialization<input name="specialization" [(ngModel)]="teacher.educationDetails.specialization" required maxlength="160" placeholder="Mathematics"></label>
                <label>Graduation year<input name="graduationYear" [(ngModel)]="teacher.educationDetails.graduationYear" required type="number" min="1900" max="2100"></label>
              </div>
              <div class="document-note"><span class="feature-icon">✓</span><div><strong>Profile verification</strong><p>Document uploads are not available in this API yet. Your education details will be included in the admin review.</p></div></div>
            }
            @if (step === 3 && isStudent) {
              <h1>What would you like to learn?</h1><p class="lead">Share your tuition preferences so we can find the right teacher.</p>
              <div class="form-grid">
                <label>Subject category
                  <select name="studentCategory" [(ngModel)]="student.learningNeeds.categoryId" (ngModelChange)="loadSubcategories($event)" required>
                    <option value="">Choose category</option>
                    @for (category of categories; track category.id) { <option [value]="category.id">{{ category.name }}</option> }
                  </select>
                </label>
                <label>Subject / skill
                  <select name="studentSubcategory" [(ngModel)]="student.learningNeeds.subcategoryId" required>
                    <option value="">Choose subject</option>
                    @for (subject of subcategories; track subject.id) { <option [value]="subject.id">{{ subject.name }}</option> }
                  </select>
                </label>
                <label>Current class / course<input name="classGrade2" [(ngModel)]="student.educationDetails.classGrade" maxlength="40" placeholder="Class 10"></label>
                <label>Preferred learning mode<select name="studentLearningMode" [(ngModel)]="student.learningNeeds.preferredLearningMode"><option value="ONLINE">Online</option><option value="AT_HOME">At home</option><option value="BOTH">Both</option></select></label>
                <label class="span-two">What would you like help with?<textarea name="learningDescription" [(ngModel)]="student.learningNeeds.description" required maxlength="5000" rows="4" placeholder="Subjects, goals, and anything your tutor should know"></textarea></label>
              </div>
            }
            @if (step === 3 && !isStudent) {
              <h1>Tell us about your teaching</h1><p class="lead">Add your skills, experience, and the students you support.</p>
              @for (area of teacher.teachingExpertise.areas; track $index; let i = $index) {
                <div class="subject-panel">
                  <div class="form-grid">
                    <label>Subject category<select [name]="'teacherCategory' + i" [(ngModel)]="area.categoryId" (ngModelChange)="loadTeacherSubcategories(i, $event)" required>
                      <option value="">Choose category</option>@for (category of categories; track category.id) { <option [value]="category.id">{{ category.name }}</option> }
                    </select></label>
                    <label>Subject / skill<select [name]="'teacherSubject' + i" [(ngModel)]="area.subcategoryId" required>
                      <option value="">Choose subject</option>@for (subject of teacherSubcategories.get(i) ?? []; track subject.id) { <option [value]="subject.id">{{ subject.name }}</option> }
                    </select></label>
                    <label>Years of experience<input [name]="'experience' + i" [(ngModel)]="area.experienceYears" type="number" min="0" max="60" required></label>
                    <label>Class grades / courses<input [name]="'grades' + i" [ngModel]="area.classGrades.join(', ')" (ngModelChange)="area.classGrades = splitList($event)" placeholder="Class 8, Class 9"></label>
                    <label class="span-two">Teaching approach<textarea [name]="'teachingDescription' + i" [(ngModel)]="area.description" required maxlength="5000" rows="3" placeholder="How do you help students learn?"></textarea></label>
                  </div>
                  @if (teacher.teachingExpertise.areas.length > 1) { <button type="button" class="text-link danger-link" (click)="removeTeachingArea(i)">Remove subject</button> }
                </div>
              }
              <button type="button" class="text-link add-link" (click)="addTeachingArea()">＋ Add another subject</button>
              <label class="top-gap">Teaching mode<select name="teacherMode" [(ngModel)]="teacher.teachingExpertise.teachingMode"><option value="ONLINE">Online</option><option value="AT_HOME">At home</option><option value="BOTH">Both</option></select></label>
            }
            @if (step === 4) {
              <h1>{{ isStudent ? 'Choose your preferred schedule' : 'Set your teaching availability' }}</h1>
              <p class="lead">Choose the days, times and modes that work for you.</p>
              <span class="field-label">{{ isStudent ? 'Preferred days' : 'Available days' }}</span>
              <div class="day-choices">
                @for (day of days; track day[0]) {
                  <button type="button" class="day-choice" [class.selected]="isDaySelected(day[0])" (click)="toggleDay(day[0])">{{ day[1] }}</button>
                }
              </div>
              <div class="form-grid schedule-grid">
                @if (isStudent) {
                  <label>Preferred session<select name="studentSession" [(ngModel)]="student.availability.preferredSession"><option value="MORNING">Morning</option><option value="EVENING">Evening</option><option value="NIGHT">Night</option></select></label>
                  <label>Learning mode<select name="studentMode" [(ngModel)]="student.availability.learningMode"><option value="ONLINE">Online</option><option value="AT_HOME">At home</option><option value="BOTH">Both</option></select></label>
                }
                <label>Start time<input name="startTime" [(ngModel)]="startTime" required type="time"></label>
                <label>End time<input name="endTime" [(ngModel)]="endTime" required type="time"></label>
                @if (!isStudent) {
                  <label>Teaching mode<select name="teacherAvailabilityMode" [(ngModel)]="teacher.availability.teachingMode"><option value="ONLINE">Online</option><option value="AT_HOME">At home</option><option value="BOTH">Both</option></select></label>
                }
              </div>
              @if (!isStudent) {
                @for (slot of teacher.availability.additionalTimeSlots; track $index; let i = $index) {
                  <div class="form-grid time-slot-row">
                    <label>Additional start time<input [name]="'slotStart' + i" [(ngModel)]="slot.startTime" required type="time"></label>
                    <label>Additional end time<input [name]="'slotEnd' + i" [(ngModel)]="slot.endTime" required type="time"></label>
                    <button class="text-link danger-link remove-slot" type="button" (click)="removeTimeSlot(i)">Remove slot</button>
                  </div>
                }
                <button type="button" class="text-link add-link" (click)="addTimeSlot()">＋ Add time slot</button>
              }
            }
            @if (step === 5) {
              <h1>Review your profile</h1><p class="lead">Check your details before submitting for admin approval.</p>
              <div class="review-list">
                <article><div><h3>Personal information</h3><p>{{ personal.fullName }} · {{ personal.email }} · {{ personal.address }}</p></div><button type="button" class="text-link" (click)="step = 1">Edit</button></article>
                <article><div><h3>Education</h3><p>{{ isStudent ? student.educationDetails.educationLevel + ' · ' + student.educationDetails.classGrade : teacher.educationDetails.highestQualification + ' · ' + teacher.educationDetails.specialization }}</p></div><button type="button" class="text-link" (click)="step = 2">Edit</button></article>
                <article><div><h3>{{ isStudent ? 'Learning needs' : 'Teaching expertise' }}</h3><p>{{ isStudent ? student.learningNeeds.description : teachingSummary }}</p></div><button type="button" class="text-link" (click)="step = 3">Edit</button></article>
                <article><div><h3>Availability</h3><p>{{ selectedDaysLabel }} · {{ startTime }}–{{ endTime }} · {{ isStudent ? student.availability.learningMode : teacher.availability.teachingMode }}</p></div><button type="button" class="text-link" (click)="step = 4">Edit</button></article>
              </div>
              <label class="confirm-row"><input type="checkbox" name="confirm" [(ngModel)]="confirmed"> I confirm these details are accurate and agree to profile review.</label>
            }
            @if (error) { <div class="alert alert-error" role="alert">{{ error }}</div> }
            <div class="wizard-actions">
              @if (step > 1) { <button class="button button-quiet" type="button" (click)="step = step - 1">← Back</button> } @else { <a class="button button-quiet" routerLink="/workspace">← Dashboard</a> }
              @if (step < 5) {
                <button class="button button-primary" type="button" (click)="nextStep()" [disabled]="busy">Continue <span>→</span></button>
              } @else {
                <button class="button button-primary" type="button" (click)="submitProfile()" [disabled]="busy || !confirmed">
                  {{ busy ? 'Submitting…' : (existing?.profileStatus === 'PENDING' ? 'Update and resubmit' : 'Submit profile') }} <span>→</span>
                </button>
              }
            </div>
          </section>
          <aside class="wizard-aside">
            <div class="book-illustration"><span>◆</span><i></i><b></b></div>
            <h2>{{ asideTitle }}</h2><p>{{ asideText }}</p>
            <div class="aside-security"><span>✓</span> Your information is kept secure.</div>
          </aside>
        </div>
      }
    </main>
  `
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

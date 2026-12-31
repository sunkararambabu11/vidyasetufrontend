import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import {
  isValidEmailAddress,
  isValidPhoneNumber,
  isValidYearsOfExperience,
  toNationalPhoneNumber,
  withIndiaCountryCode,
  yearsOfExperienceValidator
} from '../core/validation.utils';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
import { LoadingSkeletonComponent } from '../shared/loading-skeleton.component';
import { TermsDialogComponent, TermsSection } from '../shared/terms-dialog.component';
import {
  Category,
  LearningArea,
  StudentProfile,
  StudentProfilePayload,
  Subcategory,
  TeacherProfile,
  TeacherProfilePayload,
  TeachingArea
} from '../core/api.models';

const DAYS = [
  ['MONDAY', 'Mon'], ['TUESDAY', 'Tue'], ['WEDNESDAY', 'Wed'], ['THURSDAY', 'Thu'],
  ['FRIDAY', 'Fri'], ['SATURDAY', 'Sat'], ['SUNDAY', 'Sun']
] as const;

@Component({
  selector: 'app-profile-wizard',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, LoadingSkeletonComponent, TermsDialogComponent, ThemeToggleComponent],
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
  studentSubcategories = new Map<number, Subcategory[]>();
  teacherSubcategories = new Map<number, Subcategory[]>();
  existing: StudentProfile | TeacherProfile | null = null;
  loading = true;
  busy = false;
  error = '';
  step = 1;
  confirmed = false;
  termsRead = false;
  showTermsDialog = false;
  startTime = '18:00';
  endTime = '19:30';
  readonly privacyContact = '[privacy email]';
  readonly supportContact = '[support contact details to be provided]';
  readonly nonCircumventionPeriod = '[non-circumvention period]';
  readonly studentTermsSections: readonly TermsSection[] = [
    {
      heading: '1. Account Eligibility',
      text: 'Students who are 18 years of age or older may create an account. If the student is below 18 years of age, the account must be created and managed by a parent or lawful guardian, who shall be responsible for all activities carried out through the account.'
    },
    {
      heading: '2. Accuracy of Information',
      text: 'You agree to provide accurate and complete information, including the student’s class, subjects, board, schedule, preferred mode of tuition, service location, and contact details. You must update such information whenever it changes.'
    },
    {
      heading: '3. Nature of Service',
      text: 'The platform enables students and parents to discover and book independent teachers for online tuition and home tuition. The platform does not guarantee any marks, rank, admission, selection, or specific academic outcome.'
    },
    {
      heading: '4. Teacher Selection',
      text: 'Before confirming a booking, you are responsible for reviewing the teacher’s subjects, qualifications, experience, fees, availability, mode of tuition, and verification status displayed on the platform.'
    },
    {
      heading: '5. Student Safety',
      text: 'For home tuition involving a minor student, classes shall be conducted in an open or common area of the home, and a parent or responsible adult shall remain present in the home during the class. Any safety concern must be reported to the platform immediately and, in case of emergency, to the local police.'
    },
    {
      heading: '6. Online Class Conduct',
      text: 'You shall not share class links or account access with unauthorised persons. Recording, screenshots, or sharing of class images, recordings, or personal information is prohibited without prior written consent from the platform and the concerned teacher.'
    },
    {
      heading: '7. Fees and Payments',
      text: 'The total fee, applicable taxes, and platform charges shall be displayed before payment. Payments must be made only through payment methods approved by the platform. Payments made directly to a teacher without written authorisation from the platform shall not be the responsibility of the platform.'
    },
    {
      heading: '8. Cancellation and Refund Policy',
      text: 'A class cancelled at least 6 hours before the scheduled time may be rescheduled or credited, or refunded where the booking permits a refund. Late cancellation or failure to attend may be treated as a completed class. If a paid class is cancelled by the teacher or the platform, the student shall be offered a replacement class, credit, or refund. Approved refunds shall be processed to the original payment method within 7 to 10 business days.'
    },
    {
      heading: '9. Privacy and Data Protection',
      text: `We collect and process parent and student information, including contact details, class and subject details, schedule, booking and payment information, and the address required for home tuition, only for account management, teacher matching, class delivery, payments, safety, support, and legal compliance. Only necessary booking information shall be shared with the selected teacher. We do not sell personal data and do not use children’s personal data for targeted advertising. Requests for access, correction, or deletion of personal data may be sent to ${this.privacyContact}, subject to applicable legal and record-retention requirements.`
    },
    {
      heading: '10. Complaints, Suspension, and Legal Action',
      text: `Complaints may be submitted to ${this.supportContact}. Complaints shall be acknowledged within 48 hours and reasonable efforts shall be made to resolve them within 30 days. The platform may suspend or terminate an account for false information, fraud, abuse, non-payment, safety violations, or breach of these terms, and may report unlawful conduct to the appropriate authorities. These terms shall be governed by the laws of India. Courts in India shall have jurisdiction, subject to applicable consumer-protection laws.`
    }
  ];
  readonly teacherTermsSections: readonly TermsSection[] = [
    {
      heading: '1. Eligibility and Accuracy of Information',
      text: 'You must be at least 18 years of age to register as a teacher. You agree to provide accurate, complete, and current information regarding your identity, qualifications, subjects, experience, address or service area, availability, and fees. You must promptly update such information whenever it changes.'
    },
    {
      heading: '2. Profile Review and Verification',
      text: 'Your profile shall be displayed to students and made available for booking only after review and approval by the platform. You consent to identity, qualification, reference, police, and background verification, including periodic re-verification, where required for student safety or under applicable law.'
    },
    {
      heading: '3. Child Safety',
      text: 'Any abusive, sexual, romantic, exploitative, or otherwise inappropriate communication or conduct with a student is strictly prohibited. You shall not privately message, meet, transport, photograph, record, or connect on social media with a minor student outside approved parent and platform channels.'
    },
    {
      heading: '4. Home Tuition Safety',
      text: 'You shall attend only the confirmed address and scheduled time. For a minor student, classes shall be conducted in an open or common area of the home while a parent or responsible adult is present. You shall not undertake household work, accept unrelated gifts or money, or remain at the premises for non-class purposes.'
    },
    {
      heading: '5. Online Tuition Conduct',
      text: 'You shall use only the approved class link or tool, attend classes punctually, and maintain professional conduct at all times. You shall not record, screenshot, publish, or share student images, class recordings, chats, or personal information without prior written consent from the platform and the parent or adult student.'
    },
    {
      heading: '6. Teaching Responsibilities',
      text: 'You shall accept only those subjects, classes, and modes of tuition that you are competent and available to teach. You shall prepare adequately for classes, accurately mark attendance and class completion, and provide timely notice through the platform if you need to cancel or reschedule a class.'
    },
    {
      heading: '7. Academic Integrity',
      text: 'You shall not assist students in examination malpractice, impersonate a student, complete dishonest assessments, upload pirated or unauthorised material, or make false claims regarding degrees, experience, affiliations, marks, ranks, or student outcomes.'
    },
    {
      heading: '8. Fees, Commission, and Payouts',
      text: `Your fee, the platform commission or service fee, applicable taxes or tax deduction at source, payout cycle, and permitted deductions shall be communicated through your teacher account or commercial terms before you accept paid bookings. You shall not accept side payments from, or divert, platform-introduced students or parents to private arrangements in order to avoid platform fees during ${this.nonCircumventionPeriod}.`
    },
    {
      heading: '9. Privacy and Data Protection',
      text: `We collect and process your contact details, profile information, qualification and verification documents, booking and attendance records, and payment, payout, and tax information for verification, teacher matching, class delivery, payments, safety, support, and legal compliance. Your full home address, government identification number, bank details, and verification documents shall not be displayed publicly. Requests for access, correction, or deletion of personal data may be sent to ${this.privacyContact}, subject to applicable legal, safety, payment, tax, and record-retention requirements.`
    },
    {
      heading: '10. Suspension, Termination, and Legal Action',
      text: 'The platform may suspend or terminate your account for false documents, safety violations, fraud, misuse of personal data, side payments, student diversion, abuse, repeated absence, or breach of these terms. Payouts may be withheld or adjusted for refunds, chargebacks, incomplete classes, disputes, taxes, or legal requirements. Unlawful conduct may be reported to the police or other appropriate authorities.'
    }
  ];

  get termsTitle(): string {
    return this.isStudent ? 'Terms of Use and Privacy Policy' : 'Teacher Terms of Use and Privacy Policy';
  }

  get termsSections(): readonly TermsSection[] {
    return this.isStudent ? this.studentTermsSections : this.teacherTermsSections;
  }

  get termsConsentCopy(): string {
    return this.isStudent
      ? 'By checking the consent box, I confirm that I am 18 years of age or older, or that I am the parent or lawful guardian of the student, and I agree to these Terms of Use and Privacy Policy.'
      : 'By checking the consent box, I confirm that I am at least 18 years of age and agree to the Teacher Terms of Use and Privacy Policy.';
  }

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
      areas: [{ categoryId: '', subcategoryIds: [] }],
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
        subcategoryIds: [],
        description: '',
        experienceYears: Number.NaN,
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
  readonly experienceYearsControls = new FormArray<FormControl<number | null>>(
    this.teacher.teachingExpertise.areas.map(area => this.createExperienceControl(area.experienceYears))
  );
  experienceSubmitted = false;
  learningSubmitted = false;
  teachingSubmitted = false;
  personalSubmitted = false;
  educationSubmitted = false;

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
      const subjectNames = this.teacherSubjectNames(area);
      return `${subjectNames.join(', ') || 'Subject'} · ${area.experienceYears} years`;
    }).join('; ');
  }

  canSubmitProfile(): boolean {
    if (!this.termsRead || !this.confirmed) return false;
    if (this.isStudent) {
      const areas = this.student.learningNeeds.areas;
      return areas.length > 0
        && areas.every(area => area.categoryId.trim() && (area.subcategoryIds ?? []).some(id => id.trim()))
        && new Set(areas.map(area => area.categoryId.trim())).size === areas.length;
    }
    const areas = this.teacher.teachingExpertise.areas;
    return areas.length > 0
      && areas.every(area => area.categoryId.trim() && (area.subcategoryIds ?? []).some(id => id.trim()) && area.description.trim())
      && new Set(areas.map(area => area.categoryId.trim())).size === areas.length;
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
      },
      error: err => this.error = errorMessage(err)
    });
  }

  loadStudentSubcategories(index: number, categoryId: string): void {
    if (!categoryId) {
      this.studentSubcategories.delete(index);
      return;
    }
    this.api.getSubcategories(categoryId).subscribe({
      next: subjects => this.studentSubcategories.set(index, subjects.filter(subject => subject.active)),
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
        if (area) {
          area.subcategoryIds = (area.subcategoryIds ?? []).filter(id =>
            activeSubjects.some(item => item.id === id)
          );
          area.subcategoryId = area.subcategoryIds[0] ?? '';
        }
      },
      error: err => this.error = errorMessage(err)
    });
  }

  changeStudentCategory(index: number, categoryId: string): void {
    const areas = this.student.learningNeeds.areas;
    if (categoryId && areas.some((area, areaIndex) => areaIndex !== index && area.categoryId === categoryId)) {
      areas[index].categoryId = '';
      areas[index].subcategoryIds = [];
      this.error = 'A category can only be added once.';
      return;
    }
    this.error = '';
    areas[index].categoryId = categoryId.trim();
    areas[index].subcategoryIds = [];
    this.student.learningNeeds.categoryId = '';
    this.student.learningNeeds.subcategoryId = '';
    if (categoryId) this.loadStudentSubcategories(index, categoryId);
  }

  changeTeacherCategory(index: number, categoryId: string): void {
    const areas = this.teacher.teachingExpertise.areas;
    if (categoryId && areas.some((area, areaIndex) => areaIndex !== index && area.categoryId === categoryId)) {
      areas[index].categoryId = '';
      areas[index].subcategoryId = '';
      areas[index].subcategoryIds = [];
      this.error = 'A category can only be added once.';
      return;
    }
    this.error = '';
    areas[index].categoryId = categoryId.trim();
    areas[index].subcategoryId = '';
    areas[index].subcategoryIds = [];
    this.loadTeacherSubcategories(index, categoryId);
  }

  isStudentSubjectSelected(area: LearningArea, subjectId: string): boolean {
    return (area.subcategoryIds ?? []).includes(subjectId);
  }

  toggleStudentSubject(area: LearningArea, subjectId: string): void {
    const selected = new Set((area.subcategoryIds ?? []).map(id => id.trim()).filter(Boolean));
    if (selected.has(subjectId)) selected.delete(subjectId);
    else selected.add(subjectId);
    area.subcategoryIds = [...selected];
    this.syncLegacyStudentSelection();
  }

  isTeacherSubjectSelected(area: TeachingArea, subjectId: string): boolean {
    return (area.subcategoryIds ?? []).includes(subjectId);
  }

  toggleTeacherSubject(area: TeachingArea, subjectId: string): void {
    const selected = new Set((area.subcategoryIds ?? []).map(id => id.trim()).filter(Boolean));
    if (selected.has(subjectId)) selected.delete(subjectId);
    else selected.add(subjectId);
    area.subcategoryIds = [...selected];
    area.subcategoryId = area.subcategoryIds[0] ?? '';
  }

  addStudentLearningArea(): void {
    this.student.learningNeeds.areas.push({ categoryId: '', subcategoryIds: [] });
  }

  removeStudentLearningArea(index: number): void {
    this.student.learningNeeds.areas.splice(index, 1);
    if (!this.student.learningNeeds.areas.length) {
      this.addStudentLearningArea();
    }
    this.studentSubcategories = new Map(
      [...this.studentSubcategories.entries()]
        .filter(([areaIndex]) => areaIndex !== index)
        .map(([areaIndex, subjects]) => [areaIndex > index ? areaIndex - 1 : areaIndex, subjects])
    );
    this.syncLegacyStudentSelection();
  }

  categoryName(categoryId: string): string {
    return this.categories.find(category => category.id === categoryId)?.name ?? categoryId;
  }

  studentSubjectNames(area: LearningArea): string[] {
    if (area.subcategoryNames?.length) return area.subcategoryNames.map(name => name.trim()).filter(Boolean);
    const ids = area.subcategoryIds?.length ? area.subcategoryIds : (area.subcategoryId ? [area.subcategoryId] : []);
    const availableSubjects = [
      ...this.subcategories,
      ...[...this.studentSubcategories.values()].flat()
    ];
    return ids.map(id =>
      availableSubjects.find(subject => subject.id === id)?.name
      ?? area.subcategoryName?.trim()
      ?? id
    );
  }

  teacherSubjectNames(area: TeachingArea): string[] {
    if (area.subcategoryNames?.length) return area.subcategoryNames.map(name => name.trim()).filter(Boolean);
    const ids = area.subcategoryIds?.length ? area.subcategoryIds : (area.subcategoryId ? [area.subcategoryId] : []);
    return ids.map(id => this.teacherSubcategories.get(this.teacher.teachingExpertise.areas.indexOf(area))
      ?.find(subject => subject.id === id)?.name ?? id);
  }

  private syncLegacyStudentSelection(): void {
    const first = this.student.learningNeeds.areas.find(area => area.categoryId && area.subcategoryIds?.length);
    this.student.learningNeeds.categoryId = first?.categoryId.trim() ?? '';
    this.student.learningNeeds.subcategoryId = first?.subcategoryIds?.[0]?.trim() ?? '';
  }

  isStudentCategoryInvalid(index: number): boolean {
    return this.learningSubmitted && !this.student.learningNeeds.areas[index]?.categoryId?.trim();
  }

  isStudentSubjectInvalid(index: number): boolean {
    const area = this.student.learningNeeds.areas[index];
    return this.learningSubmitted && !!area?.categoryId?.trim()
      && !(area.subcategoryIds ?? []).some(id => id.trim());
  }

  isStudentDescriptionInvalid(): boolean {
    return this.learningSubmitted && !this.student.learningNeeds.description.trim();
  }

  isTeacherCategoryInvalid(index: number): boolean {
    return this.teachingSubmitted && !this.teacher.teachingExpertise.areas[index]?.categoryId?.trim();
  }

  isTeacherSubjectInvalid(index: number): boolean {
    const area = this.teacher.teachingExpertise.areas[index];
    return this.teachingSubmitted && !!area?.categoryId?.trim()
      && !(area.subcategoryIds ?? []).some(id => id.trim());
  }

  studentSelectedSubjectLabel(area: LearningArea): string {
    const names = this.studentSubjectNames(area);
    return names.length ? names.join(', ') : 'Choose subjects';
  }

  teacherSelectedSubjectLabel(area: TeachingArea): string {
    const names = this.teacherSubjectNames(area);
    return names.length ? names.join(', ') : 'Choose subjects';
  }

  private focusFirstInvalid(selector: string): void {
    setTimeout(() => document.querySelector<HTMLElement>(selector)?.focus(), 0);
  }

  isPersonalFullNameInvalid(): boolean {
    return this.personalSubmitted && !this.personal.fullName.trim();
  }

  isPersonalEmailInvalid(): boolean {
    return this.personalSubmitted && (!this.personal.email.trim() || !isValidEmailAddress(this.personal.email));
  }

  isPersonalPhoneInvalid(): boolean {
    return this.personalSubmitted && !isValidPhoneNumber(this.personal.phoneNumber);
  }

  isPersonalAlternatePhoneInvalid(): boolean {
    return this.personalSubmitted && !!this.personal.alternatePhoneNumber?.trim()
      && !isValidPhoneNumber(this.personal.alternatePhoneNumber);
  }

  isPersonalAddressInvalid(): boolean {
    return this.personalSubmitted && !this.personal.address.trim();
  }

  isGuardianNameInvalid(): boolean {
    return this.personalSubmitted && this.isStudent
      && this.student.personalDetails.profileFor === 'MY_CHILD'
      && !this.student.personalDetails.guardianName?.trim();
  }

  isGuardianPhoneInvalid(): boolean {
    return this.personalSubmitted && this.isStudent
      && this.student.personalDetails.profileFor === 'MY_CHILD'
      && !isValidPhoneNumber(this.student.personalDetails.guardianPhoneNumber ?? '');
  }

  isEducationLevelInvalid(): boolean {
    return this.educationSubmitted && this.isStudent
      && !this.student.educationDetails.educationLevel.trim();
  }

  isEducationCategoryInvalid(): boolean {
    return this.educationSubmitted && this.isStudent
      && !this.student.educationDetails.educationCategory.trim();
  }

  isPreferredLanguageInvalid(): boolean {
    return this.educationSubmitted && this.isStudent
      && !this.student.educationDetails.preferredLanguage.trim();
  }

  isQualificationInvalid(): boolean {
    return this.educationSubmitted && !this.isStudent
      && !this.teacher.educationDetails.highestQualification.trim();
  }

  isSpecializationInvalid(): boolean {
    return this.educationSubmitted && !this.isStudent
      && !this.teacher.educationDetails.specialization.trim();
  }

  nextStep(): void {
    this.error = '';
    if (this.step === 1) {
      this.personalSubmitted = true;
      if (!this.personal.fullName.trim() || !this.personal.email.trim() || !this.personal.phoneNumber.trim() || !this.personal.address.trim()) {
        this.error = 'Complete your name, email, phone number, and address before continuing.';
        if (!this.personal.fullName.trim()) this.focusFirstInvalid('input[name="fullName"]');
        else if (!this.personal.email.trim()) this.focusFirstInvalid('input[name="email"]');
        else if (!this.personal.phoneNumber.trim()) this.focusFirstInvalid('input[name="phone"]');
        else if (!this.personal.address.trim()) this.focusFirstInvalid('input[name="address"]');
        return;
      }
      if (!isValidEmailAddress(this.personal.email)) {
        this.error = 'Enter a valid email address.';
        this.focusFirstInvalid('input[name="email"]');
        return;
      }
      if (!isValidPhoneNumber(this.personal.phoneNumber)) {
        this.error = 'Enter exactly 10 digits after +91 for your phone number.';
        this.focusFirstInvalid('input[name="phone"]');
        return;
      }
      if (this.personal.alternatePhoneNumber?.trim() && !isValidPhoneNumber(this.personal.alternatePhoneNumber)) {
        this.error = 'Enter exactly 10 digits after +91 for the alternate phone number.';
        this.focusFirstInvalid('input[name="alternate"]');
        return;
      }
      if (this.isStudent && this.student.personalDetails.profileFor === 'MY_CHILD') {
        const guardianPhoneNumber = this.student.personalDetails.guardianPhoneNumber?.trim() ?? '';
        if (!guardianPhoneNumber) {
          this.error = 'Enter the guardian phone number.';
          this.focusFirstInvalid('input[name="guardianPhone"]');
          return;
        }
        if (!isValidPhoneNumber(guardianPhoneNumber)) {
          this.error = 'Enter exactly 10 digits after +91 for the guardian phone number.';
          return;
        }
      }
    }
    if (this.step === 2) this.educationSubmitted = true;
    if (this.step === 2 && this.isStudent && !this.student.educationDetails.educationLevel.trim()) {
      this.error = 'Enter your current education level.';
      return;
    }
    if (this.step === 2 && !this.isStudent && (!this.teacher.educationDetails.highestQualification.trim() || !this.teacher.educationDetails.specialization.trim())) {
      this.error = 'Enter your qualification and specialization.';
      return;
    }
    if (this.step === 3 && this.isStudent) {
      this.learningSubmitted = true;
      this.syncLegacyStudentSelection();
      const areas = this.student.learningNeeds.areas;
      if (!areas.length || areas.some(area => !area.categoryId?.trim())) {
        this.error = 'Select at least one learning category.';
        this.focusFirstInvalid('.student-category-invalid');
        return;
      }
      if (areas.some(area => !(area.subcategoryIds ?? []).some(id => id.trim()))) {
        this.error = 'Select at least one subject for each category.';
        this.focusFirstInvalid('.student-subject-invalid summary');
        return;
      }
      if (this.hasDuplicateStudentAreas()) {
        this.error = 'A category can only be added once.';
        return;
      }
      if (!this.student.learningNeeds.description.trim()) {
        this.error = 'Describe the learning support you need.';
        this.focusFirstInvalid('textarea[name="learningDescription"]');
        return;
      }
    }
    if (this.step === 3 && this.isStudent) {
      this.normalizeStudentAreas();
      if (!this.student.learningNeeds.categoryId || !this.student.learningNeeds.subcategoryId) {
        this.error = 'Choose at least one category and subject.';
        return;
      }
    }
    if (this.step === 3 && !this.isStudent) {
      this.teachingSubmitted = true;
      this.experienceSubmitted = true;
      this.experienceYearsControls.markAllAsTouched();
      const areas = this.teacher.teachingExpertise.areas;
      if (!areas.length || areas.some(area => !area.categoryId?.trim())) {
        this.error = 'Select at least one teaching category.';
        this.focusFirstInvalid('.teacher-category-invalid');
        return;
      }
      if (areas.some(area => !(area.subcategoryIds ?? []).some(id => id.trim()))) {
        this.error = 'Select at least one subject for each category.';
        this.focusFirstInvalid('.teacher-subject-invalid summary');
        return;
      }
      if (this.hasDuplicateTeacherAreas()) {
        this.error = 'A category can only be added once.';
        return;
      }
      if (this.experienceYearsControls.length !== areas.length || this.experienceYearsControls.invalid) {
        this.error = 'Enter years of experience between 0 and 60 for each subject.';
        return;
      }
      for (let index = 0; index < areas.length; index++) {
        const years = this.experienceYearsControls.at(index).value;
        if (!isValidYearsOfExperience(years)) {
          this.error = 'Enter years of experience between 0 and 60 for each subject.';
          return;
        }
        areas[index].experienceYears = years;
      }
      if (areas.some(area => !area.description.trim())) {
        this.error = 'Complete the category, subject, and teaching approach for each subject.';
        return;
      }
      this.normalizeTeacherAreas();
    }
    if (this.step === 3 && !this.isStudent) {
      if (!this.teacher.teachingExpertise.areas.length) {
        this.error = 'Select at least one category and subject.';
        return;
      }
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

  goToStep(targetStep: number): void {
    if (this.loading || this.busy || targetStep < 1 || targetStep > this.stepLabels.length) return;
    if (targetStep <= this.step) {
      this.step = targetStep;
      this.error = '';
      return;
    }

    while (this.step < targetStep) {
      const currentStep = this.step;
      this.nextStep();
      if (this.step === currentStep) return;
    }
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

  isExperienceInvalid(index: number): boolean {
    const control = this.experienceYearsControls.at(index);
    return control.invalid && (control.touched || this.experienceSubmitted);
  }

  clearExperienceError(): void {
    if (this.error === 'Enter years of experience between 0 and 60 for each subject.') this.error = '';
  }

  addTeachingArea(): void {
    this.teacher.teachingExpertise.areas.push({
      categoryId: '',
      subcategoryId: '',
      subcategoryIds: [],
      description: '',
      experienceYears: Number.NaN,
      classGrades: [],
      degreeCourses: [],
      degreeBranches: []
    });
    this.experienceYearsControls.push(this.createExperienceControl(null));
    this.experienceSubmitted = false;
  }

  removeTeachingArea(index: number): void {
    this.teacher.teachingExpertise.areas.splice(index, 1);
    this.experienceYearsControls.removeAt(index);
    this.experienceSubmitted = false;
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

  closeTermsDialog(): void {
    this.showTermsDialog = false;
  }

  submitProfile(): void {
    this.error = '';
    if (!this.termsRead) {
      this.error = 'Read all terms and conditions before submission.';
      return;
    }
    if (!this.confirmed) {
      this.error = 'Confirm your profile details before submission.';
      return;
    }
    this.busy = true;
    this.syncPersonalDetails();
    if (this.isStudent) {
      if (!this.normalizeStudentAreas()) {
        this.busy = false;
        this.error = 'Select at least one category and subject.';
        return;
      }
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
    if (!this.normalizeTeacherAreas()) {
      this.busy = false;
      this.error = 'Select at least one category and subject.';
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
    this.personal = {
      ...profile.personalDetails,
      phoneNumber: toNationalPhoneNumber(profile.personalDetails.phoneNumber),
      alternatePhoneNumber: toNationalPhoneNumber(profile.personalDetails.alternatePhoneNumber) || null
    };
    if ('learningNeeds' in profile) {
      const learning = profile.learningNeeds;
      const legacyArea: LearningArea | null = learning.categoryId || learning.subcategoryId
        ? {
            categoryId: (learning.categoryId ?? '').trim(),
            categoryName: learning.categoryName,
            subcategoryId: (learning.subcategoryId ?? '').trim(),
            subcategoryIds: (learning.subcategoryId ?? '').trim() ? [(learning.subcategoryId ?? '').trim()] : [],
            subcategoryName: learning.subcategoryName
          }
        : null;
      const responseAreas = (learning.areas ?? []).map(area => ({
        ...area,
        categoryId: (area.categoryId ?? '').trim(),
        subcategoryId: (area.subcategoryId ?? '').trim(),
        subcategoryIds: (area.subcategoryIds?.length
          ? area.subcategoryIds
          : (area.subcategoryId ? [area.subcategoryId] : [])
        ).map(id => id.trim()).filter(Boolean)
      }));
      const areas = responseAreas.length ? responseAreas : (legacyArea ? [legacyArea] : [{ categoryId: '', subcategoryIds: [] }]);
      this.student = {
        personalDetails: {
          ...profile.personalDetails,
          phoneNumber: this.personal.phoneNumber,
          alternatePhoneNumber: this.personal.alternatePhoneNumber,
          guardianPhoneNumber: toNationalPhoneNumber(profile.personalDetails.guardianPhoneNumber) || null
        },
        educationDetails: { ...profile.educationDetails },
        learningNeeds: { ...learning, areas },
        availability: { ...profile.availability, preferredDays: [...profile.availability.preferredDays] }
      };
      this.startTime = profile.availability.startTime;
      this.endTime = profile.availability.endTime;
    } else {
      const responseAreas = (profile.teachingExpertise.areas ?? []).map(area => ({
        ...area,
        categoryId: (area.categoryId ?? '').trim(),
        subcategoryId: (area.subcategoryId ?? '').trim(),
        subcategoryIds: (area.subcategoryIds?.length
          ? area.subcategoryIds
          : (area.subcategoryId ? [area.subcategoryId] : [])
        ).map(id => id.trim()).filter(Boolean)
      }));
      this.teacher = {
        personalDetails: {
          ...profile.personalDetails,
          phoneNumber: this.personal.phoneNumber,
          alternatePhoneNumber: this.personal.alternatePhoneNumber
        },
        educationDetails: { ...profile.educationDetails },
        teachingExpertise: { ...profile.teachingExpertise, areas: responseAreas },
        availability: { ...profile.availability, availableDays: [...profile.availability.availableDays] }
      };
      this.resetExperienceYearsControls();
      this.startTime = profile.availability.startTime;
      this.endTime = profile.availability.endTime;
    }
  }

  private handleLoadedProfile(profile: StudentProfile | TeacherProfile): void {
    this.existing = profile;
    this.populate(profile);
    if ('learningNeeds' in profile) {
      this.student.learningNeeds.areas.forEach((area, index) => {
        if (area.categoryId) this.loadStudentSubcategories(index, area.categoryId);
      });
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

  private hasDuplicateStudentAreas(): boolean {
    const ids = this.student.learningNeeds.areas.map(area => area.categoryId.trim()).filter(Boolean);
    return new Set(ids).size !== ids.length;
  }

  private hasDuplicateTeacherAreas(): boolean {
    const ids = this.teacher.teachingExpertise.areas.map(area => area.categoryId.trim()).filter(Boolean);
    return new Set(ids).size !== ids.length;
  }

  private normalizeStudentAreas(): boolean {
    const areas = this.student.learningNeeds.areas
      .map(area => ({
        ...area,
        categoryId: area.categoryId.trim(),
        subcategoryIds: [...new Set((area.subcategoryIds ?? []).map(id => id.trim()).filter(Boolean))]
      }))
      .filter(area => area.categoryId);
    if (!areas.length || areas.some(area => !area.subcategoryIds.length)) return false;
    if (new Set(areas.map(area => area.categoryId)).size !== areas.length) return false;
    if (areas.some(area => new Set(area.subcategoryIds).size !== area.subcategoryIds.length)) return false;
    this.student.learningNeeds.areas = areas;
    this.syncLegacyStudentSelection();
    const first = areas[0];
    this.student.learningNeeds.categoryId = first.categoryId;
    this.student.learningNeeds.subcategoryId = first.subcategoryIds[0];
    this.student.learningNeeds.categoryName = this.categoryName(first.categoryId);
    this.student.learningNeeds.subcategoryName =
      this.studentSubjectNames(first)[0] ?? first.subcategoryIds[0];
    areas.forEach(area => {
      area.categoryName = this.categoryName(area.categoryId);
      area.subcategoryNames = this.studentSubjectNames(area);
      area.subcategoryName = area.subcategoryNames[0] ?? area.subcategoryIds[0];
    });
    return true;
  }

  private normalizeTeacherAreas(): boolean {
    const areas = this.teacher.teachingExpertise.areas
      .map(area => ({
        ...area,
        categoryId: area.categoryId.trim(),
        subcategoryId: area.subcategoryId.trim(),
        subcategoryIds: [...new Set((area.subcategoryIds ?? []).map(id => id.trim()).filter(Boolean))]
      }))
      .filter(area => area.categoryId);
    if (!areas.length || areas.some(area => !area.subcategoryIds.length)) return false;
    if (new Set(areas.map(area => area.categoryId)).size !== areas.length) return false;
    if (areas.some(area => new Set(area.subcategoryIds).size !== area.subcategoryIds.length)) return false;
    areas.forEach(area => {
      area.subcategoryId = area.subcategoryIds[0];
      area.categoryName = this.categoryName(area.categoryId);
      area.subcategoryName = this.teacherSubjectNames(area)[0] ?? area.subcategoryId;
      area.subcategoryNames = this.teacherSubjectNames(area);
    });
    this.teacher.teachingExpertise.areas = areas;
    return true;
  }

  private createExperienceControl(value: number | null): FormControl<number | null> {
    return new FormControl(value !== null && Number.isFinite(value) ? value : null, {
      validators: [Validators.required, yearsOfExperienceValidator]
    });
  }

  private resetExperienceYearsControls(): void {
    this.experienceYearsControls.clear();
    this.teacher.teachingExpertise.areas.forEach(area => {
      this.experienceYearsControls.push(this.createExperienceControl(area.experienceYears));
    });
    this.experienceSubmitted = false;
  }

  private syncPersonalDetails(): void {
    if (this.isStudent) {
      this.student.personalDetails = {
        ...this.student.personalDetails,
        ...this.personal,
        phoneNumber: withIndiaCountryCode(this.personal.phoneNumber.trim()),
        alternatePhoneNumber: this.personal.alternatePhoneNumber?.trim()
          ? withIndiaCountryCode(this.personal.alternatePhoneNumber.trim())
          : null,
        guardianPhoneNumber: this.student.personalDetails.guardianPhoneNumber?.trim()
          ? withIndiaCountryCode(this.student.personalDetails.guardianPhoneNumber.trim())
          : null
      };
      return;
    }
    this.teacher.personalDetails = {
      ...this.personal,
      phoneNumber: withIndiaCountryCode(this.personal.phoneNumber.trim()),
      alternatePhoneNumber: this.personal.alternatePhoneNumber?.trim()
        ? withIndiaCountryCode(this.personal.alternatePhoneNumber.trim())
        : null
    };
  }

  private toggleValue(values: string[], value: string): string[] {
    return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
  }
}

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { StudentProfile, TeacherProfile } from '../core/api.models';
import { ProfileOverviewComponent } from './profile-overview.component';

describe('ProfileOverviewComponent', () => {
  let api: { getOwnProfile: jasmine.Spy };

  beforeEach(async () => {
    api = { getOwnProfile: jasmine.createSpy('getOwnProfile') };
    await TestBed.configureTestingModule({
      imports: [ProfileOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api }
      ]
    }).compileComponents();
  });

  it('shows student profile data in read-only cards', () => {
    const profile: StudentProfile = {
      profileId: 'student-profile-1',
      profileStatus: 'APPROVED',
      version: 2,
      rejectionReason: null,
      personalDetails: {
        fullName: 'Ananya Sharma',
        email: 'ananya@example.com',
        phoneNumber: '+919876543210',
        alternatePhoneNumber: null,
        address: 'Hyderabad',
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
        categoryId: 'math',
        subcategoryId: 'algebra',
        areas: [{ categoryId: 'math', subcategoryIds: ['algebra'] }],
        description: 'Help with algebra',
        preferredLearningMode: 'ONLINE',
        jobPreparationInterests: [],
        sportsAndActivities: []
      },
      availability: {
        preferredDays: ['MONDAY'],
        preferredSession: 'EVENING',
        startTime: '18:00',
        endTime: '19:00',
        learningMode: 'ONLINE'
      }
    };
    api.getOwnProfile.and.returnValue(of(profile));

    const fixture = TestBed.createComponent(ProfileOverviewComponent);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Ananya Sharma');
    expect(page.textContent).toContain('Help with algebra');
    expect(page.textContent).toContain('Class 10');
    expect(page.querySelector('button')).toBeNull();
  });

  it('shows teacher expertise and availability in read-only cards', () => {
    const profile: TeacherProfile = {
      profileId: 'teacher-profile-1',
      profileStatus: 'APPROVED',
      version: 3,
      rejectionReason: null,
      personalDetails: {
        fullName: 'Ravi Kumar',
        email: 'ravi@example.com',
        phoneNumber: '+919876543210',
        alternatePhoneNumber: null,
        address: 'Hyderabad'
      },
      educationDetails: {
        highestQualification: 'M.Sc.',
        specialization: 'Mathematics',
        graduationYear: 2018
      },
      teachingExpertise: {
        areas: [{
          categoryId: 'math',
          subcategoryId: 'algebra',
          description: 'Concept-focused teaching',
          experienceYears: 5,
          classGrades: ['Class 10'],
          degreeCourses: [],
          degreeBranches: []
        }],
        teachingMode: 'ONLINE'
      },
      availability: {
        availableDays: ['MONDAY'],
        startTime: '18:00',
        endTime: '19:00',
        additionalTimeSlots: [],
        teachingMode: 'ONLINE'
      }
    };
    api.getOwnProfile.and.returnValue(of(profile));

    const fixture = TestBed.createComponent(ProfileOverviewComponent);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Ravi Kumar');
    expect(page.textContent).toContain('Concept-focused teaching');
    expect(page.textContent).toContain('Mathematics');
    expect(page.textContent).toContain('Class 10');
    expect(page.querySelector('button')).toBeNull();
  });
});

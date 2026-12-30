import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ProfileWizardComponent } from './profile-wizard.component';

describe('ProfileWizardComponent step navigation', () => {
  let router: { navigate: jasmine.Spy };
  let currentRole: 'STUDENT' | 'TEACHER';

  beforeEach(async () => {
    router = { navigate: jasmine.createSpy('navigate') };
    currentRole = 'STUDENT';

    await TestBed.configureTestingModule({
      imports: [ProfileWizardComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: {
          getCategories: jasmine.createSpy('getCategories').and.returnValue(of([])),
          getSubcategories: jasmine.createSpy('getSubcategories').and.returnValue(of([])),
          getOwnProfile: jasmine.createSpy('getOwnProfile').and.returnValue(of({})) 
        } },
        {
          provide: AuthService,
          useValue: {
            user: () => ({ fullName: 'Test Student', email: 'student@example.com', role: currentRole })
          }
        },
      ]
    }).compileComponents();
  });

  it('does not jump forward past invalid required fields', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;

    component.goToStep(3);

    expect(component.step).toBe(1);
    expect(component.error).toContain('Complete your name, email, phone number, and address');
  });

  it('validates completed steps before opening a later step', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;
    component.personal = {
      fullName: 'Test Student',
      email: 'student@example.com',
      phoneNumber: '9876543210',
      alternatePhoneNumber: null,
      address: 'Hyderabad'
    };

    component.goToStep(3);

    expect(component.step).toBe(3);
    expect(component.error).toBe('');
  });

  it('uses the shared email rule and rejects non-.com addresses', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;
    component.personal = {
      fullName: 'Test Student',
      email: 'student@example.org',
      phoneNumber: '9876543210',
      alternatePhoneNumber: null,
      address: 'Hyderabad'
    };

    component.nextStep();

    expect(component.step).toBe(1);
    expect(component.error).toBe('Enter a valid email address.');
  });

  it('rejects invalid primary and alternate phone numbers before continuing', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;
    component.personal = {
      fullName: 'Test Student',
      email: 'student@example.com',
      phoneNumber: '12345abc90',
      alternatePhoneNumber: null,
      address: 'Hyderabad'
    };

    component.nextStep();
    expect(component.step).toBe(1);
    expect(component.error).toContain('exactly 10 digits');

    component.personal.phoneNumber = '9876543210';
    component.personal.alternatePhoneNumber = '12345';
    component.nextStep();
    expect(component.step).toBe(1);
    expect(component.error).toContain('alternate phone number');
  });

  it('requires a valid guardian phone when a student profile is for a child', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;
    component.personal = {
      fullName: 'Test Student',
      email: 'student@example.com',
      phoneNumber: '9876543210',
      alternatePhoneNumber: null,
      address: 'Hyderabad'
    };
    component.student.personalDetails.profileFor = 'MY_CHILD';
    component.student.personalDetails.guardianPhoneNumber = '123';

    component.nextStep();

    expect(component.step).toBe(1);
    expect(component.error).toContain('guardian phone number');
  });

  it('does not continue the teacher step without years of experience', () => {
    currentRole = 'TEACHER';
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;
    component.step = 3;
    const area = component.teacher.teachingExpertise.areas[0];
    area.categoryId = 'category';
    area.subcategoryId = 'subject';
    area.subcategoryIds = ['subject'];
    area.description = 'Student-focused teaching approach';

    component.nextStep();

    expect(component.step).toBe(3);
    expect(component.error).toBe('Enter years of experience between 0 and 60 for each subject.');
    expect(component.experienceYearsControls.at(0).hasError('required')).toBeTrue();

    component.experienceYearsControls.at(0).setValue(0);
    component.nextStep();

    expect(component.step).toBe(4);
    expect(component.error).toBe('');
    expect(area.experienceYears).toBe(0);
  });

  it('blocks submission until all terms have been read', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.confirmed = true;
    component.termsRead = false;

    component.submitProfile();

    expect(component.busy).toBeFalse();
    expect(component.error).toBe('Read all terms and conditions before submission.');
  });

  it('supports one category with multiple subjects', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    const area = component.student.learningNeeds.areas[0];
    component.changeStudentCategory(0, '15');
    component.toggleStudentSubject(area, '227');
    component.toggleStudentSubject(area, '228');

    expect(area.subcategoryIds).toEqual(['227', '228']);
    expect(component.student.learningNeeds.categoryId).toBe('15');
    expect(component.student.learningNeeds.subcategoryId).toBe('227');
  });

  it('supports multiple categories with multiple subjects and prevents duplicates', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.changeStudentCategory(0, '15');
    component.toggleStudentSubject(component.student.learningNeeds.areas[0], '227');
    component.toggleStudentSubject(component.student.learningNeeds.areas[0], '228');
    component.addStudentLearningArea();
    component.changeStudentCategory(1, '16');
    component.toggleStudentSubject(component.student.learningNeeds.areas[1], '310');
    component.changeStudentCategory(1, '15');

    expect(component.student.learningNeeds.areas[1].categoryId).toBe('');
    expect(component.error).toBe('A category can only be added once.');
  });

  it('removes a student category and reindexes subject state', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.addStudentLearningArea();
    component.changeStudentCategory(0, '15');
    component.changeStudentCategory(1, '16');

    component.removeStudentLearningArea(0);

    expect(component.student.learningNeeds.areas.length).toBe(1);
    expect(component.student.learningNeeds.areas[0].categoryId).toBe('16');
  });

  it('clears student subjects when the category changes', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    const area = component.student.learningNeeds.areas[0];
    component.changeStudentCategory(0, '15');
    component.toggleStudentSubject(area, '227');
    component.changeStudentCategory(0, '16');

    expect(area.categoryId).toBe('16');
    expect(area.subcategoryIds).toEqual([]);
  });

  it('loads legacy API selections into edit state', () => {
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    (component as unknown as { populate(profile: unknown): void }).populate({
      profileId: 'p1',
      profileStatus: 'APPROVED',
      version: 1,
      rejectionReason: null,
      personalDetails: {
        fullName: 'Test Student', email: 'student@example.com', phoneNumber: '+919876543210',
        alternatePhoneNumber: null, address: 'Hyderabad', profileFor: 'MYSELF',
        guardianName: null, guardianPhoneNumber: null
      },
      educationDetails: {
        educationCategory: 'SCHOOL', educationLevel: 'SECONDARY', classGrade: 'Class 10',
        degree: null, branch: null, currentYearSemester: null, preferredLanguage: 'English'
      },
      learningNeeds: {
        categoryId: '15', categoryName: 'Degree', subcategoryId: '227',
        subcategoryName: 'B.Tech', areas: [], description: 'Legacy learning',
        preferredLearningMode: 'ONLINE', jobPreparationInterests: [], sportsAndActivities: []
      },
      availability: {
        preferredDays: ['MONDAY'], preferredSession: 'EVENING',
        startTime: '18:00', endTime: '19:00', learningMode: 'ONLINE'
      }
    });

    expect(component.student.learningNeeds.areas[0].categoryId).toBe('15');
    expect(component.student.learningNeeds.areas[0].subcategoryIds).toEqual(['227']);
  });
});

import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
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
        { provide: ApiService, useValue: {} },
        {
          provide: AuthService,
          useValue: {
            user: () => ({ fullName: 'Test Student', email: 'student@example.com', role: currentRole })
          }
        },
        { provide: Router, useValue: router }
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
    expect(component.error).toContain('valid phone number');

    component.personal.phoneNumber = '9876543210';
    component.personal.alternatePhoneNumber = '12345';
    component.nextStep();
    expect(component.step).toBe(1);
    expect(component.error).toContain('valid alternate phone number');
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
    expect(component.error).toContain('valid guardian phone number');
  });

  it('does not continue the teacher step without years of experience', () => {
    currentRole = 'TEACHER';
    const component = TestBed.createComponent(ProfileWizardComponent).componentInstance;
    component.loading = false;
    component.step = 3;
    const area = component.teacher.teachingExpertise.areas[0];
    area.categoryId = 'category';
    area.subcategoryId = 'subject';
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
});

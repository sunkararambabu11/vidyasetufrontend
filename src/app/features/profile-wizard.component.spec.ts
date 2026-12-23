import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ProfileWizardComponent } from './profile-wizard.component';

describe('ProfileWizardComponent step navigation', () => {
  let router: { navigate: jasmine.Spy };

  beforeEach(async () => {
    router = { navigate: jasmine.createSpy('navigate') };

    await TestBed.configureTestingModule({
      imports: [ProfileWizardComponent],
      providers: [
        { provide: ApiService, useValue: {} },
        {
          provide: AuthService,
          useValue: {
            user: () => ({ fullName: 'Test Student', email: 'student@example.com', role: 'STUDENT' })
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
      phoneNumber: '+919876543210',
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
});

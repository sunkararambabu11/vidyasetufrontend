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
});

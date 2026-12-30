import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from './api.config';
import { ApiService } from './api.service';
import { StudentProfilePayload } from './api.models';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('unwraps the catalog envelope from the backend contract', () => {
    let categoryName = '';
    api.getCategories().subscribe(categories => categoryName = categories[0].name);

    const request = http.expectOne(`${API_BASE_URL}/catalog/categories`);
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Categories retrieved successfully.',
      data: [{
        id: 'cat-1',
        code: 'MATH',
        name: 'Mathematics',
        description: '',
        active: true,
        createdAt: '',
        updatedAt: ''
      }]
    });

    expect(categoryName).toBe('Mathematics');
  });

  it('loads the signed-in profile through the shared role-aware profile route', () => {
    let profileName = '';
    api.getOwnProfile().subscribe(profile => profileName = profile.personalDetails.fullName);

    const request = http.expectOne(`${API_BASE_URL}/profiles/me`);
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Student profile retrieved successfully.',
      data: {
        profileId: 'profile-1',
        profileStatus: 'DRAFT',
        version: 1,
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
          categoryId: 'cat-1',
          subcategoryId: 'subject-1',
          areas: [{ categoryId: 'cat-1', subcategoryIds: ['subject-1'] }],
          description: 'Mathematics support',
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
      }
    });

    expect(profileName).toBe('Ananya Sharma');
  });

  it('sends profile updates with the current expected version and full payload', () => {
    const profile: StudentProfilePayload = {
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
        categoryId: 'cat-1',
        subcategoryId: 'subject-1',
        areas: [{ categoryId: 'cat-1', subcategoryIds: ['subject-1'] }],
        description: 'Mathematics support',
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

    api.updateStudentProfile(3, profile).subscribe();

    const request = http.expectOne(`${API_BASE_URL}/student/profile`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ expectedVersion: 3, profile });
    request.flush({
      success: true,
      message: 'Student profile saved as a draft.',
      data: { ...profile, profileId: 'profile-1', profileStatus: 'DRAFT', version: 4, rejectionReason: null }
    });

    api.updateAdminStudentProfile('student-1', 6, profile).subscribe();
    const adminRequest = http.expectOne(`${API_BASE_URL}/admin/profiles/students/student-1`);
    expect(adminRequest.request.method).toBe('PUT');
    expect(adminRequest.request.body).toEqual({ expectedVersion: 6, profile });
    adminRequest.flush({
      success: true,
      message: 'Student profile saved as a draft.',
      data: { ...profile, profileId: 'student-1', profileStatus: 'DRAFT', version: 7, rejectionReason: null }
    });
  });

  it('submits admin-edited student profiles using the latest version', () => {
    api.submitAdminStudentProfile('student-1', 7).subscribe();

    const request = http.expectOne(`${API_BASE_URL}/admin/profiles/students/student-1/submit`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ expectedVersion: 7 });
    request.flush({ success: true, message: 'Student profile submitted.', data: {} });
  });

  it('submits admin-edited teacher profiles using the latest version', () => {
    api.submitAdminTeacherProfile('teacher-1', 7).subscribe();

    const request = http.expectOne(`${API_BASE_URL}/admin/profiles/teachers/teacher-1/submit`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ expectedVersion: 7 });
    request.flush({ success: true, message: 'Teacher profile submitted.', data: {} });
  });

  it('sends an approval decision without a rejection reason', () => {
    api.reviewAdminProfile('students', 'student-1', 8, 'APPROVE').subscribe();

    const request = http.expectOne(`${API_BASE_URL}/admin/profiles/students/student-1/review`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ expectedVersion: 8, decision: 'APPROVE' });
    request.flush({ success: true, message: 'Student profile approved.', data: {} });
  });

  it('includes a rejection reason when rejecting a profile', () => {
    api.reviewAdminProfile('teachers', 'teacher-1', 8, 'REJECT', 'Please update your subjects.').subscribe();

    const request = http.expectOne(`${API_BASE_URL}/admin/profiles/teachers/teacher-1/review`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      expectedVersion: 8,
      decision: 'REJECT',
      rejectionReason: 'Please update your subjects.'
    });
    request.flush({ success: true, message: 'Teacher profile rejected.', data: {} });
  });

  it('updates admin passwords using any one supported account identifier', () => {
    const requests = [
      { email: 'user@example.com', newPassword: 'NewPassword@123', confirmPassword: 'NewPassword@123' },
      { userId: 'user-1', newPassword: 'NewPassword@123', confirmPassword: 'NewPassword@123' },
      { profileId: 'profile-1', newPassword: 'NewPassword@123', confirmPassword: 'NewPassword@123' }
    ];

    for (const body of requests) {
      api.updateAdminUserPassword(body).subscribe();
      const request = http.expectOne(`${API_BASE_URL}/admin/users/password`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(body);
      request.flush({ success: true, message: 'Password updated.', data: null });
    }
  });
});

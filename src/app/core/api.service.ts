import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from './api.config';
import {
  Announcement,
  AdminUserPasswordRequest,
  ApiEnvelope,
  Category,
  DirectoryTeacher,
  DirectoryTeacherDetails,
  LoginResponse,
  ProfileSummary,
  RegistrationRequest,
  StudentProfile,
  StudentProfilePayload,
  Subcategory,
  TeacherProfile,
  TeacherProfilePayload,
  TeacherReview,
  TeacherReviewFeed,
  UserResponse
} from './api.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly root = API_BASE_URL;

  register(request: RegistrationRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.root}/auth/register`, request);
  }

  verifyRegistration(email: string, code: string): Observable<void> {
    return this.http.post<void>(`${this.root}/auth/verify-registration`, { email, code });
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.root}/auth/login`, { email, password });
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${this.root}/auth/forgot-password`, { email });
  }

  resetPasswordWithToken(token: string, newPassword: string, confirmPassword: string): Observable<void> {
    return this.http.post<void>(`${this.root}/auth/reset-password-token`, { token, newPassword, confirmPassword });
  }

  refresh(refreshToken: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.root}/auth/refresh`, { refreshToken });
  }

  getAuthProfile(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.root}/auth/profile`);
  }

  resetPassword(currentPassword: string, newPassword: string, confirmPassword: string): Observable<void> {
    return this.http.post<void>(`${this.root}/auth/reset-password`, {
      currentPassword,
      newPassword,
      confirmPassword
    });
  }

  updateAdminUserPassword(request: AdminUserPasswordRequest): Observable<void> {
    return this.unwrap(this.http.post<ApiEnvelope<void>>(`${this.root}/admin/users/password`, request));
  }

  getCategories(): Observable<Category[]> {
    return this.unwrap(this.http.get<ApiEnvelope<Category[]>>(`${this.root}/catalog/categories`));
  }

  getSubcategories(categoryId: string): Observable<Subcategory[]> {
    const params = new HttpParams().set('categoryId', categoryId);
    return this.unwrap(this.http.get<ApiEnvelope<Subcategory[]>>(`${this.root}/catalog/subcategories`, { params }));
  }

  createCategory(request: { code: string; name: string; description: string }): Observable<Category> {
    return this.unwrap(this.http.post<ApiEnvelope<Category>>(`${this.root}/admin/catalog/categories`, request));
  }

  updateCategory(id: string, request: { code: string; name: string; description: string }): Observable<Category> {
    return this.unwrap(this.http.put<ApiEnvelope<Category>>(`${this.root}/admin/catalog/categories/${encodeURIComponent(id)}`, request));
  }

  setCategoryStatus(id: string, active: boolean): Observable<Category> {
    return this.unwrap(this.http.patch<ApiEnvelope<Category>>(
      `${this.root}/admin/catalog/categories/${encodeURIComponent(id)}/status`, { active }
    ));
  }

  createSubcategory(request: { categoryId: string; code: string; name: string; description: string }): Observable<Subcategory> {
    return this.unwrap(this.http.post<ApiEnvelope<Subcategory>>(`${this.root}/admin/catalog/subcategories`, request));
  }

  updateSubcategory(id: string, request: { categoryId: string; code: string; name: string; description: string }): Observable<Subcategory> {
    return this.unwrap(this.http.put<ApiEnvelope<Subcategory>>(`${this.root}/admin/catalog/subcategories/${encodeURIComponent(id)}`, request));
  }

  setSubcategoryStatus(id: string, active: boolean): Observable<Subcategory> {
    return this.unwrap(this.http.patch<ApiEnvelope<Subcategory>>(
      `${this.root}/admin/catalog/subcategories/${encodeURIComponent(id)}/status`, { active }
    ));
  }

  getStudentProfile(): Observable<StudentProfile> {
    return this.unwrap(this.http.get<ApiEnvelope<StudentProfile>>(`${this.root}/student/profile`));
  }

  createStudentProfile(profile: StudentProfilePayload): Observable<StudentProfile> {
    return this.unwrap(this.http.post<ApiEnvelope<StudentProfile>>(`${this.root}/student/profile`, profile));
  }

  updateStudentProfile(expectedVersion: number, profile: StudentProfilePayload): Observable<StudentProfile> {
    return this.unwrap(this.http.put<ApiEnvelope<StudentProfile>>(`${this.root}/student/profile`, { expectedVersion, profile }));
  }

  getTeacherProfile(): Observable<TeacherProfile> {
    return this.unwrap(this.http.get<ApiEnvelope<TeacherProfile>>(`${this.root}/teacher/profile`));
  }

  createTeacherProfile(profile: TeacherProfilePayload): Observable<TeacherProfile> {
    return this.unwrap(this.http.post<ApiEnvelope<TeacherProfile>>(`${this.root}/teacher/profile`, profile));
  }

  updateTeacherProfile(expectedVersion: number, profile: TeacherProfilePayload): Observable<TeacherProfile> {
    return this.unwrap(this.http.put<ApiEnvelope<TeacherProfile>>(`${this.root}/teacher/profile`, { expectedVersion, profile }));
  }

  submitProfile(expectedVersion: number): Observable<StudentProfile | TeacherProfile> {
    return this.unwrap(this.http.post<ApiEnvelope<StudentProfile | TeacherProfile>>(
      `${this.root}/profiles/submit`, { expectedVersion }
    ));
  }

  getOwnProfile(): Observable<StudentProfile | TeacherProfile> {
    return this.unwrap(this.http.get<ApiEnvelope<StudentProfile | TeacherProfile>>(`${this.root}/profiles/me`));
  }

  getStudentProfiles(status: string, limit = 50, offset = 0): Observable<ProfileSummary[]> {
    return this.getAdminProfiles('students', status, limit, offset);
  }

  getTeacherProfiles(status: string, limit = 50, offset = 0): Observable<ProfileSummary[]> {
    return this.getAdminProfiles('teachers', status, limit, offset);
  }

  getAdminStudentProfile(profileId: string): Observable<StudentProfile> {
    return this.unwrap(this.http.get<ApiEnvelope<StudentProfile>>(
      `${this.root}/admin/profiles/students/${encodeURIComponent(profileId)}`
    ));
  }

  getAdminTeacherProfile(profileId: string): Observable<TeacherProfile> {
    return this.unwrap(this.http.get<ApiEnvelope<TeacherProfile>>(
      `${this.root}/admin/profiles/teachers/${encodeURIComponent(profileId)}`
    ));
  }

  updateAdminStudentProfile(profileId: string, expectedVersion: number, profile: StudentProfilePayload): Observable<StudentProfile> {
    return this.unwrap(this.http.put<ApiEnvelope<StudentProfile>>(
      `${this.root}/admin/profiles/students/${encodeURIComponent(profileId)}`, { expectedVersion, profile }
    ));
  }

  submitAdminStudentProfile(profileId: string, expectedVersion: number): Observable<StudentProfile> {
    return this.unwrap(this.http.post<ApiEnvelope<StudentProfile>>(
      `${this.root}/admin/profiles/students/${encodeURIComponent(profileId)}/submit`, { expectedVersion }
    ));
  }

  updateAdminTeacherProfile(profileId: string, expectedVersion: number, profile: TeacherProfilePayload): Observable<TeacherProfile> {
    return this.unwrap(this.http.put<ApiEnvelope<TeacherProfile>>(
      `${this.root}/admin/profiles/teachers/${encodeURIComponent(profileId)}`, { expectedVersion, profile }
    ));
  }

  submitAdminTeacherProfile(profileId: string, expectedVersion: number): Observable<TeacherProfile> {
    return this.unwrap(this.http.post<ApiEnvelope<TeacherProfile>>(
      `${this.root}/admin/profiles/teachers/${encodeURIComponent(profileId)}/submit`, { expectedVersion }
    ));
  }

  reviewAdminProfile(
    type: 'students' | 'teachers',
    profileId: string,
    expectedVersion: number,
    decision: 'APPROVE' | 'REJECT',
    rejectionReason?: string
  ): Observable<StudentProfile | TeacherProfile> {
    const body = rejectionReason
      ? { expectedVersion, decision, rejectionReason }
      : { expectedVersion, decision };
    return this.unwrap(this.http.post<ApiEnvelope<StudentProfile | TeacherProfile>>(
      `${this.root}/admin/profiles/${type}/${encodeURIComponent(profileId)}/review`,
      body
    ));
  }

  deleteAdminProfile(type: 'students' | 'teachers', profileId: string, expectedVersion: number): Observable<void> {
    const params = new HttpParams().set('expectedVersion', expectedVersion);
    return this.unwrap(this.http.delete<ApiEnvelope<void>>(
      `${this.root}/admin/profiles/${type}/${encodeURIComponent(profileId)}`, { params }
    ));
  }

  getTeachers(limit = 50, offset = 0): Observable<DirectoryTeacher[]> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);
    return this.unwrap(this.http.get<ApiEnvelope<DirectoryTeacher[]>>(`${this.root}/teachers`, { params }));
  }

  getTeacherDetails(profileId: string): Observable<DirectoryTeacherDetails> {
    return this.unwrap(this.http.get<ApiEnvelope<DirectoryTeacherDetails>>(
      `${this.root}/teachers/${encodeURIComponent(profileId)}`
    ));
  }

  getTeacherReviews(profileId: string, limit = 50, offset = 0): Observable<TeacherReviewFeed> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);
    return this.unwrap(this.http.get<ApiEnvelope<TeacherReviewFeed>>(
      `${this.root}/teachers/${encodeURIComponent(profileId)}/reviews`, { params }
    ));
  }

  getMyTeacherReview(profileId: string): Observable<TeacherReview> {
    return this.unwrap(this.http.get<ApiEnvelope<TeacherReview>>(
      `${this.root}/teachers/${encodeURIComponent(profileId)}/reviews/me`
    ));
  }

  createTeacherReview(profileId: string, rating: number, reviewText: string): Observable<TeacherReview> {
    return this.unwrap(this.http.post<ApiEnvelope<TeacherReview>>(
      `${this.root}/teachers/${encodeURIComponent(profileId)}/reviews`, { rating, reviewText }
    ));
  }

  updateMyTeacherReview(profileId: string, rating: number, reviewText: string): Observable<TeacherReview> {
    return this.unwrap(this.http.put<ApiEnvelope<TeacherReview>>(
      `${this.root}/teachers/${encodeURIComponent(profileId)}/reviews/me`, { rating, reviewText }
    ));
  }

  getAnnouncements(limit = 50, offset = 0): Observable<Announcement[]> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);
    return this.unwrap(this.http.get<ApiEnvelope<Announcement[]>>(`${this.root}/announcements`, { params }));
  }

  createAnnouncement(description: string): Observable<Announcement> {
    return this.unwrap(this.http.post<ApiEnvelope<Announcement>>(
      `${this.root}/admin/announcements`, { description }
    ));
  }

  updateAnnouncement(announcementId: string, description: string): Observable<Announcement> {
    return this.unwrap(this.http.put<ApiEnvelope<Announcement>>(
      `${this.root}/admin/announcements/${encodeURIComponent(announcementId)}`, { description }
    ));
  }

  deleteAnnouncement(announcementId: string): Observable<void> {
    return this.unwrap(this.http.delete<ApiEnvelope<void>>(
      `${this.root}/admin/announcements/${encodeURIComponent(announcementId)}`
    ));
  }

  private getAdminProfiles(type: 'students' | 'teachers', status: string, limit: number, offset: number): Observable<ProfileSummary[]> {
    const params = new HttpParams().set('status', status).set('limit', limit).set('offset', offset);
    return this.unwrap(this.http.get<ApiEnvelope<ProfileSummary[]>>(
      `${this.root}/admin/profiles/${type}`, { params }
    ));
  }

  private unwrap<T>(request: Observable<ApiEnvelope<T>>): Observable<T> {
    return request.pipe(map(response => {
      if (!response.success) {
        throw new Error(response.message || 'The API request failed.');
      }
      return response.data;
    }));
  }
}

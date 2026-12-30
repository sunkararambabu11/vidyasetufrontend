export type UserRole = 'ADMIN' | 'STUDENT' | 'TEACHER';
export interface RegistrationRequest {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'STUDENT' | 'TEACHER';
}
export type ProfileStatus = 'DRAFT' | 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phoneNumber?: string | null;
}

export type AdminUserPasswordRequest = {
  newPassword: string;
  confirmPassword: string;
} & (
  | { profileId: string }
  | { userId: string }
  | { email: string }
);

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subcategory extends Category {
  categoryId: string;
}

export interface LearningArea {
  categoryId: string;
  categoryName?: string;
  subcategoryId?: string;
  subcategoryIds?: string[];
  subcategoryName?: string;
  subcategoryNames?: string[];
}

export interface TeachingArea extends LearningArea {
  subcategoryId: string;
  subcategoryIds?: string[];
  description: string;
  experienceYears: number;
  classGrades: string[];
  degreeCourses: string[];
  degreeBranches: string[];
}

export interface StudentProfilePayload {
  personalDetails: {
    fullName: string;
    email: string;
    phoneNumber: string;
    alternatePhoneNumber: string | null;
    address: string;
    profileFor: 'MYSELF' | 'MY_CHILD';
    guardianName: string | null;
    guardianPhoneNumber: string | null;
  };
  educationDetails: {
    educationCategory: string;
    educationLevel: string;
    classGrade: string;
    degree: string | null;
    branch: string | null;
    currentYearSemester: string | null;
    preferredLanguage: string;
  };
  learningNeeds: {
    categoryId: string;
    categoryName?: string;
    subcategoryId: string;
    subcategoryName?: string;
    areas: LearningArea[];
    description: string;
    preferredLearningMode: string;
    jobPreparationInterests: string[];
    sportsAndActivities: string[];
  };
  availability: {
    preferredDays: string[];
    preferredSession: string;
    startTime: string;
    endTime: string;
    learningMode: string;
  };
}

export interface StudentProfile extends StudentProfilePayload {
  profileId: string;
  profileStatus: ProfileStatus;
  version: number;
  rejectionReason: string | null;
}

export interface TeacherProfilePayload {
  personalDetails: {
    fullName: string;
    email: string;
    phoneNumber: string;
    alternatePhoneNumber: string | null;
    address: string;
  };
  educationDetails: {
    highestQualification: string;
    specialization: string;
    graduationYear: number;
  };
  teachingExpertise: {
    areas: TeachingArea[];
    teachingMode: string;
  };
  availability: {
    availableDays: string[];
    startTime: string;
    endTime: string;
    additionalTimeSlots: Array<{ startTime: string; endTime: string }>;
    teachingMode: string;
  };
}

export interface TeacherProfile extends TeacherProfilePayload {
  profileId: string;
  profileStatus: ProfileStatus;
  version: number;
  rejectionReason: string | null;
}

export interface ProfileSummary {
  profileId: string;
  fullName?: string;
  userId: string;
  profileStatus: ProfileStatus;
  version: number;
  updatedAt: string;
}

export interface DirectoryTeacher {
  profileId: string;
  fullName: string;
  highestQualification: string;
  specialization: string;
  teachingExpertise: TeacherProfilePayload['teachingExpertise'];
  averageRating: number;
  reviewCount: number;
}

export interface DirectoryTeacherDetails {
  profileId: string;
  fullName: string;
  educationDetails: TeacherProfilePayload['educationDetails'];
  teachingExpertise: TeacherProfilePayload['teachingExpertise'];
  availability: TeacherProfilePayload['availability'];
  averageRating: number;
  reviewCount: number;
}

export interface TeacherReview {
  reviewId: string;
  teacherProfileId: string;
  rating: number;
  reviewText: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherReviewFeed {
  averageRating: number;
  reviewCount: number;
  reviews: TeacherReview[];
}

export interface Announcement {
  announcementId: string;
  description: string;
  createdAt: string;
}

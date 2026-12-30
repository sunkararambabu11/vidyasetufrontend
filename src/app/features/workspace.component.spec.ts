import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Announcement, StudentProfile } from '../core/api.models';
import { AuthService } from '../core/auth.service';
import { WorkspaceComponent } from './workspace.component';
import { WorkspaceLayoutComponent } from '../layout/workspace-layout.component';
import { ApplicationState } from '../service/application.state';
import { of, Subject } from 'rxjs';

describe('WorkspaceComponent', () => {
  let auth: { user: jasmine.Spy; logout: jasmine.Spy };
  let router: {
    navigate: jasmine.Spy;
    events: ReturnType<typeof of>;
    routerState: { snapshot: { root: { data: object; firstChild: null } } };
  };
  let api: {
    deleteAnnouncement: jasmine.Spy;
    getAnnouncements: jasmine.Spy;
    updateAdminUserPassword: jasmine.Spy;
  };

  beforeEach(async () => {
    auth = {
      user: jasmine.createSpy('user').and.returnValue({
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }),
      logout: jasmine.createSpy('logout')
    };
    router = {
      navigate: jasmine.createSpy('navigate'),
      events: of(),
      routerState: { snapshot: { root: { data: {}, firstChild: null } } }
    };
    api = {
      deleteAnnouncement: jasmine.createSpy('deleteAnnouncement').and.returnValue(of(undefined)),
      getAnnouncements: jasmine.createSpy('getAnnouncements').and.returnValue(of([])),
      updateAdminUserPassword: jasmine.createSpy('updateAdminUserPassword').and.returnValue(of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [WorkspaceComponent, WorkspaceLayoutComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } }
        }
      ]
    }).compileComponents();
  });

  it('keeps the session when logout is canceled', () => {
    const component = TestBed.createComponent(WorkspaceComponent).componentInstance;

    component.requestLogout();
    component.cancelLogout();

    expect(component.showLogoutConfirm).toBeFalse();
    expect(auth.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('logs out and navigates to login after confirmation', () => {
    const component = TestBed.createComponent(WorkspaceComponent).componentInstance;

    component.requestLogout();
    component.confirmLogout();

    expect(component.showLogoutConfirm).toBeFalse();
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('keeps an announcement when deletion is canceled', () => {
    const component = TestBed.createComponent(WorkspaceComponent).componentInstance;
    const announcement: Announcement = {
      announcementId: 'announcement-1',
      description: 'School update',
      createdAt: '2026-12-22T10:00:00Z'
    };

    component.removeAnnouncement(announcement);
    component.cancelRemoveAnnouncement();

    expect(component.announcementToDelete).toBeNull();
    expect(api.deleteAnnouncement).not.toHaveBeenCalled();
  });

  it('deletes an announcement after confirmation', () => {
    const component = TestBed.createComponent(WorkspaceComponent).componentInstance;
    const announcement: Announcement = {
      announcementId: 'announcement-1',
      description: 'School update',
      createdAt: '2026-12-22T10:00:00Z'
    };

    component.removeAnnouncement(announcement);
    component.confirmRemoveAnnouncement();

    expect(api.deleteAnnouncement).toHaveBeenCalledWith('announcement-1');
    expect(api.getAnnouncements).toHaveBeenCalled();
    expect(component.announcementToDelete).toBeNull();
  });

  it('keeps the announcement confirmation busy until deletion finishes', () => {
    const component = TestBed.createComponent(WorkspaceComponent).componentInstance;
    const request = new Subject<void>();
    api.deleteAnnouncement.and.returnValue(request);
    component.removeAnnouncement({
      announcementId: 'announcement-1',
      description: 'School update',
      createdAt: '2026-12-22T10:00:00Z'
    });

    component.confirmRemoveAnnouncement();
    component.confirmRemoveAnnouncement();
    expect(component.deletingAnnouncement).toBeTrue();
    expect(component.announcementToDelete).not.toBeNull();
    expect(api.deleteAnnouncement).toHaveBeenCalledTimes(1);

    request.next();
    request.complete();
    expect(component.deletingAnnouncement).toBeFalse();
    expect(component.announcementToDelete).toBeNull();
  });

  it('opens the shared confirmation before editing an approved profile', () => {
    const component = TestBed.createComponent(WorkspaceComponent).componentInstance;
    component.profile = {
      profileId: 'profile-1',
      profileStatus: 'APPROVED',
      version: 1,
      rejectionReason: null,
      personalDetails: {
        fullName: 'Test Student',
        email: 'student@example.com',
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
        categoryId: 'category-1',
        subcategoryId: 'subject-1',
        areas: [{ categoryId: 'category-1', subcategoryIds: ['subject-1'] }],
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
    } satisfies StudentProfile;

    component.openProfileEditor();
    const layoutState = TestBed.inject(ApplicationState);
    expect(layoutState.approvedProfileUpdateConfirmationOpen()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();

    layoutState.closeApprovedProfileUpdateConfirmation();
    expect(layoutState.approvedProfileUpdateConfirmationOpen()).toBeFalse();
  });

  it('opens the read-only overview and closes the shared update prompt', () => {
    const layoutState = TestBed.inject(ApplicationState);
    layoutState.openApprovedProfileUpdateConfirmation();
    const component = TestBed.createComponent(WorkspaceLayoutComponent).componentInstance;

    component.openProfileOverview();

    expect(layoutState.approvedProfileUpdateConfirmationOpen()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/profile']);
  });
});

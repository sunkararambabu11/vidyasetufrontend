import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Announcement } from '../core/api.models';
import { AuthService } from '../core/auth.service';
import { WorkspaceComponent } from './workspace.component';
import { of } from 'rxjs';

describe('WorkspaceComponent logout confirmation', () => {
  let auth: { user: jasmine.Spy; logout: jasmine.Spy };
  let router: { navigate: jasmine.Spy };
  let api: { deleteAnnouncement: jasmine.Spy; getAnnouncements: jasmine.Spy };

  beforeEach(async () => {
    auth = {
      user: jasmine.createSpy('user').and.returnValue({
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'STUDENT'
      }),
      logout: jasmine.createSpy('logout')
    };
    router = { navigate: jasmine.createSpy('navigate') };
    api = {
      deleteAnnouncement: jasmine.createSpy('deleteAnnouncement').and.returnValue(of(undefined)),
      getAnnouncements: jasmine.createSpy('getAnnouncements').and.returnValue(of([]))
    };

    await TestBed.configureTestingModule({
      imports: [WorkspaceComponent],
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
});

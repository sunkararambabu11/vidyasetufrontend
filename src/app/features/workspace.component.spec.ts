import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { WorkspaceComponent } from './workspace.component';

describe('WorkspaceComponent logout confirmation', () => {
  let auth: { user: jasmine.Spy; logout: jasmine.Spy };
  let router: { navigate: jasmine.Spy };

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

    await TestBed.configureTestingModule({
      imports: [WorkspaceComponent],
      providers: [
        { provide: ApiService, useValue: {} },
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
});

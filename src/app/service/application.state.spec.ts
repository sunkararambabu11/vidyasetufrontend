import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApplicationState } from './application.state';

describe('ApplicationState', () => {
  beforeEach(() => {
    localStorage.setItem('vidya-setu.theme', 'light');
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    localStorage.removeItem('vidya-setu.theme');
    document.documentElement.removeAttribute('data-theme');
  });

  it('toggles and persists the selected theme', () => {
    const state = TestBed.inject(ApplicationState);

    state.toggle();

    expect(state.theme()).toBe('dark');
    expect(localStorage.getItem('vidya-setu.theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});

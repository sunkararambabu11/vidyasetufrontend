import { TestBed } from '@angular/core/testing';
import { ThemeState } from './theme.state';

describe('ThemeState', () => {
  beforeEach(() => {
    localStorage.setItem('vidya-setu.theme', 'light');
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem('vidya-setu.theme');
    document.documentElement.removeAttribute('data-theme');
  });

  it('toggles and persists the selected theme', () => {
    const state = TestBed.inject(ThemeState);

    state.toggle();

    expect(state.theme()).toBe('dark');
    expect(localStorage.getItem('vidya-setu.theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});

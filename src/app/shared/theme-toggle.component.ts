import { Component, inject } from '@angular/core';
import { ThemeState } from '../core/theme.state';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  template: `
    <button
      type="button"
      class="theme-toggle"
      [attr.aria-label]="theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'"
      [attr.title]="theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'"
      (click)="theme.toggle()">
      <span aria-hidden="true">{{ theme.isDark() ? '☀' : '☾' }}</span>
      <span>{{ theme.isDark() ? 'Light' : 'Dark' }}</span>
    </button>
  `
})
export class ThemeToggleComponent {
  readonly theme = inject(ThemeState);
}

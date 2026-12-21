import { Component, inject } from '@angular/core';
import { ThemeState } from '../core/theme.state';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  templateUrl: './theme-toggle.component.html'
})
export class ThemeToggleComponent {
  readonly theme = inject(ThemeState);
}

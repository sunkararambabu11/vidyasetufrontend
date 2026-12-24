import { Component, inject } from '@angular/core';
import { ApplicationState } from '../service/application.state';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  templateUrl: './theme-toggle.component.html'
})
export class ThemeToggleComponent {
  readonly theme = inject(ApplicationState);
}

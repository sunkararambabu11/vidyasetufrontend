import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';

@Component({
  selector: 'header[app-header]',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent],
  templateUrl: './header.component.html'
})
export class HeaderComponent {}

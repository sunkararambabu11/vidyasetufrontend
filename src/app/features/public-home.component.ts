import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';

@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent],
  templateUrl: './public-home.component.html'
})
export class PublicHomeComponent {}

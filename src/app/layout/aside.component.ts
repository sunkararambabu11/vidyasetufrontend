import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApplicationState } from '../service/application.state';

@Component({
  selector: 'aside[app-aside]',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './aside.component.html'
})
export class AsideComponent {
  readonly layoutState = inject(ApplicationState);
  readonly sidebar = this.layoutState;

  @Input() isAdmin = false;
  @Input() isStudent = false;
  @Input() userName = '';
  @Input() adminSection = 'pending';
  @Output() profileOverview = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'VS';
  }
}

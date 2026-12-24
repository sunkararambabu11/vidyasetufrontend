import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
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
  private readonly router = inject(Router);

  @Input() isAdmin = false;
  @Input() isStudent = false;
  @Input() userName = '';
  @Input() adminSection = 'pending';
  @Input() profileApproved = false;
  @Input() profileStatusError = '';
  @Input() paymentOpen = false;
  @Output() profileOverview = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();
  @Output() retryProfileStatus = new EventEmitter<void>();
  @Output() paymentRequested = new EventEmitter<void>();

  get profileActive(): boolean {
    return this.router.isActive('/profile', {
      paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored'
    });
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'VS';
  }
}

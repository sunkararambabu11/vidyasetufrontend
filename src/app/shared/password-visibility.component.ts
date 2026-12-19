import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-password-visibility',
  standalone: true,
  template: `
    <button
      type="button"
      class="password-visibility"
      [attr.aria-label]="visible ? 'Hide password' : 'Show password'"
      [attr.title]="visible ? 'Hide password' : 'Show password'"
      [attr.aria-pressed]="visible"
      (click)="visibilityChange.emit(!visible)">
      @if (visible) {
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 9 4.1 10 7a11 11 0 0 1-3.1 4.4M6.2 6.2C3.9 7.6 2.5 9.8 2 12c.5 1.5 1.7 3.4 3.5 4.8A10.7 10.7 0 0 0 12 19c1.2 0 2.4-.2 3.4-.6"></path>
        </svg>
      } @else {
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      }
    </button>
  `
})
export class PasswordVisibilityComponent {
  @Input() visible = false;
  @Output() readonly visibilityChange = new EventEmitter<boolean>();
}

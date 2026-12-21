import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-password-visibility',
  standalone: true,
  templateUrl: './password-visibility.component.html'
})
export class PasswordVisibilityComponent {
  @Input() visible = false;
  @Output() readonly visibilityChange = new EventEmitter<boolean>();
}

import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface TermsSection {
  heading: string;
  text: string;
}

@Component({
  selector: 'app-terms-dialog',
  standalone: true,
  templateUrl: './terms-dialog.component.html'
})
export class TermsDialogComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() sections: readonly TermsSection[] = [];
  @Input() consentCopy = '';
  @Output() readonly closed = new EventEmitter<void>();
}

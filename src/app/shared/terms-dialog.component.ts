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
  @Input() alreadyRead = false;
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly allTermsRead = new EventEmitter<void>();

  hasReadAll = false;

  markAsReadWhenScrolled(content: HTMLElement): void {
    if (this.alreadyRead || this.hasReadAll) return;
    if (content.scrollTop + content.clientHeight < content.scrollHeight - 1) return;

    this.hasReadAll = true;
    this.allTermsRead.emit();
  }
}

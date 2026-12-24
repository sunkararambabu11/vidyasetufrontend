import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';

@Component({
  selector: 'app-whatsapp-float',
  standalone: true,
  template: `
    <a
      class="support-float"
      [href]="supportHref"
      [attr.target]="usesEmailApp ? null : '_blank'"
      rel="noopener noreferrer"
      aria-label="Email support"
      title="Email support">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <rect x="3" y="5" width="18" height="14" rx="2"></rect>
        <path d="m3 7 9 6 9-6"></path>
      </svg>
    </a>
    <a
      class="whatsapp-float"
      href="https://wa.me/917396894221"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp">
      <span class="whatsapp-float-label">Chat with us</span>
      <span class="whatsapp-float-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" focusable="false">
          <path d="M16 4.4a11.5 11.5 0 0 0-9.8 17.5L4.8 27l5.2-1.4A11.5 11.5 0 1 0 16 4.4Z" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
          <path d="M12.15 9.25c-.24-.55-.5-.56-.74-.57h-.63c-.22 0-.58.08-.88.41-.3.33-1.15 1.12-1.15 2.73s1.18 3.17 1.34 3.39c.17.22 2.28 3.65 5.63 4.97 2.78 1.1 3.35.88 3.95.82.6-.06 1.94-.79 2.22-1.55.28-.77.28-1.43.2-1.57-.08-.14-.3-.22-.63-.39-.33-.16-1.94-.96-2.24-1.07-.3-.11-.52-.16-.74.17-.22.33-.85 1.07-1.04 1.29-.19.22-.38.25-.71.08-.33-.16-1.4-.52-2.67-1.66-.98-.87-1.64-1.95-1.83-2.28-.19-.33-.02-.51.14-.68.14-.14.33-.38.49-.57.16-.19.22-.33.33-.55.11-.22.06-.41-.03-.57-.08-.16-.73-1.78-1.01-2.43Z"></path>
        </svg>
      </span>
    </a>
  `
})
export class WhatsAppFloatComponent {
  readonly usesEmailApp = /Android|iPhone|iPad|iPod/i.test(inject(DOCUMENT).defaultView?.navigator.userAgent ?? '');
  readonly supportHref = this.usesEmailApp
    ? 'mailto:support@edvancedacademics.com'
    : 'https://mail.google.com/mail/?view=cm&fs=1&to=support%40edvancedacademics.com';
}

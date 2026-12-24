import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="auth-layout">
      <main class="auth-page">
        <div class="auth-topbar"><a routerLink="/" class="text-link auth-home-link" aria-label="Back to home"><span aria-hidden="true">←</span><span class="auth-home-label-desktop">Back to home</span><span class="auth-home-label-mobile">Home</span></a></div>
        <section class="auth-card"><ng-content></ng-content></section>
        <p class="auth-footnote">By continuing, you agree to use Edvanced Academics respectfully and keep account details secure.</p>
      </main>
    </div>
  `
})
export class AuthShellComponent {}

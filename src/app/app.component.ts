import { DOCUMENT } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { LayoutComponent } from './layout/layout.component';
import { WhatsAppFloatComponent } from './shared/whatsapp-float.component';

@Component({
  selector: 'app-root',
  imports: [LayoutComponent, WhatsAppFloatComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private subscription?: Subscription;

  readonly titleText = 'Edvanced Academics';

  ngOnInit(): void {
    this.subscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.updateRouteSeo());
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  private updateRouteSeo(): void {
    let route: ActivatedRoute | null = this.router.routerState.root;
    while (route?.firstChild) {
      route = route.firstChild;
    }

    const data = route?.snapshot.data ?? {};
    const pageTitle = String(data['title'] ?? 'Edvanced Academics');
    const description = String(data['description'] ?? 'Personalised learning support and teacher connections with Edvanced Academics.');
    const robots = String(data['robots'] ?? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

    this.title.setTitle(pageTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'robots', content: robots });
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    const pageUrl = this.document.location.pathname === '/reset-password'
      ? this.document.location.origin + this.document.location.pathname
      : this.document.location.href;
    this.meta.updateTag({ property: 'og:url', content: pageUrl });
    this.meta.updateTag({ property: 'og:image', content: this.document.location.origin + '/images/tuitionly-icon.png' });

    let canonical = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      this.document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', this.document.location.origin + this.document.location.pathname);
  }
}

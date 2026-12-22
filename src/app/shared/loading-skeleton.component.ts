import { Component, Input } from '@angular/core';

export type LoadingSkeletonVariant = 'review' | 'directory' | 'form' | 'announcements' | 'inline';

@Component({
  selector: 'app-loading-skeleton',
  standalone: true,
  template: `
    <div class="skeleton-loader" [class]="'skeleton-loader skeleton-' + variant" role="status" aria-live="polite">
      <span class="visually-hidden">Loading content</span>
      @if (variant === 'review') {
        <div class="skeleton-review-grid" aria-hidden="true">
          <div class="skeleton-panel">
            <span class="skeleton-block skeleton-heading"></span>
            @for (row of [1, 2, 3]; track row) {
              <span class="skeleton-block skeleton-row"></span>
            }
          </div>
          <div class="skeleton-panel">
            <span class="skeleton-block skeleton-heading"></span>
            <span class="skeleton-block skeleton-detail"></span>
            <span class="skeleton-block skeleton-line"></span>
            <span class="skeleton-block skeleton-line short"></span>
          </div>
        </div>
      } @else if (variant === 'directory') {
        <div class="skeleton-directory-grid" aria-hidden="true">
          <div class="skeleton-panel">
            @for (row of [1, 2, 3]; track row) {
              <span class="skeleton-block skeleton-row"></span>
            }
          </div>
          <div class="skeleton-panel skeleton-detail"></div>
        </div>
      } @else if (variant === 'form') {
        <div class="skeleton-panel skeleton-form" aria-hidden="true">
          <span class="skeleton-block skeleton-heading"></span>
          <span class="skeleton-block skeleton-line"></span>
          <span class="skeleton-block skeleton-input"></span>
          <span class="skeleton-block skeleton-input"></span>
          <span class="skeleton-block skeleton-input"></span>
          <span class="skeleton-block skeleton-button"></span>
        </div>
      } @else if (variant === 'announcements') {
        <div class="skeleton-panel skeleton-announcements" aria-hidden="true">
          <span class="skeleton-block skeleton-heading"></span>
          @for (row of [1, 2, 3]; track row) {
            <span class="skeleton-block skeleton-line"></span>
            <span class="skeleton-block skeleton-meta"></span>
          }
        </div>
      } @else {
        <span class="skeleton-block skeleton-inline" aria-hidden="true"></span>
      }
    </div>
  `
})
export class LoadingSkeletonComponent {
  @Input() variant: LoadingSkeletonVariant = 'form';
}

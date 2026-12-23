import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class WorkspaceLayoutStateService {
  readonly approvedProfileUpdateConfirmationOpen = signal(false);
  readonly pendingCount = signal(0);

  openApprovedProfileUpdateConfirmation(): void {
    this.approvedProfileUpdateConfirmationOpen.set(true);
  }

  closeApprovedProfileUpdateConfirmation(): void {
    this.approvedProfileUpdateConfirmationOpen.set(false);
  }
}

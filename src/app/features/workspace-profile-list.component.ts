import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { AdminListItem } from './workspace.component';

@Component({
  selector: 'app-workspace-profile-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './workspace-profile-list.component.html',
  styleUrl: './workspace-profile-list.component.scss'
})
export class WorkspaceProfileListComponent {
  @Input() items: AdminListItem[] = [];
  @Input() selectedItem: AdminListItem | null = null;
  @Input() busy = false;
  @Input() profileLoadingId: string | null = null;

  @Output() readonly profileSelected = new EventEmitter<AdminListItem>();

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'VS';
  }
}

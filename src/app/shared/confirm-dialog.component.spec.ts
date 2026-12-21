import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent]
    }).compileComponents();
    fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.componentInstance.title = 'Do you really want to log out?';
    fixture.componentInstance.message = 'You will need to log in again.';
    fixture.componentInstance.confirmLabel = 'Yes, log out';
    fixture.detectChanges();
  });

  it('displays the confirmation content and labels', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h2')?.textContent).toContain('Do you really want to log out?');
    expect(element.querySelector('p')?.textContent).toContain('You will need to log in again.');
    expect(element.textContent).toContain('Cancel');
    expect(element.textContent).toContain('Yes, log out');
  });

  it('emits the matching event for each action', () => {
    const confirmed = jasmine.createSpy('confirmed');
    const cancelled = jasmine.createSpy('cancelled');
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);
    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;

    buttons[0].click();
    buttons[1].click();

    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).toHaveBeenCalledTimes(1);
  });
});

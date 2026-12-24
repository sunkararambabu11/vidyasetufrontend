import { TestBed } from '@angular/core/testing';
import { PasswordVisibilityComponent } from './password-visibility.component';

describe('PasswordVisibilityComponent', () => {
  it('emits the new visibility state when its button is clicked', async () => {
    await TestBed.configureTestingModule({
      imports: [PasswordVisibilityComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(PasswordVisibilityComponent);
    const visibilityChange = spyOn(fixture.componentInstance.visibilityChange, 'emit');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button').click();

    expect(visibilityChange).toHaveBeenCalledOnceWith(true);
  });
});

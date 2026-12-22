import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WhatsAppFloatComponent } from './shared/whatsapp-float.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, WhatsAppFloatComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'Tuitionly';
}

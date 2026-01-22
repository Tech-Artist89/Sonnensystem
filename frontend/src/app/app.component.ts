import { Component } from '@angular/core';
import { UniverseComponent } from './components/universe/universe.component';

/**
 * Root AppComponent
 * Simply renders the fullscreen UniverseComponent
 * No navigation or layout needed for MVP
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [UniverseComponent],
  template: '<app-universe />',
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100vh;
      margin: 0;
      padding: 0;
      overflow: hidden;
    }
  `]
})
export class AppComponent {
  title = 'COSMOS-OS';
}

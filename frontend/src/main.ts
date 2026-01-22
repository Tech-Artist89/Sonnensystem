import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

/**
 * Bootstrap the Angular application
 * Uses standalone component architecture (no NgModules)
 */
bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error('❌ Application bootstrap error:', err));

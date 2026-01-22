import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';

/**
 * Application Configuration
 * Configures Angular providers for the standalone application
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // Use optimized zone change detection
    provideZoneChangeDetection({ eventCoalescing: true }),

    // Provide HttpClient with fetch API (modern approach)
    provideHttpClient(withFetch())
  ]
};

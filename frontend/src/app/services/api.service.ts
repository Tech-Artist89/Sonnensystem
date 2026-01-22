import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CelestialBody, CelestialPositionsResponse, OrbitPathResponse } from '../models/celestial-body.interface';

/**
 * ApiService
 * Handles all HTTP communication with the COSMOS-OS backend API
 */
@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8000/api/v1';

  /**
   * Fetches current positions of all celestial bodies from the backend
   * @returns Observable of CelestialBody array
   */
  getCelestialPositions(): Observable<CelestialBody[]> {
    return this.http.get<CelestialPositionsResponse>(`${this.baseUrl}/positions`).pipe(
      map(response => response.data)
    );
  }

  /**
   * Fetches positions of all celestial bodies at a specific time
   * @param timestamp - Unix timestamp in milliseconds
   * @returns Observable of CelestialBody array
   */
  getPositionsAtTime(timestamp: number): Observable<CelestialBody[]> {
    // Convert milliseconds to seconds for the backend API
    const timestampSeconds = Math.floor(timestamp / 1000);
    return this.http.get<CelestialPositionsResponse>(
      `${this.baseUrl}/positions?time=${timestampSeconds}`
    ).pipe(
      map(response => response.data)
    );
  }

  /**
   * Health check to verify backend connection
   * @returns Observable of health status
   */
  healthCheck(): Observable<{ status: string; service: string; version: string }> {
    return this.http.get<{ status: string; service: string; version: string }>('http://localhost:8000/health');
  }

  /**
   * Fetches orbital path for a celestial body
   * @param bodyName - Name of the celestial body (e.g., 'Earth', 'Mars')
   * @param durationDays - Duration in days to compute the orbit (default: 365)
   * @param points - Number of points to sample (default: 150)
   * @returns Observable of OrbitPathResponse
   */
  getOrbitPath(bodyName: string, durationDays: number = 365, points: number = 150): Observable<OrbitPathResponse> {
    return this.http.get<OrbitPathResponse>(
      `${this.baseUrl}/orbits/${bodyName}?duration_days=${durationDays}&points=${points}`
    );
  }
}

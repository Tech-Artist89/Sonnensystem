import {
  Component,
  inject,
  signal,
  computed,
  Output,
  EventEmitter
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UniverseService } from '../../services/universe.service';
import { CelestialBody } from '../../models/celestial-body.interface';

/**
 * SearchBarComponent
 * Glassmorphism search bar for finding and flying to celestial bodies
 * Position: Top-right corner
 */
@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.css'
})
export class SearchBarComponent {
  private readonly universeService = inject(UniverseService);

  // Event emitter for fly-to action (handled by parent UniverseComponent)
  @Output() flyToBody = new EventEmitter<CelestialBody>();

  // Search input value
  readonly searchQuery = signal<string>('');

  // Dropdown visibility
  readonly isDropdownOpen = signal<boolean>(false);

  // All celestial bodies
  readonly allBodies = computed(() => this.universeService.celestialBodies());

  // Filtered bodies based on search query
  readonly filteredBodies = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const bodies = this.allBodies();

    if (!query) {
      return bodies;
    }

    return bodies.filter(body =>
      body.name.toLowerCase().includes(query)
    );
  });

  /**
   * Handles search input changes
   */
  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.isDropdownOpen.set(true);
  }

  /**
   * Handles selection of a celestial body from dropdown
   */
  selectBody(body: CelestialBody): void {
    this.searchQuery.set(body.name);
    this.isDropdownOpen.set(false);

    // Emit event to fly to this body
    this.flyToBody.emit(body);

    // Also select it in the service for sidebar display
    this.universeService.selectBody(body);
  }

  /**
   * Toggles dropdown visibility
   */
  toggleDropdown(): void {
    this.isDropdownOpen.update(value => !value);
  }

  /**
   * Closes dropdown
   */
  closeDropdown(): void {
    this.isDropdownOpen.set(false);
  }

  /**
   * Handles Enter key press to fly to first matching body
   */
  onEnterPress(): void {
    const filtered = this.filteredBodies();
    if (filtered.length > 0) {
      this.selectBody(filtered[0]);
    }
  }

  /**
   * Clears search input
   */
  clearSearch(): void {
    this.searchQuery.set('');
    this.isDropdownOpen.set(false);
  }
}

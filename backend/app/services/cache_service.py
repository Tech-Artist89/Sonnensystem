"""
Cache Service

Simple in-memory caching for computed positions with TTL (Time To Live).
Reduces computational overhead for frequently requested timestamps.

Architecture Notes:
- Uses Python dict for MVP simplicity (no Redis dependency yet)
- TTL-based expiration with automatic cleanup
- Thread-safe for concurrent requests
- Future: Migrate to Redis for distributed caching
"""

import logging
import time
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from threading import Lock

from ..models.celestial import CelestialBodyPosition

logger = logging.getLogger(__name__)


class CacheService:
    """
    In-memory cache for celestial body positions.

    Features:
    - TTL-based expiration (default 60 seconds)
    - Automatic cleanup of expired entries
    - Thread-safe operations
    - Timestamp bucketing for efficient cache hits
    """

    def __init__(self, ttl_seconds: int = 60, max_entries: int = 100):
        """
        Initialize cache service.

        Args:
            ttl_seconds: Time to live for cache entries (default 60 seconds)
            max_entries: Maximum number of cache entries before cleanup (default 100)
        """
        self.ttl_seconds = ttl_seconds
        self.max_entries = max_entries
        self._cache: Dict[float, Tuple[List[CelestialBodyPosition], float]] = {}
        self._lock = Lock()

        logger.info(
            f"CacheService initialized with TTL={ttl_seconds}s, max_entries={max_entries}"
        )

    def get(self, timestamp: float) -> Optional[List[CelestialBodyPosition]]:
        """
        Retrieve cached positions for a given timestamp.

        Args:
            timestamp: Unix timestamp (seconds)

        Returns:
            List of cached positions if found and not expired, None otherwise
        """
        # Round timestamp to nearest second for better cache hits
        cache_key = round(timestamp)

        with self._lock:
            if cache_key in self._cache:
                positions, cached_at = self._cache[cache_key]

                # Check if cache entry is still valid
                age = time.time() - cached_at
                if age <= self.ttl_seconds:
                    logger.debug(f"✅ Cache HIT for timestamp {cache_key} (age: {age:.1f}s)")
                    return positions
                else:
                    # Expired entry
                    logger.debug(f"⏰ Cache EXPIRED for timestamp {cache_key} (age: {age:.1f}s)")
                    del self._cache[cache_key]

        logger.debug(f"❌ Cache MISS for timestamp {cache_key}")
        return None

    def set(self, timestamp: float, positions: List[CelestialBodyPosition]) -> None:
        """
        Store computed positions in cache.

        Args:
            timestamp: Unix timestamp (seconds)
            positions: List of computed positions
        """
        cache_key = round(timestamp)
        current_time = time.time()

        with self._lock:
            self._cache[cache_key] = (positions, current_time)
            logger.debug(f"💾 Cached {len(positions)} positions for timestamp {cache_key}")

            # Trigger cleanup if cache is too large
            if len(self._cache) > self.max_entries:
                self._cleanup_expired()

    def _cleanup_expired(self) -> None:
        """
        Remove expired entries from cache.

        Called automatically when cache size exceeds max_entries.
        Thread-safe (assumes lock is already held by caller).
        """
        current_time = time.time()
        expired_keys = []

        for cache_key, (positions, cached_at) in self._cache.items():
            age = current_time - cached_at
            if age > self.ttl_seconds:
                expired_keys.append(cache_key)

        for key in expired_keys:
            del self._cache[key]

        if expired_keys:
            logger.info(f"🧹 Cleaned up {len(expired_keys)} expired cache entries")

    def clear(self) -> None:
        """
        Clear all cache entries.

        Useful for testing or manual cache invalidation.
        """
        with self._lock:
            entry_count = len(self._cache)
            self._cache.clear()
            logger.info(f"🧹 Cleared {entry_count} cache entries")

    def get_stats(self) -> Dict[str, int]:
        """
        Get cache statistics.

        Returns:
            Dictionary with cache metrics
        """
        with self._lock:
            current_time = time.time()
            valid_count = 0

            for positions, cached_at in self._cache.values():
                age = current_time - cached_at
                if age <= self.ttl_seconds:
                    valid_count += 1

            return {
                "total_entries": len(self._cache),
                "valid_entries": valid_count,
                "expired_entries": len(self._cache) - valid_count,
                "ttl_seconds": self.ttl_seconds,
                "max_entries": self.max_entries
            }

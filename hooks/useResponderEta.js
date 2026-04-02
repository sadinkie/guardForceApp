import { useMemo } from 'react';

/**
 * useResponderEta — Returns a fake ETA string for a given SOS event.
 *
 * Phase 7 stub: returns a static random range between 5–12 minutes.
 *
 * ── Phase 8 TODO ────────────────────────────────────────────────────
 * Replace the random stub with a real ETA calculation:
 *   1. Fetch responder's live lat/lng from Firestore (sosEvents/{sosId}/responderLocation).
 *   2. Fetch the user's last-known lat/lng from the SOS document.
 *   3. Use Haversine or a directions API (Google Directions / Mapbox) to
 *      compute distance + travel time.
 *   4. Subscribe to real-time updates so ETA refreshes as the responder moves.
 *   5. Return { etaMinutes: number, etaLabel: string, isLoading: boolean }.
 * ────────────────────────────────────────────────────────────────────
 *
 * @param {string|null} sosId  - The active SOS document ID (unused in stub).
 * @returns {{ etaLabel: string }}
 */
export default function useResponderEta(sosId) {
  const etaLabel = useMemo(() => {
    // Phase 7 stub — random integer between 5 and 12
    const minutes = Math.floor(Math.random() * 7) + 5;
    return `ETA ~${minutes} min`;
  }, [sosId]);

  return { etaLabel };
}

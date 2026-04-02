/**
 * syncTracker — Lightweight module for persisting the last successful
 * Firestore sync timestamp so the SyncStatusIndicator can show stale-data
 * warnings even after a cold start.
 *
 * Uses AsyncStorage for offline-first resilience: the timestamp survives
 * app restarts and is readable before any network call completes.
 *
 * @module syncTracker
 *
 * @example
 * // After a successful onSnapshot / getDoc:
 * import { recordSync } from '../services/syncTracker';
 * await recordSync();
 *
 * // Reading:
 * import { getLastSyncTime } from '../services/syncTracker';
 * const ts = await getLastSyncTime(); // number | null (epoch ms)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_SYNC_KEY = 'guardforce_last_sync_ts';

/**
 * Persist the current timestamp as the last successful Firestore sync.
 * Call this inside every onSnapshot `onData` callback or after a
 * successful `getDoc` / write operation.
 *
 * @returns {Promise<void>}
 */
export async function recordSync() {
  try {
    await AsyncStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
  } catch (err) {
    // Non-critical — swallow to avoid crashing emergency flows.
    console.warn('[syncTracker] recordSync failed:', err);
  }
}

/**
 * Retrieve the last successful sync timestamp.
 *
 * @returns {Promise<number | null>} Epoch milliseconds, or null if never synced.
 */
export async function getLastSyncTime() {
  try {
    const raw = await AsyncStorage.getItem(LAST_SYNC_KEY);
    if (!raw) return null;
    const ts = Number(raw);
    return Number.isFinite(ts) ? ts : null;
  } catch (err) {
    console.warn('[syncTracker] getLastSyncTime failed:', err);
    return null;
  }
}

/**
 * Clear the stored sync timestamp (e.g. on logout).
 * @returns {Promise<void>}
 */
export async function clearSyncTime() {
  try {
    await AsyncStorage.removeItem(LAST_SYNC_KEY);
  } catch (err) {
    console.warn('[syncTracker] clearSyncTime failed:', err);
  }
}

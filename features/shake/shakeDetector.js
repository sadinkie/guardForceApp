/*
  Shake Detector Algorithm
  
  Robust shake detection based on accelerometer data.
  Uses a combination of:
  - Acceleration magnitude threshold
  - Multiple peaks within a time window
  - Filtering to reduce false positives
*/

// Configuration constants
export const SHAKE_CONFIG = {
  // Acceleration magnitude threshold (in m/s²)
  // Typical phone acceleration when shaken: 25-50+ m/s²
  // Default: 30 (sensitive but not too prone to false positives)
  ACCELERATION_THRESHOLD: 30,

  // Number of peaks required within the time window
  // Minimum 3 peaks to confirm a shake
  MIN_PEAKS_FOR_SHAKE: 3,

  // Time window for detecting peaks (milliseconds)
  // Default: 500ms (reasonable for detecting a shake motion)
  PEAK_DETECTION_WINDOW: 500,

  // Cooldown period after triggering (milliseconds)
  // Prevents repeated triggers from the same shake motion
  COOLDOWN_PERIOD: 3000,

  // Update interval for accelerometer readings (milliseconds)
  // ~50-100ms provides good balance
  ACCELEROMETER_UPDATE_INTERVAL: 50,

  // Development mode logging (for debugging)
  DEBUG: __DEV__,
};

/**
 * Detects if acceleration data represents a shake event
 * 
 * @param {Object} data - Accelerometer reading { x, y, z }
 * @param {Array} peakBuffer - Buffer of recent acceleration peaks
 * @returns {Object} - { isShake: boolean, newBuffer: Array }
 */
export const detectShake = (data, peakBuffer = []) => {
  const { x, y, z } = data;

  // Calculate acceleration magnitude (vector length)
  const magnitude = Math.sqrt(x * x + y * y + z * z);

  const currentTime = Date.now();
  const updatedBuffer = [...peakBuffer];

  // Add current magnitude to buffer if it exceeds threshold
  if (magnitude > SHAKE_CONFIG.ACCELERATION_THRESHOLD) {
    updatedBuffer.push({
      magnitude,
      timestamp: currentTime,
    });

    if (SHAKE_CONFIG.DEBUG) {
      console.log(
        `[Shake] Magnitude: ${magnitude.toFixed(2)} m/s² (threshold: ${SHAKE_CONFIG.ACCELERATION_THRESHOLD})`
      );
    }
  }

  // Remove old peaks outside the detection window
  const windowStart = currentTime - SHAKE_CONFIG.PEAK_DETECTION_WINDOW;
  const filteredBuffer = updatedBuffer.filter(
    (peak) => peak.timestamp >= windowStart
  );

  // Check if we have enough peaks to confirm a shake
  const isShake = filteredBuffer.length >= SHAKE_CONFIG.MIN_PEAKS_FOR_SHAKE;

  if (isShake && SHAKE_CONFIG.DEBUG) {
    console.log(
      `[Shake Detected!] ${filteredBuffer.length} peaks in ${SHAKE_CONFIG.PEAK_DETECTION_WINDOW}ms window`
    );
  }

  return {
    isShake,
    newBuffer: filteredBuffer,
    peakCount: filteredBuffer.length,
    currentMagnitude: magnitude,
  };
};

/**
 * Should trigger cooldown to prevent rapid repeated activation
 * 
 * @param {number} lastTriggerTime - Timestamp of last trigger (ms)
 * @returns {boolean} - true if cooldown period has elapsed
 */
export const isCooldownComplete = (lastTriggerTime) => {
  if (!lastTriggerTime) return true;
  return Date.now() - lastTriggerTime >= SHAKE_CONFIG.COOLDOWN_PERIOD;
};

/**
 * Get remaining cooldown time in milliseconds
 * 
 * @param {number} lastTriggerTime - Timestamp of last trigger (ms)
 * @returns {number} - Remaining cooldown time, or 0 if complete
 */
export const getRemainingCooldown = (lastTriggerTime) => {
  if (!lastTriggerTime) return 0;
  const elapsed = Date.now() - lastTriggerTime;
  const remaining = Math.max(0, SHAKE_CONFIG.COOLDOWN_PERIOD - elapsed);
  return remaining;
};

/**
 * Reset the peak buffer (useful when disabling shake detection)
 * 
 * @returns {Array} - Empty buffer
 */
export const resetPeakBuffer = () => {
  return [];
};

import { createAudioPlayer } from 'expo-audio';

let player = null;

/**
 * Initialize SOS siren player
 * Creates the player once and reuses it
 */
export function initSosSound() {
  if (player) {
    console.log('✓ SOS sound already initialized');
    return;
  }

  try {
    player = createAudioPlayer(
      require('../assets/alarm.mp3'),
      {
        shouldLoop: true,
        playsInSilentMode: true,
      }
    );
    console.log('✓ SOS sound initialized');
  } catch (error) {
    console.error('Error initializing SOS sound:', error);
  }
}

/**
 * Play SOS siren sound
 * Initializes if needed, then plays
 */
export function playSosSound() {
  try {
    initSosSound();
    if (player) {
      player.play();
      console.log('🔔 SOS alarm playing');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error playing SOS sound:', error);
    return false;
  }
}

/**
 * Stop SOS siren sound
 * Pauses and resets to beginning
 */
export function stopSosSound() {
  try {
    if (player) {
      player.pause();
      player.seekTo(0);
      console.log('🔕 SOS alarm stopped');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error stopping SOS sound:', error);
    return false;
  }
}

/**
 * Release resources (cleanup on app exit)
 */
export function releaseSosSound() {
  try {
    if (player) {
      player.pause();
      player.release();
      player = null;
      console.log('✓ SOS sound released');
    }
  } catch (error) {
    console.error('Error releasing SOS sound:', error);
  }
}

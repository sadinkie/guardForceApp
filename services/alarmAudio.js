import { createAudioPlayer } from 'expo-audio';

let player = null;
let isPlaying = false;
let isLooping = true;

export async function initAlarmAudio() {
  if (player) {
    return;
  }

  try {
    player = createAudioPlayer(require('../assets/alarm.mp3'), {
      shouldLoop: true,
      playsInSilentMode: true,
    });
    isLooping = true;
    console.log('[AlarmAudio] initialized');
  } catch (error) {
    console.error('[AlarmAudio] init failed', error);
  }
}

export async function playAlarm(loop = true) {
  try {
    await initAlarmAudio();

    if (!player) {
      return false;
    }

    if (isPlaying) {
      return true;
    }

    if (loop !== isLooping && !isPlaying) {
      try {
        player.release();
      } catch (error) {
        console.error('[AlarmAudio] release failed', error);
      }
      player = createAudioPlayer(require('../assets/alarm.mp3'), {
        shouldLoop: loop,
        playsInSilentMode: true,
      });
      isLooping = loop;
    }

    player.play();
    isPlaying = true;
    console.log('[AlarmAudio] playing');
    return true;
  } catch (error) {
    console.error('[AlarmAudio] play failed', error);
    return false;
  }
}

export async function stopAlarm() {
  try {
    if (!player) {
      return true;
    }

    player.pause();
    player.seekTo(0);
    isPlaying = false;
    console.log('[AlarmAudio] stopped');
    return true;
  } catch (error) {
    console.error('[AlarmAudio] stop failed', error);
    return false;
  }
}

export async function unloadAlarm() {
  try {
    if (!player) {
      return;
    }

    player.pause();
    player.release();
    player = null;
    isPlaying = false;
    console.log('[AlarmAudio] unloaded');
  } catch (error) {
    console.error('[AlarmAudio] unload failed', error);
  }
}

import * as Speech from 'expo-speech';

// TTS (your code is fine)
export const speak = async (text, urgent = false) => {
  try {
    const isSpeaking = await Speech.isSpeakingAsync();
    if (isSpeaking) await Speech.stop();

    Speech.speak(text, {
      language: 'en-ZA',
      pitch: 1.0,
      rate: urgent ? 0.85 : 0.75,
      onDone: () => console.log('Speech finished'),
      onError: (error) => console.error('Speech error:', error),
    });

    return true;
  } catch (error) {
    console.error('TTS error:', error);
    return false;
  }
};

export const speakEmergencyConfirmation = async () => {
  await speak('Emergency alert sent. Help is on the way. Stay where you are.', true);
};

export const speakCancellation = async () => {
  await speak('Emergency alert cancelled', false);
};

export const speakLocationUpdate = async () => {
  await speak('Sharing your location with emergency contacts', false);
};

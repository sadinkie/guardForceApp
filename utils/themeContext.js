import React from 'react';

// Central context for theme and text-size preferences. Kept minimal for the mock UI.
export const ThemeContext = React.createContext({
  theme: 'system',
  setTheme: () => {},
  colorScheme: 'light',
  setColorScheme: () => {},
  textSize: 'medium',
  setTextSize: () => {},
  vibrationEnabled: true,
  setVibrationEnabled: () => {}
});

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from './themes';

const THEME_STORAGE_KEY = 'themePreference';

export const ThemeContext = createContext({
  theme: darkTheme,
  isDark: true,
  toggleTheme: () => {},
  isReady: false,
});

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        const storedPreference = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (storedPreference === 'light') {
          setIsDark(false);
        } else if (storedPreference === 'dark') {
          setIsDark(true);
        }
      } catch (error) {
        console.error('Error loading theme preference:', error);
      } finally {
        setIsReady(true);
      }
    };

    loadThemePreference();
  }, []);

  const toggleTheme = useCallback(async () => {
    try {
      const nextIsDark = !isDark;
      setIsDark(nextIsDark);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextIsDark ? 'dark' : 'light');
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  }, [isDark]);

  const theme = useMemo(() => (isDark ? darkTheme : lightTheme), [isDark]);

  const contextValue = useMemo(
    () => ({
      theme,
      isDark,
      toggleTheme,
      isReady,
    }),
    [theme, isDark, toggleTheme, isReady]
  );

  if (!isReady) {
    return null;
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

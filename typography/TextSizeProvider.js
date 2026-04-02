import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTypography, TEXT_SIZE_PRESETS } from './typography';

const STORAGE_KEY = 'textSizePreference';

export const TextSizeContext = createContext({
  textSizeKey: 'medium',
  scale: TEXT_SIZE_PRESETS.medium,
  setTextSize: () => {},
  typography: getTypography(TEXT_SIZE_PRESETS.medium),
  isReady: false,
});

export function TextSizeProvider({ children }) {
  const [textSizeKey, setTextSizeKey] = useState('medium');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadPreference = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored && TEXT_SIZE_PRESETS[stored]) {
          setTextSizeKey(stored);
        }
      } catch (error) {
        console.error('Error loading text size preference:', error);
      } finally {
        setIsReady(true);
      }
    };

    loadPreference();
  }, []);

  const setTextSize = useCallback(async (key) => {
    if (!TEXT_SIZE_PRESETS[key]) return;
    setTextSizeKey(key);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, key);
    } catch (error) {
      console.error('Error saving text size preference:', error);
    }
  }, []);

  const scale = TEXT_SIZE_PRESETS[textSizeKey] || TEXT_SIZE_PRESETS.medium;
  const typography = useMemo(() => getTypography(scale), [scale]);

  const value = useMemo(
    () => ({
      textSizeKey,
      scale,
      setTextSize,
      typography,
      isReady,
    }),
    [textSizeKey, scale, setTextSize, typography, isReady]
  );

  if (!isReady) {
    return null;
  }

  return (
    <TextSizeContext.Provider value={value}>
      {children}
    </TextSizeContext.Provider>
  );
}

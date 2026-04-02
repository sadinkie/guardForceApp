import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOutAndReset } from '../services/sessionService';

const USER_PROFILE_KEY = 'userProfile';
const USER_CREDENTIALS_KEY = 'userCreds';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const storedProfile = await AsyncStorage.getItem(USER_PROFILE_KEY);
        if (storedProfile && isMounted) {
          setUser(JSON.parse(storedProfile));
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const persistProfile = useCallback(async (profile) => {
    try {
      await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
    } catch (error) {
      console.error('Error saving user profile:', error);
      throw error;
    }
  }, []);

  const persistCredentials = useCallback(async (creds) => {
    try {
      await AsyncStorage.setItem(USER_CREDENTIALS_KEY, JSON.stringify(creds));
    } catch (error) {
      console.error('Error saving credentials:', error);
      throw error;
    }
  }, []);

  const signUp = useCallback(
    async ({ firstName, email, password }) => {
      const trimmedName = firstName.trim();
      const normalizedEmail = email.trim().toLowerCase();
      const profile = { firstName: trimmedName, email: normalizedEmail };

      await Promise.all([
        persistProfile(profile),
        persistCredentials({ email: normalizedEmail, password, firstName: trimmedName }),
      ]);

      return profile;
    },
    [persistCredentials, persistProfile]
  );

  const signIn = useCallback(
    async ({ email, password, firstName }) => {
      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!normalizedEmail) {
        throw new Error('Email is required to sign in.');
      }

      try {
        let profile = null;

        if (password) {
          const storedCredsRaw = await AsyncStorage.getItem(USER_CREDENTIALS_KEY);
          if (!storedCredsRaw) {
            throw new Error('No account found. Please create an account.');
          }

          const storedCreds = JSON.parse(storedCredsRaw);
          if (
            storedCreds.email !== normalizedEmail ||
            storedCreds.password !== password
          ) {
            throw new Error('Those details did not match. Double-check email and password.');
          }

          profile = {
            firstName: storedCreds.firstName || firstName || 'Friend',
            email: normalizedEmail,
          };
        } else {
          profile = {
            firstName: (firstName || '').trim() || 'Friend',
            email: normalizedEmail,
          };
        }

        await persistProfile(profile);
        setUser(profile);
        console.log(`[Auth] Signed in: ${normalizedEmail}`);
        return profile;
      } catch (error) {
        if (error instanceof Error) {
          throw error;
        }
        throw new Error('Unable to sign in right now. Please try again.');
      }
    },
    [persistProfile]
  );

  const signOut = useCallback(async () => {
    try {
      await signOutAndReset();
    } finally {
      setUser(null);
      setSessionKey((key) => key + 1);
      console.log('[Auth] Signed out and reset complete');
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      signIn,
      signUp,
      signOut,
      sessionKey,
    }),
    [user, isInitializing, signIn, signUp, signOut, sessionKey]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

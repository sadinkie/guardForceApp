import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, View, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import HomeScreen from './screens/HomeScreen';
import SettingsScreen from './screens/SettingsScreen';
import ActivityScreen from './screens/ActivityScreen';
import EmergencyContactsScreen from './screens/EmergencyContactsScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import IncidentReportScreen from './screens/IncidentReportScreen';
import SOSHistoryScreen from './screens/SOSHistoryScreen';
import SOSHistoryDetailScreen from './screens/SOSHistoryDetailScreen';
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import { ShakeProvider } from './features/shake/ShakeProvider';
import { ShakeConfirmationModal } from './components/ShakeConfirmationModal';
import { ThemeProvider } from './theme/ThemeProvider';
import { useTheme } from './hooks/useTheme';
import { TextSizeProvider } from './typography/TextSizeProvider';
import { fontSize, spacing, layout } from './utils/theme';
import { moderateScale } from './utils/responsive';
import { logEvent, EVENT_TYPES } from './services/activityLogService';
import { isOnboardingCompleted } from './utils/onboarding';
import { StatusBannerProvider } from './status/StatusBannerProvider';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { ToastProvider } from './components/toast/ToastProvider';
import ToastHost from './components/toast/ToastHost';
import SOSFlowModal from './components/SOSFlowModal';
import OfflineBanner from './components/OfflineBanner';
import { subscribeToNetworkStatus } from './services/networkService';

const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();
const ReportStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();
const GuestStack = createNativeStackNavigator();

/*
  BOTTOM TAB NAVIGATOR - ELDERLY-FRIENDLY NAVIGATION

  DESIGN DECISIONS:
  - Core tabs: Home, Report, Contacts, Settings
  - Large icons and labels for readability
  - High contrast colors
  - Large touch targets
*/

function MainTabs() {
  const { theme } = useTheme();
  const themeColors = theme.colors;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: themeColors.background }}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: themeColors.secondary,
          tabBarInactiveTintColor: themeColors.tabInactive,
          tabBarStyle: {
            backgroundColor: themeColors.background,
            borderTopColor: themeColors.border,
            borderTopWidth: 1,
            height: layout.tabBarHeight,
            paddingBottom: spacing.sm,
            paddingTop: spacing.sm,
          },
          tabBarLabelStyle: {
            fontSize: fontSize.md,
            fontWeight: '700',
          },
          tabBarItemStyle: {
            paddingVertical: spacing.xs,
          },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Home',
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="home" size={moderateScale(32)} color={color} />
            ),
            tabBarButton: (props) => (
              <TouchableOpacity {...props} accessibilityLabel="Home screen with panic button" />
            ),
          }}
        />
        <Tab.Screen
          name="Contacts"
          component={EmergencyContactsScreen}
          options={{
            tabBarLabel: 'Contacts',
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="contacts" size={moderateScale(32)} color={color} />
            ),
            tabBarButton: (props) => (
              <TouchableOpacity {...props} accessibilityLabel="Emergency contacts" />
            ),
          }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsStackNavigator}
          options={{
            tabBarLabel: 'Settings',
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="settings" size={moderateScale(32)} color={color} />
            ),
            tabBarButton: (props) => (
              <TouchableOpacity {...props} accessibilityLabel="App settings" />
            ),
          }}
        />
        <Tab.Screen
          name="Report"
          component={ReportStackNavigator}
          options={{
            tabBarLabel: 'Report',
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="report" size={moderateScale(32)} color={color} />
            ),
            tabBarButton: (props) => (
              <TouchableOpacity {...props} accessibilityLabel="Report an incident" />
            ),
          }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

function ReportStackNavigator() {
  return (
    <ReportStack.Navigator screenOptions={{ headerShown: false }}>
      <ReportStack.Screen name="IncidentReport" component={IncidentReportScreen} />
    </ReportStack.Navigator>
  );
}

function SettingsStackNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="SettingsHome" component={SettingsScreen} />
      <SettingsStack.Screen name="Activity" component={ActivityScreen} />
      <SettingsStack.Screen
        name="SOSHistory"
        component={SOSHistoryScreen}
        options={{ title: 'SOS History' }}
      />
      <SettingsStack.Screen
        name="SOSHistoryDetail"
        component={SOSHistoryDetailScreen}
        options={{ title: 'SOS Details' }}
      />
    </SettingsStack.Navigator>
  );
}

function AuthFlow() {
  const [route, setRoute] = useState('Login');

  const navigate = useCallback((name) => {
    if (name === 'Signup') {
      setRoute('Signup');
      return;
    }
    if (name === 'Login') {
      setRoute('Login');
    }
  }, []);

  const goBack = useCallback(() => {
    setRoute('Login');
  }, []);

  const navigation = useMemo(
    () => ({
      navigate,
      goBack,
    }),
    [navigate, goBack]
  );

  if (route === 'Signup') {
    return <SignupScreen navigation={navigation} />;
  }

  return <LoginScreen navigation={navigation} />;
}

function RootNavigator({ onboardingComplete, onOnboardingComplete }) {
  return (
    <RootStack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={onboardingComplete ? 'Main' : 'Onboarding'}
    >
      <RootStack.Screen name="Onboarding">
        {(props) => (
          <OnboardingScreen
            {...props}
            onComplete={onOnboardingComplete}
          />
        )}
      </RootStack.Screen>
      <RootStack.Screen name="Main" component={MainTabs} />
    </RootStack.Navigator>
  );
}

function GuestNavigator() {
  return (
    <GuestStack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Home">
      <GuestStack.Screen name="Home" component={HomeScreen} />
      <GuestStack.Screen name="Login" component={LoginScreen} />
      <GuestStack.Screen name="Signup" component={SignupScreen} />
    </GuestStack.Navigator>
  );
}

function AppContent() {
  const { theme } = useTheme();
  const { isAuthenticated, isInitializing } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadOnboardingStatus = async () => {
      if (!isAuthenticated) {
        if (isMounted) {
          setOnboardingComplete(false);
          setIsCheckingOnboarding(false);
        }
        return;
      }

      setIsCheckingOnboarding(true);
      try {
        const completed = await isOnboardingCompleted();
        if (isMounted) {
          setOnboardingComplete(completed);
        }
      } catch (error) {
        console.error('Error checking onboarding:', error);
        if (isMounted) {
          setOnboardingComplete(false);
        }
      } finally {
        if (isMounted) {
          setIsCheckingOnboarding(false);
        }
      }
    };

    loadOnboardingStatus();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleOnboardingComplete = useCallback(() => {
    setOnboardingComplete(true);
  }, []);

  const shouldShowLoader = isInitializing || (isAuthenticated && isCheckingOnboarding);

  if (shouldShowLoader) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: theme.colors.background,
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <GuestNavigator />;
  }

  return (
    <RootNavigator
      onboardingComplete={onboardingComplete}
      onOnboardingComplete={handleOnboardingComplete}
    />
  );
}

function AppRoot() {
  const { theme, isDark } = useTheme();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsub = subscribeToNetworkStatus((isOnline) => {
      setIsOffline(!isOnline);
    });

    return () => unsub && unsub();
  }, []);

  const navigationTheme = useMemo(() => {
    const baseTheme = isDark ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: theme.colors.background,
        card: theme.colors.card,
        text: theme.colors.textPrimary,
        border: theme.colors.border,
        primary: theme.colors.primary,
      },
    };
  }, [theme, isDark]);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <OfflineBanner visible={isOffline} />
        <NavigationContainer theme={navigationTheme}>
          <AppContent />
          <ToastHost />
        </NavigationContainer>
      </View>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </SafeAreaProvider>
  );
}

/**
 * Component that wraps AppContent with global shake handling
 * Must be inside ShakeProvider to use useShakeContext
 */
function AppWithShakeHandler() {
  const [shakeModalVisible, setShakeModalVisible] = useState(false);
  const [isSosFlowVisible, setIsSosFlowVisible] = useState(false);

  const handleShakeDetected = useCallback(() => {
    if (!shakeModalVisible && !isSosFlowVisible) {
      // Haptic feedback to confirm detection
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {
        // Haptics may not be available on all devices
      }

      logEvent(EVENT_TYPES.SHAKE_DETECTED);
      setShakeModalVisible(true);
    }
  }, [shakeModalVisible, isSosFlowVisible]);

  const handleConfirmEmergency = () => {
    setShakeModalVisible(false);
    setIsSosFlowVisible(true);
  };

  const handleCancelEmergency = () => {
    setShakeModalVisible(false);
    logEvent(EVENT_TYPES.SOS_CANCELLED, { source: 'shake' });
  };

  const handleActivated = () => {
  };

  const handleStopFlow = () => {
    setIsSosFlowVisible(false);
    logEvent(EVENT_TYPES.SOS_CANCELLED, { source: 'shake' });
  };

  return (
    <>
      <ShakeProvider onShakeDetected={handleShakeDetected}>
        <AppRoot />
      </ShakeProvider>
      <ShakeConfirmationModal
        visible={shakeModalVisible}
        onConfirm={handleConfirmEmergency}
        onCancel={handleCancelEmergency}
      />
      <SOSFlowModal
        visible={isSosFlowVisible}
        onClose={() => setIsSosFlowVisible(false)}
        onCancel={handleCancelEmergency}
        onActivated={handleActivated}
        onStopped={handleStopFlow}
      />
    </>
  );
}

function AppProviders() {
  const { sessionKey } = useAuth();

  return (
    <ThemeProvider key={`theme-${sessionKey}`}>
      <TextSizeProvider key={`text-${sessionKey}`}>
        <ToastProvider>
          <StatusBannerProvider>
            <AppWithShakeHandler />
          </StatusBannerProvider>
        </ToastProvider>
      </TextSizeProvider>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProviders />
    </AuthProvider>
  );
}

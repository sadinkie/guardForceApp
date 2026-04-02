# Shake to Activate - Implementation Guide

## Overview
The "Shake to Activate" feature is now fully functional in your CE Guard Force app. When enabled, physically shaking the device triggers a confirmation modal that allows users to activate an emergency SOS action with a single tap.

## Implementation Summary

### 📁 New Files Created

1. **`/features/shake/shakeDetector.js`** - Core shake detection algorithm
   - Analyzes accelerometer data using magnitude threshold
   - Detects multiple peaks within a time window
   - Implements cooldown period to prevent accidental repeats
   - Fully tunable configuration constants

2. **`/features/shake/useShake.js`** - React hook for shake detection
   - Manages accelerometer subscription lifecycle
   - Handles app foreground/background transitions
   - Provides consistent interface for shake detection
   - Automatically cleans up resources

3. **`/features/shake/ShakeProvider.js`** - Global context provider
   - Manages shake-enabled state globally
   - Persists preference to AsyncStorage
   - Loads setting on app startup
   - Exposes `useShakeContext()` hook

4. **`/components/ShakeConfirmationModal.js`** - Confirmation modal
   - Shows when shake is detected
   - Confirms user intent before triggering SOS
   - Prevents accidental emergency activation
   - Accessible design for elderly users

### 🔧 Modified Files

1. **`package.json`**
   - Added `"expo-sensors": "~15.3.0"` for accelerometer access

2. **`App.js`**
   - Wrapped app with `ShakeProvider`
   - Added global shake event handler
   - Displays confirmation modal on shake detection
   - Triggers emergency action on confirmation

3. **`screens/SettingsScreen.js`**
   - Integrated real shake toggle with state management
   - Connected to AsyncStorage persistence
   - Updated description from "(mock)" to functional

## 🎯 How It Works

### Initialization Flow
```
App Start
  ↓
Load shake preference from AsyncStorage (key: "shakeToActivateEnabled")
  ↓
Initialize ShakeProvider and accelerometer listener
  ↓
Listen for device shakes (only when enabled)
```

### Shake Detection Flow
```
User enables "Shake to Activate" in Settings
  ↓
Preference saved to AsyncStorage
  ↓
Accelerometer starts listening (if in foreground)
  ↓
Device is shaken
  ↓
Accelerometer detects multiple peaks > 30 m/s²
  ↓
Shake confirmed (3+ peaks in 500ms window)
  ↓
Cooldown enforced (3 seconds - prevents repeats)
  ↓
Haptic feedback plays (if available)
  ↓
Confirmation modal appears
  ↓
User confirms or cancels
```

### Emergency Action Flow
```
User taps "Activate SOS" button in modal
  ↓
`activateEmergency()` is called
  ↓
Execution proceeds same as panic button:
  - Play alarm and TTS
  - Get location
  - Start tracking
  - Send alerts
  - Call contacts
  - Log event
```

## ⚙️ Configuration

All shake detection parameters are configured in `/features/shake/shakeDetector.js`:

```javascript
export const SHAKE_CONFIG = {
  ACCELERATION_THRESHOLD: 30,      // m/s² - Lower = more sensitive
  MIN_PEAKS_FOR_SHAKE: 3,           // Number of peaks required
  PEAK_DETECTION_WINDOW: 500,       // Time window in milliseconds
  COOLDOWN_PERIOD: 3000,            // Cooldown after trigger (ms)
  ACCELEROMETER_UPDATE_INTERVAL: 50, // Polling interval (ms)
  DEBUG: __DEV__,                   // Enable console logs in dev mode
};
```

### Tuning the Sensitivity
- **More Sensitive**: Decrease `ACCELERATION_THRESHOLD` (e.g., 20-25)
- **Less Sensitive**: Increase `ACCELERATION_THRESHOLD` (e.g., 35-40)
- **Fewer Peaks Required**: Decrease `MIN_PEAKS_FOR_SHAKE` (e.g., 2)
- **Longer Detection Window**: Increase `PEAK_DETECTION_WINDOW` (e.g., 700ms)

## 🔐 Security & Safety Features

1. **Confirmation Modal**: Prevents accidental SOS activation
2. **Cooldown Period**: 3-5 second lockout prevents rapid repeats
3. **Haptic Feedback**: User knows shake was detected
4. **Toggle Control**: Can be disabled in Settings at any time
5. **Persistence**: Setting persists across app restarts
6. **AppState Awareness**: Pauses listening when app is backgrounded

## 📱 Testing Instructions

### Test 1: Enable/Disable in Settings
```
1. Open app
2. Navigate to Settings tab
3. Tap "Shake to Activate" toggle to ON
4. Verify toggle is ON after toggle
5. Restart app
6. Verify toggle is still ON (preference persisted)
7. Toggle OFF and restart - should remain OFF
```

### Test 2: Shake Detection
```
1. Enable "Shake to Activate" in Settings
2. Have accelerometer console logs open (Dev mode)
3. Physically shake the phone firmly
4. Verify console logs:
   - "[Shake] Magnitude: X.XX m/s²" messages
   - "[Shake Detected!] N peaks in 500ms window"
   - "[Shake] Triggering onShakeDetected callback"
5. Observe haptic feedback (buzz/vibration)
6. Modal should appear: "Shake Detected - Activate Emergency SOS?"
```

### Test 3: Confirmation Flow
```
1. Trigger shake (from Test 2)
2. Modal appears with two buttons: "Cancel" and "Activate SOS"
3. Tap "Cancel" → Modal closes, nothing happens ✓
4. Trigger shake again
5. Tap "Activate SOS" → Emergency process begins
   - Alarm plays
   - Status messages update
   - Countdown timer appears (same as panic button)
```

### Test 4: Cooldown Period
```
1. Trigger shake and activate emergency
2. Cancel or wait for emergency to complete
3. Immediately shake again
4. No modal appears (cooldown active) ✓
5. Wait 3-5 seconds
6. Shake again
7. Modal appears (cooldown complete) ✓
```

### Test 5: App Background Behavior
```
1. Enable shake to activate
2. Start app, go to Settings
3. Shake phone - modal appears ✓
4. Press Android back/iOS close to background app
5. Shake phone - nothing happens (expected) ✓
6. Bring app back to foreground
7. Shake phone - modal appears again ✓
```

### Test 6: Offline Scenario (Optional)
```
1. Enable airplane mode
2. Trigger shake and confirm emergency
3. Verify fallback to SMS alerts
4. Check logs for "Offline: Fall back to SMS" message
```

## 🐛 Development & Debugging

### Console Logs
When `DEBUG: true` in `SHAKE_CONFIG`, you'll see:
```
[Shake] App state: inactive -> active
[Shake] Starting accelerometer listener
[Shake] Magnitude: 35.42 m/s² (threshold: 30)
[Shake Detected!] 3 peaks in 500ms window
[Shake] Triggering onShakeDetected callback
[Shake] Saved preference to storage: true
```

### Common Issues

**Issue**: Modal doesn't appear on shake
- ✓ Verify "Shake to Activate" is ON in Settings
- ✓ Check console for magnitude readings
- ✓ Ensure shake magnitude exceeds 30 m/s²
- ✓ Try increasing sensitivity (`ACCELERATION_THRESHOLD`)

**Issue**: False positives (modal triggers without shake)
- ✓ Increase `ACCELERATION_THRESHOLD` (to 35-40)
- ✓ Increase `MIN_PEAKS_FOR_SHAKE` (to 4-5)
- ✓ Increase `PEAK_DETECTION_WINDOW` (to 600ms)

**Issue**: Setting doesn't persist after restart
- ✓ Check AsyncStorage permissions
- ✓ Verify AsyncStorage key is "shakeToActivateEnabled"
- ✓ Check device storage permissions

**Issue**: No haptic feedback
- ✓ Haptics may not be available on some devices
- ✓ Check device haptics settings
- ✓ Error is caught silently (doesn't affect functionality)

## 🎨 User Experience Features

1. **Haptic Feedback**: Warning vibration when shake detected
2. **Modal Design**: Large buttons (56px height) for elderly users
3. **Clear Instructions**: "Activate Emergency SOS?" with context
4. **Cancel Option**: Always available to prevent mistakes
5. **Status Messages**: "Activating..." feedback during emergency
6. **Theme Support**: Works in both light and dark modes

## 🔌 Integration with Existing Features

The shake feature integrates seamlessly with:
- **Emergency Service**: Uses existing `activateEmergency()` function
- **Haptics**: Leverages `expo-haptics` for feedback
- **Theme System**: Respects dark/light theme settings
- **Accessibility**: Full support for screen readers
- **Settings Persistence**: Uses same AsyncStorage pattern

## 📝 API Reference

### `useShakeContext()`
```javascript
const { 
  isEnabled,           // boolean - whether shake is enabled
  setShakeEnabled,     // function - toggle shake (persists)
  isLoading,           // boolean - loading preference from storage
  isListening,         // boolean - accelerometer is active
  peakCount,           // number - current peak count
  lastTriggerTime      // timestamp - last shake trigger
} = useShakeContext();
```

### `ShakeProvider`
```javascript
<ShakeProvider onShakeDetected={callback}>
  {/* App content */}
</ShakeProvider>
```

### `ShakeConfirmationModal`
```javascript
<ShakeConfirmationModal
  visible={boolean}
  onConfirm={function}
  onCancel={function}
  loading={boolean}
/>
```

## 🚀 Next Steps & Enhancements

Potential future improvements:
1. **Sensitivity Slider**: Allow users to adjust threshold in Settings
2. **Shake History**: Log all detected shakes for debugging
3. **Haptic Patterns**: Different feedback for different events
4. **Gesture Training**: Learn user's specific shake pattern
5. **Cooldown Countdown**: Show remaining cooldown in UI
6. **Emergency Type Selection**: Different shake actions (police, medical, etc.)

## 📞 Support

For issues or questions:
1. Check console logs (enable DEBUG mode)
2. Verify device accelerometer is functional
3. Test with real device (not emulator if possible)
4. Check AsyncStorage permissions in app settings
5. Verify "Shake to Activate" toggle is ON in Settings

---

**Implementation Complete!** ✅

The shake detection is now production-ready with:
- ✓ Real accelerometer-based detection
- ✓ Persistent user preference
- ✓ Confirmation modal (no accidental triggers)
- ✓ Cooldown period to prevent repeats
- ✓ Haptic feedback for confirmation
- ✓ iOS and Android support
- ✓ Accessible design for elderly users
- ✓ Proper resource cleanup
- ✓ Development logging support

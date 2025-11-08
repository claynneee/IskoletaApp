# Health Connect Permission Setup Guide

## Why the "Allow All" Toggle Doesn't Work

The Health Connect app **cannot enable permissions** for your app until your app has been **rebuilt with the expo-health-connect plugin**. The toggle stays disabled because Health Connect doesn't recognize that ISKOLETA+ can request permissions yet.

## Required Steps to Fix

### Step 1: Rebuild the Android App (REQUIRED)

The `expo-health-connect` plugin was recently added to `app.json`. Plugins require a **full native rebuild** to take effect.

```bash
# Stop the current app completely
# Then rebuild with ONE of these commands:

# Option A: Development build (recommended)
npx expo run:android

# Option B: If Option A fails, try prebuild + build
npx expo prebuild --clean
npx expo run:android

# Option C: Using EAS Build (if set up)
eas build --profile development --platform android --local
```

**Why this is needed:**
- The `expo-health-connect` plugin modifies native Android code
- It adds the Health Connect SDK to your app's build
- Without rebuilding, the app doesn't have the Health Connect integration

### Step 2: After Rebuild, Test Permission Flow

1. **Uninstall the old app** from your device/emulator first
2. **Install the newly built app**
3. **Login to the app**
4. **When the permission dialog appears**, tap "Grant Permissions"
5. **The Health Connect permission screen should now appear**
6. **Grant all permissions** (Steps, Heart Rate, Sleep, Calories, Distance)

### Step 3: Verify in Health Connect App

After granting permissions through the app:
1. Open **Health Connect app** from your app drawer
2. Go to **App permissions** 
3. Find **ISKOLETA+** in the list
4. You should now see all permissions listed and enabled
5. The "Allow all" toggle should now be **ON**

## Troubleshooting

### If Permission Dialog Still Doesn't Appear

Check the logs for these messages:
```
[HealthConnect] Requesting permissions: Steps, HeartRate, SleepSession, ActiveCaloriesBurned, TotalCaloriesBurned, Distance
[HealthService] Initializing Health Connect...
```

If you don't see these logs, the module isn't loading properly.

### If You See "Module not available" Error

This means the rebuild didn't complete properly. Try:

```bash
# Clean everything and rebuild
cd android
./gradlew clean
cd ..
npx expo prebuild --clean
npx expo run:android
```

### If Build Fails

Check that you have:
- Android SDK 29 or higher
- Android Studio installed
- Java 17 or 11 installed

## Quick Test Checklist

After rebuild:
- [ ] App installs without errors
- [ ] Login works
- [ ] Permission dialog appears on first HomeScreen load
- [ ] Tapping "Grant Permissions" opens Health Connect system dialog
- [ ] Can grant individual permissions in Health Connect
- [ ] Health Connect app shows ISKOLETA+ with permissions enabled
- [ ] Sync button works without errors
- [ ] Health data displays on HomeScreen

## Alternative: Manual Testing

If you want to test permissions manually:

1. **Rebuild the app** (required step, can't skip)
2. **After rebuild**, go to Settings in HomeScreen (if we add one)
3. Or use the Sync button which will trigger permissions
4. Check logs to see what's happening

## Current State

- ✅ `expo-health-connect` plugin added to app.json
- ✅ Permission request code implemented
- ✅ Error handling added
- ❌ **App needs REBUILD** for plugin to work
- ❌ Health Connect integration not active until rebuild

# 🔧 REBUILD REQUIRED - Health Connect Permission Fix

## What Was Changed

Updated `app.json` to properly configure the `expo-health-connect` plugin with explicit permission declarations:

```json
[
  "expo-health-connect",
  {
    "healthPermissions": [
      "Steps",
      "HeartRate",
      "SleepSession",
      "ActiveCaloriesBurned",
      "TotalCaloriesBurned",
      "Distance"
    ]
  }
]
```

## Why This Fixes the Issue

**The Problem:**
- `requestPermissions()` was returning an empty array `[]`
- No permission dialog was appearing
- Health Connect didn't recognize the app as requesting permissions

**The Solution:**
- The expo-health-connect plugin needs to be **configured** with the list of permissions
- This configuration generates the proper `AndroidManifest.xml` entries
- Health Connect uses these entries to show the permission dialog

## ⚠️ REBUILD IS MANDATORY

You **MUST** rebuild the app for this fix to work. Config plugin changes require a rebuild.

### Step 1: Stop Everything
```bash
# Stop Metro bundler (Ctrl+C in terminal)
# Close the app on your device
```

### Step 2: Clean Build Cache
```bash
cd /home/miguel/Documents/GitHub/iskoletaMobile

# Clean everything
rm -rf android/build
rm -rf android/app/build
rm -rf node_modules/.cache
```

### Step 3: Rebuild
```bash
# This will regenerate AndroidManifest.xml with proper Health Connect entries
npx expo prebuild --clean

# Then build and install
npx expo run:android
```

### Alternative: If Above Fails
```bash
# Try without prebuild
npx expo run:android --no-bundler

# Then in another terminal start Metro:
npx expo start
```

## After Rebuild - Test

1. **Open the app**
2. **Go to HomeScreen → Tap "Debug" button**
3. **Tap "5. REQUEST PERMISSIONS"**
4. **You should now see the Health Connect permission dialog!**
5. **Grant all permissions**
6. **Check Health Connect app → App permissions → ISKOLETA+**
7. **The "Allow all" toggle should now be ON**

## What to Expect

### Before Rebuild (Current State):
```
LOG  [HealthDebug] Result: []  ❌ Empty, no dialog
```

### After Rebuild (Expected):
```
LOG  [HealthDebug] Result: [permission objects]  ✅ Permissions granted
```

## Verification

After rebuild, run the debug screen tests again:

1. **Run All Tests** - All should pass
2. **Request Permissions** - Should open dialog
3. **Grant permissions** in the dialog
4. **Check Permissions** - Should show all granted
5. **Go to Health Connect app** - Should show ISKOLETA+ with permissions

## Troubleshooting

### If Dialog Still Doesn't Appear

1. **Check AndroidManifest.xml** (after rebuild):
```bash
cat android/app/src/main/AndroidManifest.xml | grep -A 20 "health.permissions"
```

Should contain something like:
```xml
<uses-permission android:name="android.permission.health.READ_STEPS"/>
<uses-permission android:name="android.permission.health.READ_HEART_RATE"/>
...
```

2. **Verify plugin ran**:
```bash
# Check build output for:
# "expo-health-connect: Adding health permissions to manifest"
```

3. **Try complete clean**:
```bash
cd android
./gradlew clean
cd ..
npx expo prebuild --clean
npx expo run:android
```

## Once Working

After permissions are granted:
- ✅ Sync button will work
- ✅ Health data will display on HomeScreen
- ✅ Mental Health and Wellness features will work
- ✅ Background sync will function
- ✅ No more permission errors

## Summary

**Current Issue:** Plugin not configured → AndroidManifest missing entries → Health Connect doesn't recognize app → No dialog

**Fix:** Configure plugin → Rebuild → AndroidManifest updated → Health Connect recognizes app → Dialog appears → Success!

# Build APK with Expo

## Option 1: Build and Run on Device (Requires Android SDK)

```bash
npx expo run:android
```

This requires:
- Android SDK installed and configured
- Android NDK
- ~10GB disk space

## Option 2: Build Release APK

```bash
npx expo run:android --variant release
```

## Useful Options

```bash
# Skip installing dependencies
npx expo run:android --no-install

# Clear build cache
npx expo run:android --no-build-cache

# Specify device
npx expo run:android --device "device-name"

# Use existing APK
npx expo run:android --binary path/to/app.apk
```

## Available Commands

- `npx expo start` - Start dev server
- `npx expo run:android` - Build and run on Android (debug)
- `npx expo run:android --variant release` - Build release variant
- `npx expo prebuild --clean` - Generate native Android project
- `npx expo export` - Export app for hosting

For more info: `npx expo --help`
n# Mobile App Implementation Guide

## Overview
This guide explains how to implement the ISKOLETA+ React Native mobile companion app built with Expo that syncs biometric data from Samsung Health (via Health Connect) to the existing ASP.NET Core backend.

## Technology Stack
- **Framework:** React Native with Expo (managed workflow)
- **UI Library:** Native Base (latest v3)
- **Health Data:** `react-native-health-connect` v3.4.0+ with `expo-health-connect` config plugin
- **Target Platform:** Android (API 29+) only (current scope)
- **Backend:** ASP.NET Core API endpoints (existing implementation)
- **Networking & State:** Axios for REST calls, React Query or Zustand (optional) for client state
- **Background Tasks:** Expo Task Manager + expo-background-fetch for periodic sync

## Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────────────┐
│  Samsung Health │ ──────> │  Health Connect  │ <────── │ React Native (Expo) App │
│  (Data Source)  │         │  (Android APIs)  │         │  (ISKOLETA+)            │
└─────────────────┘         └──────────────────┘         └──────────┬──────────────┘
                                                                     │
                                                                     │ HTTPS (Axios)
                                                                     │ REST API
                                                                     ▼
                                                           ┌─────────────────┐
                                                           │ Backend Server  │
                                                           │ (ASP.NET Core)  │
                                                           └────────┬────────┘
                                                                    │
                                                                    ▼
                                                           ┌─────────────────┐
                                                           │ SQL Database    │
                                                           └─────────────────┘
```

## Backend API Endpoints

> Existing ASP.NET Core endpoints remain unchanged.

### 1. Device Connection
**POST** `/api/health/connect`

Register a mobile device for health data sync.

**Request:**
```json
{
  "userId": "user123",
  "deviceType": "SamsungHealth",
  "deviceToken": "optional-fcm-token-for-notifications"
}
```

**Response:**
```json
{
  "success": true,
  "connectionId": 1,
  "message": "Device connected successfully"
}
```

### 2. Sync Health Data
**POST** `/api/health/sync`

Upload bulk health data from the mobile app.

**Request:**
```json
{
  "userId": "user123",
  "syncTimestamp": "2025-01-15T10:30:00Z",
  "steps": [
    {
      "steps": 8500,
      "distanceMeters": 6800,
      "caloriesBurned": 320,
      "activeMinutes": 65,
      "date": "2025-01-15T00:00:00Z"
    }
  ],
  "heartRate": [
    {
      "heartrate": 72.5,
      "createdAt": "2025-01-15T08:30:00Z"
    }
  ],
  "sleep": [
    {
      "sleepDurationHours": 7.5,
      "sleepQualityPercent": 85,
      "deepSleepPercent": 20,
      "remSleepPercent": 25,
      "lightSleepPercent": 55,
      "sleepDate": "2025-01-14",
      "deviceSource": "SamsungHealth"
    }
  ],
  "calories": [
    {
      "caloriesBurned": 2250,
      "basalCalories": 1600,
      "activeCalories": 650,
      "recordedDate": "2025-01-15T00:00:00Z",
      "deviceSource": "SamsungHealth"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "recordsSynced": {
    "steps": 1,
    "heartRate": 1,
    "sleep": 1,
    "calories": 1
  },
  "lastSyncTime": "2025-01-15T10:30:00Z"
}
```

### 3. Check Sync Status
**GET** `/api/health/status/{userId}`

Get device connection status and last sync time.

**Response:**
```json
{
  "isConnected": true,
  "deviceType": "SamsungHealth",
  "lastSyncAt": "2025-01-15T10:30:00Z",
  "connectedAt": "2025-01-10T14:20:00Z"
}
```

### 4. Disconnect Device
**DELETE** `/api/health/disconnect/{userId}`

Remove device connection (user can reconnect later).

**Response:**
```json
{
  "success": true,
  "message": "Device disconnected successfully"
}
```

## React Native / Expo Setup

### Prerequisites
1. Node.js 18 LTS+
2. Expo CLI (`npm install -g expo-cli`) or `npx expo`
3. Android device or emulator with Health Connect installed (Android 10+)
4. Samsung Health app with sample biometric data

### Project Initialization
```bash
npx create-expo-app iskoleeta-plus --template
cd iskoleeta-plus
```

### Install Dependencies
```bash
npm install react-native-health-connect@^3.4.0 expo-health-connect native-base@^3 axios
npm install @react-native-async-storage/async-storage
npm install expo-background-fetch expo-task-manager expo-device
```

### Initialize Native Base
```bash
npm install react-native-svg@^15 react-native-safe-area-context@^4
```

## Project Dependencies (`package.json` excerpt)

```json
{
  "name": "iskoleeta-plus",
  "version": "1.0.0",
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo run:android",
    "lint": "eslint .",
    "test": "jest"
  },
  "dependencies": {
    "axios": "^1.7.7",
    "expo": "^51.0.0",
    "expo-background-fetch": "~13.0.0",
    "expo-device": "~6.0.0",
    "expo-health-connect": "^3.0.0",
    "expo-task-manager": "~11.0.0",
    "native-base": "^3.5.0",
    "react": "18.2.0",
    "react-native": "0.74.0",
    "react-native-health-connect": "^3.4.0",
    "react-native-safe-area-context": "^4.10.5",
    "react-native-svg": "^15.3.0"
  }
}
```

## Expo Configuration (`app.json` excerpt)

```json
{
  "expo": {
    "name": "ISKOLETA+",
    "slug": "iskoleeta-plus",
    "android": {
      "package": "com.iskoleta.mobile",
      "permissions": [
        "android.permission.INTERNET",
        "android.permission.ACCESS_NETWORK_STATE"
      ],
      "minSdkVersion": 29
    },
    "plugins": [
      "expo-health-connect",
      [
        "expo-build-properties",
        {
          "android": {
            "extraMavenRepos": [
              "https://maven.google.com/"
            ]
          }
        }
      ]
    ]
  }
}
```

## Health Connect Integration (TypeScript)

Create `src/health/healthConnect.ts`:

```ts
import HealthConnect, {
  Permission,
  ReadRecordsRequest,
  StepsRecord,
  HeartRateRecord,
  ActiveCaloriesBurnedRecord,
  SleepSessionRecord
} from 'react-native-health-connect';

const REQUESTED_PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'HeartRate' },
  { accessType: 'read', recordType: 'SleepSession' },
  { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
  { accessType: 'read', recordType: 'TotalCaloriesBurned' },
  { accessType: 'read', recordType: 'Distance' }
];

export async function initializeHealthConnect() {
  await HealthConnect.initialize();
}

export async function requestPermissions() {
  return HealthConnect.requestPermission(REQUESTED_PERMISSIONS);
}

export async function hasAllPermissions() {
  const granted = await HealthConnect.getGrantedPermissions();
  return REQUESTED_PERMISSIONS.every(permission =>
    granted.some(
      grantedPermission =>
        grantedPermission.recordType === permission.recordType &&
        grantedPermission.accessType === permission.accessType
    )
  );
}

export async function readSteps(start: string, end: string) {
  const request: ReadRecordsRequest<'Steps'> = {
    recordType: 'Steps',
    timeRangeFilter: { startTime: start, endTime: end }
  };
  const result = await HealthConnect.readRecords<StepsRecord>(request);
  return result.records;
}

export async function readHeartRate(start: string, end: string) {
  const result = await HealthConnect.readRecords<HeartRateRecord>({
    recordType: 'HeartRate',
    timeRangeFilter: { startTime: start, endTime: end }
  });
  return result.records;
}

export async function readSleep(start: string, end: string) {
  const result = await HealthConnect.readRecords<SleepSessionRecord>({
    recordType: 'SleepSession',
    timeRangeFilter: { startTime: start, endTime: end }
  });
  return result.records;
}

export async function readCalories(start: string, end: string) {
  const result = await HealthConnect.readRecords<ActiveCaloriesBurnedRecord>({
    recordType: 'ActiveCaloriesBurned',
    timeRangeFilter: { startTime: start, endTime: end }
  });
  return result.records;
}
```

## API Integration with Axios

Create `src/api/healthApi.ts`:

```ts
import axios from 'axios';

const client = axios.create({
  baseURL: 'https://your-backend-host',
  timeout: 10_000
});

export interface SyncPayload {
  userId: string;
  syncTimestamp: string;
  steps: Array<{ steps: number; distanceMeters: number; caloriesBurned: number; activeMinutes: number; date: string }>;
  heartRate: Array<{ heartrate: number; createdAt: string }>;
  sleep: Array<{ sleepDurationHours: number; sleepQualityPercent: number; deepSleepPercent: number; remSleepPercent: number; lightSleepPercent: number; sleepDate: string; deviceSource: string }>;
  calories: Array<{ caloriesBurned: number; basalCalories: number; activeCalories: number; recordedDate: string; deviceSource: string }>;
}

export async function connectDevice(payload: { userId: string; deviceToken?: string }) {
  return client.post('/api/health/connect', { ...payload, deviceType: 'SamsungHealth' });
}

export async function syncHealthData(payload: SyncPayload) {
  return client.post('/api/health/sync', payload);
}

export async function getSyncStatus(userId: string) {
  return client.get(`/api/health/status/${userId}`);
}

export async function disconnectDevice(userId: string) {
  return client.delete(`/api/health/disconnect/${userId}`);
}
```

## Data Fetch Workflow Example

Create `src/features/sync/syncController.ts`:

```ts
import { differenceInMinutes, subHours } from 'date-fns';
import { readSteps, readHeartRate, readSleep, readCalories, hasAllPermissions, requestPermissions } from '../../health/healthConnect';
import { syncHealthData } from '../../api/healthApi';

export async function syncLast24Hours(userId: string) {
  if (!(await hasAllPermissions())) {
    await requestPermissions();
  }

  const end = new Date();
  const start = subHours(end, 24);
  const startIso = start.toISOString();
  const endIso = end.toISOString();

  const [steps, heartRate, sleep, calories] = await Promise.all([
    readSteps(startIso, endIso),
    readHeartRate(startIso, endIso),
    readSleep(startIso, endIso),
    readCalories(startIso, endIso)
  ]);

  const payload = {
    userId,
    syncTimestamp: endIso,
    steps: steps.map(record => ({
      steps: record.count,
      distanceMeters: Math.round(record.distance?.inMeters ?? 0),
      caloriesBurned: Math.round(record.calories?.inKilocalories ?? 0),
      activeMinutes: differenceInMinutes(new Date(record.endTime), new Date(record.startTime)),
      date: record.startTime
    })),
    heartRate: heartRate.flatMap(record =>
      record.samples.map(sample => ({
        heartrate: sample.beatsPerMinute,
        createdAt: sample.time
      }))
    ),
    sleep: sleep.map(record => ({
      sleepDurationHours: record.duration / 3_600_000,
      sleepQualityPercent: record.notes?.quality ?? 0,
      deepSleepPercent: record.notes?.deep ?? 0,
      remSleepPercent: record.notes?.rem ?? 0,
      lightSleepPercent: record.notes?.light ?? 0,
      sleepDate: record.startTime.split('T')[0],
      deviceSource: 'SamsungHealth'
    })),
    calories: calories.map(record => ({
      caloriesBurned: Math.round(record.energy.inKilocalories),
      basalCalories: Math.round(record.basalEnergy?.inKilocalories ?? 0),
      activeCalories: Math.round(record.activeEnergy?.inKilocalories ?? 0),
      recordedDate: record.startTime,
      deviceSource: 'SamsungHealth'
    }))
  };

  await syncHealthData(payload);
}
```

> Replace placeholder mapping logic (`record.notes`) with actual fields exposed by `SleepSessionRecord` in production. The above example illustrates the transformation pipeline.

## Native Base UI Components

Create `src/components/DashboardCard.tsx`:

```tsx
import React from 'react';
import { Box, Heading, Text, HStack, VStack, useTheme } from 'native-base';

type DashboardCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
};

export function DashboardCard({ title, value, subtitle, icon }: DashboardCardProps) {
  const theme = useTheme();
  return (
    <Box
      bg={theme.colors.primary[600]}
      borderRadius="xl"
      p={6}
      shadow={5}
      _text={{ color: 'white' }}
    >
      <HStack alignItems="center" justifyContent="space-between">
        <VStack space={2}>
          <Heading color="white" size="md">
            {title}
          </Heading>
          <Text color="white" fontSize="4xl" fontWeight="bold">
            {value}
          </Text>
          {subtitle ? (
            <Text color="white" opacity={0.8} fontSize="sm">
              {subtitle}
            </Text>
          ) : null}
        </VStack>
        {icon}
      </HStack>
    </Box>
  );
}
```

Use in a dashboard screen:

```tsx
import React from 'react';
import { ScrollView, VStack, Button } from 'native-base';
import { DashboardCard } from '../components/DashboardCard';
import { syncLast24Hours } from '../features/sync/syncController';

export function DashboardScreen() {
  return (
    <ScrollView px={4} pt={8} bg="gray.900">
      <VStack space={4}>
        <DashboardCard title="Steps" value="8,500" subtitle="Last synced 10:30" />
        <DashboardCard title="Heart Rate" value="72 bpm" subtitle="Resting" />
        <DashboardCard title="Sleep" value="7.5 h" subtitle="Quality 85%" />
        <Button onPress={() => syncLast24Hours('user123')}>Sync Now</Button>
      </VStack>
    </ScrollView>
  );
}
```

## Background Sync with Expo Task Manager

Create `src/background/syncTask.ts`:

```ts
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import { syncLast24Hours } from '../features/sync/syncController';

const BACKGROUND_SYNC_TASK = 'health-sync-task';

TaskManager.defineTask(BACKGROUND_SYNC_TASK, async ({ data, error }) => {
  if (error) {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }

  try {
    const userId = (data as { userId: string }).userId;
    await syncLast24Hours(userId);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundSync(userId: string) {
  await BackgroundFetch.registerTaskAsync(BACKGROUND_SYNC_TASK, {
    minimumInterval: 6 * 60 * 60, // every 6 hours
    stopOnTerminate: false,
    startOnBoot: true
  });

  await TaskManager.unregisterAllTasksAsync();
  await TaskManager.registerTaskAsync(BACKGROUND_SYNC_TASK, { data: { userId } });
}

export async function unregisterBackgroundSync() {
  if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK)) {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
  }
}
```

Invoke registration after login:

```ts
import { registerBackgroundSync } from './background/syncTask';

async function onLoginSuccess(userId: string) {
  await registerBackgroundSync(userId);
}
```

## Configuration Files

### `tsconfig.json` (partial)
```json
{
  "compilerOptions": {
    "target": "es2017",
    "module": "esnext",
    "jsx": "react-jsx",
    "strict": true,
    "baseUrl": "./",
    "paths": {
      "@health/*": ["src/health/*"],
      "@api/*": ["src/api/*"],
      "@components/*": ["src/components/*"]
    }
  }
}
```

### `.env.example`
```env
API_BASE_URL=https://YOUR_ASPNET_BACKEND
HEALTH_CONNECT_ENABLED=true
```

## Testing

### Backend Testing
1. Validate `/api/health/connect`, `/sync`, `/status`, `/disconnect` endpoints with Postman or curl.
2. Confirm SQL database entries and deduplication logic.
3. Execute automated integration tests to validate payload schema.

### Mobile Testing
1. Run `npx expo start --android` on a device with Samsung Health data.
2. Use Expo dev tools to verify Health Connect permission prompts.
3. Trigger manual sync and confirm backend payloads with a proxy (e.g., `mitmproxy`).
4. Simulate background fetch with `expo start --android --tunnel` then `npx expo run:android` to test `TaskManager` execution.
5. Add Jest or Detox tests for UI and data transformation logic.

## Security Considerations
1. Use HTTPS endpoints exclusively; configure Axios to reject insecure HTTP.
2. Attach JWT bearer tokens to all API requests using Axios interceptors.
3. Store sensitive tokens in secure storage (e.g., `expo-secure-store`).
4. Handle permission denials gracefully and avoid collecting unnecessary health data.
5. Guard background jobs against repeated failures with exponential backoff.

## Deployment
- **Backend:** unchanged ASP.NET Core deployment pipeline (validate Swagger contracts before release).
- **Mobile (Expo):** use EAS Build for Android (`eas build -p android --profile production`) and distribute via Play Console or internal channels.
- Configure runtime environment variables with `app.config.js` for staging/production.
- Monitor health sync jobs via backend logging and Expo Updates release channels.

## Troubleshooting

| Issue | Resolution |
| --- | --- |
| Health Connect unavailable | Ensure device is Android 10+, install Health Connect from Play Store for Android 13 and below. |
| Permissions denied | Re-invoke `requestPermissions()` and provide in-app guidance; open system settings via `HealthConnect.openHealthConnectSettings()`. |
| Background sync not firing | Confirm `BackgroundFetch.getStatusAsync()` returns `Available` and the app is not battery-optimized; verify task registration logs. |
| Duplicate sync payloads | Store `lastSyncTime` in AsyncStorage and skip records already synced before sending payloads. |
| API failures | Inspect Axios error responses, retry with exponential backoff, and surface toast notifications to the user. |

## Support
- Backend API logs: monitor `app.log` on the ASP.NET server.
- Mobile app: enable Expo logging (`expo start --android --no-dev --minify` for release replication).
- Database: query `UserDeviceConnections` for connection state and last sync timestamp.

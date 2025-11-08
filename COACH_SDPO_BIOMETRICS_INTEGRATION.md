# Coach & SDPO Biometrics - Mobile App Integration Guide

**Status**: Phase 8 - Mobile App Updates  
**Backend Status**: ✅ 100% Complete  
**Web Dashboard Status**: ✅ 100% Complete  
**Mobile App Status**: 📋 In Progress

---

## Overview

This document provides comprehensive guidance for implementing Coach and SDPO biometrics support in the iskoletaMobile app. The backend API and web dashboards are already fully implemented with all necessary endpoints and database tables.

### What Changed in the Backend

**Database Migrations Applied:**
- 14 new biometric tables created for Coach and SDPO (Heartbeat, Steps, Sleep, Calories, NormalHeartrate, Readiness, Codes)
- `UserDeviceConnections` table extended with `UserType` column for multi-user support
- All migrations successfully applied to Azure SQL database

**API Endpoints Available:**
- `/api/health/connect` - Connect smartwatch (multi-user via `userType` parameter)
- `/api/health/sync` - Sync biometric data (multi-user via `userType` parameter)
- `/api/health/status/{userId}` - Check device connection status (multi-user via `userType` parameter)
- `/api/health/disconnect/{userId}` - Disconnect device (multi-user via `userType` parameter)
- `/api/coach/generateSmartWatchCode` - Generate pairing code for Coach
- `/api/coach/GetBiometricSummary` - Get Coach's today's metrics
- `/api/sdpo/generateSmartWatchCode` - Generate pairing code for SDPO
- `/api/sdpo/GetBiometricSummary` - Get SDPO's today's metrics

---

## Implementation Tasks

### Task 1: Update Authentication Service

**File**: `src/services/authService.ts`

**Current State**:
```typescript
async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await axios.post(`${BASE_URL}/api/user/auth`, {
        email: credentials.email,
        password: credentials.password,
    });
    
    const session = {
        userId: response.data.userId,
        firstName: response.data.firstName,
        role: response.data.role,
        profileImage: response.data.profileImage,
    };
    
    await storageService.saveUserSession(session);
    return response.data;
}
```

**Required Changes**:
```typescript
async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await axios.post(`${BASE_URL}/api/user/auth`, {
        email: credentials.email,
        password: credentials.password,
    });
    
    // IMPORTANT: Capture the actual userType from backend
    const session: UserSession = {
        userId: response.data.userId,
        userType: response.data.userType || 'student', // NEW: Store userType (coach, sdpo, or student)
        firstName: response.data.firstName,
        role: response.data.role,
        profileImage: response.data.profileImage,
    };
    
    await storageService.saveUserSession(session);
    return response.data;
}
```

**Why**: The backend now returns `userType` in the login response. This must be stored in the user session so all API calls can use the correct endpoints.

---

### Task 2: Update User Session Type

**File**: `src/types/index.ts` or `src/types/auth.ts`

**Required Addition**:
```typescript
export interface UserSession {
    userId: string;
    userType: 'student' | 'coach' | 'sdpo'; // NEW
    firstName: string;
    role: string;
    profileImage?: string;
    // ... existing fields
}
```

---

### Task 3: Update Health API Client

**File**: `src/api/healthApi.ts`

**Current State**:
```typescript
export async function connectDevice(payload: {
    userId: string;
    deviceToken?: string;
}) {
    return client.post('/api/health/connect', {
        userId: parseInt(payload.userId, 10),
        deviceType: 'SamsungHealth',
        deviceToken: payload.deviceToken,
    });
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

**Required Changes**:
```typescript
export async function connectDevice(payload: {
    userId: string;
    deviceToken?: string;
    userType?: string; // NEW parameter
}) {
    return client.post('/api/health/connect', {
        userId: parseInt(payload.userId, 10),
        deviceType: 'SamsungHealth',
        deviceToken: payload.deviceToken,
        userType: payload.userType || 'student', // NEW: pass userType to backend
    });
}

// NEW: Updated signature with userType parameter
export async function syncHealthData(payload: SyncPayload, userType: string = 'student') {
    return client.post(`/api/health/sync?userType=${userType}`, payload);
}

// NEW: Updated signature with userType parameter
export async function getSyncStatus(userId: string, userType: string = 'student') {
    return client.get(`/api/health/status/${userId}?userType=${userType}`);
}

// NEW: Updated signature with userType parameter
export async function disconnectDevice(userId: string, userType: string = 'student') {
    return client.delete(`/api/health/disconnect/${userId}?userType=${userType}`);
}

// NEW: Coach-specific endpoints
export async function generateCoachPairingCode() {
    return client.post('/api/coach/generateSmartWatchCode');
}

export async function getCoachBiometricSummary() {
    return client.get('/api/coach/GetBiometricSummary');
}

// NEW: SDPO-specific endpoints
export async function generateSdpoPairingCode() {
    return client.post('/api/sdpo/generateSmartWatchCode');
}

export async function getSdpoBiometricSummary() {
    return client.get('/api/sdpo/GetBiometricSummary');
}
```

---

### Task 4: Update Health Service

**File**: `src/services/healthService.ts`

**Current State**:
```typescript
async setupHealthConnect(userId: string): Promise<HealthConnectionResult> {
    const permissionResult = await this.requestHealthPermissions();
    
    if (!permissionResult.success || !permissionResult.permissionsGranted) {
        return permissionResult;
    }

    return await this.connectToBackend(userId);
}

async connectToBackend(userId: string): Promise<HealthConnectionResult> {
    const response = await connectDevice({
        userId,
        deviceToken: undefined,
    });
    // ... implementation
}
```

**Required Changes**:
```typescript
async setupHealthConnect(userId: string, userType: string = 'student'): Promise<HealthConnectionResult> {
    const permissionResult = await this.requestHealthPermissions();
    
    if (!permissionResult.success || !permissionResult.permissionsGranted) {
        return permissionResult;
    }

    return await this.connectToBackend(userId, userType); // NEW: pass userType
}

async connectToBackend(userId: string, userType: string = 'student'): Promise<HealthConnectionResult> {
    const response = await connectDevice({
        userId,
        deviceToken: undefined,
        userType, // NEW: pass userType to API
    });
    // ... implementation
}

// NEW: Update sync method to include userType
async syncHealthData(payload: SyncPayload, userType: string = 'student'): Promise<SyncResult> {
    return await healthApi.syncHealthData(payload, userType);
}

// NEW: Update status check to include userType
async getConnectionStatus(userId: string, userType: string = 'student'): Promise<DeviceStatus> {
    return await healthApi.getSyncStatus(userId, userType);
}

// NEW: Update disconnect to include userType
async disconnect(userId: string, userType: string = 'student'): Promise<DisconnectResult> {
    return await healthApi.disconnectDevice(userId, userType);
}
```

---

### Task 5: Update Dashboard Screen

**File**: `src/screens/DashboardScreen.tsx` (or relevant coach/sdpo dashboard)

**Current Implementation**:
```typescript
export const DashboardScreen: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [metrics, setMetrics] = useState<BiometricMetrics | null>(null);

    useEffect(() => {
        const initHealth = async () => {
            const session = await storageService.getUserSession();
            if (session?.userId) {
                await healthService.setupHealthConnect(session.userId);
            }
            setLoading(false);
        };

        initHealth();
    }, []);

    return (
        <ScrollView>
            <BiometricCards metrics={metrics} />
            <ActivityChart />
        </ScrollView>
    );
};
```

**Required Changes**:
```typescript
export const DashboardScreen: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [metrics, setMetrics] = useState<BiometricMetrics | null>(null);

    useEffect(() => {
        const initHealth = async () => {
            const session = await storageService.getUserSession();
            if (session?.userId) {
                // NEW: Pass userType from session to setup health connect
                await healthService.setupHealthConnect(
                    session.userId,
                    session.userType || 'student'
                );
                
                // NEW: Load metrics based on userType
                const metricsData = await loadBiometricMetrics(
                    session.userId,
                    session.userType || 'student'
                );
                setMetrics(metricsData);
            }
            setLoading(false);
        };

        initHealth();
    }, []);

    return (
        <ScrollView>
            <BiometricCards metrics={metrics} />
            <ActivityChart />
            <DeviceStatusCard /> {/* NEW: Show device connection status */}
        </ScrollView>
    );
};

// NEW: Helper function to load metrics based on user type
async function loadBiometricMetrics(userId: string, userType: string) {
    try {
        if (userType === 'coach') {
            return await healthApi.getCoachBiometricSummary();
        } else if (userType === 'sdpo') {
            return await healthApi.getSdpoBiometricSummary();
        } else {
            return await healthApi.getStudentBiometricSummary();
        }
    } catch (error) {
        console.error('Error loading metrics:', error);
        return null;
    }
}
```

---

### Task 6: Add Device Status Component

**File**: `src/components/DeviceStatusCard.tsx` (NEW FILE)

**Implementation**:
```typescript
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { storageService } from '../services/storageService';
import * as healthApi from '../api/healthApi';

export const DeviceStatusCard: React.FC = () => {
    const [isConnected, setIsConnected] = useState(false);
    const [deviceType, setDeviceType] = useState<string | null>(null);
    const [lastSync, setLastSync] = useState<string | null>(null);

    useEffect(() => {
        checkDeviceStatus();
    }, []);

    const checkDeviceStatus = async () => {
        try {
            const session = await storageService.getUserSession();
            if (session?.userId) {
                const status = await healthApi.getSyncStatus(
                    session.userId,
                    session.userType || 'student'
                );
                setIsConnected(status.isConnected);
                setDeviceType(status.deviceType);
                setLastSync(status.lastSyncAt);
            }
        } catch (error) {
            console.error('Error checking device status:', error);
        }
    };

    return (
        <View style={styles.card}>
            <Text style={styles.title}>Device Status</Text>
            <View style={styles.statusContainer}>
                <View style={[
                    styles.statusDot,
                    { backgroundColor: isConnected ? '#28a745' : '#dc3545' }
                ]} />
                <Text style={styles.statusText}>
                    {isConnected ? `Connected: ${deviceType}` : 'No device connected'}
                </Text>
            </View>
            {lastSync && (
                <Text style={styles.syncTime}>
                    Last sync: {new Date(lastSync).toLocaleTimeString()}
                </Text>
            )}
            <TouchableOpacity
                style={styles.refreshButton}
                onPress={checkDeviceStatus}
            >
                <Text style={styles.refreshText}>Refresh</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: 16,
        marginVertical: 8,
        backgroundColor: '#fff',
        borderRadius: 8,
        elevation: 2,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 8,
    },
    statusText: {
        fontSize: 14,
        color: '#333',
    },
    syncTime: {
        fontSize: 12,
        color: '#999',
        marginBottom: 12,
    },
    refreshButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: '#007bff',
        borderRadius: 4,
        alignItems: 'center',
    },
    refreshText: {
        color: '#fff',
        fontWeight: '500',
    },
});
```

---

### Task 7: Add Pairing Code Generation (For Coach/SDPO)

**File**: `src/screens/PairingSetupScreen.tsx` (NEW FILE for Coach/SDPO users)

**Implementation**:
```typescript
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { storageService } from '../services/storageService';
import * as healthApi from '../api/healthApi';

export const PairingSetupScreen: React.FC = () => {
    const [pairingCode, setPairingCode] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const generatePairingCode = async () => {
        setLoading(true);
        setError(null);
        try {
            const session = await storageService.getUserSession();
            
            let response;
            if (session?.userType === 'coach') {
                response = await healthApi.generateCoachPairingCode();
            } else if (session?.userType === 'sdpo') {
                response = await healthApi.generateSdpoPairingCode();
            } else {
                setError('Invalid user type');
                return;
            }

            if (response.data?.success) {
                setPairingCode(response.data.code);
                // Auto-clear after 10 minutes
                setTimeout(() => setPairingCode(null), 600000);
            } else {
                setError('Failed to generate pairing code');
            }
        } catch (err) {
            setError('Error generating pairing code: ' + (err instanceof Error ? err.message : 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Smart Watch Pairing Setup</Text>
            <Text style={styles.instruction}>
                Generate a pairing code and enter it in the mobile health app on your smartwatch.
            </Text>

            {error && <Text style={styles.error}>{error}</Text>}

            {pairingCode ? (
                <View style={styles.codeContainer}>
                    <Text style={styles.codeLabel}>Your Pairing Code</Text>
                    <Text style={styles.code}>{pairingCode}</Text>
                    <Text style={styles.expiry}>Expires in 10 minutes</Text>
                </View>
            ) : (
                <TouchableOpacity
                    style={styles.generateButton}
                    onPress={generatePairingCode}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Generate Code</Text>
                    )}
                </TouchableOpacity>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 16,
        textAlign: 'center',
    },
    instruction: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 20,
    },
    error: {
        color: '#dc3545',
        textAlign: 'center',
        marginBottom: 16,
    },
    codeContainer: {
        backgroundColor: '#fff',
        padding: 24,
        borderRadius: 8,
        alignItems: 'center',
        elevation: 2,
    },
    codeLabel: {
        fontSize: 14,
        color: '#666',
        marginBottom: 12,
    },
    code: {
        fontSize: 40,
        fontWeight: 'bold',
        color: '#007bff',
        fontFamily: 'monospace',
        letterSpacing: 4,
        marginBottom: 12,
    },
    expiry: {
        fontSize: 12,
        color: '#999',
    },
    generateButton: {
        backgroundColor: '#007bff',
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
```

---

### Task 8: Update Navigation for Coach/SDPO

**File**: `src/navigation/CoachNavigator.ts` or `src/navigation/SdpoNavigator.ts` (if they exist)

**Add to the navigation stack**:
```typescript
import { PairingSetupScreen } from '../screens/PairingSetupScreen';

// In your stack navigator:
export const CoachNavigator = () => (
    <Stack.Navigator>
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="PairingSetup" component={PairingSetupScreen} /> {/* NEW */}
        {/* ... other screens ... */}
    </Stack.Navigator>
);
```

---

## Testing Checklist

- [ ] **Authentication**: Login with Coach account and verify `userType='coach'` is stored
- [ ] **Authentication**: Login with SDPO account and verify `userType='sdpo'` is stored
- [ ] **Device Connection**: Connect smartwatch using Coach credentials
- [ ] **API Calls**: Verify `/api/health/sync?userType=coach` is called with correct data
- [ ] **Biometric Display**: Verify Coach dashboard shows Coach's biometric data
- [ ] **Device Status**: Check device connection status displays correctly
- [ ] **Pairing Code**: Generate pairing code and verify it's 6 digits
- [ ] **Code Expiry**: Verify code disappears after 10 minutes
- [ ] **Multi-user**: Switch between accounts and verify correct data is shown

---

## API Call Examples

### Connect Device (Coach)
```typescript
POST /api/health/connect
{
    "userId": 123,
    "deviceType": "SamsungHealth",
    "deviceToken": "token_123",
    "userType": "coach"  // REQUIRED
}
```

### Sync Health Data (SDPO)
```typescript
POST /api/health/sync?userType=sdpo
{
    "userId": 456,
    "heartRate": 72,
    "steps": 5000,
    "sleep": 7.5,
    "calories": 2000
}
```

### Check Device Status (Coach)
```typescript
GET /api/health/status/123?userType=coach
// Returns: { isConnected: true, deviceType: "SamsungHealth", lastSyncAt: "..." }
```

### Generate Coach Pairing Code
```typescript
POST /api/coach/generateSmartWatchCode
// Returns: { success: true, code: "ABC123" }
```

---

## Key Points

1. **userType is Critical**: Every API call to `/api/health/*` endpoints must include the `userType` query parameter
2. **User Session Storage**: Store `userType` in user session immediately after login
3. **Endpoint Differences**:
   - Multi-user endpoints: `/api/health/*` with `userType` parameter
   - Coach-specific: `/api/coach/*`
   - SDPO-specific: `/api/sdpo/*`
   - Student endpoints remain unchanged
4. **Error Handling**: Handle cases where device is not connected gracefully
5. **Auto-retry**: Implement exponential backoff for sync failures

---

## Files to Create

1. `src/screens/PairingSetupScreen.tsx` - Pairing code generation UI
2. `src/components/DeviceStatusCard.tsx` - Device connection status display

## Files to Modify

1. `src/services/authService.ts` - Add userType to session
2. `src/types/index.ts` - Update UserSession interface
3. `src/api/healthApi.ts` - Add userType parameters to all functions
4. `src/services/healthService.ts` - Update methods to accept userType
5. `src/screens/DashboardScreen.tsx` - Use userType in health setup
6. `src/navigation/*.ts` - Add new screens to navigation if needed

---

## Deployment Notes

- **Backend**: Already deployed to Azure SQL and production API
- **Web Dashboard**: Already deployed with biometric UI
- **Mobile App**: Requires testing in staging before production push
- **Database**: No changes needed on mobile - all data syncs through API

---

## Support & Questions

For backend or web dashboard questions, refer to:
- Backend: `/home/miguel/Documents/GitHub/iskoletaplus/IMPLEMENTATION_SUMMARY_FINAL.md`
- Web Dashboard: `/home/miguel/Documents/GitHub/iskoletaplus/COACH_SDPO_BIOMETRICS_IMPLEMENTATION.md`

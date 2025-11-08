import axios from 'axios';
import { API_BASE_URL } from '@env';

const client = axios.create({
  baseURL: API_BASE_URL || 'https://fitnss-production.up.railway.app',
  timeout: 10000
});

client.interceptors.request.use(async config => {
  const token = process.env.API_BEARER_TOKEN;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface StepPayload {
  steps: number;
  distanceMeters: number;
  caloriesBurned: number;
  activeMinutes: number;
  date: string;
}

export interface HeartRatePayload {
  heartrate: number;
  createdAt: string;
}

export interface SleepPayload {
  sleepDurationHours: number;
  sleepQualityPercent: number;
  deepSleepPercent: number;
  remSleepPercent: number;
  lightSleepPercent: number;
  sleepDate: string;
  deviceSource: string;
}

export interface CaloriesPayload {
  caloriesBurned: number;
  basalCalories: number;
  activeCalories: number;
  recordedDate: string;
  deviceSource: string;
}

export interface SyncPayload {
  userId: string | number;
  syncTimestamp: string;
  steps: StepPayload[];
  heartRate: HeartRatePayload[];
  sleep: SleepPayload[];
  calories: CaloriesPayload[];
}

export async function connectDevice(payload: { userId: string; deviceToken?: string; userType?: string }) {
  return client.post('/api/health/connect', { 
    userId: parseInt(payload.userId, 10),
    deviceType: 'SamsungHealth',
    deviceToken: payload.deviceToken,
    userType: payload.userType || 'student'
  });
}

export async function syncHealthData(payload: SyncPayload, userType: string = 'student') {
  try {
    console.log('[HealthApi] Sending sync request to:', `/api/health/sync?userType=${userType}`);
    console.log('[HealthApi] Payload:', JSON.stringify(payload, null, 2));
    const response = await client.post(`/api/health/sync?userType=${userType}`, payload);
    console.log('[HealthApi] Sync successful:', response.data);
    return response;
  } catch (error: any) {
    console.error('[HealthApi] Sync failed');
    console.error('[HealthApi] Error status:', error.response?.status);
    console.error('[HealthApi] Error data:', JSON.stringify(error.response?.data, null, 2));
    console.error('[HealthApi] Error message:', error.message);
    throw error;
  }
}

export async function getSyncStatus(userId: string, userType: string = 'student') {
  return client.get(`/api/health/status/${userId}?userType=${userType}`);
}

export async function disconnectDevice(userId: string, userType: string = 'student') {
  return client.delete(`/api/health/disconnect/${userId}?userType=${userType}`);
}

// Coach-specific endpoints
export async function generateCoachPairingCode() {
  return client.post('/api/coach/generateSmartWatchCode');
}

export async function getCoachBiometricSummary() {
  return client.get('/api/coach/GetBiometricSummary');
}

// SDPO-specific endpoints
export async function generateSdpoPairingCode() {
  return client.post('/api/sdpo/generateSmartWatchCode');
}

export async function getSdpoBiometricSummary() {
  return client.get('/api/sdpo/GetBiometricSummary');
}

// Biometric History Types
export interface DailyBiometricData {
  date: string;
  steps: number;
  heartRate: number;
  sleep: number;
  calories: number;
  activeMinutes: number;
  distance: number;
}

export interface BiometricAverages {
  steps: number;
  heartRate: number;
  sleep: number;
  calories: number;
}

export interface BiometricContext {
  baselineHeartRate: number;
  daysWithData: {
    steps: number;
    heartRate: number;
    sleep: number;
    calories: number;
  };
}

export interface BiometricHistoryResponse {
  success: boolean;
  userId: number;
  period: {
    startDate: string;
    endDate: string;
    days: number;
  };
  daily: DailyBiometricData[];
  averages: BiometricAverages;
  context: BiometricContext;
  message?: string;
}

export async function getBiometricHistory(userId: string, days: number = 7, userType?: string) {
  // Validate days parameter - handle NaN
  const safeDays = isNaN(days) || days < 1 ? 7 : days;
  const validDays = Math.max(1, Math.min(Math.floor(safeDays), 30)); // Between 1-30 days
  
  // Determine the correct endpoint based on userType
  let endpoint = '/api/GetBiometricHistory';
  if (userType === 'coach') {
    endpoint = '/api/coach/GetBiometricHistory';
  } else if (userType === 'sdpo') {
    endpoint = '/api/sdpo/GetBiometricHistory';
  }
  
  console.log('[HealthApi] getBiometricHistory called:', { userId, requestedDays: days, safeDays, validDays, userType, endpoint });
  
  return client.get<BiometricHistoryResponse>(endpoint, {
    params: { userId: parseInt(userId, 10), days: validDays }
  });
}

import type {
  Permission,
  ReadRecordsOptions,
  ReadRecordsResult,
  StepsRecord,
  HeartRateRecord,
  SleepSessionRecord,
  ActiveCaloriesBurnedRecord,
  TotalCaloriesBurnedRecord,
  DistanceRecord
} from 'react-native-health-connect';

let HealthConnectModule: any = null;

try {
  HealthConnectModule = require('react-native-health-connect');
} catch (error) {
  console.warn('react-native-health-connect not available:', error);
}

const PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'HeartRate' },
  { accessType: 'read', recordType: 'SleepSession' },
  { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
  { accessType: 'read', recordType: 'TotalCaloriesBurned' },
  { accessType: 'read', recordType: 'Distance' }
];

export async function initializeHealthConnect() {
  if (!HealthConnectModule || !HealthConnectModule.initialize) {
    throw new Error('Health Connect module not available');
  }
  await HealthConnectModule.initialize();
}

export async function hasAllPermissions() {
  if (!HealthConnectModule || !HealthConnectModule.getGrantedPermissions) {
    return false;
  }
  const granted = await HealthConnectModule.getGrantedPermissions();
  const allGranted = PERMISSIONS.every(permission =>
    granted.some(
      (grantedPermission: Permission) =>
        grantedPermission.recordType === permission.recordType &&
        grantedPermission.accessType === permission.accessType
    )
  );
  
  if (!allGranted) {
    // Log which permissions are missing for debugging
    const missing = PERMISSIONS.filter(permission =>
      !granted.some(
        (grantedPermission: Permission) =>
          grantedPermission.recordType === permission.recordType &&
          grantedPermission.accessType === permission.accessType
      )
    );
    console.log('[HealthConnect] Missing permissions:', missing.map(p => p.recordType).join(', '));
  }
  
  return allGranted;
}

export async function requestPermissions() {
  if (!HealthConnectModule || !HealthConnectModule.requestPermission) {
    return [];
  }
  console.log('[HealthConnect] Requesting permissions:', PERMISSIONS.map(p => p.recordType).join(', '));
  return HealthConnectModule.requestPermission(PERMISSIONS);
}

export async function getMissingPermissions(): Promise<string[]> {
  if (!HealthConnectModule || !HealthConnectModule.getGrantedPermissions) {
    return [];
  }
  const granted = await HealthConnectModule.getGrantedPermissions();
  const missing = PERMISSIONS.filter(permission =>
    !granted.some(
      (grantedPermission: Permission) =>
        grantedPermission.recordType === permission.recordType &&
        grantedPermission.accessType === permission.accessType
    )
  );
  return missing.map(p => p.recordType);
}

function buildRange(start: string, end: string) {
  return {
    operator: 'between' as const,
    startTime: start,
    endTime: end
  };
}

export async function readSteps(start: string, end: string) {
  const options: ReadRecordsOptions = {
    timeRangeFilter: buildRange(start, end)
  };
  const result: ReadRecordsResult<'Steps'> = await HealthConnectModule.readRecords('Steps', options);
  return result.records;
}

export async function readHeartRate(start: string, end: string) {
  const options: ReadRecordsOptions = {
    timeRangeFilter: buildRange(start, end)
  };
  const result: ReadRecordsResult<'HeartRate'> = await HealthConnectModule.readRecords('HeartRate', options);
  return result.records;
}

export async function readSleep(start: string, end: string) {
  const options: ReadRecordsOptions = {
    timeRangeFilter: buildRange(start, end)
  };
  const result: ReadRecordsResult<'SleepSession'> = await HealthConnectModule.readRecords('SleepSession', options);
  return result.records;
}

export async function readCalories(start: string, end: string) {
  const options: ReadRecordsOptions = {
    timeRangeFilter: buildRange(start, end)
  };
  const active: ReadRecordsResult<'ActiveCaloriesBurned'> = await HealthConnectModule.readRecords('ActiveCaloriesBurned', options);
  const total: ReadRecordsResult<'TotalCaloriesBurned'> = await HealthConnectModule.readRecords('TotalCaloriesBurned', options);
  return { active: active.records, total: total.records };
}

export async function readDistance(start: string, end: string) {
  const options: ReadRecordsOptions = {
    timeRangeFilter: buildRange(start, end)
  };
  const result: ReadRecordsResult<'Distance'> = await HealthConnectModule.readRecords('Distance', options);
  return result.records;
}

export async function checkHealthConnectStatus() {
  if (!HealthConnectModule) {
    return { available: false, message: 'Module not loaded' };
  }
  
  try {
    if (HealthConnectModule.getSdkStatus) {
      const status = await HealthConnectModule.getSdkStatus();
      return { available: true, sdkStatus: status };
    }
    return { available: true, sdkStatus: 'unknown' };
  } catch (error: any) {
    return { available: false, message: error.message };
  }
}

export async function openHealthConnectSettings() {
  if (!HealthConnectModule || !HealthConnectModule.openHealthConnectSettings) {
    throw new Error('openHealthConnectSettings not available');
  }
  console.log('[HealthConnect] Opening Health Connect settings...');
  await HealthConnectModule.openHealthConnectSettings();
}

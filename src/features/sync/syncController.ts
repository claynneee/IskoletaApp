import { subHours, differenceInMinutes } from 'date-fns';
import {
  hasAllPermissions,
  requestPermissions,
  readSteps,
  readHeartRate,
  readSleep,
  readCalories,
  readDistance
} from '@health/healthConnect';
import { syncHealthData } from '@api/healthApi';
import { storageService } from '@services/storageService';

function toIso(value: Date) {
  return value.toISOString();
}

export async function syncLast24Hours(userId: string, userType: string = 'student') {
  console.log('[SyncController] Starting sync for user:', userId, 'userType:', userType);
  
  if (!(await hasAllPermissions())) {
    console.log('[SyncController] Requesting permissions...');
    await requestPermissions();
    
    // Check again after requesting
    if (!(await hasAllPermissions())) {
      throw new Error('Health Connect permissions not granted. Please grant all permissions to sync health data.');
    }
  }

  const end = new Date();
  
  // Get last sync timestamp to avoid duplicate data
  const lastSyncTime = await storageService.getLastSyncTime();
  let start: Date;
  
  if (lastSyncTime) {
    // Sync from last sync time to now (incremental sync)
    start = new Date(lastSyncTime);
    console.log('[SyncController] Incremental sync from last sync:', start.toISOString());
  } else {
    // First sync: get last 24 hours
    start = subHours(end, 24);
    console.log('[SyncController] First sync: fetching last 24 hours');
  }
  
  const range = { startIso: toIso(start), endIso: toIso(end) };
  console.log('[SyncController] Syncing data from', start.toISOString(), 'to', end.toISOString());

  // Read data with individual error handling
  const [steps, heartRate, sleep, calories, distance] = await Promise.all([
    readSteps(range.startIso, range.endIso).catch(err => {
      console.warn('[SyncController] Failed to read steps:', err.message);
      return [];
    }),
    readHeartRate(range.startIso, range.endIso).catch(err => {
      console.warn('[SyncController] Failed to read heart rate:', err.message);
      return [];
    }),
    readSleep(range.startIso, range.endIso).catch(err => {
      console.warn('[SyncController] Failed to read sleep:', err.message);
      return [];
    }),
    readCalories(range.startIso, range.endIso).catch(err => {
      console.warn('[SyncController] Failed to read calories:', err.message);
      return { active: [], total: [] };
    }),
    readDistance(range.startIso, range.endIso).catch(err => {
      console.warn('[SyncController] Failed to read distance:', err.message);
      return [];
    })
  ]);
  
  console.log('[SyncController] Read data:');
  console.log('  - Steps records:', steps.length);
  console.log('  - Heart rate records:', heartRate.length);
  console.log('  - Sleep records:', sleep.length);
  console.log('  - Calories records:', calories.active.length);
  console.log('  - Distance records:', distance.length);

  const payload = {
    userId, // Keep as string per API docs
    syncTimestamp: range.endIso,
    steps: steps.map(record => {
      const recordAny = record as any; // Type assertion for extended properties
      const meters = distance.find(d => d.startTime === record.startTime)?.distance?.inMeters ?? 0;
      // Use the date from startTime but ensure it's today if it's recent data
      const recordDate = new Date(record.startTime);
      const today = new Date();
      
      // If the record is from within the last 24 hours, use today's date
      // to avoid timezone issues causing yesterday's date
      const timeDiff = today.getTime() - recordDate.getTime();
      const hoursAgo = timeDiff / (1000 * 60 * 60);
      
      // Backend expects full ISO timestamp with time: YYYY-MM-DDTHH:MM:SS.000Z
      const dateToUse = hoursAgo < 24 
        ? new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString()
        : new Date(recordDate.getFullYear(), recordDate.getMonth(), recordDate.getDate()).toISOString();
      
      const stepData = {
        Steps: record.count, // C# Pascal Case
        DistanceMeters: Math.round(meters),
        CaloriesBurned: Math.round(recordAny.calories?.inKilocalories ?? 0),
        ActiveMinutes: differenceInMinutes(new Date(record.endTime), new Date(record.startTime)),
        Date: dateToUse
      };
      console.log('[SyncController] Step record:', JSON.stringify(stepData));
      return stepData;
    }),
    heartRate: heartRate.flatMap(record =>
      record.samples.map(sample => ({
        Heartrate: sample.beatsPerMinute, // C# Pascal Case
        CreatedAt: sample.time
      }))
    ),
    sleep: sleep.map(record => {
      const recordAny = record as any; // Type assertion for extended properties
      const durationMs = new Date(record.endTime).getTime() - new Date(record.startTime).getTime();
      return {
        SleepDurationHours: durationMs / 3_600_000, // C# Pascal Case
        SleepQualityPercent: recordAny.notes?.quality ?? 0,
        DeepSleepPercent: recordAny.notes?.deep ?? 0,
        RemSleepPercent: recordAny.notes?.rem ?? 0,
        LightSleepPercent: recordAny.notes?.light ?? 0,
        SleepDate: record.startTime.split('T')[0],
        DeviceSource: 'SamsungHealth'
      };
    }),
    calories: calories.active.map(record => ({
      CaloriesBurned: Math.round(record.energy.inKilocalories), // C# Pascal Case
      BasalCalories: 0,
      ActiveCalories: Math.round(record.energy.inKilocalories),
      RecordedDate: record.startTime,
      DeviceSource: 'SamsungHealth'
    }))
  };

  console.log('[SyncController] Sending payload to API...');
  console.log('[SyncController] Payload summary:', {
    userId: payload.userId,
    userType: userType,
    stepsCount: payload.steps.length,
    heartRateCount: payload.heartRate.length,
    sleepCount: payload.sleep.length,
    caloriesCount: payload.calories.length
  });
  
  // Backend expects Pascal Case (C# conventions)
  const cleanPayload: any = {
    UserId: parseInt(userId, 10), // Backend expects int, not string
    SyncTimestamp: payload.syncTimestamp,
  };
  
  if (payload.steps.length > 0) cleanPayload.Steps = payload.steps;
  if (payload.heartRate.length > 0) cleanPayload.HeartRate = payload.heartRate;
  if (payload.sleep.length > 0) cleanPayload.Sleep = payload.sleep;
  if (payload.calories.length > 0) cleanPayload.Calories = payload.calories;
  
  console.log('[SyncController] Sending clean payload (C# format):', JSON.stringify(cleanPayload, null, 2));
  
  const result = await syncHealthData(cleanPayload, userType);
  console.log('[SyncController] Sync response:', result.data);
  
  // Save current timestamp as last sync time to avoid duplicates on next sync
  await storageService.saveLastSyncTime(end.toISOString());
  console.log('[SyncController] Last sync time updated:', end.toISOString());
  
  return result;
}

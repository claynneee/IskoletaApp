export async function initializeHealthConnect() {
  return false;
}

export async function hasAllPermissions() {
  return false;
}

export async function requestPermissions() {
  return [];
}

export async function readSteps() {
  return [];
}

export async function readHeartRate() {
  return [];
}

export async function readSleep() {
  return [];
}

export async function readCalories() {
  return { active: [], total: [] };
}

export async function readDistance() {
  return [];
}

export async function checkHealthConnectStatus() {
  return { available: false, message: 'Health Connect is only available on Android' };
}

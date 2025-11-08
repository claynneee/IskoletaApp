import { HealthChallenge } from './aiService';
import { getBiometricHistory, BiometricHistoryResponse } from '@api/healthApi';
import { ChallengeProgress } from './storageService';

/**
 * Extract target value from challenge goal string
 * Examples: "10,000 steps per day" -> 10000
 *           "8 hours per night" -> 8
 *           "2,000 calories daily" -> 2000
 */
function extractTargetValue(goal: string): number {
  // Remove commas and extract first number
  const match = goal.replace(/,/g, '').match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

/**
 * Calculate current progress for a challenge based on recent biometric data
 */
function calculateChallengeProgress(
  challenge: HealthChallenge,
  biometricData: BiometricHistoryResponse,
  weekStartDate: string
): { currentValue: number; targetValue: number; completed: boolean } {
  const targetValue = extractTargetValue(challenge.goal);
  const weekStart = new Date(weekStartDate);
  const now = new Date();
  
  // Filter data to only include days since challenge started
  const relevantDays = biometricData.daily.filter(day => {
    const dayDate = new Date(day.date);
    return dayDate >= weekStart && dayDate <= now;
  });

  let currentValue = 0;
  const daysCount = relevantDays.length || 1;

  switch (challenge.targetMetric) {
    case 'steps':
      // Average daily steps
      const totalSteps = relevantDays.reduce((sum, day) => sum + day.steps, 0);
      currentValue = Math.round(totalSteps / daysCount);
      break;

    case 'sleep':
      // Average nightly sleep hours
      const totalSleep = relevantDays.reduce((sum, day) => sum + day.sleep, 0);
      const sleepDays = relevantDays.filter(day => day.sleep > 0).length || 1;
      currentValue = Math.round((totalSleep / sleepDays) * 10) / 10;
      break;

    case 'calories':
      // Average daily calories
      const totalCalories = relevantDays.reduce((sum, day) => sum + day.calories, 0);
      currentValue = Math.round(totalCalories / daysCount);
      break;

    case 'heartRate':
      // Average heart rate
      const totalHR = relevantDays.reduce((sum, day) => sum + day.heartRate, 0);
      const hrDays = relevantDays.filter(day => day.heartRate > 0).length || 1;
      currentValue = Math.round(totalHR / hrDays);
      break;

    default:
      currentValue = 0;
  }

  const completed = currentValue >= targetValue;

  return { currentValue, targetValue, completed };
}

/**
 * Calculate progress for all challenges
 */
export async function calculateAllChallengesProgress(
  userId: string,
  challenges: HealthChallenge[],
  weekStartDate: string,
  userType?: string
): Promise<ChallengeProgress[]> {
  try {
    // Validate weekStartDate
    if (!weekStartDate) {
      console.warn('[ChallengeTracker] Invalid weekStartDate, using current date');
      weekStartDate = new Date().toISOString();
    }
    
    // Fetch biometric data since challenge started
    const weekStart = new Date(weekStartDate);
    const now = new Date();
    const daysSinceStart = Math.ceil((now.getTime() - weekStart.getTime()) / (1000 * 60 * 60 * 24));
    
    // Ensure we request at least 1 day and at most 7 days
    const daysToFetch = Math.max(1, Math.min(daysSinceStart, 7));
    
    console.log('[ChallengeTracker] Requesting biometric history:', {
      userId,
      weekStartDate,
      daysSinceStart,
      daysToFetch,
      userType
    });
    
    const response = await getBiometricHistory(userId, daysToFetch, userType);
    
    if (!response.data.success) {
      console.warn('[ChallengeTracker] Failed to fetch biometric data');
      return challenges.map(challenge => ({
        challengeId: challenge.id,
        completed: false,
        currentValue: 0,
        targetValue: extractTargetValue(challenge.goal),
        lastUpdated: new Date().toISOString(),
      }));
    }

    const progress: ChallengeProgress[] = challenges.map(challenge => {
      const { currentValue, targetValue, completed } = calculateChallengeProgress(
        challenge,
        response.data,
        weekStartDate
      );

      return {
        challengeId: challenge.id,
        completed,
        currentValue,
        targetValue,
        lastUpdated: new Date().toISOString(),
      };
    });

    return progress;
  } catch (error) {
    console.error('[ChallengeTracker] Error calculating progress:', error);
    return challenges.map(challenge => ({
      challengeId: challenge.id,
      completed: false,
      currentValue: 0,
      targetValue: extractTargetValue(challenge.goal),
      lastUpdated: new Date().toISOString(),
    }));
  }
}

/**
 * Get progress percentage (0-100)
 */
export function getProgressPercentage(current: number, target: number): number {
  if (target === 0) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

/**
 * Format metric value with appropriate unit
 */
export function formatMetricValue(value: number, metric: string): string {
  switch (metric) {
    case 'steps':
      return value.toLocaleString();
    case 'sleep':
      return `${value}h`;
    case 'calories':
      return `${value} kcal`;
    case 'heartRate':
      return `${value} bpm`;
    default:
      return value.toString();
  }
}

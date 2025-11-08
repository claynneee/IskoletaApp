import AsyncStorage from '@react-native-async-storage/async-storage';
import { Badge, BADGES, EarnedBadge, UserBadgeStats } from '../types/badges';
import { ChallengeProgress } from './storageService';
import { HealthChallenge } from './aiService';

const STORAGE_KEYS = {
  BADGES: '@badges',
  BADGE_STATS: '@badge_stats',
};

/**
 * Get user's badge statistics
 */
export async function getUserBadgeStats(userId: string): Promise<UserBadgeStats> {
  try {
    const statsData = await AsyncStorage.getItem(`${STORAGE_KEYS.BADGE_STATS}_${userId}`);
    if (statsData) {
      return JSON.parse(statsData);
    }
    
    // Return default stats
    return {
      totalChallengesCompleted: 0,
      currentStreak: 0,
      longestStreak: 0,
      stepsGoalsCompleted: 0,
      sleepGoalsCompleted: 0,
      heartRateGoalsCompleted: 0,
      caloriesGoalsCompleted: 0,
      weeklyGoalsCompleted: 0,
    };
  } catch (error) {
    console.error('[BadgeService] Error getting user stats:', error);
    return {
      totalChallengesCompleted: 0,
      currentStreak: 0,
      longestStreak: 0,
      stepsGoalsCompleted: 0,
      sleepGoalsCompleted: 0,
      heartRateGoalsCompleted: 0,
      caloriesGoalsCompleted: 0,
      weeklyGoalsCompleted: 0,
    };
  }
}

/**
 * Update user's badge statistics
 */
export async function updateUserBadgeStats(
  userId: string,
  stats: Partial<UserBadgeStats>
): Promise<void> {
  try {
    const currentStats = await getUserBadgeStats(userId);
    const updatedStats = { ...currentStats, ...stats };
    await AsyncStorage.setItem(
      `${STORAGE_KEYS.BADGE_STATS}_${userId}`,
      JSON.stringify(updatedStats)
    );
  } catch (error) {
    console.error('[BadgeService] Error updating user stats:', error);
  }
}

/**
 * Get user's earned badges
 */
export async function getEarnedBadges(userId: string): Promise<EarnedBadge[]> {
  try {
    const badgesData = await AsyncStorage.getItem(`${STORAGE_KEYS.BADGES}_${userId}`);
    return badgesData ? JSON.parse(badgesData) : [];
  } catch (error) {
    console.error('[BadgeService] Error getting earned badges:', error);
    return [];
  }
}

/**
 * Award a badge to the user
 */
export async function awardBadge(userId: string, badgeId: string): Promise<boolean> {
  try {
    const earnedBadges = await getEarnedBadges(userId);
    
    // Check if already earned
    if (earnedBadges.some(b => b.badgeId === badgeId)) {
      return false;
    }
    
    // Add new badge
    const newBadge: EarnedBadge = {
      badgeId,
      earnedAt: new Date().toISOString(),
      isNew: true,
    };
    
    earnedBadges.push(newBadge);
    
    await AsyncStorage.setItem(
      `${STORAGE_KEYS.BADGES}_${userId}`,
      JSON.stringify(earnedBadges)
    );
    
    console.log(`[BadgeService] Badge awarded: ${badgeId}`);
    return true;
  } catch (error) {
    console.error('[BadgeService] Error awarding badge:', error);
    return false;
  }
}

/**
 * Mark badges as viewed (remove "NEW!" indicator)
 */
export async function markBadgesAsViewed(userId: string): Promise<void> {
  try {
    const earnedBadges = await getEarnedBadges(userId);
    const updated = earnedBadges.map(badge => ({ ...badge, isNew: false }));
    await AsyncStorage.setItem(
      `${STORAGE_KEYS.BADGES}_${userId}`,
      JSON.stringify(updated)
    );
  } catch (error) {
    console.error('[BadgeService] Error marking badges as viewed:', error);
  }
}

/**
 * Check for newly earned badges based on current stats
 */
export async function checkAndAwardNewBadges(userId: string): Promise<EarnedBadge[]> {
  try {
    const stats = await getUserBadgeStats(userId);
    const earned = await getEarnedBadges(userId);
    const earnedIds = new Set(earned.map(b => b.badgeId));
    const newlyEarned: EarnedBadge[] = [];
    
    for (const badge of BADGES) {
      if (!earnedIds.has(badge.id) && badge.checkCriteria(stats)) {
        const awarded = await awardBadge(userId, badge.id);
        if (awarded) {
          newlyEarned.push({
            badgeId: badge.id,
            earnedAt: new Date().toISOString(),
            isNew: true,
          });
        }
      }
    }
    
    return newlyEarned;
  } catch (error) {
    console.error('[BadgeService] Error checking for new badges:', error);
    return [];
  }
}

/**
 * Update stats after completing challenges
 */
export async function updateStatsFromChallengeCompletion(
  userId: string,
  challenges: HealthChallenge[],
  progress: ChallengeProgress[]
): Promise<void> {
  try {
    const currentStats = await getUserBadgeStats(userId);
    
    // Count completed challenges by type
    let totalCompleted = 0;
    let stepsCompleted = 0;
    let sleepCompleted = 0;
    let heartRateCompleted = 0;
    let caloriesCompleted = 0;
    
    challenges.forEach((challenge, index) => {
      const challengeProgress = progress[index];
      if (challengeProgress?.completed) {
        totalCompleted++;
        
        switch (challenge.targetMetric) {
          case 'steps':
            stepsCompleted++;
            break;
          case 'sleep':
            sleepCompleted++;
            break;
          case 'heartRate':
            heartRateCompleted++;
            break;
          case 'calories':
            caloriesCompleted++;
            break;
        }
      }
    });
    
    // Check if all 3 challenges completed (perfect week)
    const weeklyCompleted = totalCompleted === 3 ? 1 : 0;
    
    // Update streak
    let newStreak = currentStats.currentStreak;
    if (weeklyCompleted > 0) {
      newStreak++;
    }
    
    const updatedStats: UserBadgeStats = {
      totalChallengesCompleted: currentStats.totalChallengesCompleted + totalCompleted,
      currentStreak: newStreak,
      longestStreak: Math.max(currentStats.longestStreak, newStreak),
      stepsGoalsCompleted: currentStats.stepsGoalsCompleted + stepsCompleted,
      sleepGoalsCompleted: currentStats.sleepGoalsCompleted + sleepCompleted,
      heartRateGoalsCompleted: currentStats.heartRateGoalsCompleted + heartRateCompleted,
      caloriesGoalsCompleted: currentStats.caloriesGoalsCompleted + caloriesCompleted,
      weeklyGoalsCompleted: currentStats.weeklyGoalsCompleted + weeklyCompleted,
      firstChallengeDate: currentStats.firstChallengeDate || new Date().toISOString(),
    };
    
    await updateUserBadgeStats(userId, updatedStats);
  } catch (error) {
    console.error('[BadgeService] Error updating stats from challenges:', error);
  }
}

/**
 * Get badge by ID
 */
export function getBadgeById(badgeId: string): Badge | undefined {
  return BADGES.find(b => b.id === badgeId);
}

/**
 * Get all badges with earned status
 */
export async function getAllBadgesWithStatus(userId: string): Promise<Array<Badge & { earned: boolean; earnedAt?: string }>> {
  const earnedBadges = await getEarnedBadges(userId);
  const earnedMap = new Map(earnedBadges.map(b => [b.badgeId, b.earnedAt]));
  
  return BADGES.map(badge => ({
    ...badge,
    earned: earnedMap.has(badge.id),
    earnedAt: earnedMap.get(badge.id),
  }));
}

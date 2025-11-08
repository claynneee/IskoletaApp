export type BadgeCategory = 'milestone' | 'challenge' | 'streak' | 'achievement';

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  category: BadgeCategory;
  requirement: string; // Human readable requirement
  checkCriteria: (userStats: UserBadgeStats) => boolean; // Function to check if earned
}

export interface UserBadgeStats {
  totalChallengesCompleted: number;
  currentStreak: number;
  longestStreak: number;
  stepsGoalsCompleted: number;
  sleepGoalsCompleted: number;
  heartRateGoalsCompleted: number;
  caloriesGoalsCompleted: number;
  weeklyGoalsCompleted: number;
  firstChallengeDate?: string;
}

export interface EarnedBadge {
  badgeId: string;
  earnedAt: string;
  isNew?: boolean; // For showing "NEW!" indicator
}

// Define all available badges
export const BADGES: Badge[] = [
  // Milestone Badges
  {
    id: 'first_challenge',
    name: 'First Steps',
    description: 'Complete your first challenge',
    icon: '🎯',
    category: 'milestone',
    requirement: 'Complete 1 challenge',
    checkCriteria: (stats) => stats.totalChallengesCompleted >= 1,
  },
  {
    id: 'challenge_warrior',
    name: 'Challenge Warrior',
    description: 'Complete 5 challenges',
    icon: '⚔️',
    category: 'milestone',
    requirement: 'Complete 5 challenges',
    checkCriteria: (stats) => stats.totalChallengesCompleted >= 5,
  },
  {
    id: 'champion',
    name: 'Champion',
    description: 'Complete 10 challenges',
    icon: '🏆',
    category: 'milestone',
    requirement: 'Complete 10 challenges',
    checkCriteria: (stats) => stats.totalChallengesCompleted >= 10,
  },
  
  // Category-specific Badges
  {
    id: 'step_master',
    name: 'Step Master',
    description: 'Complete 3 step challenges',
    icon: '👟',
    category: 'challenge',
    requirement: 'Complete 3 step goals',
    checkCriteria: (stats) => stats.stepsGoalsCompleted >= 3,
  },
  {
    id: 'sleep_champion',
    name: 'Sleep Champion',
    description: 'Complete 3 sleep challenges',
    icon: '😴',
    category: 'challenge',
    requirement: 'Complete 3 sleep goals',
    checkCriteria: (stats) => stats.sleepGoalsCompleted >= 3,
  },
  {
    id: 'heart_hero',
    name: 'Heart Hero',
    description: 'Complete 3 heart rate challenges',
    icon: '❤️',
    category: 'challenge',
    requirement: 'Complete 3 heart rate goals',
    checkCriteria: (stats) => stats.heartRateGoalsCompleted >= 3,
  },
  {
    id: 'calorie_crusher',
    name: 'Calorie Crusher',
    description: 'Complete 3 calorie challenges',
    icon: '🔥',
    category: 'challenge',
    requirement: 'Complete 3 calorie goals',
    checkCriteria: (stats) => stats.caloriesGoalsCompleted >= 3,
  },
  
  // Streak Badges
  {
    id: 'week_warrior',
    name: 'Week Warrior',
    description: 'Complete all challenges in a week',
    icon: '📅',
    category: 'streak',
    requirement: 'Complete 3/3 weekly challenges',
    checkCriteria: (stats) => stats.weeklyGoalsCompleted >= 1,
  },
  {
    id: 'consistency_king',
    name: 'Consistency King',
    description: 'Complete 3 weeks in a row',
    icon: '👑',
    category: 'streak',
    requirement: 'Complete 3 consecutive weeks',
    checkCriteria: (stats) => stats.currentStreak >= 3,
  },
  
  // Achievement Badges
  {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'Complete a challenge within 3 days',
    icon: '🐦',
    category: 'achievement',
    requirement: 'Complete any challenge quickly',
    checkCriteria: (stats) => stats.firstChallengeDate !== undefined,
  },
  {
    id: 'perfect_week',
    name: 'Perfect Week',
    description: 'Complete all 3 challenges at 100%',
    icon: '⭐',
    category: 'achievement',
    requirement: 'Achieve 100% on all weekly goals',
    checkCriteria: (stats) => stats.weeklyGoalsCompleted >= 1,
  },
];

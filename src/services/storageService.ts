import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserSession {
  userId: string;
  email: string;
  firstName: string;
  role: string;
  userType: string;
  profileImage?: string;
}

export interface ChallengeProgress {
  challengeId: string;
  completed: boolean;
  currentValue: number;
  targetValue: number;
  lastUpdated: string;
}

export interface CachedChallenges {
  observations: any[];
  challenges: any[];
  progress: ChallengeProgress[];
  generatedAt: string;
  userId: string;
  weekStartDate: string;
}

const STORAGE_KEYS = {
  USER_SESSION: '@user_session',
  HEALTH_CONNECTED: '@health_connected',
  LAST_SYNC: '@last_sync',
  CHALLENGES: '@challenges',
  BADGES: '@badges',
  BADGE_STATS: '@badge_stats',
  WELCOME_SEEN: '@welcome_seen',
  HEALTH_PROMPT_SEEN: '@health_prompt_seen',
};

export const storageService = {
  // User Session Management
  async saveUserSession(session: UserSession): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_SESSION, JSON.stringify(session));
    } catch (error) {
      console.error('Error saving user session:', error);
      throw error;
    }
  },

  async getUserSession(): Promise<UserSession | null> {
    try {
      const sessionData = await AsyncStorage.getItem(STORAGE_KEYS.USER_SESSION);
      return sessionData ? JSON.parse(sessionData) : null;
    } catch (error) {
      console.error('Error getting user session:', error);
      return null;
    }
  },

  async clearUserSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.USER_SESSION);
    } catch (error) {
      console.error('Error clearing user session:', error);
      throw error;
    }
  },

  // Health Connect Status
  async setHealthConnected(isConnected: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HEALTH_CONNECTED, JSON.stringify(isConnected));
    } catch (error) {
      console.error('Error saving health connection status:', error);
    }
  },

  async isHealthConnected(): Promise<boolean> {
    try {
      const status = await AsyncStorage.getItem(STORAGE_KEYS.HEALTH_CONNECTED);
      return status ? JSON.parse(status) : false;
    } catch (error) {
      console.error('Error getting health connection status:', error);
      return false;
    }
  },

  // Last Sync Timestamp
  async saveLastSyncTime(timestamp: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC, timestamp);
    } catch (error) {
      console.error('Error saving last sync time:', error);
    }
  },

  async getLastSyncTime(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC);
    } catch (error) {
      console.error('Error getting last sync time:', error);
      return null;
    }
  },

  // Challenge Caching
  async saveChallenges(userId: string, observations: any[], challenges: any[]): Promise<void> {
    try {
      const now = new Date().toISOString();
      const progress: ChallengeProgress[] = challenges.map(challenge => ({
        challengeId: challenge.id,
        completed: false,
        currentValue: 0,
        targetValue: 0, // Will be calculated when checking progress
        lastUpdated: now,
      }));

      const cachedData: CachedChallenges = {
        userId,
        observations,
        challenges,
        progress,
        generatedAt: now,
        weekStartDate: now,
      };
      await AsyncStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(cachedData));
    } catch (error) {
      console.error('Error saving challenges:', error);
    }
  },

  async getCachedChallenges(userId: string): Promise<CachedChallenges | null> {
    try {
      const cachedData = await AsyncStorage.getItem(STORAGE_KEYS.CHALLENGES);
      if (!cachedData) return null;

      const parsed: CachedChallenges = JSON.parse(cachedData);
      
      // Only return if it's for the same user and generated within last 7 days
      if (parsed.userId !== userId) return null;
      
      const generatedTime = new Date(parsed.generatedAt).getTime();
      const now = new Date().getTime();
      const daysSinceGeneration = (now - generatedTime) / (1000 * 60 * 60 * 24);
      
      // Cache expires after 7 days (weekly challenges)
      if (daysSinceGeneration > 7) {
        await AsyncStorage.removeItem(STORAGE_KEYS.CHALLENGES);
        return null;
      }
      
      return parsed;
    } catch (error) {
      console.error('Error getting cached challenges:', error);
      return null;
    }
  },

  async clearCachedChallenges(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.CHALLENGES);
    } catch (error) {
      console.error('Error clearing cached challenges:', error);
    }
  },

  async updateChallengeProgress(userId: string, progress: ChallengeProgress[]): Promise<void> {
    try {
      const cachedData = await this.getCachedChallenges(userId);
      if (!cachedData) return;

      cachedData.progress = progress;
      await AsyncStorage.setItem(STORAGE_KEYS.CHALLENGES, JSON.stringify(cachedData));
    } catch (error) {
      console.error('Error updating challenge progress:', error);
    }
  },

  // Clear All Data
  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.USER_SESSION,
        STORAGE_KEYS.HEALTH_CONNECTED,
        STORAGE_KEYS.LAST_SYNC,
        STORAGE_KEYS.CHALLENGES,
      ]);
    } catch (error) {
      console.error('Error clearing all storage:', error);
      throw error;
    }
  },

  async setWelcomeScreenSeen(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.WELCOME_SEEN, JSON.stringify(true));
    } catch (error) {
      console.error('Error saving welcome screen status:', error);
      throw error;
    }
  },

  async hasSeenWelcomeScreen(): Promise<boolean> {
    try {
      const status = await AsyncStorage.getItem(STORAGE_KEYS.WELCOME_SEEN);
      return status ? JSON.parse(status) === true : false;
    } catch (error) {
      console.error('Error getting welcome screen status:', error);
      return false;
    }
  },

  async setHealthPromptSeen(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HEALTH_PROMPT_SEEN, JSON.stringify(true));
    } catch (error) {
      console.error('Error saving health prompt status:', error);
      throw error;
    }
  },

  async hasSeenHealthPrompt(): Promise<boolean> {
    try {
      const status = await AsyncStorage.getItem(STORAGE_KEYS.HEALTH_PROMPT_SEEN);
      return status ? JSON.parse(status) === true : false;
    } catch (error) {
      console.error('Error getting health prompt status:', error);
      return false;
    }
  },
};

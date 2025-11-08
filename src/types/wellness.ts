// Wellness and Mental Health Tracking Types

export interface StressMoodEntry {
  id?: number;
  usersId?: number;
  stressLevel: number; // 1-10
  moodState: 'positive' | 'neutral' | 'negative';
  moodDescription: string;
  notes?: string;
  recordedAt?: string;
  createdAt?: string;
}

export interface StressMoodAnalytics {
  avgStress7d: number;
  maxStress7d?: number;
  positiveMoodCount: number;
  negativeMoodCount: number;
  neutralMoodCount: number;
}

export interface WellnessReferral {
  id: number;
  userId: number;
  userType: 'student' | 'coach' | 'sdpo';
  referralType: 'guidance' | 'medical' | 'emergency';
  reason: string;
  status: 'pending' | 'scheduled' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  referredById?: number;
  referredByType?: 'coach' | 'sdpo' | 'system';
  referredByName?: string;
  scheduledDate?: string;
  completedDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SubmitStressMoodRequest {
  usersId?: number;
  stressLevel: number;
  moodState: 'positive' | 'neutral' | 'negative';
  moodDescription: string;
  notes?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

// Validation functions
export const isValidStressLevel = (level: number): boolean => {
  return Number.isInteger(level) && level >= 1 && level <= 10;
};

export const isValidMoodState = (state: string): state is 'positive' | 'neutral' | 'negative' => {
  return ['positive', 'neutral', 'negative'].includes(state);
};

// Mood description options
export const MOOD_DESCRIPTIONS = {
  positive: ['happy', 'motivated', 'energetic', 'confident', 'peaceful'],
  neutral: ['calm', 'content', 'indifferent'],
  negative: ['stressed', 'anxious', 'tired', 'overwhelmed', 'sad', 'frustrated'],
} as const;

// Priority colors for UI
export const PRIORITY_COLORS = {
  low: '#6c757d',
  medium: '#17a2b8',
  high: '#ffc107',
  urgent: '#dc3545',
} as const;

// Status colors for UI
export const STATUS_COLORS = {
  pending: '#6c757d',
  scheduled: '#007bff',
  completed: '#28a745',
  cancelled: '#343a40',
} as const;

// Referral type colors for UI
export const REFERRAL_TYPE_COLORS = {
  guidance: '#17a2b8',
  medical: '#dc3545',
  emergency: '#ffc107',
} as const;

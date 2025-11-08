import axios from 'axios';
import { API_BASE_URL } from '@env';
import {
  StressMoodEntry,
  StressMoodAnalytics,
  WellnessReferral,
  SubmitStressMoodRequest,
  ApiResponse,
} from '../types/wellness';
import { storageService } from '../services/storageService';

const BASE_URL = API_BASE_URL || 'https://fitnss-production.up.railway.app';

class WellnessApi {
  /**
   * Submit stress and mood data for a student
   */
  async submitStressMood(data: SubmitStressMoodRequest): Promise<ApiResponse> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
        };
      }

      // Include userId in request
      const requestData = {
        ...data,
        usersId: parseInt(session.userId, 10),
      };

      const response = await axios.post(
        `${BASE_URL}/Student/SubmitStressMood`,
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Submit stress/mood error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to submit stress/mood data',
      };
    }
  }

  /**
   * Get stress/mood history for a student
   * @param days Number of days to retrieve (default: 30)
   */
  async getStressMoodHistory(days: number = 30): Promise<ApiResponse<StressMoodEntry[]>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
          data: [],
        };
      }

      const response = await axios.get(
        `${BASE_URL}/Student/GetStressMoodHistory`,
        {
          params: { 
            days,
            userId: parseInt(session.userId, 10),
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Get stress/mood history error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve history',
        data: [],
      };
    }
  }

  /**
   * Get 7-day stress/mood analytics for a student
   */
  async getStressMoodAnalytics(): Promise<ApiResponse<StressMoodAnalytics>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
        };
      }

      const response = await axios.get(
        `${BASE_URL}/Student/GetStressMoodAnalytics`,
        {
          params: { 
            userId: parseInt(session.userId, 10),
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Get stress/mood analytics error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve analytics',
      };
    }
  }

  /**
   * Get wellness referrals for the current user (all user types)
   */
  async getWellnessReferrals(userType: 'student' | 'coach' | 'sdpo' = 'student'): Promise<ApiResponse<WellnessReferral[]>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
          data: [],
        };
      }

      // Determine the correct endpoint based on user type
      let endpoint = '';
      switch (userType) {
        case 'student':
          endpoint = `${BASE_URL}/Student/GetWellnessReferralsJson`;
          break;
        case 'coach':
          endpoint = `${BASE_URL}/Coach/GetWellnessReferralsJson`;
          break;
        case 'sdpo':
          endpoint = `${BASE_URL}/Sdpo/GetWellnessReferralsJson`;
          break;
      }

      const response = await axios.get(endpoint, {
        params: {
          userId: session.userId,
        },
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return response.data;
    } catch (error: any) {
      console.error('Get wellness referrals error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve referrals',
        data: [],
      };
    }
  }

  /**
   * Submit stress/mood for Coach
   */
  async submitCoachStressMood(data: SubmitStressMoodRequest): Promise<ApiResponse> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
        };
      }

      // Include userId in request
      const requestData = {
        ...data,
        usersId: parseInt(session.userId, 10),
      };

      const response = await axios.post(
        `${BASE_URL}/Coach/SubmitStressMood`,
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Submit coach stress/mood error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to submit stress/mood data',
      };
    }
  }

  /**
   * Get stress/mood history for Coach
   * @param days Number of days to retrieve (default: 30)
   */
  async getCoachStressMoodHistory(days: number = 30): Promise<ApiResponse<StressMoodEntry[]>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
          data: [],
        };
      }

      const response = await axios.get(
        `${BASE_URL}/Coach/GetStressMoodHistory`,
        {
          params: { 
            days,
            userId: parseInt(session.userId, 10),
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Get coach stress/mood history error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve history',
        data: [],
      };
    }
  }

  /**
   * Get 7-day stress/mood analytics for Coach
   */
  async getCoachStressMoodAnalytics(): Promise<ApiResponse<StressMoodAnalytics>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
        };
      }

      const response = await axios.get(
        `${BASE_URL}/Coach/GetStressMoodAnalytics`,
        {
          params: { 
            userId: parseInt(session.userId, 10),
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Get coach stress/mood analytics error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve analytics',
      };
    }
  }

  /**
   * Submit stress/mood for SDPO
   */
  async submitSdpoStressMood(data: SubmitStressMoodRequest): Promise<ApiResponse> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
        };
      }

      // Include userId in request
      const requestData = {
        ...data,
        usersId: parseInt(session.userId, 10),
      };

      const response = await axios.post(
        `${BASE_URL}/Sdpo/SubmitStressMood`,
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Submit SDPO stress/mood error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to submit stress/mood data',
      };
    }
  }

  /**
   * Get stress/mood history for SDPO
   * @param days Number of days to retrieve (default: 30)
   */
  async getSdpoStressMoodHistory(days: number = 30): Promise<ApiResponse<StressMoodEntry[]>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
          data: [],
        };
      }

      const response = await axios.get(
        `${BASE_URL}/Sdpo/GetStressMoodHistory`,
        {
          params: { 
            days,
            userId: parseInt(session.userId, 10),
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Get SDPO stress/mood history error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve history',
        data: [],
      };
    }
  }

  /**
   * Get 7-day stress/mood analytics for SDPO
   */
  async getSdpoStressMoodAnalytics(): Promise<ApiResponse<StressMoodAnalytics>> {
    try {
      // Get current user session
      const session = await storageService.getUserSession();
      if (!session || !session.userId) {
        return {
          success: false,
          message: 'User not authenticated. Please log in again.',
        };
      }

      const response = await axios.get(
        `${BASE_URL}/Sdpo/GetStressMoodAnalytics`,
        {
          params: { 
            userId: parseInt(session.userId, 10),
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('Get SDPO stress/mood analytics error:', error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to retrieve analytics',
      };
    }
  }
}

export const wellnessApi = new WellnessApi();

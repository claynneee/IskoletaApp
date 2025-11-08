import axios from 'axios';
import { storageService, UserSession } from './storageService';
import { API_BASE_URL } from '@env';

const BASE_URL = API_BASE_URL || 'https://fitnss-production.up.railway.app';

export interface LoginCredentials {
  loginInput: string;  // email for student, organization ID for coach/sdpo
  password: string;
  userType: 'student' | 'coach' | 'sdpo';
}

export interface LoginResponse {
  success: boolean;
  userId: string;
  firstName: string;
  role: string;
  userType: string;
  profileImage?: string;
  message?: string;
}

class AuthService {
  /**
   * Login user with email/organization ID and password
   * Supports Student (email), Coach (org ID), and SDPO (org ID)
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const { loginInput, password, userType } = credentials;

      const requestData = {
        loginInput: loginInput.trim(),
        password: password,
        userType: userType,
      };

      console.log('AUTH REQUEST:', {
        url: `${BASE_URL}/api/user/auth`,
        data: { ...requestData, password: '***' },
      });

      // Use the new API authentication endpoint
      const response = await axios.post(`${BASE_URL}/api/user/auth`, requestData, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('AUTH RESPONSE:', response.data);

      // Check for successful authentication
      if (response.data.success && response.data.userId) {
        const loginResponse: LoginResponse = {
          success: true,
          userId: response.data.userId,
          firstName: response.data.firstName,
          role: response.data.role,
          userType: response.data.userType || userType,
          profileImage: response.data.profileImage,
        };

        // Save session
        const session: UserSession = {
          userId: response.data.userId,
          email: userType === 'student' ? loginInput : '',
          firstName: response.data.firstName,
          role: response.data.role,
          userType: response.data.userType || userType,
          profileImage: response.data.profileImage,
        };
        await storageService.saveUserSession(session);

        return loginResponse;
      }

      // If success is false in response
      return {
        success: false,
        userId: '',
        firstName: '',
        role: '',
        userType: '',
        message: response.data.message || 'Login failed',
      };
    } catch (error: any) {
      console.error('Login error full:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      
      let errorMessage = 'Unable to connect to server. Please check your connection.';
      
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        errorMessage = 'Cannot connect to server. Please ensure the backend is running at ' + BASE_URL;
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data.message || 'Invalid input';
        console.log('400 Error message:', errorMessage);
      } else if (error.response?.status === 401) {
        errorMessage = error.response.data.message || 'Invalid credentials';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      return {
        success: false,
        userId: '',
        firstName: '',
        role: '',
        userType: '',
        message: errorMessage,
      };
    }
  }

  /**
   * Logout user and clear session
   */
  async logout(): Promise<void> {
    try {
      await storageService.clearAll();
      
      // Optionally call backend logout endpoint
      await axios.post(`${BASE_URL}/Login/Logout`).catch(() => {
        // Ignore logout errors
      });
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Check if user is logged in
   */
  async isLoggedIn(): Promise<boolean> {
    const session = await storageService.getUserSession();
    return session !== null;
  }

  /**
   * Get current user session
   */
  async getCurrentUser(): Promise<UserSession | null> {
    return await storageService.getUserSession();
  }
}

export const authService = new AuthService();

import { Platform } from 'react-native';
import { storageService } from './storageService';
import { connectDevice } from '@api/healthApi';

let healthConnectModule: any = null;

// Dynamically import Health Connect only on native platforms
async function getHealthConnect() {
  if (Platform.OS === 'web') {
    return null;
  }
  
  if (!healthConnectModule) {
    try {
      healthConnectModule = await import('@health/healthConnect');
    } catch (error) {
      console.error('Error loading Health Connect module:', error);
      return null;
    }
  }
  
  return healthConnectModule;
}

export interface HealthConnectionResult {
  success: boolean;
  permissionsGranted: boolean;
  message?: string;
}

class HealthService {
  /**
   * Initialize Health Connect and request permissions
   */
  async requestHealthPermissions(): Promise<HealthConnectionResult> {
    try {
      if (Platform.OS === 'web') {
        return {
          success: false,
          permissionsGranted: false,
          message: 'Health Connect is not available on web',
        };
      }

      const healthConnect = await getHealthConnect();
      if (!healthConnect) {
        console.error('[HealthService] Health Connect module failed to load');
        return {
          success: false,
          permissionsGranted: false,
          message: 'Health Connect module not available. Did you rebuild the app after adding expo-health-connect plugin?',
        };
      }

      console.log('[HealthService] Health Connect module loaded successfully');
      console.log('[HealthService] Initializing Health Connect...');
      
      // Initialize Health Connect
      try {
        await healthConnect.initializeHealthConnect();
        console.log('[HealthService] Health Connect initialized successfully');
      } catch (initError: any) {
        console.error('[HealthService] Failed to initialize Health Connect:', initError.message);
        return {
          success: false,
          permissionsGranted: false,
          message: `Failed to initialize Health Connect: ${initError.message}. The app may need to be rebuilt.`,
        };
      }
      
      console.log('[HealthService] Checking existing permissions...');

      // Check if permissions are already granted
      const hasPermissions = await healthConnect.hasAllPermissions();
      console.log('[HealthService] Has all permissions:', hasPermissions);
      
      if (!hasPermissions) {
        console.log('[HealthService] Requesting permissions...');
        
        // Request permissions
        const grantedPermissions = await healthConnect.requestPermissions();
        console.log('[HealthService] Granted permissions:', grantedPermissions);
        
        // Check again after request
        const permissionsGranted = await healthConnect.hasAllPermissions();
        console.log('[HealthService] Permissions granted after request:', permissionsGranted);
        
        if (!permissionsGranted) {
          return {
            success: false,
            permissionsGranted: false,
            message: 'Health Connect permissions were not granted. Please grant all permissions.',
          };
        }
      }

      // Save health connection status
      await storageService.setHealthConnected(true);

      return {
        success: true,
        permissionsGranted: true,
      };
    } catch (error: any) {
      console.error('Error requesting health permissions:', error);
      return {
        success: false,
        permissionsGranted: false,
        message: error.message || 'Failed to request Health Connect permissions',
      };
    }
  }

  /**
   * Connect device to backend after permissions are granted
   */
  async connectToBackend(userId: string, userType: string = 'student'): Promise<HealthConnectionResult> {
    try {
      const response = await connectDevice({
        userId,
        deviceToken: undefined, // Optional: Add FCM token if needed
        userType,
      });

      if (response.data.success) {
        await storageService.setHealthConnected(true);
        return {
          success: true,
          permissionsGranted: true,
          message: 'Device connected successfully',
        };
      }

      return {
        success: false,
        permissionsGranted: true,
        message: response.data.message || 'Failed to connect device to backend',
      };
    } catch (error: any) {
      console.error('Error connecting to backend:', error);
      return {
        success: false,
        permissionsGranted: true,
        message: error.message || 'Failed to connect to backend',
      };
    }
  }

  /**
   * Complete health setup: request permissions and connect to backend
   */
  async setupHealthConnect(userId: string, userType: string = 'student'): Promise<HealthConnectionResult> {
    // First, request Health Connect permissions
    const permissionResult = await this.requestHealthPermissions();
    
    if (!permissionResult.success || !permissionResult.permissionsGranted) {
      return permissionResult;
    }

    // Then, connect device to backend
    const connectionResult = await this.connectToBackend(userId, userType);
    
    return connectionResult;
  }

  /**
   * Check if Health Connect is already set up and connected
   */
  async isHealthConnected(): Promise<boolean> {
    try {
      if (Platform.OS === 'web') {
        return false;
      }

      const isConnected = await storageService.isHealthConnected();
      
      if (!isConnected) {
        return false;
      }

      // Also verify that permissions are still granted
      const healthConnect = await getHealthConnect();
      if (!healthConnect) {
        return false;
      }

      const hasPermissions = await healthConnect.hasAllPermissions();
      
      if (!hasPermissions) {
        await storageService.setHealthConnected(false);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking health connection status:', error);
      return false;
    }
  }
}

export const healthService = new HealthService();

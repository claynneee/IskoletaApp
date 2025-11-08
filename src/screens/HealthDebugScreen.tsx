import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';

export default function HealthDebugScreen() {
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev]);
    console.log(`[HealthDebug] ${message}`);
  };

  const testModuleLoad = async () => {
    addLog('Testing Health Connect module load...');
    try {
      const healthConnect = await import('@health/healthConnect');
      addLog('✅ Health Connect module imported successfully');
      addLog(`Module exports: ${Object.keys(healthConnect).join(', ')}`);
    } catch (error: any) {
      addLog(`❌ Failed to import Health Connect module: ${error.message}`);
    }
  };

  const testInitialize = async () => {
    addLog('Testing Health Connect initialization...');
    try {
      const healthConnect = await import('@health/healthConnect');
      await healthConnect.initializeHealthConnect();
      addLog('✅ Health Connect initialized successfully');
    } catch (error: any) {
      addLog(`❌ Initialization failed: ${error.message}`);
    }
  };

  const testCheckStatus = async () => {
    addLog('Checking Health Connect status...');
    try {
      const healthConnect = await import('@health/healthConnect');
      const status = await healthConnect.checkHealthConnectStatus();
      addLog(`Status: ${JSON.stringify(status)}`);
    } catch (error: any) {
      addLog(`❌ Status check failed: ${error.message}`);
    }
  };

  const testCheckPermissions = async () => {
    addLog('Checking current permissions...');
    try {
      const healthConnect = await import('@health/healthConnect');
      const hasAll = await healthConnect.hasAllPermissions();
      addLog(`Has all permissions: ${hasAll}`);
      
      const missing = await healthConnect.getMissingPermissions();
      addLog(`Missing permissions: ${missing.join(', ') || 'None'}`);
    } catch (error: any) {
      addLog(`❌ Permission check failed: ${error.message}`);
    }
  };

  const testRequestPermissions = async () => {
    addLog('=== REQUESTING PERMISSIONS ===');
    addLog('This should open Health Connect dialog...');
    
    try {
      const healthConnect = await import('@health/healthConnect');
      
      addLog('Calling requestPermissions()...');
      const result = await healthConnect.requestPermissions();
      
      addLog(`✅ Request completed`);
      addLog(`Result: ${JSON.stringify(result)}`);
      
      // Check permissions again
      const hasAll = await healthConnect.hasAllPermissions();
      addLog(`Has all permissions after request: ${hasAll}`);
      
      if (hasAll) {
        Alert.alert('Success', 'All permissions granted!');
      } else {
        const missing = await healthConnect.getMissingPermissions();
        Alert.alert('Incomplete', `Missing: ${missing.join(', ')}`);
      }
    } catch (error: any) {
      addLog(`❌ Request failed: ${error.message}`);
      addLog(`Error stack: ${error.stack}`);
      Alert.alert('Error', error.message);
    }
  };

  const testOpenSettings = async () => {
    addLog('Opening Health Connect settings...');
    try {
      const healthConnect = await import('@health/healthConnect');
      await healthConnect.openHealthConnectSettings();
      addLog('✅ Settings opened');
    } catch (error: any) {
      addLog(`❌ Failed to open settings: ${error.message}`);
    }
  };

  const testFullFlow = async () => {
    addLog('=== TESTING FULL FLOW ===');
    await testModuleLoad();
    await new Promise(resolve => setTimeout(resolve, 500));
    await testInitialize();
    await new Promise(resolve => setTimeout(resolve, 500));
    await testCheckStatus();
    await new Promise(resolve => setTimeout(resolve, 500));
    await testCheckPermissions();
    addLog('=== READY TO REQUEST PERMISSIONS ===');
  };

  const clearLogs = () => {
    setLogs([]);
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Health Connect Debug</Text>
        <Text style={styles.message}>Only available on Android</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Health Connect Debug</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={testModuleLoad}>
          <Text style={styles.buttonText}>1. Test Module Load</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={testInitialize}>
          <Text style={styles.buttonText}>2. Initialize</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={testCheckStatus}>
          <Text style={styles.buttonText}>3. Check Status</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={testCheckPermissions}>
          <Text style={styles.buttonText}>4. Check Permissions</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={testRequestPermissions}
        >
          <Text style={[styles.buttonText, styles.primaryButtonText]}>
            5. REQUEST PERMISSIONS
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={testOpenSettings}>
          <Text style={styles.buttonText}>Open HC Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.secondaryButton]} 
          onPress={testFullFlow}
        >
          <Text style={styles.buttonText}>Run All Tests</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.clearButton]} 
          onPress={clearLogs}
        >
          <Text style={styles.buttonText}>Clear Logs</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.logsContainer}>
        <Text style={styles.logsTitle}>Logs:</Text>
        {logs.length === 0 ? (
          <Text style={styles.logText}>No logs yet. Tap buttons above to test.</Text>
        ) : (
          logs.map((log, index) => (
            <Text key={index} style={styles.logText}>{log}</Text>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    padding: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  message: {
    fontSize: 16,
    color: '#D1D5DB',
    textAlign: 'center',
    marginTop: 20,
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#1F1E1E',
    borderWidth: 1,
    borderColor: '#ECB2B2',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  primaryButton: {
    backgroundColor: '#FA1216',
    borderColor: '#FA1216',
  },
  secondaryButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  clearButton: {
    backgroundColor: '#6B7280',
    borderColor: '#6B7280',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  logsContainer: {
    flex: 1,
    backgroundColor: '#111214',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ECB2B2',
  },
  logsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FA1216',
    marginBottom: 10,
  },
  logText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 5,
  },
});

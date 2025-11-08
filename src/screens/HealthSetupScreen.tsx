import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { healthService } from '../services/healthService';

const HealthConnectModule = require('react-native-health-connect');

export function HealthSetupScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [loading, setLoading] = useState(false);

  const handleOpenSettings = async () => {
    try {
      await HealthConnectModule.openHealthConnectSettings();
    } catch (error) {
      console.error('Error opening Health Connect settings:', error);
      Alert.alert('Error', 'Could not open Health Connect settings');
    }
  };

  const handleRequestPermissions = async () => {
    setLoading(true);
    try {
      const result = await healthService.requestHealthPermissions();
      
      if (result.success) {
        Alert.alert('Success', 'Health Connect permissions granted!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert(
          'Permissions Required',
          result.message || 'Please grant all permissions in Health Connect settings',
          [
            { text: 'Open Settings', onPress: handleOpenSettings },
            { text: 'Cancel', style: 'cancel' }
          ]
        );
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to request permissions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Health Connect Setup</Text>
      <Text style={styles.description}>
        Grant permissions to sync your health data automatically
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={handleRequestPermissions}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Requesting...' : 'Request Permissions'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.secondaryButton]}
        onPress={handleOpenSettings}
      >
        <Text style={[styles.buttonText, styles.secondaryButtonText]}>
          Open Health Connect Settings
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.textButton]}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.textButtonText}>Skip for now</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#F97316',
    borderRadius: 24,
    marginBottom: 16,
    paddingVertical: 16,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  container: {
    backgroundColor: '#000000',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  description: {
    color: '#9CA3AF',
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderColor: '#F97316',
    borderWidth: 2,
  },
  secondaryButtonText: {
    color: '#F97316',
  },
  textButton: {
    backgroundColor: 'transparent',
  },
  textButtonText: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
  },
  title: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
});

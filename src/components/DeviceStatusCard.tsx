import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { storageService } from '../services/storageService';
import * as healthApi from '../api/healthApi';

export const DeviceStatusCard: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [deviceType, setDeviceType] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkDeviceStatus();
  }, []);

  const checkDeviceStatus = async () => {
    setLoading(true);
    try {
      const session = await storageService.getUserSession();
      if (session?.userId) {
        const response = await healthApi.getSyncStatus(
          session.userId,
          session.userType || 'student'
        );
        setIsConnected(response.data?.isConnected || false);
        setDeviceType(response.data?.deviceType || null);
        setLastSync(response.data?.lastSyncAt || null);
      }
    } catch (error) {
      console.error('Error checking device status:', error);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Device Status</Text>
      <View style={styles.statusContainer}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: isConnected ? '#28a745' : '#dc3545' },
          ]}
        />
        <Text style={styles.statusText}>
          {isConnected ? `Connected: ${deviceType}` : 'No device connected'}
        </Text>
      </View>
      {lastSync && (
        <Text style={styles.syncTime}>
          Last sync: {new Date(lastSync).toLocaleTimeString()}
        </Text>
      )}
      <TouchableOpacity
        style={styles.refreshButton}
        onPress={checkDeviceStatus}
        disabled={loading}
      >
        <Text style={styles.refreshText}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    marginVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#333',
  },
  syncTime: {
    fontSize: 12,
    color: '#999',
    marginBottom: 12,
  },
  refreshButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#007bff',
    borderRadius: 4,
    alignItems: 'center',
  },
  refreshText: {
    color: '#fff',
    fontWeight: '500',
  },
});

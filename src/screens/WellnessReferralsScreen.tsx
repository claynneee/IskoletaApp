import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { wellnessApi } from '../api/wellnessApi';
import {
  WellnessReferral,
  PRIORITY_COLORS,
  STATUS_COLORS,
  REFERRAL_TYPE_COLORS,
} from '../types/wellness';
import { healthService } from '../services/healthService';

export default function WellnessReferralsScreen() {
  const [referrals, setReferrals] = useState<WellnessReferral[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [permissionsChecked, setPermissionsChecked] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      checkPermissionsAndLoadData();
    }, [])
  );

  const checkPermissionsAndLoadData = async () => {
    if (Platform.OS === 'web' || permissionsChecked) {
      loadReferrals();
      return;
    }

    try {
      const isConnected = await healthService.isHealthConnected();
      
      if (!isConnected) {
        Alert.alert(
          'Health Connect Permissions Required',
          'This feature requires access to Health Connect. Would you like to grant permissions now?',
          [
            {
              text: 'Later',
              style: 'cancel',
              onPress: () => {
                setPermissionsChecked(true);
                loadReferrals();
              },
            },
            {
              text: 'Grant Permissions',
              onPress: async () => {
                const result = await healthService.requestHealthPermissions();
                setPermissionsChecked(true);
                
                if (result.success && result.permissionsGranted) {
                  Alert.alert('Success', 'Health Connect permissions granted!');
                } else {
                  Alert.alert(
                    'Permissions Required',
                    result.message || 'Some features may not work without Health Connect permissions.'
                  );
                }
                
                loadReferrals();
              },
            },
          ]
        );
      } else {
        setPermissionsChecked(true);
        loadReferrals();
      }
    } catch (error) {
      console.error('Error checking permissions:', error);
      setPermissionsChecked(true);
      loadReferrals();
    }
  };

  const loadReferrals = async () => {
    try {
      // Get user session to determine userType
      const { storageService } = await import('../services/storageService');
      const session = await storageService.getUserSession();
      const userType = (session?.userType || 'student') as 'student' | 'coach' | 'sdpo';
      
      const response = await wellnessApi.getWellnessReferrals(userType);
      if (response.success && response.data) {
        setReferrals(response.data);
      }
    } catch (error) {
      console.error('Error loading wellness referrals:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReferrals();
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getReferralTypeLabel = (type: string) => {
    switch (type) {
      case 'guidance': return 'GDN';
      case 'medical': return 'MED';
      case 'emergency': return 'EMG';
      default: return 'REF';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    return STATUS_COLORS[status as keyof typeof STATUS_COLORS] || '#6c757d';
  };

  const getPriorityBadgeColor = (priority: string) => {
    return PRIORITY_COLORS[priority as keyof typeof PRIORITY_COLORS] || '#6c757d';
  };

  const getReferralTypeColor = (type: string) => {
    return REFERRAL_TYPE_COLORS[type as keyof typeof REFERRAL_TYPE_COLORS] || '#17a2b8';
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FA1216" />
        <Text style={styles.loadingText}>Loading referrals...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Wellness Referrals</Text>
        <Text style={styles.subtitle}>Track your wellness and counseling referrals</Text>
      </View>

      {referrals.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>You have no wellness referrals at this time.</Text>
          <Text style={styles.emptySubtext}>
            Keep tracking your mental health to maintain your well-being.
          </Text>
        </View>
      ) : (
        <View style={styles.referralsContainer}>
          {referrals.map((referral) => (
            <View key={referral.id} style={styles.referralCard}>
              {/* Header */}
              <View style={styles.referralHeader}>
                <View style={styles.typeContainer}>
                  <View style={styles.typeIconContainer}>
                    <Text style={styles.typeIconText}>{getReferralTypeLabel(referral.referralType)}</Text>
                  </View>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: getReferralTypeColor(referral.referralType) },
                    ]}
                  >
                    <Text style={styles.typeBadgeText}>
                      {referral.referralType.charAt(0).toUpperCase() + referral.referralType.slice(1)}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.priorityBadge,
                    { backgroundColor: getPriorityBadgeColor(referral.priority) },
                  ]}
                >
                  <Text style={styles.priorityBadgeText}>
                    {referral.priority.charAt(0).toUpperCase() + referral.priority.slice(1)}
                  </Text>
                </View>
              </View>

              {/* Reason */}
              <Text style={styles.reason}>{referral.reason}</Text>

              {/* Details */}
              <View style={styles.detailsContainer}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status:</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusBadgeColor(referral.status) },
                    ]}
                  >
                    <Text style={styles.statusBadgeText}>
                      {referral.status.charAt(0).toUpperCase() + referral.status.slice(1)}
                    </Text>
                  </View>
                </View>

                {referral.referredByName && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Referred By:</Text>
                    <Text style={styles.detailValue}>{referral.referredByName}</Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date Created:</Text>
                  <Text style={styles.detailValue}>{formatDate(referral.createdAt)}</Text>
                </View>

                {referral.scheduledDate && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Scheduled:</Text>
                    <Text style={styles.detailValue}>{formatDateTime(referral.scheduledDate)}</Text>
                  </View>
                )}
              </View>

              {/* Notes */}
              {referral.notes && (
                <View style={styles.notesContainer}>
                  <Text style={styles.notesLabel}>Notes:</Text>
                  <Text style={styles.notesText}>{referral.notes}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#D1D5DB',
  },
  header: {
    backgroundColor: '#111214',
    padding: 20,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#ECB2B2',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#D1D5DB',
    opacity: 0.9,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#D1D5DB',
    textAlign: 'center',
  },
  referralsContainer: {
    padding: 10,
  },
  referralCard: {
    backgroundColor: '#111214',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ECB2B2',
    padding: 15,
    marginBottom: 10,
  },
  referralHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1F1E1E',
    borderWidth: 1,
    borderColor: '#ECB2B2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  typeIconText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FA1216',
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  priorityBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  reason: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 12,
    lineHeight: 20,
  },
  detailsContainer: {
    borderTopWidth: 1,
    borderTopColor: '#ECB2B2',
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 13,
    color: '#D1D5DB',
    fontWeight: '600',
    marginRight: 8,
    minWidth: 100,
  },
  detailValue: {
    fontSize: 13,
    color: '#FFFFFF',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  notesContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#1F1E1E',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ECB2B2',
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D1D5DB',
    marginBottom: 5,
  },
  notesText: {
    fontSize: 13,
    color: '#FFFFFF',
    lineHeight: 18,
  },
});

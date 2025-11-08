import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Slider from '@react-native-community/slider';
import { wellnessApi } from '../api/wellnessApi';
import {
  StressMoodEntry,
  StressMoodAnalytics,
  SubmitStressMoodRequest,
  MOOD_DESCRIPTIONS,
  isValidStressLevel,
} from '../types/wellness';
import { healthService } from '../services/healthService';

export default function MentalHealthScreen() {
  const [stressLevel, setStressLevel] = useState<number>(5);
  const [moodState, setMoodState] = useState<'positive' | 'neutral' | 'negative'>('positive');
  const [moodDescription, setMoodDescription] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [analytics, setAnalytics] = useState<StressMoodAnalytics | null>(null);
  const [history, setHistory] = useState<StressMoodEntry[]>([]);
  const [permissionsChecked, setPermissionsChecked] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      checkPermissionsAndLoadData();
    }, [])
  );

  const checkPermissionsAndLoadData = async () => {
    if (Platform.OS === 'web' || permissionsChecked) {
      loadData();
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
                loadData();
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
                
                loadData();
              },
            },
          ]
        );
      } else {
        setPermissionsChecked(true);
        loadData();
      }
    } catch (error) {
      console.error('Error checking permissions:', error);
      setPermissionsChecked(true);
      loadData();
    }
  };

  const loadData = async () => {
    try {
      // Load analytics and history in parallel
      const [analyticsResponse, historyResponse] = await Promise.all([
        wellnessApi.getStressMoodAnalytics(),
        wellnessApi.getStressMoodHistory(30),
      ]);

      if (analyticsResponse.success && analyticsResponse.data) {
        setAnalytics(analyticsResponse.data);
      }

      if (historyResponse.success && historyResponse.data) {
        setHistory(historyResponse.data);
      }
    } catch (error) {
      console.error('Error loading mental health data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSubmit = async () => {
    // Validation
    if (!isValidStressLevel(stressLevel)) {
      Alert.alert('Invalid Input', 'Please select a stress level between 1 and 10.');
      return;
    }

    if (!moodDescription) {
      Alert.alert('Invalid Input', 'Please select how you\'re feeling.');
      return;
    }

    setLoading(true);

    const data: SubmitStressMoodRequest = {
      stressLevel,
      moodState,
      moodDescription,
      notes: notes.trim() || undefined,
    };

    const response = await wellnessApi.submitStressMood(data);

    setLoading(false);

    if (response.success) {
      Alert.alert('Success', 'Your mental health entry has been saved successfully.');
      
      // Reset form
      setStressLevel(5);
      setMoodState('positive');
      setMoodDescription('');
      setNotes('');

      // Reload data
      loadData();
    } else {
      Alert.alert('Error', response.message || 'Failed to save entry. Please try again.');
    }
  };

  const getMoodStateColor = (state: 'positive' | 'neutral' | 'negative') => {
    switch (state) {
      case 'positive': return '#28a745';
      case 'neutral': return '#ffc107';
      case 'negative': return '#dc3545';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Mental Health & Wellness</Text>
        <Text style={styles.subtitle}>Track your daily stress and mood</Text>
      </View>

      {/* Analytics Cards */}
      {analytics && (
        <View style={styles.analyticsContainer}>
          <View style={styles.analyticsCard}>
            <Text style={styles.analyticsValue}>{analytics.avgStress7d.toFixed(1)}</Text>
            <Text style={styles.analyticsLabel}>Avg Stress (7d)</Text>
          </View>
          <View style={styles.analyticsCard}>
            <Text style={[styles.analyticsValue, { color: '#28a745' }]}>{analytics.positiveMoodCount}</Text>
            <Text style={styles.analyticsLabel}>Positive Days</Text>
          </View>
          <View style={styles.analyticsCard}>
            <Text style={[styles.analyticsValue, { color: '#ffc107' }]}>{analytics.neutralMoodCount}</Text>
            <Text style={styles.analyticsLabel}>Neutral Days</Text>
          </View>
          <View style={styles.analyticsCard}>
            <Text style={[styles.analyticsValue, { color: '#dc3545' }]}>{analytics.negativeMoodCount}</Text>
            <Text style={styles.analyticsLabel}>Negative Days</Text>
          </View>
        </View>
      )}

      {/* Entry Form */}
      <View style={styles.formContainer}>
        <Text style={styles.formTitle}>How are you feeling today?</Text>

        {/* Stress Level Slider */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Stress Level: {stressLevel}/10</Text>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={10}
            step={1}
            value={stressLevel}
            onValueChange={setStressLevel}
            minimumTrackTintColor="#FA1216"
            maximumTrackTintColor="#ECB2B2"
            thumbTintColor="#FA1216"
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>Low</Text>
            <Text style={styles.sliderLabel}>High</Text>
          </View>
        </View>

        {/* Mood State Buttons */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Overall Mood</Text>
          <View style={styles.moodButtons}>
            <TouchableOpacity
              style={[
                styles.moodButton,
                moodState === 'positive' && styles.moodButtonActive,
                { borderColor: '#28a745' },
              ]}
              onPress={() => {
                setMoodState('positive');
                setMoodDescription('');
              }}
            >
              <Text
                style={[
                  styles.moodButtonText,
                  moodState === 'positive' && { color: '#28a745' },
                ]}
              >
                Positive
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.moodButton,
                moodState === 'neutral' && styles.moodButtonActive,
                { borderColor: '#ffc107' },
              ]}
              onPress={() => {
                setMoodState('neutral');
                setMoodDescription('');
              }}
            >
              <Text
                style={[
                  styles.moodButtonText,
                  moodState === 'neutral' && { color: '#ffc107' },
                ]}
              >
                Neutral
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.moodButton,
                moodState === 'negative' && styles.moodButtonActive,
                { borderColor: '#dc3545' },
              ]}
              onPress={() => {
                setMoodState('negative');
                setMoodDescription('');
              }}
            >
              <Text
                style={[
                  styles.moodButtonText,
                  moodState === 'negative' && { color: '#dc3545' },
                ]}
              >
                Negative
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mood Description */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>How would you describe it?</Text>
          <View style={styles.moodDescriptions}>
            {MOOD_DESCRIPTIONS[moodState].map((desc) => (
              <TouchableOpacity
                key={desc}
                style={[
                  styles.descButton,
                  moodDescription === desc && styles.descButtonActive,
                  moodDescription === desc && { backgroundColor: getMoodStateColor(moodState) },
                ]}
                onPress={() => setMoodDescription(desc)}
              >
                <Text
                  style={[
                    styles.descButtonText,
                    moodDescription === desc && styles.descButtonTextActive,
                  ]}
                >
                  {desc.charAt(0).toUpperCase() + desc.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Notes */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Additional Notes (Optional)</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="Any specific thoughts or concerns..."
            value={notes}
            onChangeText={setNotes}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Save Entry</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Recent Entries */}
      {history.length > 0 && (
        <View style={styles.historyContainer}>
          <Text style={styles.historyTitle}>Recent Entries</Text>
          {history.slice(0, 10).map((entry) => (
            <View key={entry.id} style={styles.historyItem}>
              <View style={styles.historyHeader}>
                <View style={styles.historyMood}>
                  <View
                    style={[
                      styles.moodIndicator,
                      { backgroundColor: getMoodStateColor(entry.moodState) },
                    ]}
                  />
                  <Text style={styles.historyMoodText}>
                    {entry.moodDescription || entry.moodState}
                  </Text>
                </View>
                <Text style={styles.historyDate}>
                  {entry.recordedAt && formatDate(entry.recordedAt)}
                </Text>
              </View>
              <Text style={styles.historyStress}>Stress: {entry.stressLevel}/10</Text>
              {entry.notes && <Text style={styles.historyNotes}>{entry.notes}</Text>}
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
  analyticsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    gap: 10,
  },
  analyticsCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#111214',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ECB2B2',
    padding: 15,
    alignItems: 'center',
  },
  analyticsValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FA1216',
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#D1D5DB',
    marginTop: 5,
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: '#111214',
    margin: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ECB2B2',
    padding: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#FFFFFF',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    color: '#FFFFFF',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderLabel: {
    fontSize: 12,
    color: '#D1D5DB',
  },
  moodButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  moodButton: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  moodButtonActive: {
    backgroundColor: '#111214',
  },
  moodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D1D5DB',
  },
  moodDescriptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  descButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1F1E1E',
    borderWidth: 1,
    borderColor: '#ECB2B2',
  },
  descButtonActive: {
    backgroundColor: '#FA1216',
    borderColor: '#FA1216',
  },
  descButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  descButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ECB2B2',
    borderRadius: 8,
    padding: 12,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    backgroundColor: '#000000',
    color: '#FFFFFF',
  },
  submitButton: {
    backgroundColor: '#FA1216',
    borderRadius: 8,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  historyContainer: {
    margin: 10,
    marginTop: 0,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#FFFFFF',
  },
  historyItem: {
    backgroundColor: '#111214',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ECB2B2',
    padding: 15,
    marginBottom: 10,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyMood: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moodIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  historyMoodText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  historyDate: {
    fontSize: 12,
    color: '#D1D5DB',
  },
  historyStress: {
    fontSize: 14,
    color: '#D1D5DB',
    marginBottom: 5,
  },
  historyNotes: {
    fontSize: 13,
    color: '#D1D5DB',
    fontStyle: 'italic',
  },
});

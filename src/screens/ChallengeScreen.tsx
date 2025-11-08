import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Image,
  ScrollView,
  Animated,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, typography, spacing } from '../constants/designTokens';
import { getBiometricHistory } from '@api/healthApi';
import { generateBiometricObservations, generateChallenges, HealthObservation, HealthChallenge } from '@services/aiService';
import { storageService, ChallengeProgress } from '../services/storageService';
import { calculateAllChallengesProgress, getProgressPercentage, formatMetricValue } from '@services/challengeTracker';

const logo = require('../../assets/logo.png');

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Challenge'>;

type ScreenState = 'loading' | 'observations' | 'challenges' | 'error';

export function ChallengeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const safeAreaInsets = useSafeAreaInsets();
  
  const [screenState, setScreenState] = useState<ScreenState>('loading');
  const [observations, setObservations] = useState<HealthObservation[]>([]);
  const [challenges, setChallenges] = useState<HealthChallenge[]>([]);
  const [challengeProgress, setChallengeProgress] = useState<ChallengeProgress[]>([]);
  const [currentObservationIndex, setCurrentObservationIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    loadDataAndGenerateInsights();
  }, []);

  useEffect(() => {
    // Fade in animation when content changes
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [currentObservationIndex, screenState]);

  const loadDataAndGenerateInsights = async () => {
    try {
      setScreenState('loading');
      
      // Get user session
      const session = await storageService.getUserSession();
      if (!session) {
        setErrorMessage('User session not found. Please log in again.');
        setScreenState('error');
        return;
      }

      // Check for cached challenges first
      console.log('[ChallengeScreen] Checking for cached challenges...');
      const cachedData = await storageService.getCachedChallenges(session.userId);
      
      if (cachedData) {
        console.log('[ChallengeScreen] Using cached challenges from:', cachedData.generatedAt);
        setObservations(cachedData.observations);
        setChallenges(cachedData.challenges);
        
        // Use weekStartDate if available, otherwise use generatedAt as fallback
        const startDate = cachedData.weekStartDate || cachedData.generatedAt;
        
        // Calculate current progress
        console.log('[ChallengeScreen] Calculating challenge progress...');
        const progress = await calculateAllChallengesProgress(
          session.userId,
          cachedData.challenges,
          startDate,
          session.userType
        );
        setChallengeProgress(progress);
        
        // Update cached progress
        await storageService.updateChallengeProgress(session.userId, progress);
        
        setScreenState('observations');
        return;
      }

      // No cache, fetch fresh data and generate new insights
      console.log('[ChallengeScreen] No cache found. Fetching biometric history for user:', session.userId, 'userType:', session.userType);
      const response = await getBiometricHistory(session.userId, 7, session.userType);
      
      if (!response.data.success) {
        setErrorMessage(response.data.message || 'Failed to load biometric data');
        setScreenState('error');
        return;
      }

      console.log('[ChallengeScreen] Biometric data loaded successfully');
      
      // Generate AI observations
      console.log('[ChallengeScreen] Generating AI observations...');
      const generatedObservations = await generateBiometricObservations(response.data);
      setObservations(generatedObservations);
      
      console.log('[ChallengeScreen] Observations generated:', generatedObservations.length);
      setScreenState('observations');
      
      // Pre-generate challenges in the background
      generateChallenges(generatedObservations, response.data).then(async generatedChallenges => {
        console.log('[ChallengeScreen] Challenges generated:', generatedChallenges.length);
        setChallenges(generatedChallenges);
        
        // Cache the challenges for 24 hours
        await storageService.saveChallenges(session.userId, generatedObservations, generatedChallenges);
        console.log('[ChallengeScreen] Challenges cached successfully');
      });
    } catch (error) {
      console.error('[ChallengeScreen] Error loading data:', error);
      setErrorMessage('Failed to load your health data. Please try again.');
      setScreenState('error');
    }
  };

  const handleTapToContinue = () => {
    if (screenState === 'observations') {
      if (currentObservationIndex < observations.length - 1) {
        // Move to next observation
        fadeAnim.setValue(0);
        setCurrentObservationIndex(currentObservationIndex + 1);
      } else {
        // Move to challenges screen
        fadeAnim.setValue(0);
        setScreenState('challenges');
      }
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleRefreshChallenges = () => {
    Alert.alert(
      'Generate New Challenges?',
      'This will clear your current challenges and progress, and generate fresh challenges based on your latest health data.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Generate New',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear cached challenges
              await storageService.clearCachedChallenges();
              // Reset state
              setObservations([]);
              setChallenges([]);
              setChallengeProgress([]);
              setCurrentObservationIndex(0);
              // Reload fresh data
              await loadDataAndGenerateInsights();
            } catch (error) {
              console.error('[ChallengeScreen] Error refreshing challenges:', error);
              Alert.alert('Error', 'Failed to generate new challenges. Please try again.');
            }
          },
        },
      ]
    );
  };

  const renderLoading = () => (
    <View style={styles.centerContainer}>
      <Image source={logo} style={styles.loadingIcon} resizeMode="contain" />
      <ActivityIndicator size="large" color={colors.accent.primary} style={styles.loader} />
      <Text style={styles.loadingText}>Analyzing your health data...</Text>
    </View>
  );

  const renderError = () => (
    <View style={styles.centerContainer}>
      <Text style={styles.errorTitle}>Oops!</Text>
      <Text style={styles.errorText}>{errorMessage}</Text>
      <Pressable style={styles.retryButton} onPress={loadDataAndGenerateInsights}>
        <Text style={styles.retryButtonText}>Try Again</Text>
      </Pressable>
      <Pressable style={styles.backButton} onPress={handleBack}>
        <Text style={styles.backButtonText}>Go Back</Text>
      </Pressable>
    </View>
  );

  const renderObservation = () => {
    if (observations.length === 0) return null;
    
    const observation = observations[currentObservationIndex];
    const categoryColors = {
      positive: colors.accent.success || '#4CAF50',
      concern: colors.accent.warning || '#FF9800',
      neutral: colors.accent.info || '#2196F3',
    };
    const categoryColor = categoryColors[observation.category];

    return (
      <Pressable style={styles.fullScreenPressable} onPress={handleTapToContinue}>
        <ScrollView contentContainerStyle={styles.observationContainer}>
          <Animated.View style={[styles.observationCard, { opacity: fadeAnim }]}>
            <View style={[styles.categoryBadge, { backgroundColor: categoryColor }]}>
              <Text style={styles.categoryBadgeText}>{observation.category.toUpperCase()}</Text>
            </View>
            
            <Text style={styles.observationNumber}>
              Observation {currentObservationIndex + 1} of {observations.length}
            </Text>
            
            <Text style={styles.observationTitle}>{observation.title}</Text>
            <Text style={styles.observationDescription}>{observation.description}</Text>
            
            <View style={styles.tapHintContainer}>
              <Text style={styles.tapHint}>
                {currentObservationIndex < observations.length - 1 
                  ? 'Tap anywhere to continue' 
                  : 'Tap to see your challenges'}
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </Pressable>
    );
  };

  const renderChallenges = () => (
    <ScrollView
      contentContainerStyle={[styles.challengesContainer, { paddingBottom: safeAreaInsets.bottom + 80 }]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={styles.challengesTitle}>Your Personalized Challenges</Text>
        <Text style={styles.challengesSubtitle}>
          Based on your health data, here are 3 actionable challenges to help you improve:
        </Text>
        
        {challenges.map((challenge, index) => {
          const progress = challengeProgress.find(p => p.challengeId === challenge.id);
          const progressPercentage = progress ? getProgressPercentage(progress.currentValue, progress.targetValue) : 0;
          const isCompleted = progress?.completed || false;
          
          return (
            <View key={challenge.id} style={[styles.challengeCard, isCompleted && styles.challengeCardCompleted]}>
              <View style={styles.challengeHeader}>
                <View style={[styles.challengeNumberBadge, isCompleted && styles.challengeNumberBadgeCompleted]}>
                  {isCompleted ? (
                    <Text style={styles.challengeNumberText}>✓</Text>
                  ) : (
                    <Text style={styles.challengeNumberText}>{index + 1}</Text>
                  )}
                </View>
                <Text style={styles.challengeTitle}>{challenge.title}</Text>
              </View>
              
              <Text style={styles.challengeDescription}>{challenge.description}</Text>
              
              {/* Progress Bar */}
              {progress && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressLabelRow}>
                    <Text style={styles.progressLabel}>Progress</Text>
                    <Text style={styles.progressPercentage}>{progressPercentage}%</Text>
                  </View>
                  <View style={styles.progressBarBackground}>
                    <View 
                      style={[
                        styles.progressBarFill, 
                        { width: `${progressPercentage}%` },
                        isCompleted && styles.progressBarFillCompleted
                      ]} 
                    />
                  </View>
                  <View style={styles.progressValues}>
                    <Text style={styles.progressValueText}>
                      Current: {formatMetricValue(progress.currentValue, challenge.targetMetric)}
                    </Text>
                    <Text style={styles.progressValueText}>
                      Target: {formatMetricValue(progress.targetValue, challenge.targetMetric)}
                    </Text>
                  </View>
                </View>
              )}
              
              <View style={styles.challengeMetaContainer}>
                <View style={styles.challengeMetaItem}>
                  <Text style={styles.challengeMetaLabel}>Goal:</Text>
                  <Text style={styles.challengeMetaValue}>{challenge.goal}</Text>
                </View>
                <View style={styles.challengeMetaItem}>
                  <Text style={styles.challengeMetaLabel}>Duration:</Text>
                  <Text style={styles.challengeMetaValue}>{challenge.duration}</Text>
                </View>
              </View>
              
              {isCompleted && (
                <View style={styles.completedBadge}>
                  <Text style={styles.completedBadgeText}>✓ Completed!</Text>
                </View>
              )}
            </View>
          );
        })}
        
        <Pressable style={styles.doneButton} onPress={handleBack}>
          <Text style={styles.doneButtonText}>Got It!</Text>
        </Pressable>
        
        <Pressable style={styles.refreshChallengesButton} onPress={handleRefreshChallenges}>
          <Text style={styles.refreshChallengesButtonText}>⟳ Generate New Challenges</Text>
        </Pressable>
      </Animated.View>
    </ScrollView>
  );

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top }]}>
      <View style={styles.header}>
        <Pressable style={styles.backIcon} onPress={handleBack}>
          <Text style={styles.backIconText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Health Challenges</Text>
        <Pressable 
          style={styles.refreshButton} 
          onPress={handleRefreshChallenges}
          disabled={screenState === 'loading'}
        >
          <Text style={styles.refreshIcon}>⟳</Text>
        </Pressable>
      </View>

      {screenState === 'loading' && renderLoading()}
      {screenState === 'error' && renderError()}
      {screenState === 'observations' && renderObservation()}
      {screenState === 'challenges' && renderChallenges()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background.primary,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  backIcon: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  backIconText: {
    color: colors.text.primary,
    fontSize: 28,
  },
  headerTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  centerContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  loadingIcon: {
    height: 100,
    marginBottom: spacing.xl,
    tintColor: colors.accent.primary,
    width: 100,
  },
  loader: {
    marginVertical: spacing.lg,
  },
  loadingText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.lg,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  errorTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.accent.primary,
    borderRadius: 12,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semiBold,
  },
  backButton: {
    paddingVertical: spacing.md,
  },
  backButtonText: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.base,
  },
  fullScreenPressable: {
    flex: 1,
  },
  observationContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing['2xl'],
  },
  observationCard: {
    backgroundColor: colors.background.card,
    borderColor: colors.border.card,
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing['2xl'],
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  categoryBadgeText: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  observationNumber: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.sm,
  },
  observationTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.lg,
  },
  observationDescription: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  tapHintContainer: {
    borderTopColor: colors.border.card,
    borderTopWidth: 1,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
  },
  tapHint: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.sm,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  challengesContainer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  challengesTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.md,
  },
  challengesSubtitle: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  challengeCard: {
    backgroundColor: colors.background.card,
    borderColor: colors.border.card,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  challengeHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  challengeNumberBadge: {
    alignItems: 'center',
    backgroundColor: colors.accent.primary,
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    marginRight: spacing.md,
    width: 32,
  },
  challengeNumberText: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  challengeTitle: {
    color: colors.text.primary,
    flex: 1,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },
  challengeDescription: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  challengeMetaContainer: {
    borderTopColor: colors.border.card,
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  challengeMetaItem: {
    marginBottom: spacing.sm,
  },
  challengeMetaLabel: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.sm,
    marginBottom: 2,
  },
  challengeMetaValue: {
    color: colors.text.primary,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semiBold,
  },
  doneButton: {
    backgroundColor: colors.accent.primary,
    borderRadius: 12,
    marginBottom: spacing.xl,
    marginTop: spacing.xl,
    paddingVertical: spacing.lg,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
  },
  // Progress styles
  progressContainer: {
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  progressLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  progressLabel: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semiBold,
  },
  progressPercentage: {
    color: colors.accent.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  progressBarBackground: {
    backgroundColor: colors.border.card,
    borderRadius: 4,
    height: 8,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressBarFill: {
    backgroundColor: colors.accent.primary,
    borderRadius: 4,
    height: '100%',
  },
  progressBarFillCompleted: {
    backgroundColor: '#4CAF50',
  },
  progressValues: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressValueText: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.xs,
  },
  // Completed challenge styles
  challengeCardCompleted: {
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  challengeNumberBadgeCompleted: {
    backgroundColor: '#4CAF50',
  },
  completedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 8,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  completedBadgeText: {
    color: '#4CAF50',
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  // Refresh button styles
  refreshButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  refreshIcon: {
    color: colors.text.primary,
    fontSize: 24,
  },
  refreshChallengesButton: {
    backgroundColor: 'transparent',
    borderColor: colors.border.card,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
  },
  refreshChallengesButtonText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semiBold,
    textAlign: 'center',
  },
});

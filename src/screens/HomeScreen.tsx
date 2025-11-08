import React, { useCallback, useEffect, useState } from 'react';
import {
  ImageBackground,
  StyleSheet,
  Image,
  ImageSourcePropType,
  Platform,
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, typography, spacing, dimensions, borderRadius, gradients } from '../constants/designTokens';
import { format, subDays } from 'date-fns';
import { FontAwesome5 } from '@expo/vector-icons';

const backgroundImage = require('../../assets/images/home_background.png');
const avatarImage = require('../../assets/images/avatar.png');
const notificationDotImage = require('../../assets/images/notification_dot.png');
const iconMoreImage = require('../../assets/icons/icon_more.png');
const iconCalories = require('../../assets/icons/icon_calories.png');
const iconSleep = require('../../assets/icons/icon_sleep.png');
const iconStepsImage = require('../../assets/icons/icon_steps.png');
const iconHeartImage = require('../../assets/icons/icon_heart.png');
const iconCamera = require('../../assets/icons/icon_camera.png');
const iconSearch = require('../../assets/icons/icon_search.png');
const iconHome = require('../../assets/icons/icon_home.png');
const iconChallenge = require('../../assets/icons/icon_challenge.png');
const iconChallengeSelected = require('../../assets/icons/icon_challenge_selected.png');
const iconHistory = require('../../assets/icons/icon_history.png');
const iconHistorySelected = require('../../assets/icons/icon_history_selected.png');
const arrowRight = require('../../assets/icons/arrow-right.png');


type MetricCardConfig = {
  title: string;
  value: string;
  unit: string;
  icon: ImageSourcePropType;
  gradient: [string, string];
};

interface HealthMetrics {
  steps: number;
  heartrate: number;
  calories: number;
  sleep: number;
}

export function HomeScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const [healthMetrics, setHealthMetrics] = useState<HealthMetrics>({
    steps: 0,
    heartrate: 0,
    calories: 0,
    sleep: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState('User');
  const [userId, setUserId] = useState<string | null>(null);
  const [userType, setUserType] = useState<string>('student');
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [permissionPromptShown, setPermissionPromptShown] = useState(false);

  useEffect(() => {
    loadUserData();
    loadHealthData();
    setCurrentDate(format(new Date(), 'EEEE, dd MMMM'));
  }, []);

  // Check permissions every time screen comes into focus
  useFocusEffect(
    useCallback(() => {
      // Reset the prompt flag so we can check permissions again
      setPermissionPromptShown(false);
      // Small delay to ensure the screen is fully focused
      const timer = setTimeout(() => {
        checkAndRequestPermissions();
      }, 500);
      return () => clearTimeout(timer);
    }, [])
  );

  const checkAndRequestPermissions = async () => {
    console.log('[HomeScreen] Checking permissions... permissionPromptShown:', permissionPromptShown);
    if (Platform.OS === 'web' || permissionPromptShown) {
      console.log('[HomeScreen] Skipping permission check - web or already prompted');
      return;
    }

    try {
      // Check if permissions are already granted
      const { healthService } = await import('../services/healthService');
      const isConnected = await healthService.isHealthConnected();
      console.log('[HomeScreen] isHealthConnected:', isConnected);
      
      if (!isConnected) {
        console.log('[HomeScreen] Showing permission prompt');

        // Show permission dialog
        Alert.alert(
          'Enable Health Tracking',
          'ISKOLETA+ needs access to Health Connect to track your fitness data (steps, heart rate, calories, sleep). \n\nNote: Health Connect permissions are managed in the Health Connect app, not in Android settings.',
          [
            {
              text: 'Not Now',
              style: 'cancel',
              onPress: () => {
                setPermissionPromptShown(true);
              },
            },
            {
              text: 'Grant Permissions',
              onPress: async () => {
                console.log('[HomeScreen] User tapped Grant Permissions');
                try {
                  const result = await healthService.requestHealthPermissions();
                  console.log('[HomeScreen] Permission request result:', result);
                  
                  setPermissionPromptShown(true);
                  
                  if (result.success && result.permissionsGranted) {
                    // Also connect device to backend
                    const { storageService } = await import('../services/storageService');
                    const session = await storageService.getUserSession();
                    if (session?.userId) {
                      try {
                        const { connectDevice } = await import('@api/healthApi');
                        await connectDevice({
                          userId: session.userId,
                          userType: session.userType || 'student'
                        });
                        console.log('[HomeScreen] Device connected to backend');
                      } catch (connErr) {
                        console.error('[HomeScreen] Failed to connect device to backend:', connErr);
                      }
                    }
                    
                    Alert.alert('Success', 'Health tracking enabled! Your fitness data will now be synced.');
                    // Reload health data after permissions granted
                    loadHealthData();
                  } else {
                    // Show option to open settings manually
                    Alert.alert(
                      'Permissions Not Granted',
                      'To enable health tracking, you need to grant permissions in the Health Connect app. Would you like to open Health Connect settings now?',
                      [
                        { text: 'Later', style: 'cancel' },
                        {
                          text: 'Open Settings',
                          onPress: async () => {
                            try {
                              const healthConnect = await import('@health/healthConnect');
                              await healthConnect.openHealthConnectSettings();
                            } catch (err) {
                              console.error('Error opening settings:', err);
                              Alert.alert('Error', 'Could not open Health Connect settings. Please open it manually from your app list.');
                            }
                          }
                        }
                      ]
                    );
                  }
                } catch (err: any) {
                  console.error('[HomeScreen] Permission request error:', err);
                  Alert.alert('Error', err.message || 'Failed to request permissions');
                }
              },
            },
          ]
        );
      } else {
        // Permissions already granted
        setPermissionPromptShown(true);
      }
    } catch (error) {
      console.error('Error checking permissions:', error);
      setPermissionPromptShown(true);
    }
  };

  const loadUserData = async () => {
    try {
      const { storageService } = await import('../services/storageService');
      const session = await storageService.getUserSession();
      if (session) {
        setUserName(session.firstName);
        setUserId(session.userId);
        setUserType(session.userType || 'student');
        
        // Set profile image URL
        if (session.profileImage) {
          // Build full URL from backend path
          const baseUrl = 'https://fitnss-production.up.railway.app';
          const imageUrl = session.profileImage.startsWith('http') 
            ? session.profileImage 
            : `${baseUrl}${session.profileImage}`;
          setProfileImageUrl(imageUrl);
        }
      }
      
      // Load last sync time
      const lastSync = await storageService.getLastSyncTime();
      setLastSyncTime(lastSync);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleSync = async () => {
    if (!userId || syncing) return;
    
    try {
      setSyncing(true);
      
      if (Platform.OS === 'web') {
        alert('Sync is not available on web');
        return;
      }

      // Ensure device is connected to backend before syncing
      try {
        const { connectDevice } = await import('@api/healthApi');
        await connectDevice({
          userId,
          userType
        });
        console.log('[HomeScreen] Device connection verified/created');
      } catch (connErr: any) {
        // If already connected, this might fail with 500 or conflict - that's OK
        console.log('[HomeScreen] Device connection check:', connErr.response?.status || connErr.message);
      }

      const { syncLast24Hours } = await import('@features/sync/syncController');
      await syncLast24Hours(userId, userType);
      
      // Reload last sync time and health data
      const { storageService } = await import('../services/storageService');
      const updatedSyncTime = await storageService.getLastSyncTime();
      setLastSyncTime(updatedSyncTime);
      
      await loadHealthData();
      
      alert('Health data synced successfully!');
    } catch (error: any) {
      console.error('Sync error:', error);
      
      // Check if it's a permissions error
      if (error.message && error.message.includes('permissions')) {
        Alert.alert(
          'Permissions Required',
          'Please grant all Health Connect permissions to sync your health data. Go to Settings > Apps > Health Connect to manage permissions.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Request Again',
              onPress: async () => {
                try {
                  const { healthService } = await import('../services/healthService');
                  await healthService.requestHealthPermissions();
                } catch (err) {
                  console.error('Error requesting permissions:', err);
                }
              }
            }
          ]
        );
      } else {
        Alert.alert(
          'Sync Failed',
          error.message || 'Failed to sync health data. Please check your Health Connect settings and try again.'
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  const loadHealthData = async () => {
    try {
      if (Platform.OS === 'web') {
        // Use mock data for web
        setHealthMetrics({
          steps: 1240,
          heartrate: 78,
          calories: 620.68,
          sleep: 8,
        });
        setLoading(false);
        return;
      }

      const healthConnect = await import('@health/healthConnect');
      const now = new Date();
      const yesterday = subDays(now, 1);
      const startTime = yesterday.toISOString();
      const endTime = now.toISOString();

      // Fetch health data in parallel (last 24 hours)
      console.log('[HomeScreen] Fetching health data from', startTime, 'to', endTime);
      const [stepsData, heartData, caloriesData, sleepData] = await Promise.all([
        healthConnect.readSteps(startTime, endTime).catch(() => []),
        healthConnect.readHeartRate(startTime, endTime).catch(() => []),
        healthConnect.readCalories(startTime, endTime).catch(() => ({ active: [], total: [] })),
        healthConnect.readSleep(startTime, endTime).catch(() => []),
      ]);
      
      console.log('[HomeScreen] Steps records:', stepsData.length);
      console.log('[HomeScreen] Heart rate records:', heartData.length);
      console.log('[HomeScreen] Calories records:', caloriesData.active.length);
      console.log('[HomeScreen] Sleep records:', sleepData.length);

      // Calculate totals
      const totalSteps = stepsData.reduce((sum: number, record: any) => sum + (record.count || 0), 0);
      
      const avgHeartRate = heartData.length > 0
        ? heartData.reduce((sum: number, record: any) => {
            const samples = record.samples || [];
            const total = samples.reduce((s: number, sample: any) => s + (sample.beatsPerMinute || 0), 0);
            return sum + total;
          }, 0) / heartData.reduce((count: number, record: any) => count + (record.samples?.length || 0), 0)
        : 0;

      const totalCalories = caloriesData.active.reduce((sum: number, record: any) => 
        sum + (record.energy?.inKilocalories || 0), 0
      );

      const totalSleepHours = sleepData.reduce((sum: number, record: any) => {
        const durationMs = record.endTime 
          ? new Date(record.endTime).getTime() - new Date(record.startTime).getTime()
          : 0;
        return sum + (durationMs / 3600000); // Convert to hours
      }, 0);

      const metrics = {
        steps: Math.round(totalSteps),
        heartrate: Math.round(avgHeartRate),
        calories: Math.round(totalCalories * 10) / 10,
        sleep: Math.round(totalSleepHours * 10) / 10,
      };
      
      console.log('[HomeScreen] Calculated metrics:', metrics);
      setHealthMetrics(metrics);
    } catch (error) {
      console.error('Error loading health data:', error);
      console.error('[HomeScreen] Error details:', JSON.stringify(error));
      // Use default values on error
      setHealthMetrics({
        steps: 0,
        heartrate: 0,
        calories: 0,
        sleep: 0,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadHealthData();
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              const { authService } = await import('../services/authService');
              await authService.logout();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.error('Logout error:', error);
              alert('Failed to logout. Please try again.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') {
        return undefined;
      }

      if (navigation.canGoBack()) {
        return undefined;
      }

      const handleBackPress = () => {
        BackHandler.exitApp();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', handleBackPress);

      return () => {
        subscription.remove();
      };
    }, [navigation])
  );

  const metricsCards: MetricCardConfig[] = [
    {
      title: 'Steps',
      value: loading ? '...' : healthMetrics.steps.toLocaleString(),
      unit: '',
      icon: iconStepsImage,
      gradient: gradients.steps,
    },
    {
      title: 'Heartrate',
      value: loading ? '...' : healthMetrics.heartrate.toString(),
      unit: 'Bpm',
      icon: iconHeartImage,
      gradient: gradients.heartrate,
    },
    {
      title: 'Calories',
      value: loading ? '...' : healthMetrics.calories.toString(),
      unit: 'Kcal',
      icon: iconCalories,
      gradient: gradients.calories,
    },
    {
      title: 'Sleep',
      value: loading ? '...' : healthMetrics.sleep.toString(),
      unit: 'hrs',
      icon: iconSleep,
      gradient: gradients.sleep,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.hero, { paddingTop: safeAreaInsets.top + 16 }]}>
        <View style={styles.heroContent}>
          <View style={styles.row}>
            <View>
              <Text style={styles.greetingText}>Hello {userName}!</Text>
              <Text style={styles.dateText}>{currentDate}</Text>
            </View>

            <Pressable 
              accessibilityRole="button" 
              accessibilityLabel="Logout"
              onPress={handleLogout}
            >
              <Image 
                source={profileImageUrl ? { uri: profileImageUrl } : avatarImage} 
                style={styles.avatar} 
              />
            </Pressable>
          </View>

          <View style={styles.titleSection}>
            <View style={styles.titleRow}>
              <View>
                <Text style={styles.todayInfoText}>Today's Information</Text>
                <Text style={styles.monthText}>{format(new Date(), 'MMMM, yyyy')}</Text>
              </View>
              
              {Platform.OS !== 'web' && (
                <Pressable 
                  onPress={handleSync}
                  disabled={syncing || !userId}
                  style={[styles.syncButton, (syncing || !userId) && styles.syncButtonDisabled]}
                >
                  {syncing ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.syncButtonText}>Sync</Text>
                  )}
                </Pressable>
              )}
            </View>
            
            {lastSyncTime && (
              <Text style={styles.lastSyncText}>
                Last sync: {format(new Date(lastSyncTime), 'MMM dd, HH:mm')}
              </Text>
            )}
          </View>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.contentContainer} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.metricsGrid}>
          <View style={styles.metricsRow}>
            {metricsCards.slice(0, 2).map((card) => (
              <MetricCard key={card.title} {...card} />
            ))}
          </View>
          <View style={styles.metricsRow}>
            {metricsCards.slice(2).map((card) => (
              <MetricCard key={card.title} {...card} />
            ))}
          </View>
        </View>

        {/* Wellness Navigation Section */}
        <View style={styles.wellnessSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.wellnessSectionTitle}>Wellness & Mental Health</Text>
          </View>
          
          <Pressable 
            style={styles.wellnessCard}
            onPress={() => navigation.navigate('MentalHealth')}
          >
            <View style={styles.wellnessCardContent}>
              <View style={styles.wellnessIconContainer}>
                <FontAwesome5 name="brain" size={20} color="#FA1216" />
              </View>
              <View style={styles.wellnessTextContainer}>
                <Text style={styles.wellnessCardTitle}>Mental Health Tracking</Text>
                <Text style={styles.wellnessCardSubtitle}>Track your stress and mood</Text>
              </View>
              <Image source={arrowRight} style={styles.arrowIcon} />
            </View>
          </Pressable>

          <Pressable 
            style={styles.wellnessCard}
            onPress={() => navigation.navigate('WellnessReferrals')}
          >
            <View style={styles.wellnessCardContent}>
              <View style={styles.wellnessIconContainer}>
                <FontAwesome5 name="clipboard-list" size={20} color="#FA1216" />
              </View>
              <View style={styles.wellnessTextContainer}>
                <Text style={styles.wellnessCardTitle}>Wellness Referrals</Text>
                <Text style={styles.wellnessCardSubtitle}>View your guidance referrals</Text>
              </View>
              <Image source={arrowRight} style={styles.arrowIcon} />
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <BottomNav bottomInset={safeAreaInsets.bottom} navigation={navigation} route={route} />
    </View>
  );
}

type MetricCardProps = MetricCardConfig;

function MetricCard({ title, value, unit, icon, gradient }: MetricCardProps) {
  return (
    <View style={styles.metricCard}>
      <LinearGradient
        colors={(Platform.OS === 'web' ? ['transparent', 'transparent'] : gradient) as [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.metricCardGradient}
      >
        <View style={styles.metricCardContentColumn}>
          <View>
            <Text style={styles.metricTitle}>{title}</Text>
            <Text style={styles.metricValue}>{value}</Text>
            <Text style={styles.metricUnit}>{unit}</Text>
          </View>
          <View style={styles.iconContainer}>
            <Image source={icon} style={styles.metricIcon} />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

type BottomNavProps = {
  bottomInset: number;
  navigation: any;
  route: any;
};

function BottomNav({ bottomInset, navigation, route }: BottomNavProps) {
  const currentRoute = route.name;
  const isOnChallenge = currentRoute === 'Challenge';
  const isOnBadge = currentRoute === 'Badge';

  const handleChallengePress = () => {
    navigation.navigate('Challenge');
  };

  const handleBadgePress = () => {
    navigation.navigate('Badge');
  };

  return (
    <View
      style={[
        styles.bottomNav,
        {
          paddingBottom: spacing.base + bottomInset,
          backgroundColor: Platform.OS === 'web' ? colors.bottomNav.backgroundWeb : colors.bottomNav.background,
        },
      ]}
    >
      <View style={styles.bottomNavContent}>
        <Pressable style={styles.navIconButton} onPress={handleChallengePress}>
          <Image 
            source={isOnChallenge ? iconChallengeSelected : iconChallenge} 
            style={styles.bottomIcon} 
          />
        </Pressable>
        <View style={styles.centerButton}>
          <Image source={iconHome} style={[styles.centerIcon, { tintColor: '#FFFFFF' }]} />
        </View>
        <Pressable style={styles.navIconButton} onPress={handleBadgePress}>
          <Image 
            source={isOnBadge ? iconHistorySelected : iconHistory} 
            style={styles.bottomIcon} 
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  activityButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.xl,
  },
  activityButtonInner: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  activityButtonText: {
    color: colors.text.primary,
    fontWeight: typography.fontWeight.bold,
  },
  activityCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderColor: colors.border.card,
    borderRadius: dimensions.card.borderRadius,
    borderWidth: dimensions.card.borderWidth,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  activitySection: {
    gap: spacing.base,
  },
  activityText: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.base,
  },
  activityTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  arrowRight: {
    height: 18,
    width: 18,
  },
  avatar: {
    borderRadius: dimensions.avatar.borderRadius,
    height: dimensions.avatar.size,
    width: dimensions.avatar.size,
  },
  bottomIcon: {
    height: dimensions.icon.large,
    resizeMode: 'contain',
    tintColor: colors.text.primary,
    width: dimensions.icon.large,
  },
  bottomNav: {
    backgroundColor: colors.bottomNav.background,
    borderTopLeftRadius: dimensions.bottomNav.borderTopLeftRadius,
    borderTopRightRadius: dimensions.bottomNav.borderTopRightRadius,
    bottom: 0,
    elevation: 10,
    left: 0,
    overflow: 'visible',
    paddingHorizontal: dimensions.bottomNav.paddingHorizontal,
    paddingVertical: dimensions.bottomNav.paddingVertical,
    position: 'absolute',
    right: 0,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
  },
  bottomNavContent: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    overflow: 'visible',
    paddingHorizontal: spacing['2xl'],
  },
  centerButton: {
    alignItems: 'center',
    backgroundColor: colors.accent.primary,
    borderRadius: dimensions.bottomNav.centerButtonSize / 2,
    elevation: 8,
    height: dimensions.bottomNav.centerButtonSize,
    justifyContent: 'center',
    marginTop: -30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    width: dimensions.bottomNav.centerButtonSize,
  },
  centerIcon: {
    height: dimensions.icon.large,
    width: dimensions.icon.large,
  },
  container: {
    backgroundColor: colors.background.primary,
    flex: 1,
  },
  contentContainer: {
    padding: spacing.xl,
    paddingBottom: 120,
  },
  dateText: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.base,
  },
  greetingText: {
    color: colors.text.primary,
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
  },
  hero: {
    height: dimensions.hero.height,
    resizeMode: 'cover',
    width: '100%',
  },
  heroContent: {
    paddingHorizontal: spacing.xl,
  },
  iconContainer: {
    alignSelf: 'flex-end',
    marginTop: spacing.md,
    paddingBottom: 4,
    paddingRight: 4,
  },
  lastSyncText: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.xs,
    marginTop: spacing.xs,
  },
  metricCard: {
    backgroundColor: colors.background.card,
    borderColor: colors.border.card,
    borderRadius: dimensions.card.borderRadius,
    borderWidth: dimensions.card.borderWidth,
    flex: 1,
    overflow: 'hidden',
  },
  metricCardContentColumn: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  metricCardGradient: {
    minHeight: 140,
    padding: dimensions.card.padding,
    paddingBottom: dimensions.card.padding - 4,
    paddingRight: dimensions.card.padding - 4,
  },
  metricIcon: {
    height: dimensions.icon.metric,
    opacity: 0.9,
    resizeMode: 'contain',
    tintColor: colors.icon.secondary,
    width: dimensions.icon.metric,
  },
  metricTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semiBold,
  },
  metricUnit: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.md,
    marginTop: spacing.xs,
  },
  metricValue: {
    color: colors.text.primary,
    fontSize: typography.fontSize['4xl'],
    fontWeight: typography.fontWeight.bold,
    marginTop: spacing.sm,
  },
  metricsGrid: {
    gap: spacing.base,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.base,
  },
  metricsSection: {
    gap: spacing.xl,
  },
  monthText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
  },
  moreIcon: {
    height: dimensions.icon.medium,
    width: dimensions.icon.medium,
  },
  navIconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  notificationDot: {
    bottom: 0,
    height: dimensions.notificationDot.size,
    position: 'absolute',
    right: 0,
    width: dimensions.notificationDot.size,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  syncButton: {
    alignItems: 'center',
    backgroundColor: colors.accent.primary,
    borderRadius: 8,
    justifyContent: 'center',
    minWidth: 70,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  syncButtonDisabled: {
    opacity: 0.5,
  },
  syncButtonText: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semiBold,
  },
  titleRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  titleSection: {
    marginTop: spacing['3xl'],
  },
  todayInfoText: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  wellnessSection: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.base,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  wellnessSectionTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  wellnessCard: {
    backgroundColor: colors.background.card,
    borderColor: colors.border.card,
    borderRadius: dimensions.card.borderRadius,
    borderWidth: dimensions.card.borderWidth,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  wellnessCardContent: {
    alignItems: 'center',
    flexDirection: 'row',
    padding: spacing.lg,
  },
  wellnessIconContainer: {
    alignItems: 'center',
    backgroundColor: '#1F1E1E',
    borderWidth: 1,
    borderColor: '#ECB2B2',
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  wellnessTextContainer: {
    flex: 1,
    marginLeft: spacing.md,
  },
  wellnessCardTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semiBold,
  },
  wellnessCardSubtitle: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    marginTop: 2,
  },
  arrowIcon: {
    height: 20,
    opacity: 0.5,
    tintColor: colors.text.secondary,
    width: 20,
  },
});

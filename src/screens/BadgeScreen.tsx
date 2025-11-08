import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors, typography, spacing } from '../constants/designTokens';
import { getAllBadgesWithStatus, getUserBadgeStats } from '@services/badgeService';
import { storageService } from '../services/storageService';
import { UserBadgeStats } from '../types/badges';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Badge'>;

export function BadgeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const safeAreaInsets = useSafeAreaInsets();
  
  const [badges, setBadges] = useState<any[]>([]);
  const [stats, setStats] = useState<UserBadgeStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBadges();
  }, []);

  const loadBadges = async () => {
    try {
      const session = await storageService.getUserSession();
      if (!session) return;

      const [badgesData, userStats] = await Promise.all([
        getAllBadgesWithStatus(session.userId),
        getUserBadgeStats(session.userId),
      ]);

      setBadges(badgesData);
      setStats(userStats);
    } catch (error) {
      console.error('[BadgeScreen] Error loading badges:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: safeAreaInsets.top }]}>
        <ActivityIndicator size="large" color={colors.accent.primary} style={styles.loader} />
      </View>
    );
  }

  const earnedBadges = badges.filter(b => b.earned);
  const lockedBadges = badges.filter(b => !b.earned);

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top }]}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <Text style={styles.backButtonText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Badges</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Stats */}
        {stats && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Your Progress</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{earnedBadges.length}/{badges.length}</Text>
                <Text style={styles.statLabel}>Badges Earned</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalChallengesCompleted}</Text>
                <Text style={styles.statLabel}>Challenges Done</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.currentStreak}</Text>
                <Text style={styles.statLabel}>Week Streak</Text>
              </View>
            </View>
          </View>
        )}

        {/* Earned Badges */}
        {earnedBadges.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Earned ({earnedBadges.length})</Text>
            <View style={styles.badgeGrid}>
              {earnedBadges.map((badge) => (
                <View key={badge.id} style={styles.badgeCard}>
                  <Text style={styles.badgeIcon}>{badge.icon}</Text>
                  <Text style={styles.badgeName}>{badge.name}</Text>
                  <Text style={styles.badgeDescription}>{badge.description}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Locked Badges */}
        {lockedBadges.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Locked ({lockedBadges.length})</Text>
            <View style={styles.badgeGrid}>
              {lockedBadges.map((badge) => (
                <View key={badge.id} style={[styles.badgeCard, styles.badgeCardLocked]}>
                  <Text style={styles.badgeIconLocked}>🔒</Text>
                  <Text style={styles.badgeNameLocked}>{badge.name}</Text>
                  <Text style={styles.badgeRequirement}>{badge.requirement}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  backButtonText: {
    color: colors.text.primary,
    fontSize: 28,
  },
  badgeCard: {
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderColor: colors.border.card,
    borderRadius: 12,
    borderWidth: 1,
    padding: spacing.md,
    width: '47%',
  },
  badgeCardLocked: {
    opacity: 0.5,
  },
  badgeDescription: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
    textAlign: 'center',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  badgeIcon: {
    fontSize: 48,
    marginBottom: spacing.sm,
  },
  badgeIconLocked: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  badgeName: {
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  badgeNameLocked: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  badgeRequirement: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.xs,
    textAlign: 'center',
  },
  container: {
    backgroundColor: colors.background.primary,
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  headerTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  loader: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    color: colors.text.tertiary,
    fontSize: typography.fontSize.xs,
    marginTop: spacing.xs,
  },
  statValue: {
    color: colors.accent.primary,
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
  },
  statsCard: {
    backgroundColor: colors.background.card,
    borderColor: colors.border.card,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: spacing.xl,
    padding: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statsTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.md,
  },
});

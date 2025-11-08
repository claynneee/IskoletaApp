import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { AppContentRoute, RootStackParamList } from '../navigation/types';
import { GradientButton } from '../components/GradientButton';
import { storageService } from '../services/storageService';

export function HealthConnectInstallScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    params: { nextRoute },
  } = useRoute<RouteProp<RootStackParamList, 'HealthConnectInstall'>>();

  const handleNext = useCallback(async () => {
    // Mark as seen so it won't show again
    await storageService.setHealthPromptSeen();
    navigation.reset({ index: 0, routes: [{ name: nextRoute as AppContentRoute }] });
  }, [navigation, nextRoute]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.frame}>
        <View style={styles.content}>
          <View style={styles.logoSection}>
            <Image
              source={require('../../assets/images/welcome-logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.logoLabel}>ISKOLETA+</Text>
          </View>
          <Text style={styles.title}>Health Connect Required</Text>
          <Text style={styles.description}>
            Please ensure you have Health Connect installed on your device to sync your health metrics with ISKOLETA+.
          </Text>
          <GradientButton
            text="Next"
            onPress={handleNext}
            colors={['#FF000D', '#990008']}
            width={207}
            height={64}
            rightIconSrc={require('../../assets/icons/arrow-right.png')}
            textColor="#FFFFFF"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    alignSelf: 'center',
    flex: 1,
    justifyContent: 'center',
    width: 343,
  },
  description: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 32,
    opacity: 0.85,
    textAlign: 'center',
  },
  frame: {
    alignSelf: 'center',
    backgroundColor: '#000000',
    borderRadius: 40,
    flex: 1,
    overflow: 'hidden',
    width: 375,
  },
  logoImage: {
    height: 180,
    width: 220,
  },
  logoLabel: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  safeArea: {
    backgroundColor: '#000000',
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.432,
    lineHeight: 38,
    marginBottom: 16,
    textAlign: 'center',
    width: 343,
  },
});

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useNavigation } from '@react-navigation/native';
import * as Font from 'expo-font';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat';
import { WorkSans_700Bold, WorkSans_600SemiBold } from '@expo-google-fonts/work-sans';
import { GradientButton } from '../components/GradientButton';

type WelcomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Welcome'>;

export default function WelcomeScreen() {
  const navigation = useNavigation<WelcomeScreenNavigationProp>();
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    // Set status bar style
    StatusBar.setBarStyle('light-content');
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor('#000000');
    }

    // Load fonts
    Font.loadAsync({
      'Montserrat-Bold': Montserrat_700Bold,
      'WorkSans-Bold': WorkSans_700Bold,
      'WorkSans-SemiBold': WorkSans_600SemiBold,
    })
      .then(() => setFontsLoaded(true))
      .catch(console.warn);
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  const handleGetStarted = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.frame}>
        <View style={styles.content}>
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <Image
              source={require('../../assets/images/welcome-logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.logoLabel}>ISKOLETA+</Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>Welcome To Iskoleta App</Text>

          {/* CTA Button */}
          <GradientButton
            text="Get Started"
            onPress={handleGetStarted}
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
  frame: {
    alignSelf: 'center',
    backgroundColor: '#000000',
    borderRadius: 40,
    flex: 1,
    overflow: 'hidden',
    width: 375,
  },
  loadingContainer: {
    alignItems: 'center',
    backgroundColor: '#000000',
    flex: 1,
    justifyContent: 'center',
  },
  logoImage: {
    height: 274,
    width: 325,
  },
  logoLabel: {
    color: '#FFFFFF',
    fontFamily: 'Montserrat-Bold',
    fontSize: 36,
    marginTop: 10,
    textAlign: 'center',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  safeArea: {
    backgroundColor: '#000000',
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontFamily: 'WorkSans-Bold',
    fontSize: 36,
    letterSpacing: -0.432,
    lineHeight: 44,
    marginBottom: 16,
    textAlign: 'center',
    width: 343,
  },
});

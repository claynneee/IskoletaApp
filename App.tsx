import React, { useEffect, useState } from 'react';
import { Platform, StatusBar, View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import WelcomeScreen from './src/screens/WelcomeScreen';
import { HealthConnectInstallScreen } from './src/screens/HealthConnectInstallScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ChallengeScreen } from './src/screens/ChallengeScreen';
import { BadgeScreen } from './src/screens/BadgeScreen';
import MentalHealthScreen from './src/screens/MentalHealthScreen';
import WellnessReferralsScreen from './src/screens/WellnessReferralsScreen';
import HealthDebugScreen from './src/screens/HealthDebugScreen';
import { storageService } from './src/services/storageService';
import type { AppContentRoute, RootStackParamList } from './src/navigation/types';

if (typeof WelcomeScreen === 'undefined' || !LoginScreen || !HomeScreen) {
  console.warn('[App] Import warning - components are undefined', { WelcomeScreen, LoginScreen, HomeScreen });
}

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>('Welcome');
  const [pendingContentRoute, setPendingContentRoute] = useState<AppContentRoute>('Welcome');

  useEffect(() => {
    const bootstrap = async () => {
      let hasSeenWelcome = false;
      try {
        hasSeenWelcome = await storageService.hasSeenWelcomeScreen();
        const session = await storageService.getUserSession();

        if (session && session.userId) {
          setInitialRoute('Dashboard');
        } else if (!hasSeenWelcome) {
          await storageService.setWelcomeScreenSeen();
          hasSeenWelcome = true;
          setInitialRoute('Welcome');
        } else {
          setInitialRoute('Login');
        }

        if (session?.userId) {
          setPendingContentRoute('Dashboard');
        } else if (!hasSeenWelcome) {
          setPendingContentRoute('Welcome');
        } else {
          setPendingContentRoute('Login');
        }

        // Initialize native modules (non-web only)
        if (Platform.OS !== 'web') {
          const [healthConnectModule, { registerBackgroundSync }] = await Promise.all([
            import('@health/healthConnect'),
            import('@background/syncTask')
          ]);

          const { initializeHealthConnect, checkHealthConnectStatus } = healthConnectModule;

          const status = await checkHealthConnectStatus();
          const isSdkReady = status.available && status.sdkStatus === 3;

          if (!isSdkReady) {
            setInitialRoute('HealthConnectInstall');
          } else {
            await initializeHealthConnect();
          }
          
          // Only register background sync if user is logged in
          if (session && session.userId) {
            await registerBackgroundSync(session.userId);
          }
        }
      } catch (error) {
        console.warn('[App] Failed to initialize:', error);
        setInitialRoute(hasSeenWelcome ? 'Login' : 'Welcome');
      } finally {
        setIsLoading(false);
      }
    };

    bootstrap();
  }, []);

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      {Platform.OS === 'web' ? (
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName={initialRoute}
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Dashboard" component={HomeScreen} />
            <Stack.Screen name="Challenge" component={ChallengeScreen} />
            <Stack.Screen name="Badge" component={BadgeScreen} />
            <Stack.Screen name="MentalHealth" component={MentalHealthScreen} />
            <Stack.Screen name="WellnessReferrals" component={WellnessReferralsScreen} />
            <Stack.Screen name="HealthDebug" component={HealthDebugScreen} />
            <Stack.Screen
              name="HealthConnectInstall"
              component={HealthConnectInstallScreen}
              initialParams={{ nextRoute: pendingContentRoute }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <SafeAreaProvider>
          <>
            <StatusBar barStyle="light-content" backgroundColor="#000000" />
            <NavigationContainer>
              <Stack.Navigator
                initialRouteName={initialRoute}
                screenOptions={{ headerShown: false }}
              >
                <Stack.Screen name="Welcome" component={WelcomeScreen} />
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Dashboard" component={HomeScreen} />
                <Stack.Screen name="Challenge" component={ChallengeScreen} />
                <Stack.Screen name="Badge" component={BadgeScreen} />
                <Stack.Screen name="MentalHealth" component={MentalHealthScreen} />
                <Stack.Screen name="WellnessReferrals" component={WellnessReferralsScreen} />
                <Stack.Screen name="HealthDebug" component={HealthDebugScreen} />
                <Stack.Screen
                  name="HealthConnectInstall"
                  component={HealthConnectInstallScreen}
                  initialParams={{ nextRoute: pendingContentRoute }}
                />
              </Stack.Navigator>
            </NavigationContainer>
          </>
        </SafeAreaProvider>
      )}
    </View>
  );
}

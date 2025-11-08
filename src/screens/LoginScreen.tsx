import React, { useMemo, useState } from 'react';
import {
  ImageBackground,
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const backgroundImage = require('../../assets/images/login-background.png');
const logoImage = require('../../assets/images/logo.png');

type UserType = 'student' | 'coach' | 'sdpo';

export function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [userType, setUserType] = useState<UserType>('student');
  const [loginInput, setLoginInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isDisabled = useMemo(() => !loginInput.trim() || !password.trim() || loading, [loginInput, password, loading]);

  const getTitle = () => {
    switch (userType) {
      case 'coach':
        return 'Coach Login';
      case 'sdpo':
        return 'SDPO Login';
      default:
        return 'Student-Athlete Login';
    }
  };

  const getInputLabel = () => {
    return userType === 'student' ? 'Email Address' : '5-Digit Organization ID';
  };

  const getPlaceholder = () => {
    return userType === 'student' ? 'Email Address' : '12345';
  };

  const validateInput = () => {
    if (userType === 'student') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(loginInput.trim())) {
        setError('Please enter a valid email address.');
        return false;
      }
    } else {
      const orgIdRegex = /^\d{5}$/;
      if (!orgIdRegex.test(loginInput.trim())) {
        setError('Please enter exactly 5 digits for the organization ID.');
        return false;
      }
    }
    return true;
  };

  const handleForgotPassword = async () => {
    const url = 'https://fitnss-production.up.railway.app/Login/ForgotPassword';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        setError('Unable to open forgot password page.');
      }
    } catch (error) {
      console.error('Error opening forgot password URL:', error);
      setError('Unable to open forgot password page.');
    }
  };

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setError('');

      // Validate input
      if (!validateInput()) {
        setLoading(false);
        return;
      }

      // Import authService dynamically
      const { authService } = await import('../services/authService');
      
      const result = await authService.login({
        loginInput: loginInput.trim(),
        password: password,
        userType: userType,
      });

      if (result.success) {
        // Check if user has seen Health Connect prompt
        const { storageService } = await import('../services/storageService');
        const hasSeenPrompt = await storageService.hasSeenHealthPrompt();
        
        // Only show Health Connect prompt once (first time)
        if (!hasSeenPrompt && Platform.OS !== 'web' && userType === 'student') {
          // Navigate to Health Connect prompt for first-time users
          navigation.reset({
            index: 0,
            routes: [{ 
              name: 'HealthConnectInstall',
              params: { nextRoute: 'Dashboard' }
            }],
          });
        } else {
          // Skip prompt - go directly to dashboard
          // Set up Health Connect silently in background (only on native)
          if (Platform.OS !== 'web') {
            try {
              const { healthService } = await import('../services/healthService');
              const healthResult = await healthService.setupHealthConnect(result.userId);
              
              if (!healthResult.success) {
                console.warn('Health Connect setup failed:', healthResult.message);
                // Continue to dashboard anyway - user can set up later
              }
            } catch (healthError) {
              console.error('Error setting up Health Connect:', healthError);
              // Continue to dashboard anyway
            }
          }
          
          // Reset navigation stack to prevent going back to auth screens
          navigation.reset({
            index: 0,
            routes: [{ name: 'Dashboard' }],
          });
        }
      } else {
        // Display error message
        setError(result.message || 'Login failed. Please try again.');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Image source={logoImage} resizeMode="contain" style={styles.logo} />
        </View>

        <Text style={styles.imageTitle}>
          Log In to ISKOLETA+
        </Text>

        <View style={styles.formContainer}>
          {/* User Type Selection */}
          <View style={styles.userTypeContainer}>
            <TouchableOpacity
              style={[styles.userTypeButton, userType === 'student' && styles.userTypeButtonActive]}
              onPress={() => {
                setUserType('student');
                setLoginInput('');
                setError('');
              }}
            >
              <Text style={[styles.userTypeText, userType === 'student' && styles.userTypeTextActive]}>
                Student-Athlete
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.userTypeButton, userType === 'coach' && styles.userTypeButtonActive]}
              onPress={() => {
                setUserType('coach');
                setLoginInput('');
                setError('');
              }}
            >
              <Text style={[styles.userTypeText, userType === 'coach' && styles.userTypeTextActive]}>
                Coach
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.userTypeButton, userType === 'sdpo' && styles.userTypeButtonActive]}
              onPress={() => {
                setUserType('sdpo');
                setLoginInput('');
                setError('');
              }}
            >
              <Text style={[styles.userTypeText, userType === 'sdpo' && styles.userTypeTextActive]}>
                SDPO
              </Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{getInputLabel()}</Text>
            <View style={styles.inputWrapper}>
              <Ionicons 
                name={userType === 'student' ? 'mail-outline' : 'business-outline'} 
                size={20} 
                color="#9CA3AF" 
                style={styles.inputIcon} 
              />
              <TextInput
                value={loginInput}
                onChangeText={(text) => {
                  if (userType !== 'student') {
                    // Only allow numbers for org ID
                    const numericText = text.replace(/[^0-9]/g, '').slice(0, 5);
                    setLoginInput(numericText);
                  } else {
                    setLoginInput(text);
                  }
                }}
                placeholder={getPlaceholder()}
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                keyboardType={userType === 'student' ? 'email-address' : 'number-pad'}
                maxLength={userType === 'student' ? undefined : 5}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color="#9CA3AF" style={styles.inputIcon} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="***********"
                placeholderTextColor="#6B7280"
                secureTextEntry={!showPassword}
                style={[styles.input, styles.passwordInput]}
              />
              <Pressable onPress={() => setShowPassword(prev => !prev)} style={styles.eyeIcon}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#9CA3AF"
                />
              </Pressable>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, isDisabled && styles.buttonDisabled]}
            disabled={isDisabled}
            activeOpacity={0.8}
            onPress={handleSignIn}
          >
            <Text style={styles.buttonText}>{loading ? 'Signing In...' : 'Sign In'}</Text>
            {!loading && <Ionicons name="arrow-forward" size={20} color="white" />}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Pressable onPress={handleForgotPassword}>
            <Text style={styles.forgotPassword}>Forgot Password</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: '#FF000D',
    borderRadius: 24,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  buttonDisabled: {
    backgroundColor: 'rgba(255, 0, 13, 0.3)',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  container: {
    backgroundColor: '#000000',
    flex: 1,
  },
  content: {
    gap: 40,
    paddingHorizontal: 24,
    paddingTop: 48,
  },
  contentContainer: {
    paddingBottom: 48,
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 14,
    textAlign: 'center',
  },
  eyeIcon: {
    padding: 8,
    position: 'absolute',
    right: 16,
  },
  footer: {
    alignItems: 'center',
  },
  forgotPassword: {
    color: '#FF000D',
    fontSize: 14,
    fontWeight: '500',
  },
  formContainer: {
    gap: 24,
  },
  imageTitle: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  input: {
    color: '#000000',
    flex: 1,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  inputGroup: {
    gap: 8,
  },
  inputIcon: {
    marginLeft: 16,
  },
  inputWrapper: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D1D5DB',
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
  },
  label: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: 'bold',
  },
  logo: {
    height: 96,
    width: 160,
  },
  logoContainer: {
    alignItems: 'center',
  },
  passwordInput: {
    paddingRight: 48,
  },
  userTypeButton: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderColor: '#E5E7EB',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 12,
  },
  userTypeButtonActive: {
    backgroundColor: '#FF000D',
    borderColor: '#FF000D',
  },
  userTypeContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  userTypeText: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '600',
  },
  userTypeTextActive: {
    color: '#FFFFFF',
  },
});

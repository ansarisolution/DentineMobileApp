import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons'; // For checkmark
import uri from '@/utils/uri';

export default function Login() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  // NEW: Terms acceptance states
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);

  useEffect(() => {
    checkIfLoggedIn();
  }, []);

  const checkIfLoggedIn = async () => {
    const token = await AsyncStorage.getItem('user_token');
    if (token) {
      router.replace('/(tabs)');
    }
  };

  const isValidPhoneNumber = (number: string): boolean => /^[6-9]\d{9}$/.test(number);

  // ADD: Conditions for enabling the button
  const canRequestOtp =
    isValidPhoneNumber(phoneNumber) &&
    !loading &&
    acceptTerms &&
    acceptPrivacy;

  const handleSendOtp = async () => {
    if (!canRequestOtp) {
      if (!acceptTerms || !acceptPrivacy) {
        Alert.alert('Agreement Required', 'Please accept Terms and Privacy Policy to continue.');
      }
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${uri}/api/v1/auth/send-otp`, {
        mobile: phoneNumber,
      });

      const { message, otp, is_exist } = response.data || {};
      const IS_DEV = __DEV__;

      // Prepare navigation params
      const params: {
        phoneNumber: string;
        otp?: string;
        askName?: boolean;
      } = {
        phoneNumber: String(phoneNumber),
      };

      if (IS_DEV && otp) {
        params.otp = String(otp);
        console.log('DEV: OTP sent:', otp);
      }

      // If user does not exist, ask for name on next screen
      if (is_exist === 0) {
        params.askName = true;
      }

      Alert.alert('OTP Sent', message || 'OTP has been sent to your number');
      router.push({
        pathname: '/auth/otp',
        params,
      });

    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || 'Failed to send OTP';
      Alert.alert('Error', errorMsg);
      console.error('OTP send error:', errorMsg);
    } finally {
      setLoading(false);
    }
  };


  // Custom Checkbox component
  const Checkbox = ({ checked, onPress }: { checked: boolean; onPress: () => void }) => (
    <TouchableOpacity
      style={[styles.checkbox, checked && styles.checkboxChecked]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      {checked && <Ionicons name="checkmark" size={18} color="#fff" />}
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#F7FDFC" />
      <LinearGradient colors={['#F7FDFC', '#FFFFFF']} style={styles.gradient}>
        <View style={styles.logoContainer}>
          <MaterialIcons name="local-hospital" size={54} color="#009bde" />
          <Text style={styles.logoText}>The Dentine</Text>
        </View>
        <View style={styles.formContainer}>
          <Text style={styles.title}>Sign In</Text>
          <Text style={styles.subtitle}>Continue with your mobile number</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.prefix}>+91</Text>
            <TextInput
              style={styles.input}
              placeholder="Phone number"
              placeholderTextColor="#B3BAC6"
              keyboardType="number-pad"
              maxLength={10}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              returnKeyType="done"
              autoFocus
              selectionColor="#1B7C6A"
              editable={!loading}
            />
          </View>
          {/* NEW: Terms & Privacy checkboxes */}
          <View style={styles.checkGroup}>
            <TouchableOpacity
              style={styles.checkRow}
              onPress={() => {
                setAcceptTerms((v) => !v);
                setAcceptPrivacy((v) => !v);
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            >
              <Checkbox
                checked={acceptTerms && acceptPrivacy}
                onPress={() => {
                  const next = !(acceptTerms && acceptPrivacy);
                  setAcceptTerms(next);
                  setAcceptPrivacy(next);
                }}
              />
              <Text style={styles.checkLabel}>
                I accept the{' '}
                <Text style={styles.link} onPress={() => {/* router.push('/terms') */ }}>
                  Terms
                </Text>{' '}
                and{' '}
                <Text style={styles.link} onPress={() => {/* router.push('/privacy') */ }}>
                  Privacy Policy
                </Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* END: Terms & Privacy checkboxes */}
          <TouchableOpacity
            style={[
              styles.button,
              canRequestOtp && styles.buttonActive,
            ]}
            onPress={handleSendOtp}
            disabled={!canRequestOtp}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.buttonText}>Request OTP</Text>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.disclaimer}>
          By continuing, you agree to our{' '}
          <Text style={styles.link}>Terms</Text> &amp;{' '}
          <Text style={styles.link}>Privacy Policy</Text>.
        </Text>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  /* ...existing styles... */
  // --- add these styles below ---
  checkGroup: {
    marginBottom: 18,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#009bde',
    backgroundColor: '#fff',
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#009bde',
    borderColor: '#009bde',
  },
  checkLabel: {
    fontSize: 14,
    color: '#1B2F2B',
    fontWeight: '500',
  },

  container: { flex: 1, backgroundColor: '#F7FDFC' },
  gradient: {
    flex: 1,
    paddingHorizontal: 0,
    justifyContent: 'flex-start',
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 64,
    marginBottom: 24,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#009bde',
    letterSpacing: 1.2,
    marginTop: 10,
  },
  formContainer: {
    width: '100%',
    paddingHorizontal: 32,
    marginTop: 12,
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#009bde',
    textAlign: 'left',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 15,
    color: '#5A6B7B',
    textAlign: 'left',
    marginBottom: 28,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6FBFA',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E4F0ED',
    marginBottom: 22,
  },
  prefix: {
    fontSize: 16,
    color: '#1B7C6A',
    marginRight: 8,
    fontWeight: '500',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1B2F2B',
    fontWeight: '500',
    backgroundColor: 'transparent',
    padding: 0,
  },
  button: {
    backgroundColor: '#e1edf2',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 0,
    width: '100%',
  },
  buttonActive: {
    backgroundColor: '#009bde',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  disclaimer: {
    fontSize: 12,
    color: '#A4B5BD',
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 18,
    lineHeight: 18,
  },
  link: {
    color: '#009bde',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});


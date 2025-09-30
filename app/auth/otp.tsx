import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import uri from '@/utils/uri';

type LocalSearchParams = {
  phoneNumber: string;
  otp?: string;
  askName?: string; // will come as string 'true' or 'false'
};

const OTPVerification: React.FC = () => {
  const { phoneNumber, otp: paramOtp, askName } = useLocalSearchParams<LocalSearchParams>();
  const shouldAskName = askName === 'true';

  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [timer, setTimer] = useState<number>(30);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [testOtp, setTestOtp] = useState<string | null>(paramOtp || null);
  const [loading, setLoading] = useState<boolean>(false);
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');

  const showAlert = (title: string, message: string) => {
    Alert.alert(title, message);
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    if (!paramOtp) {
      (async () => {
        try {
          const response = await axios.post(`${uri}/api/v1/auth/send-otp`, {
            mobile: phoneNumber,
          });
          if (response.data?.otp) {
            setTestOtp(response.data.otp);
            console.log('Fetched OTP:', response.data.otp);
          }
        } catch (err) {
          console.log('OTP fetch failed:', (err as any)?.response?.data);
        }
      })();
    }
  }, [paramOtp, phoneNumber]);

  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text.length > 1 ? text[0] : text;
    setOtp(newOtp);
    if (text.length === 1 && index < otp.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace' && index > 0 && otp[index] === '') {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${uri}/api/v1/auth/send-otp`, {
        mobile: phoneNumber,
      });

      showAlert('OTP Sent', response.data.message || 'OTP has been resent');
      if (response.data.otp) {
        setTestOtp(response.data.otp);
      }

      setTimer(30);
      setCanResend(false);
    } catch (error: any) {
      showAlert('Error', error?.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6 || !phoneNumber) return;

    if (shouldAskName && (!firstName.trim() || !lastName.trim())) {
      showAlert('Missing Info', 'Please enter both First and Last Name');
      return;
    }

    try {
      const payload: any = {
        mobile: phoneNumber,
        otp_code: fullOtp,
      };

      if (shouldAskName) {
        payload.first_name = firstName.trim();
        payload.last_name = lastName.trim();
      }

      const response = await axios.post(`${uri}/api/v1/auth/verify-otp`, payload);
      await AsyncStorage.setItem('user_token', response.data.token);
      router.replace('/(tabs)/appointments');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'OTP verification failed';
      showAlert('Invalid OTP', errorMessage);
    }
  };

  const formatPhoneNumber = (phone: string) =>
    phone.length === 10 ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : phone;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.subtitle}>
          We’ve sent a verification code to:
        </Text>
        <Text style={styles.phoneText}>{formatPhoneNumber(phoneNumber)}</Text>

        {testOtp && (
          <Text style={styles.testOtp}>
            Test OTP: {testOtp}
          </Text>
        )}
        {shouldAskName && (
          <>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder="First Name"
                style={styles.input}
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder="Last Name"
                style={styles.input}
                value={lastName}
                onChangeText={setLastName}
              />
            </View>
          </>
        )}
        <Text style={styles.title}>Enter OTP</Text>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(input) => (inputRefs.current[index] = input)}
              style={[styles.otpInput, digit ? styles.otpInputFilled : null]}
              value={digit}
              onChangeText={(text) => handleOtpChange(text.replace(/[^0-9]/g, ''), index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              autoFocus={index === 0}
              selectionColor="#2A9D8F"
            />
          ))}
        </View>



        <TouchableOpacity
          style={[styles.verifyButton, otp.join('').length !== 6 && styles.disabledButton]}
          onPress={handleVerify}
          disabled={otp.join('').length !== 6}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.verifyButtonText}>Verify</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          <Text style={styles.resendText}>Didn't receive the code?</Text>
          {canResend ? (
            <TouchableOpacity onPress={handleResendOtp}>
              <Text style={styles.resendActionText}> Resend</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.timerText}> Resend in {timer}s</Text>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default OTPVerification;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFA",
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
    paddingHorizontal: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 24,
    marginBottom: 12,
    color: "#1B7C6A",
  },
  subtitle: {
    fontSize: 15,
    color: "#5A6B7B",
    textAlign: "center",
    marginBottom: 4,
  },
  phoneText: {
    fontWeight: '600',
    color: '#1B7C6A',
    fontSize: 16,
    marginBottom: 8,
  },
  testOtp: {
    color: '#e76f51',
    backgroundColor: '#fff3cd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginBottom: 32,
  },
  otpInput: {
    width: 44,
    height: 52,
    borderWidth: 1.5,
    borderColor: "#E3E3E3",
    borderRadius: 9,
    backgroundColor: "#F8FAFA",
    fontSize: 22,
    textAlign: "center",
    color: "#1B7C6A",
    fontWeight: "700",
  },
  otpInputFilled: {
    borderColor: "#2A9D8F",
    backgroundColor: "#E6FAF4",
  },
  verifyButton: {
    backgroundColor: "#1B7C6A",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  verifyButtonText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.5,
  },
  resendContainer: {
    flexDirection: "row",
    marginTop: 30,
    justifyContent: "center",
  },
  resendText: {
    fontSize: 14,
    color: "#7A8C99",
  },
  resendActionText: {
    fontSize: 14,
    color: "#2A9D8F",
    fontWeight: "600",
  },
  timerText: {
    fontSize: 14,
    color: "#B0B8C0",
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1B2F2B',
    fontWeight: '500',
    backgroundColor: 'transparent',
    padding: 0,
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
});

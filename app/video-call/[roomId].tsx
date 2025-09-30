import React from 'react';
import { View, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';

export default function VideoCall() {
  const { roomId } = useLocalSearchParams();

  // Use your actual IP address or hosted server in development
  // Replace this with a real domain in production
  const localDevURL = Platform.select({
    ios: `http://www.dentine.codeseed.in/video-call/${roomId}`, // works on iOS simulator only
    android: `http://www.dentine.codeseed.in/video-call/${roomId}`, // Android emulator only
  });

  // Recommended: Use environment variable or config
  const productionURL = `https://your-production-domain.com/video-call/${roomId}`;

  const url = __DEV__ ? localDevURL : productionURL;

  return (
    <View style={styles.container}>
      <WebView
        source={{ uri: url }}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#009bde" />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

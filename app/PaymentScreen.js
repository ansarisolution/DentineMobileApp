import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

export default function PaymentScreen({ route }) {
  const { paymentLink } = route.params;

  return (
    <View style={{ flex: 1 }}>
      {paymentLink ? (
        <WebView
          source={{ uri: paymentLink }}
          startInLoadingState
          renderLoading={() => <ActivityIndicator size="large" color="#0000ff" />}
          onNavigationStateChange={(navState) => {
            // Optional: Detect return_url redirects here
            console.log("Navigated to:", navState.url);
          }}
        />
      ) : (
        <ActivityIndicator size="large" color="#0000ff" />
      )}
    </View>
  );
}

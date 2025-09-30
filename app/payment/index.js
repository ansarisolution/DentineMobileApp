// app/payment/index.tsx
import { useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import { View, ActivityIndicator } from 'react-native';

export default function PaymentScreen() {
  const { paymentLink } = useLocalSearchParams();

  if (!paymentLink || typeof paymentLink !== 'string') {
    return <View><ActivityIndicator /></View>;
  }

  return <WebView source={{ uri: paymentLink }} />;
}

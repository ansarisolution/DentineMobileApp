// app/checkout/index.tsx
import { View, Button, Alert } from 'react-native';
import { useRouter } from 'expo-router';

export default function CheckoutScreen() {
  const router = useRouter();

  const initiatePayment = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: 'ORDER' + Date.now(),
          orderAmount: 100,
          customerName: 'John Doe',
          customerEmail: 'john@example.com',
          customerPhone: '9876543210',
        }),
      });

      const data = await response.json();

      if (data.paymentLink) {
        router.push(`/payment?paymentLink=${encodeURIComponent(data.paymentLink)}`);
      } else {
        Alert.alert('Error', 'Failed to create payment link');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
      console.error(error);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 16 }}>
      <Button title="Pay ₹100" onPress={initiatePayment} />
    </View>
  );
}

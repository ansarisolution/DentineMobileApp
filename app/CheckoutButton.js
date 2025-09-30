import React from 'react';
import { Button, View, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function CheckoutButton() {
  const navigation = useNavigation();

  const createOrder = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: `ORDER${Date.now()}`,
          orderAmount: 200,
          customerName: 'Amit Kasabe',
          customerEmail: 'amit@example.com',
          customerPhone: '9730732199',
        }),
      });

      const data = await res.json();

      if (data.paymentLinkApp) {
        navigation.navigate('PaymentScreen', { paymentLink: data.paymentLinkApp });
      } else {
        Alert.alert('Error', 'Failed to get payment link.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Something went wrong');
    }
  };

  return (
    <View style={{ marginTop: 50 }}>
      <Button title="Pay ₹200" onPress={createOrder} />
    </View>
  );
}

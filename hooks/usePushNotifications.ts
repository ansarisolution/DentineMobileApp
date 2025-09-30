import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { useEffect, useRef, useState } from 'react';

export function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    // Request permissions and get token
    registerForPushNotificationsAsync().then((token) => {
      if (token) {
        setExpoPushToken(token);
        console.log('✅ Push token set in state:', token);
      }
    });

    // Listener: foreground notification
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log('📥 Foreground notification:', notification);
        // Optional: alert, update UI, etc.
      });

    // Listener: user taps on notification
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log('🟢 Notification tapped:', response);
        // Optional: Navigate based on notification data
      });

    // Cleanup (recommended)
    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  return { expoPushToken };
}

async function registerForPushNotificationsAsync(): Promise<string | null> {
  
  try {
    if (!Device.isDevice) {
      console.warn('⚠️ Push notifications only work on physical devices.');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      alert('❌ Failed to get push token permission.');
      return null;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    console.log('✅ Expo Push Token:', tokenData.data);
    return tokenData.data;
  } catch (error) {
    console.error('🔥 Error getting push token:', error);
    return null;
  }
}

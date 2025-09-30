import { useEffect, useState } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';

export function useCurrentLocation() {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function getLocation() {
      try {
        if (Platform.OS === 'android') {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            setError('Location permission denied');
            return;
          }
        }
        if (!navigator.geolocation) {
          setError('Geolocation is not supported');
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
          (err) => setError(err.message),
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
        );
      } catch (e: any) {
        setError(e.message);
      }
    }
    getLocation();
  }, []);

  return { location, error };
}
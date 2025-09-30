import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import axios from 'axios';

interface Dentist {
  id: number;
  name: string;
  specialty: string;
  dentist_id: string;
}

interface ApiResponse {
  data: Dentist[];
  status: string;
}

const DentistScreen: React.FC = () => {
  const [dentists, setDentists] = useState<Dentist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDentistData = async () => {
    try {
      const response = await axios.get<ApiResponse>(
        'http://192.168.1.68:8000/api/v1/doctor',
        {
          timeout: 5000,
        }
      );
      setDentists(response.data.data);
    } catch (error) {
      console.error('Error fetching dentist data:', error);
      setError('Failed to fetch dentist data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDentistData();
  }, []);

  const renderDentistItem = ({ item }: { item: Dentist }) => (
    <View style={styles.card}>
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.specialty}>{item.specialty}</Text>
      {item.dentist_id && (
        <Text style={styles.id}>Dentist ID: {item.dentist_id}</Text>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Available Dentists</Text>
      <FlatList
        data={dentists}
        renderItem={renderDentistItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>No dentists found.</Text>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
    paddingHorizontal: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    marginVertical: 16,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    color: '#34495e',
  },
  specialty: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 4,
  },
  id: {
    fontSize: 12,
    color: '#95a5a6',
    marginTop: 6,
  },
  error: {
    color: 'red',
    fontSize: 16,
  },
  empty: {
    textAlign: 'center',
    fontSize: 16,
    color: '#95a5a6',
    marginTop: 30,
  },
});

export default DentistScreen;

import React, { useState, useEffect, useCallback } from 'react';
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
} from 'react-native';
import {
  Bell,
  ArrowRight,
  Calendar,
  Clock,
  House,
  Video,
  Phone,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import uri from '@/utils/uri'; // Your backend base URI

const SCREEN_WIDTH = Dimensions.get('window').width;

interface UserType {
  id: number;
  first_name?: string;
  mobile?: string;
  [key: string]: any;
}

export default function HomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const storedToken = await AsyncStorage.getItem('user_token');
        if (storedToken) {
          setToken(storedToken);
        } else {
          console.warn('No token found in AsyncStorage');
        }
      } catch (error) {
        console.error('Error retrieving token:', error);
      }
    })();
  }, []);

  useEffect(() => {
    if (!token) return;

    const fetchUserDetails = async () => {
      try {
        const response = await axios.get(`${uri}/api/v1/users`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });

        const userData: UserType = response.data?.data || response.data;
        if (userData?.first_name) {
          setUser(userData);
        }
      } catch (error: any) {
        console.error('Error fetching user details:', error?.response?.data || error.message);
      }
    };

    fetchUserDetails();
  }, [token]);

  const fetchAppointments = useCallback(async () => {
    if (!token) return;

    try {
      const response = await axios.get(`${uri}/api/v1/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const allAppointments = response.data?.appointments || [];

      const upcoming = allAppointments.filter(
        (a) => a.status?.toLowerCase().trim() === 'pending'
      );

      setAppointments(upcoming);
      setCarouselIndex(0);
    } catch (error: any) {
      console.error('Error fetching appointments:', error?.response?.data || error.message);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchAppointments();
    }
  }, [token, fetchAppointments]);

  const services = [
    {
      name: 'Home Visit',
      icon: <House size={28} color="#fff" />,
      bgColor: '#009bde',
    },
    {
      name: 'Video Call',
      icon: <Video size={28} color="#fff" />,
      bgColor: '#3B82F6',
    },
    {
      name: 'Phone Call',
      icon: <Phone size={28} color="#fff" />,
      bgColor: '#F59E0B',
    },
  ];

  // Carousel navigation for appointments UX
  const handlePrev = () => {
    setCarouselIndex((i) => Math.max(i - 1, 0));
  };
  const handleNext = () => {
    setCarouselIndex((i) => Math.min(i + 1, appointments.length - 1));
  };

  // --- Appointment Card UI Helper ---
  const renderAppointmentCard = (appt: any, index: number) => {
    const date = new Date(appt.appointment_date);
    const formattedDate = date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    // Subtle color for appointment type
    const typeColor =
      appt.type?.toLowerCase().includes('video')
        ? '#3B82F6'
        : appt.type?.toLowerCase().includes('phone')
          ? '#F59E0B'
          : '#10B981';

    return (
      <View key={index} style={{
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 16,
        marginVertical: 8,
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        alignItems: 'center',
      }}>
        <View style={{
          width: 4,
          backgroundColor: '#34D399',
          borderRadius: 2,
          marginRight: 12,
        }} />
        <View style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          flex: 1,
        }}>

          {/* Content */}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{
              fontSize: 16,
              fontWeight: '600',
              color: '#111827',
              marginBottom: 6,
            }}>
              Your Upcoming Appointment
            </Text>

            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 8,
            }}>
              <Clock size={16} color="#6B7280" style={{ marginRight: 6 }} />
              <Text style={{
                fontSize: 14,
                color: '#4B5563',
              }}>
                {formattedDate}, {appt.time_slot || appt.appointment_time}
              </Text>
            </View>

            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                alignSelf: 'flex-start',
                borderRadius: 20,
                paddingVertical: 4,
                paddingHorizontal: 10,
                backgroundColor: '#F0FDF9',
                marginTop: 4,
              }}>
                <Text style={{
                  color: typeColor,
                  fontWeight: '600',
                }}>
                  {appt.status?.charAt(0).toUpperCase() + appt.status?.slice(1)}
                </Text>
              </View>
              {/* Reschedule Button */}
              <TouchableOpacity style={{
                backgroundColor: '#EEF2FF',
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 8,
                marginLeft: 12,
              }}>
                <Text style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: '#4F46E5',
                }}>
                  Reschedule
                </Text>
              </TouchableOpacity>
            </View>
          </View>



        </View>
      </View>

    );
  };

  return (
    <SafeAreaView style={styles2.safeArea}>
      <StatusBar style="light" backgroundColor="#009bde" translucent={false} />
      <View style={styles2.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>
          {/* Header */}
          <View style={styles2.header}>
            <View>
              <Text style={styles2.greeting}>Hello {user?.first_name || 'User'} 👋</Text>
              <Text style={styles2.subtitle}>How are your teeth today?</Text>
            </View>
            <TouchableOpacity style={styles2.notificationButton}>
              <Bell size={24} color="#111827" />
              <View style={styles2.notificationBadge} />
            </TouchableOpacity>
          </View>

          {/* Upcoming Appointment Section */}
          <View style={styles2.sectionHeaderWrap}>
            <Text style={styles2.sectionTitle}>Upcoming Appointment</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity onPress={fetchAppointments} style={styles2.iconBtn}>
                <RefreshCw size={19} color="#009bde" />
              </TouchableOpacity>
              <TouchableOpacity>
                <Text style={styles2.viewAllText}>View all</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles2.carouselArea}>
            {appointments.length > 0 ? (
              <View style={styles2.carouselCardWrap}>
                {/* Carousel Arrow Buttons */}
                <TouchableOpacity
                  style={[
                    styles2.carouselNavBtn,
                    { opacity: carouselIndex === 0 ? 0.3 : 1 },
                  ]}
                  disabled={carouselIndex === 0}
                  onPress={handlePrev}
                >
                  <ChevronLeft size={22} color="#009bde" />
                </TouchableOpacity>
                <View style={styles2.carouselCardInner}>
                  {renderAppointmentCard(appointments[carouselIndex], carouselIndex)}
                </View>
                <TouchableOpacity
                  style={[
                    styles2.carouselNavBtn,
                    { opacity: carouselIndex === appointments.length - 1 ? 0.3 : 1 },
                  ]}
                  disabled={carouselIndex === appointments.length - 1}
                  onPress={handleNext}
                >
                  <ChevronRight size={22} color="#009bde" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles2.noAppointmentsWrap}>
                <Text style={styles2.noAppointmentsText}>No upcoming appointments.</Text>
              </View>
            )}
            {/* Dots indicator */}
            {appointments.length > 1 && (
              <View style={styles2.carouselDotsWrap}>
                {appointments.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles2.carouselDot,
                      carouselIndex === idx && styles2.carouselDotActive,
                    ]}
                  />
                ))}
              </View>
            )}
          </View>

          {/* Services */}
          <View style={styles2.sectionHeaderWrap}>
            <Text style={styles2.sectionTitle}>Our Services</Text>
            <TouchableOpacity>
              <Text style={styles2.viewAllText}>View all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles2.servicesContainer}
          >
            {services.map((service, index) => (
              <TouchableOpacity key={index} style={styles2.serviceCard}>
                <View
                  style={[
                    styles2.serviceIconContainer,
                    { backgroundColor: service.bgColor },
                  ]}
                >
                  {service.icon}
                </View>
                <Text style={styles2.serviceName}>{service.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Tips */}
          <View style={styles2.sectionHeaderWrap}>
            <Text style={styles2.sectionTitle}>Dental Health Tips</Text>
            <TouchableOpacity>
              <ArrowRight size={20} color="#009bde" />
            </TouchableOpacity>
          </View>
          <View style={styles2.tipCard}>
            <Text style={styles2.tipTitle}>How to brush properly?</Text>
            <Text style={styles2.tipDescription}>
              Proper brushing takes at least two minutes. Most adults do not brush for nearly that long.
            </Text>
            <TouchableOpacity style={styles2.readMoreButton}>
              <Text style={styles2.readMoreText}>Read More</Text>
            </TouchableOpacity>
          </View>

          <View style={styles2.bottomSpacer} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles2 = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
  },
  greeting: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 24,
    color: '#111827',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    color: '#6B7280',
    marginTop: 4,
  },
  notificationButton: {
    position: 'relative',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#F3F4F6',
  },
  sectionHeaderWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
    marginTop: 18,
  },
  sectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#111827',
  },
  viewAllText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#009bde',
    marginLeft: 12,
  },
  iconBtn: {
    marginRight: 4,
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#F0FDF9',
    marginLeft: 0,
  },
  carouselArea: {
    width: SCREEN_WIDTH,
    alignSelf: 'center',
    marginBottom: 16,
    minHeight: 160,
  },
  carouselCardWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    width: SCREEN_WIDTH,
    paddingHorizontal: 0,
  },
  carouselCardInner: {
    flex: 1,
    minWidth: 0,
    maxWidth: SCREEN_WIDTH - 72, // 36px for each nav button
    alignItems: 'stretch',
  },
  carouselNavBtn: {
    width: 36,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 0,
  },
  carouselDotsWrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  carouselDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 1,
  },
  carouselDotActive: {
    backgroundColor: '#009bde',
    width: 15,
    borderRadius: 4,
    marginHorizontal: 1,
  },
  noAppointmentsWrap: {
    minHeight: 110,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    marginHorizontal: 16,
    padding: 24,
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  noAppointmentsText: {
    color: '#6B7280',
    fontFamily: 'Inter-Medium',
    fontSize: 15,
  },
  appointmentCardMain: {
    backgroundColor: '#fff',
    borderRadius: 18,
    flex: 1,
    minHeight: 110,
    flexDirection: 'row',
    alignItems: 'stretch',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
    overflow: 'hidden',
    marginLeft: 0,
    marginRight: 0,
    marginVertical: 0,
  },
  leftAccent: {
    width: 7,
    backgroundColor: '#009bde',
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
    marginRight: 0,
  },
  appointmentCardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 12,
  },
  appointmentLeftIcon: {
    width: 54,
    height: 54,
    borderRadius: 13,
    backgroundColor: '#F0FDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  appointmentType: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 17,
    color: '#111827',
    marginBottom: 3,
    maxWidth: 165,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  appointmentTime: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 5,
  },
  statusPill: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 50,
    marginTop: 2,
    marginBottom: 0,
    overflow: 'hidden',
  },
  rescheduleButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F0FDF9',
    borderRadius: 9,
    marginLeft: 10,
    alignSelf: 'flex-end',
  },
  rescheduleText: {
    fontFamily: 'Inter-Medium',
    fontSize: 13,
    color: '#10B981',
    letterSpacing: 0.2,
  },
  servicesContainer: {
    paddingLeft: 20,
    paddingRight: 12,
    marginBottom: 22,
    gap: 0,
  },
  serviceCard: {
    alignItems: 'center',
    marginRight: 18,
    width: 84,
    backgroundColor: '#fff',
    borderRadius: 15,
    paddingVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  serviceIconContainer: {
    width: 54,
    height: 54,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 9,
  },
  serviceName: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#374151',
    textAlign: 'center',
  },
  tipCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  tipTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#111827',
    marginBottom: 7,
  },
  tipDescription: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 11,
  },
  readMoreButton: {
    alignSelf: 'flex-start',
  },
  readMoreText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#009bde',
  },
  bottomSpacer: {
    height: 30,
  },
});
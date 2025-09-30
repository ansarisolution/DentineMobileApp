import React, { useState, useEffect } from 'react';
import {
  Text, View, TouchableOpacity, ScrollView, TextInput, Platform
} from 'react-native';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckSquare,
  Square,
  User
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import DropDownPicker from 'react-native-dropdown-picker';
import uri from '../../utils/uri';
import * as Location from 'expo-location';
import { StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useNavigation } from 'expo-router';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'
];
const getDaysInMonth = (year: number, month: number) =>
  new Date(year, month + 1, 0).getDate();

function calculateAge(dateString: string) {
  if (!dateString) return '';
  const today = new Date();
  const dob = new Date(dateString);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  if (isNaN(age) || age < 0) return '';
  return age.toString();
}

export default function AppointmentScreen() {
  const navigation = useNavigation();

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [address, setAddress] = useState('');

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth());
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear());

  // User data
  const [fullname, setFullname] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [modeOfAppointment, setModeOfAppointment] = useState('');
  const [patientNotes, setPatientNotes] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentStatus] = useState('pending');
  const [consentToReminders, setConsentToReminders] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [infoSharedAccepted, setInfoSharedAccepted] = useState(false);
  const [sex, setSex] = useState<'male' | 'female' | 'other' | ''>('');
  const [sexOpen, setSexOpen] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [occupation, setOccupation] = useState('');
  const [bookingFor, setBookingFor] = useState<'self' | 'others'>('self');
  const [relation, setRelation] = useState('');
  const [flatNo, setFlatNo] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [currentUser, setCurrentUser] = useState<{ 
    first_name: string; 
    last_name: string;
    phoneNumber?: string;
    contact_number?: string;
    email?: string;
    address?: string;
    date_of_birth?: string;
    sex?: string;
  } | null>(null);

  const [allConsentsAccepted, setAllConsentsAccepted] = useState(false);

  const [modeOpen, setModeOpen] = useState(false);
  const [modeItems, setModeItems] = useState([
    { label: 'Home Visit', value: 'home-visit' },
    { label: 'Audio Call', value: 'audio-call' },
    { label: 'Video Call', value: 'video-call' }
  ]);

  const [painAreas, setPainAreas] = useState<string[]>([]);
  const availablePainAreas = ['Upper Left', 'Upper Right', 'Lower Left', 'Lower Right'];

  function togglePainArea(area: string) {
    setPainAreas(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    );
  }

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = await AsyncStorage.getItem('user_token');
        if (!token) return;
        const response = await axios.get(`${uri}/api/v1/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCurrentUser(response.data.data);

        // Set fullname for self booking (for display only, do not let user edit)
        if (bookingFor === 'self') {
          const fn = response.data.data.first_name || '';
          const ln = response.data.data.last_name || '';
          setFullname((fn + ' ' + ln).trim());
        }
      } catch (error) {
        console.error('Failed to fetch user', error);
      }
    };

    fetchUser();
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);
      fetchOpenCageAddress(loc.coords.latitude, loc.coords.longitude);
    })();
    fetchUserPhone();
    // eslint-disable-next-line
  }, []);

  // Prefill user data when booking for self
  useEffect(() => {
    if (bookingFor === 'self' && currentUser) {
      const fn = currentUser.first_name || '';
      const ln = currentUser.last_name || '';
      setFullname((fn + ' ' + ln).trim());
      
      // Prefill other user data if available
      setContactNumber(currentUser.phoneNumber || currentUser.contact_number || '');
      setEmailAddress(currentUser.email || '');
      setAddress(currentUser.address || '');
      setDateOfBirth(currentUser.date_of_birth || '');
      setSex(currentUser.sex || '');
    } else if (bookingFor === 'others') {
      // Clear fields when booking for others
      setFullname('');
      setContactNumber('');
      setEmailAddress('');
      setDateOfBirth('');
      setSex('');
    }
  }, [bookingFor, currentUser]);

  async function fetchOpenCageAddress(lat: number, lng: number) {
    const key = 'bbb85f6d2d6a4ec8b9ea9781e26362f9';
    const url = `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${key}`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data.results.length > 0) {
        setAddress(data.results[0].formatted);
      } else {
        throw new Error('No address found');
      }
    } catch (err) {
      setErrorMsg('Could not resolve precise address.');
      setAddress('');
    }
  }

  async function fetchUserPhone() {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const parsed = JSON.parse(userData);
        if (parsed.phoneNumber || parsed.contact_number) {
          setContactNumber(parsed.phoneNumber || parsed.contact_number);
        }
      }
    } catch (e) { }
  }

  const today = new Date(); today.setHours(0, 0, 0, 0);

  const generateDatesForMonth = () => {
    const days = getDaysInMonth(currentYear, currentMonth);
    const arr: Date[] = [];
    const isThisMonth = currentYear === today.getFullYear() && currentMonth === today.getMonth();

    for (let i = 1; i <= days; i++) {
      const d = new Date(currentYear, currentMonth, i);
      d.setHours(0, 0, 0, 0);
      if (isThisMonth && d.getTime() < today.getTime() && d.getDate() !== today.getDate()) continue;
      arr.push(d);
    }
    return arr;
  };

  const dates = generateDatesForMonth();

  function changeMonth(inc: number) {
    let nm = currentMonth + inc, ny = currentYear;
    if (nm > 11) { nm = 0; ny += 1; }
    else if (nm < 0) { nm = 11; ny -= 1; }

    if (ny < today.getFullYear() || (ny === today.getFullYear() && nm < today.getMonth())) return;
    setCurrentMonth(nm);
    setCurrentYear(ny);
    setSelectedDate(new Date(ny, nm, 1));
    setSelectedTimeSlot(null);
  }

  const isSelectedDate = (d: Date) =>
    d.getFullYear() === selectedDate.getFullYear() &&
    d.getMonth() === selectedDate.getMonth() &&
    d.getDate() === selectedDate.getDate();

  function generateTimeSlots() {
    const slots: string[] = [];
    const start = 9, end = 21;
    const now = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();

    for (let h = start; h < end; h++) {
      for (const m of [0, 30]) {
        const st = new Date(selectedDate);
        st.setHours(h, m, 0, 0);
        if (isToday && st.getTime() < now.getTime()) continue;
        const period = h >= 12 ? 'PM' : 'AM';
        const dh = h % 12 || 12;
        slots.push(`${String(dh).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`);
      }
    }
    const last = new Date(selectedDate);
    last.setHours(21, 0, 0, 0);
    const isLastExpired = isToday && last.getTime() < now.getTime();
    if (!isLastExpired) slots.push('09:00 PM');

    return slots;
  }

  const timeSlots = generateTimeSlots();

  function buildTimeSlot(t12: string) {
    const [time, period] = t12.split(' ');
    let [h, m] = time.split(':').map(Number);
    if (period === 'PM' && h !== 12) h += 12;
    else if (period === 'AM' && h === 12) h = 0;

    const start = new Date();
    start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + 30 * 60000);
    const eh = end.getHours(), em = end.getMinutes();
    const ep = eh >= 12 ? 'PM' : 'AM';
    const edh = eh % 12 || 12;

    return `${t12} - ${String(edh).padStart(2, '0')}:${String(em).padStart(2, '0')} ${ep}`;
  }

  function convertTo24HourFormat(t12: string) {
    const [time, period] = t12.split(' ');
    let [h, m] = time.split(':').map(Number);
    if (period === 'PM' && h !== 12) h += 12;
    else if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
  }

  const onChangeDOB = (event: any, selectedDateValue?: Date) => {
    setShowDatePicker(false);
    if (selectedDateValue) {
      const d = selectedDateValue;
      setDateOfBirth(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
    }
  };

  async function bookAppointment() {
    let parts: string[] = [];
    if (bookingFor === 'others') {
      parts = (fullname || '').trim().split(/\s+/);
    } else if (currentUser) {
      parts = [currentUser.first_name, currentUser.last_name].filter(Boolean);
    }
    const firstname = parts[0] || '';
    const lastname = parts.slice(1).join(' ') || '';

    const finalContactNumber = bookingFor === 'others' ? contactNumber : currentUser?.phoneNumber || currentUser?.contact_number || '';

    const missingFields: string[] = [];

    if (!selectedDate) missingFields.push('Appointment Date');
    if (!selectedTimeSlot) missingFields.push('Time Slot');
    if (!firstname) missingFields.push('First Name');
    if (!address.trim()) missingFields.push('Address');
    if (!emailAddress.trim()) missingFields.push('Email Address');
    if (!dateOfBirth.trim()) missingFields.push('Date of Birth');
    if (!sex) missingFields.push('Sex');
    if (!modeOfAppointment) missingFields.push('Mode of Appointment');
    if (!termsAccepted) missingFields.push('Terms and Conditions Consent');
    if (!infoSharedAccepted) missingFields.push('Information Sharing Consent');
    if (bookingFor === 'others' && !relation) missingFields.push('Relation to Patient');

    if (missingFields.length > 0) {
      alert(`Please complete the following required fields:\n\n- ${missingFields.join('\n- ')}`);
      return;
    }

    try {
      const token = await AsyncStorage.getItem('user_token');
      if (!token) {
        alert('Please login first.');
        return;
      }

      // Optional: Add a user for "other" person
      if (bookingFor === 'others') {
        await axios.post(`${uri}/api/v1/users/add-user`, {
          first_name: firstname,
          last_name: lastname,
          address: address.trim(),
          date_of_birth: dateOfBirth,
          contact_number: contactNumber,
          email: emailAddress,
          sex: sex,
          relation: relation,
        }, { headers: { Authorization: `Bearer ${token}` } });
      }

      const appointmentPayload: any = {
        appointment_date: selectedDate.toLocaleDateString('en-CA'),
        appointment_time: convertTo24HourFormat(`${selectedTimeSlot}`),
        time_slot: buildTimeSlot(`${selectedTimeSlot}`),
        status: 'pending',
        mode: modeOfAppointment,
        payment_method: paymentMethod,
        notes: patientNotes,
        pain_area: painAreas,
        occupation: occupation,
        booked_for: bookingFor,
        relation: bookingFor === 'others' ? relation : undefined,
        address_details: {
          flat_no: flatNo,
          building_name: buildingName,
          full_address: address
        },
        meta: {
          symptoms,
          preferred_language: preferredLanguage,
          location: location ? {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          } : undefined,
        },
      };

      const res = await axios.post(`${uri}/api/v1/appointments`, appointmentPayload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert(res.data.message || 'Appointment booked successfully.');
      router.replace('/');

      // Reset state
      setFullname('');
      setAddress('');
      setEmailAddress('');
      setContactNumber('');
      setDateOfBirth('');
      setModeOfAppointment('');
      setPatientNotes('');
      setSymptoms('');
      setPreferredLanguage('');
      setPaymentMethod('');
      setConsentToReminders(false);
      setTermsAccepted(false);
      setInfoSharedAccepted(false);
      setSelectedTimeSlot(null);
      setBookingFor('self');
      setRelation('');
      setOccupation('');
      setFlatNo('');
      setBuildingName('');
      setSex('');
    } catch (e: any) {
      console.error(`validation error ${JSON.stringify(e.response?.data, null, 2)}`);
      alert(e.response?.data?.message || 'Error booking appointment.');
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Calendar UI */}
        <View style={styles.calendarContainer}>
          <View style={styles.calendarHeader}>
            <TouchableOpacity
              onPress={() => changeMonth(-1)}
              disabled={new Date(currentYear, currentMonth, 1).getTime()
                <= new Date(today.getFullYear(), today.getMonth(), 1).getTime()}>
              <Text style={[
                styles.arrowButton,
                new Date(currentYear, currentMonth, 1).getTime()
                  <= new Date(today.getFullYear(), today.getMonth(), 1).getTime()
                  ? styles.disabledArrow : undefined
              ]}>←</Text>
            </TouchableOpacity>
            <Text style={styles.monthYearText}>
              {MONTHS[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity onPress={() => changeMonth(1)}>
              <Text style={styles.arrowButton}>→</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.datesContainer}>
            {dates.map((d, i) => {
              const isToday = d.toDateString() === today.toDateString();
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.dateItem,
                    isSelectedDate(d) && styles.selectedDateItem,
                    isToday && styles.todayDateItem
                  ]}
                  onPress={() => { setSelectedDate(d); setSelectedTimeSlot(null); }}
                >
                  <Text style={[
                    styles.dayText,
                    isSelectedDate(d) && styles.selectedDateText,
                    isToday && !isSelectedDate(d) && styles.todayDateTextHighlight
                  ]}>{DAYS[d.getDay()]}</Text>
                  <Text style={[
                    styles.dateText,
                    isSelectedDate(d) && styles.selectedDateText,
                    isToday && !isSelectedDate(d) && styles.todayDateTextHighlight
                  ]}>{d.getDate()}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Time-slot UI */}
        <View style={styles.timeSlotsContainer}>
          <Text style={styles.sectionTitle}>Available Time Slots</Text>
          {timeSlots.length > 0 ? (
            <View style={styles.timeSlotGrid}>
              {timeSlots.map((t, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.timeSlot,
                    selectedTimeSlot === t && styles.selectedTimeSlot
                  ]}
                  onPress={() => setSelectedTimeSlot(t)}
                >
                  <Text style={[
                    styles.timeSlotText,
                    selectedTimeSlot === t && styles.selectedTimeSlotText
                  ]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <Text style={styles.noSlotsText}>No available slots for this date.</Text>
          )}

          {/* Display current lat/lng */}
          {errorMsg && <Text style={{ color: 'red' }}>{errorMsg}</Text>}

          {/* Patient Form */}
          <Text style={styles.sectionTitle}>Patient Details</Text>
          
          {/* Booking For Toggle */}
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Booking For:</Text>
            <View style={styles.bookingForToggle}>
              <TouchableOpacity
                style={[
                  styles.toggleOption, 
                  bookingFor === 'self' && styles.activeToggleOption
                ]}
                onPress={() => setBookingFor('self')}>
                <Text style={bookingFor === 'self' ? styles.activeToggleText : styles.toggleText}>
                  SELF
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.toggleOption, 
                  bookingFor === 'others' && styles.activeToggleOption
                ]}
                onPress={() => setBookingFor('others')}>
                <Text style={bookingFor === 'others' ? styles.activeToggleText : styles.toggleText}>
                  OTHERS
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Relation field for others */}
          {bookingFor === 'others' && (
            <TextInput
              placeholder="Relation to Patient*"
              value={relation}
              onChangeText={setRelation}
              style={styles.input}
            />
          )}

          {/* Full Name */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Full Name*</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter full name"
              value={fullname}
              onChangeText={setFullname}
              editable={bookingFor === 'others'} // Only editable when booking for others
            />
          </View>

          {/* Contact Number */}
          <TextInput
            placeholder="Mobile Number*"
            keyboardType="phone-pad"
            maxLength={10}
            value={contactNumber}
            onChangeText={setContactNumber}
            style={styles.input}
          />

          {/* Address Details */}
          <View style={{ flexDirection: 'row', marginBottom: 12 }}>
            <TextInput
              placeholder="Flat No"
              value={flatNo}
              onChangeText={setFlatNo}
              style={[styles.input, { flex: 1, marginRight: 8 }]}
            />
            <TextInput
              placeholder="Building Name"
              value={buildingName}
              onChangeText={setBuildingName}
              style={[styles.input, { flex: 2 }]}
            />
          </View>

          {/* Address */}
          <TextInput
            placeholder="Full Address*"
            value={address}
            onChangeText={setAddress}
            style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
            multiline
          />

          {/* Email */}
          <TextInput
            placeholder="Email Address*"
            value={emailAddress}
            onChangeText={setEmailAddress}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            placeholderTextColor="#A0A0A0"
          />

          {/* Occupation */}
          <TextInput
            placeholder="Occupation"
            value={occupation}
            onChangeText={setOccupation}
            style={styles.input}
          />

          {/* Sex */}
          <View style={{ marginBottom: 10, zIndex: 850 }}>
            <Text style={{ fontSize: 16, fontWeight: '500', marginBottom: 5 }}>Gender*</Text>
            <DropDownPicker
              open={sexOpen}
              value={sex}
              items={[
                { label: 'Male', value: 'male' },
                { label: 'Female', value: 'female' },
                { label: 'Other', value: 'other' }
              ]}
              setOpen={setSexOpen}
              setValue={setSex}
              setItems={() => { }}
              placeholder="Select Gender"
              zIndex={850}
              style={{ backgroundColor: '#F3F4F6' }}
              containerStyle={{ zIndex: 850 }}
            />
          </View>

          {/* Pain Areas */}
          <Text style={styles.sectionTitle}>AREA OF CONCERN</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
            {availablePainAreas.map((area) => {
              const selected = painAreas.includes(area);
              return (
                <TouchableOpacity
                  key={area}
                  onPress={() => togglePainArea(area)}
                  style={[
                    {
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      margin: 4,
                      borderWidth: 1,
                      borderColor: selected ? '#009bde' : '#D1D5DB',
                      backgroundColor: selected ? '#D1FAE5' : '#FFFFFF'
                    }
                  ]}
                >
                  <Text style={{ color: selected ? '#065F46' : '#374151', fontWeight: '500' }}>{area}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Date of Birth with calendar and age */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <TextInput
              placeholder="Date of Birth (YYYY-MM-DD)*"
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              style={[styles.input, { flex: 1, marginRight: 8 }]}
              placeholderTextColor="#A0A0A0"
              editable={false}
            />
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={styles.calendarIconButton}
            >
              <CalendarIcon color="#009bde" size={24} />
            </TouchableOpacity>
            {dateOfBirth ? (
              <Text style={styles.ageText}>
                Age: {calculateAge(dateOfBirth)}
              </Text>
            ) : null}
          </View>
          {showDatePicker && (
            <DateTimePicker
              value={dateOfBirth ? new Date(dateOfBirth) : new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onChangeDOB}
              maximumDate={new Date()}
            />
          )}

          {/* Mode of appointment */}
          <DropDownPicker
            open={modeOpen}
            value={modeOfAppointment}
            items={modeItems}
            setOpen={setModeOpen}
            setValue={setModeOfAppointment}
            setItems={setModeItems}
            placeholder="Select Mode of Appointment*"
            containerStyle={{ marginBottom: 10, zIndex: 900 }}
            style={{ backgroundColor: '#F3F4F6' }}
            zIndex={900}
          />

          <TextInput
            placeholder="Chief Complaints (Symptoms)"
            value={symptoms}
            onChangeText={setSymptoms}
            style={styles.input}
            placeholderTextColor="#A0A0A0"
          />
          <TextInput
            placeholder="Preferred Language "
            value={preferredLanguage}
            onChangeText={setPreferredLanguage}
            style={styles.input}
            placeholderTextColor="#A0A0A0"
          />

          {/* Consent */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => {
              const newValue = !allConsentsAccepted;
              setAllConsentsAccepted(newValue);
              setConsentToReminders(newValue);
              setTermsAccepted(newValue);
              setInfoSharedAccepted(newValue);
            }}
          >
            {allConsentsAccepted ? (
              <CheckSquare color="#009bde" size={24} />
            ) : (
              <Square color="#6B7280" size={24} />
            )}
            <Text style={styles.checkboxLabel}>
              I consent to:
              {"\n"}• Receiving appointment reminders
              {"\n"}• Accepting the terms and conditions
              {"\n"}• Sharing this information to Dentine without any pressure.*
            </Text>
          </TouchableOpacity>

          {/* Submit button */}
          <TouchableOpacity style={styles.bookAppointmentButton} onPress={bookAppointment}>
            <Text style={styles.bookAppointmentText}>Book Appointment</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  monthYearText: {
    fontWeight: '600',
    fontSize: 18,
    color: '#1F2937',
  },
  arrowButton: {
    fontWeight: '600',
    fontSize: 22,
    color: '#009bde',
    padding: 8,
  },
  disabledArrow: {
    color: '#9CA3AF',
    opacity: 0.6,
  },
  datesContainer: {
    paddingHorizontal: 12,
  },
  dateItem: {
    width: 60,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 6,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedDateItem: {
    backgroundColor: '#009bde',
    borderColor: '#009bde',
  },
  todayDateItem: {
    backgroundColor: '#E0F2FE',
    borderColor: '#0EA5E9',
  },
  dayText: {
    fontWeight: '500',
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 4,
  },
  dateText: {
    fontWeight: '600',
    fontSize: 18,
    color: '#1F2937',
  },
  selectedDateText: {
    color: '#FFFFFF',
  },
  todayDateTextHighlight: {
    color: '#0EA5E9',
    fontWeight: '700',
  },
  timeSlotsContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontWeight: '600',
    fontSize: 18,
    color: '#1F2937',
    marginBottom: 16,
    marginTop: 10,
  },
  timeSlotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  timeSlot: {
    width: '31%',
    paddingVertical: 12,
    marginBottom: 12,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedTimeSlot: {
    backgroundColor: '#D1FAE5',
    borderColor: '#009bde',
  },
  timeSlotText: {
    fontWeight: '500',
    fontSize: 14,
    color: '#374151',
  },
  selectedTimeSlotText: {
    color: '#065F46',
    fontWeight: '600',
  },
  noSlotsText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 20,
  },
  input: {
    height: 52,
    borderColor: '#D1D5DB',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
    fontSize: 16,
    marginBottom: 12,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    marginTop: 5,
  },
  checkboxLabel: {
    marginLeft: 10,
    fontSize: 12,
    color: '#374151',
  },
  bookAppointmentButton: {
    backgroundColor: '#009bde',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  bookAppointmentText: {
    fontWeight: '600',
    fontSize: 16,
    color: '#FFFFFF',
  },
  bottomSpacer: {
    height: 30,
  },
  calendarIconButton: {
    padding: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 5,
    marginRight: 8,
  },
  ageText: {
    fontSize: 16,
    color: '#009bde',
    fontWeight: 'bold',
    marginLeft: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    justifyContent: 'space-between',
  },
  toggleLabel: {
    fontSize: 16,
    color: '#333',
  },
  inputWrapper: {
    marginVertical: 6,
  },
  inputLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  bookingForToggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    overflow: 'hidden',
  },
  toggleOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
  },
  activeToggleOption: {
    backgroundColor: '#009bde',
  },
  toggleText: {
    color: '#6B7280',
    fontWeight: '500',
  },
  activeToggleText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
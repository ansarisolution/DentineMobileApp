import React, { useContext, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import {
  User,
  Clock,
  FileText,
  Bell,
  Shield,
  CircleHelp as HelpCircle,
  LogOut,
  ChevronRight,
  CreditCard as Edit,
  X,
} from 'lucide-react-native';
import { AuthContext } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';
import uri from '@/utils/uri';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Adjusted type to match your API response
interface UserInfo {
  id: number;
  first_name: string | null;
  last_name: string | null;
  address: string | null;
  date_of_birth: string | null;
  user_id: string;
  name: string | null;
  mobile: string | null;
  contact_number: string | null;
  email: string | null;
  sex: string | null;
  relation: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  status: string;
  message?: string;
  data: UserInfo;
}

export default function ProfileScreen(): JSX.Element {
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState<boolean>(false);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [editModalVisible, setEditModalVisible] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  // Edit form states - matching your API fields
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [dateOfBirth, setDateOfBirth] = useState<string>('');
  const [contactNumber, setContactNumber] = useState<string>('');
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [sex, setSex] = useState<string>('');
  const [relation, setRelation] = useState<string>('');

  const { logout } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = await AsyncStorage.getItem('user_token');
        if (!token) {
          setLoading(false);
          console.warn('No user token found');
          return;
        }

        const response = await axios.get(`${uri}/api/v1/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const json: ApiResponse = response.data;

        if (json.status === 'success' && json.data) {
          console.log(json);
          setUserInfo(json.data);
        } else {
          console.warn('Failed to fetch user data:', json.message);
        }
      } catch (error) {
        console.error('Failed to fetch user info:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  // Initialize edit form when user info changes or modal opens
  useEffect(() => {
    if (userInfo && editModalVisible) {
      setFirstName(userInfo.first_name || '');
      setLastName(userInfo.last_name || '');
      setAddress(userInfo.address || '');
      setDateOfBirth(userInfo.date_of_birth || '');
      setContactNumber(userInfo.contact_number || userInfo.mobile || '');
      setEmailAddress(userInfo.email || '');
      setSex(userInfo.sex || '');
      setRelation(userInfo.relation || '');
    }
  }, [userInfo, editModalVisible]);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/auth/login');
        },
      },
    ]);
  };

  const handleEditProfile = () => {
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const token = await AsyncStorage.getItem('user_token');
      if (!token) {
        Alert.alert('Error', 'Authentication token not found');
        return;
      }

      // Using your exact API structure
      await axios.post(`${uri}/api/v1/users/add-user`, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        address: address.trim(),
        date_of_birth: dateOfBirth.trim(),
        contact_number: contactNumber.trim(),
        email: emailAddress.trim(),
        sex: sex.trim(),
        relation: relation.trim(),
      }, { headers: { Authorization: `Bearer ${token}` } });

      // Refresh user data after successful update
      const response = await axios.get(`${uri}/api/v1/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const json: ApiResponse = response.data;
      if (json.status === 'success' && json.data) {
        setUserInfo(json.data);
      }

      setEditModalVisible(false);
      Alert.alert('Success', 'Profile updated successfully!');

    } catch (error) {
      console.error('Failed to update profile:', error);
      Alert.alert('Error', 'There was a problem updating your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditModalVisible(false);
    // Reset form to original values
    if (userInfo) {
      setFirstName(userInfo.first_name || '');
      setLastName(userInfo.last_name || '');
      setAddress(userInfo.address || '');
      setDateOfBirth(userInfo.date_of_birth || '');
      setContactNumber(userInfo.contact_number || userInfo.mobile || '');
      setEmailAddress(userInfo.email || '');
      setSex(userInfo.sex || '');
      setRelation(userInfo.relation || '');
    }
  };

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // Helper: fallback to "N/A" for null/empty values
  const safe = (val: string | null | undefined) =>
    val && val !== 'null' && val !== 'undefined' ? val : 'N/A';

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#009bde" />
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Profile header */}
          <View style={styles.profileHeader}>
            <View style={styles.profileImageContainer}>
              <Image
                source={{
                  uri:
                    'https://cdn.pixabay.com/photo/2017/11/10/05/46/user-2935524_1280.png',
                }}
                style={styles.profileImage}
              />
              <TouchableOpacity style={styles.editButton}>
                <Edit size={16} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.profileName}>
              {userInfo?.first_name && userInfo?.last_name
                ? `${userInfo.first_name} ${userInfo.last_name}`
                : userInfo?.name
                  ? userInfo.name
                  : 'N/A'}
            </Text>
            <Text style={styles.profileEmail}>
              {userInfo?.contact_number ? `+91 ${userInfo.contact_number}` : 
               userInfo?.mobile ? `+91 ${userInfo.mobile}` : 'No Mobile'}
            </Text>
            <TouchableOpacity style={styles.editProfileButton} onPress={handleEditProfile}>
              <Text style={styles.editProfileText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          {/* Profile details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal Information</Text>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoValue}>
                  {userInfo?.first_name && userInfo?.last_name
                    ? `${userInfo.first_name} ${userInfo.last_name}`
                    : userInfo?.name
                      ? userInfo.name
                      : 'N/A'}
                </Text>
              </View>
              <View style={styles.divider} />

              {/* <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{safe(userInfo?.email)}</Text>
              </View>
              <View style={styles.divider} /> */}

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>
                  {safe(userInfo?.contact_number || userInfo?.mobile)}
                </Text>
              </View>
              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Date of Birth</Text>
                <Text style={styles.infoValue}>
                  {userInfo?.date_of_birth ? formatDate(userInfo.date_of_birth) : 'N/A'}
                </Text>
              </View>
              <View style={styles.divider} />

              {/* <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Gender</Text>
                <Text style={styles.infoValue}>{safe(userInfo?.sex)}</Text>
              </View>
              <View style={styles.divider} /> */}

              {/* <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Relation</Text>
                <Text style={styles.infoValue}>{safe(userInfo?.relation)}</Text>
              </View>
              <View style={styles.divider} /> */}

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Address</Text>
                <Text style={styles.infoValue}>{safe(userInfo?.address)}</Text>
              </View>
            </View>
          </View>

          {/* Medical history (dummy) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Medical History</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Allergies</Text>
                <Text style={styles.infoValue}>None</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Current Medications</Text>
                <Text style={styles.infoValue}>None</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Previous Dental Work</Text>
                <Text style={styles.infoValue}>Fillings, Root Canal</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.fullMedicalHistoryButton}>
              <Text style={styles.fullMedicalHistoryText}>View Full Medical History</Text>
            </TouchableOpacity>
          </View>

          {/* Menu items */}
          <View style={styles.menuSection}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <Clock size={20} color="#009bde" />
              </View>
              <Text style={styles.menuText}>Appointment History</Text>
              <ChevronRight size={20} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <FileText size={20} color="#009bde" />
              </View>
              <Text style={styles.menuText}>Medical Records</Text>
              <ChevronRight size={20} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <User size={20} color="#009bde" />
              </View>
              <Text style={styles.menuText}>Family Members</Text>
              <ChevronRight size={20} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          {/* Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Settings</Text>
            <View style={styles.settingsCard}>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <View style={styles.menuIconContainer}>
                    <Bell size={20} color="#009bde" />
                  </View>
                  <Text style={styles.settingText}>Notifications</Text>
                </View>
                <Switch
                  trackColor={{ false: '#D1D5DB', true: '#9CE6D0' }}
                  thumbColor={notificationsEnabled ? '#009bde' : '#F3F4F6'}
                  onValueChange={setNotificationsEnabled}
                  value={notificationsEnabled}
                />
              </View>
              <View style={styles.divider} />
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <View style={styles.menuIconContainer}>
                    <User size={20} color="#009bde" />
                  </View>
                  <Text style={styles.settingText}>Dark Mode</Text>
                </View>
                <Switch
                  trackColor={{ false: '#D1D5DB', true: '#9CE6D0' }}
                  thumbColor={darkModeEnabled ? '#009bde' : '#F3F4F6'}
                  onValueChange={setDarkModeEnabled}
                  value={darkModeEnabled}
                />
              </View>
            </View>
          </View>

          {/* Support */}
          <View style={styles.menuSection}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <HelpCircle size={20} color="#009bde" />
              </View>
              <Text style={styles.menuText}>Help & Support</Text>
              <ChevronRight size={20} color="#9CA3AF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <Shield size={20} color="#009bde" />
              </View>
              <Text style={styles.menuText}>Privacy Policy</Text>
              <ChevronRight size={20} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </View>

      <View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleCancelEdit}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={handleCancelEdit} style={styles.closeButton}>
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>First Name</Text>
              <TextInput
                style={styles.textInput}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Enter your first name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Last Name</Text>
              <TextInput
                style={styles.textInput}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Enter your last name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.textInput}
                value={emailAddress}
                onChangeText={setEmailAddress}
                placeholder="Enter your email"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View> */}

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Contact Number</Text>
              <TextInput
                style={styles.textInput}
                value={contactNumber}
                onChangeText={setContactNumber}
                placeholder="Enter your contact number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
              />
            </View>

           
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Date of Birth</Text>
              <TextInput
                style={styles.textInput}
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Address</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={address}
                onChangeText={setAddress}
                placeholder="Enter your address"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
              />
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelEdit}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSaveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#fff',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  editButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#009bde',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 20,
    color: '#111827',
    marginBottom: 4,
  },
  profileEmail: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  editProfileButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F0FDF9',
    borderRadius: 8,
  },
  editProfileText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#10B981',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#111827',
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  infoRow: {
    marginBottom: 8,
  },
  infoLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    color: '#111827',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  fullMedicalHistoryButton: {
    alignItems: 'center',
    marginTop: 16,
  },
  fullMedicalHistoryText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#009bde',
  },
  menuSection: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0FDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuText: {
    fontFamily: 'Inter-Medium',
    fontSize: 15,
    color: '#111827',
    flex: 1,
  },
  settingsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontFamily: 'Inter-Medium',
    fontSize: 15,
    color: '#111827',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
  },
  logoutText: {
    fontFamily: 'Inter-Medium',
    fontSize: 15,
    color: '#EF4444',
    marginLeft: 8,
  },
  bottomSpacer: {
    height: 24,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#111827',
  },
  closeButton: {
    padding: 8,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#fff',
    fontFamily: 'Inter-Regular',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: '#6B7280',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 8,
    backgroundColor: '#009bde',
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  saveButtonText: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: '#fff',
  },
});

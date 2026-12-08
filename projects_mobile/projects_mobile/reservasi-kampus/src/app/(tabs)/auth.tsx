import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function AuthTabScreen() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('user_id');
      const nama = await AsyncStorage.getItem('user_nama');
      const role = await AsyncStorage.getItem('user_role');

      if (!token) {
        router.replace('/login' as any);
        return;
      }

      if (role === 'mahasiswa') {
        router.replace('/(mahasiswa)/akun' as any);
        return;
      } else if (role === 'admin') {
        router.replace('/dashboard-admin' as any);
        return;
      } else if (role === 'penjaga') {
        router.replace('/(penjaga)/home' as any);
        return;
      }

      setIsLoggedIn(true);
      setUserName(nama || '');
      setUserRole(role || '');
    } catch (e) {
      router.replace('/login' as any);
    }
  };

  useFocusEffect(
    useCallback(() => {
      checkAuth();
    }, [])
  );

  const handleLogout = async () => {
    await AsyncStorage.clear();
    setIsLoggedIn(false);
    setUserName('');
    setUserRole('');
    router.replace('/(tabs)/home');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Profil / Akun */}
        <View style={styles.header}>
          <Text style={styles.title}>{isLoggedIn ? 'Akun Saya' : 'Portal Akses Pengguna'}</Text>
          <Text style={styles.subtitle}>
            {isLoggedIn
              ? 'Kelola sesi dan akses fitur sesuai hak akses Anda.'
              : 'Silakan masuk untuk mengajukan reservasi dan mengakses fitur penuh.'}
          </Text>
        </View>

        {isLoggedIn ? (
          /* ==================== TAMPILAN JIKA SUDAH LOGIN ==================== */
          <View style={styles.card}>
            <LinearGradient
              colors={['#1e3a8a', '#2563eb']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.profileBanner}
            >
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={36} color="#1e3a8a" />
              </View>
              <Text style={styles.profileName}>{userName}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>{userRole.toUpperCase()}</Text>
              </View>
            </LinearGradient>

            <View style={styles.cardBody}>
              <Text style={styles.sectionHeading}>Menu Akses Cepat</Text>

              {userRole === 'admin' && (
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => router.push('/dashboard-admin')}
                >
                  <View style={[styles.menuIconBox, { backgroundColor: '#fef3c7' }]}>
                    <Ionicons name="shield-checkmark" size={20} color="#d97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuItemTitle}>Dashboard Administrator</Text>
                    <Text style={styles.menuItemDesc}>Kelola gedung, ruangan, validasi, dan user</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
                </TouchableOpacity>
              )}

              {userRole === 'penjaga' && (
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => router.push('/(penjaga)/home')}
                >
                  <View style={[styles.menuIconBox, { backgroundColor: '#ecfdf5' }]}>
                    <Ionicons name="key" size={20} color="#059669" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuItemTitle}>Panel Petugas Gedung</Text>
                    <Text style={styles.menuItemDesc}>Peminjaman hari ini dan kunci ruangan</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => router.push('/(tabs)/riwayat')}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#eff6ff' }]}>
                  <Ionicons name="receipt" size={20} color="#2563eb" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuItemTitle}>Riwayat Reservasi Saya</Text>
                  <Text style={styles.menuItemDesc}>Lihat status pengajuan tempat</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => router.push('/tentang-kampus')}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#f3e8ff' }]}>
                  <Ionicons name="information-circle" size={20} color="#7c3aed" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuItemTitle}>Tentang Sistem & Profil Kampus</Text>
                  <Text style={styles.menuItemDesc}>Informasi institusi dan panduan sistem</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </TouchableOpacity>

              {/* Tombol Logout */}
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={18} color="#dc2626" style={{ marginRight: 8 }} />
                <Text style={styles.logoutButtonText}>Keluar dari Akun</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* ==================== TAMPILAN JIKA BELUM LOGIN (PENGUNJUNG) ==================== */
          <View style={styles.card}>
            <View style={styles.guestHero}>
              <View style={styles.guestIconCircle}>
                <Ionicons name="person-circle-outline" size={64} color="#1e3a8a" />
              </View>
              <Text style={styles.guestTitle}>Akses Civitas Akademika</Text>
              <Text style={styles.guestDesc}>
                Masuk ke akun Anda untuk melakukan peminjaman ruangan kuliah, laboratorium, aula, serta memantau status persetujuan secara real-time.
              </Text>
            </View>

            <View style={styles.actionSection}>
              <TouchableOpacity
                style={styles.primaryLoginBtn}
                onPress={() => router.push('/login')}
              >
                <Ionicons name="log-in" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.primaryLoginBtnText}>Masuk ke Akun</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryRegisterBtn}
                onPress={() => router.push('/register')}
              >
                <Ionicons name="person-add-outline" size={18} color="#1e3a8a" style={{ marginRight: 8 }} />
                <Text style={styles.secondaryRegisterBtnText}>Daftar Akun Baru</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.infoBox}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#059669" style={{ marginRight: 8 }} />
              <Text style={styles.infoBoxText}>
                Fitur publik seperti Beranda, Peta Kampus SIG, dan Informasi Ruangan dapat diakses langsung tanpa login.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  profileBanner: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 6,
  },
  roleBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  cardBody: {
    padding: 20,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  menuItemDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 24,
  },
  logoutButtonText: {
    color: '#dc2626',
    fontWeight: '700',
    fontSize: 14,
  },
  guestHero: {
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  guestIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  guestTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 6,
  },
  guestDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
  },
  actionSection: {
    padding: 20,
    gap: 12,
  },
  primaryLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e3a8a',
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryLoginBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  secondaryRegisterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingVertical: 14,
    borderRadius: 12,
  },
  secondaryRegisterBtnText: {
    color: '#1e3a8a',
    fontWeight: '700',
    fontSize: 14,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 12,
    borderRadius: 12,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 12,
    color: '#166534',
    lineHeight: 17,
  },
});

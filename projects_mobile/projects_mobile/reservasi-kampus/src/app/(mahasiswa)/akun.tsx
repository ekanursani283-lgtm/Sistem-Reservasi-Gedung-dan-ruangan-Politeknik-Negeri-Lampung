import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../api/axios';

export default function MahasiswaAkunScreen() {
  const router = useRouter();

  const [profile, setProfile] = useState({
    nama: 'Mahasiswa',
    email: '-',
    nim: '-',
    prodi: 'D4 Manajemen Informatika',
    jurusan: 'Ekonomi dan Bisnis',
    role: 'mahasiswa',
    is_verified: 1,
  });

  const loadProfile = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      const nama = await AsyncStorage.getItem('user_nama');
      const email = await AsyncStorage.getItem('user_email');
      const nim = await AsyncStorage.getItem('user_nim');
      const prodi = await AsyncStorage.getItem('user_prodi');
      const jurusan = await AsyncStorage.getItem('user_jurusan');
      const role = await AsyncStorage.getItem('user_role');

      if (!userId) {
        router.replace('/login');
        return;
      }

      setProfile({
        nama: nama || 'Mahasiswa',
        email: email || '-',
        nim: nim || `217530${String(userId).padStart(2, '0')}`,
        prodi: prodi || 'D4 Manajemen Informatika',
        jurusan: jurusan || 'Ekonomi dan Bisnis',
        role: role || 'mahasiswa',
        is_verified: 1,
      });

      // Sinkronisasi data terkini dari server
      try {
        const res = await api.get(`/user-profile/${userId}`);
        if (res.data?.data) {
          const u = res.data.data;
          setProfile((prev) => ({
            ...prev,
            nama: u.nama || prev.nama,
            email: u.email || prev.email,
            nim: u.nim || prev.nim,
            prodi: u.prodi || prev.prodi,
            jurusan: u.jurusan || prev.jurusan,
          }));
        }
      } catch (err) {
        // Fallback to local storage values
      }
    } catch (error) {
      console.log('Error load profil:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  const handleLogout = async () => {
    const doLogout = async () => {
      await AsyncStorage.clear();
      router.replace('/(tabs)/home');
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirm = window.confirm('Apakah Anda yakin ingin keluar dari akun mahasiswa?');
      if (confirm) doLogout();
    } else {
      Alert.alert(
        'Konfirmasi Keluar',
        'Apakah Anda yakin ingin keluar dari akun mahasiswa?',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Keluar', style: 'destructive', onPress: doLogout },
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ==================== 1. PROFILE HEADER CARD ==================== */}
        <LinearGradient
          colors={['#1e3a8a', '#2563eb']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileHeaderCard}
        >
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={42} color="#1e3a8a" />
          </View>
          <Text style={styles.profileName}>{profile.nama}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.statusBadge}>
              <Ionicons name="checkmark-circle" size={14} color="#10b981" />
              <Text style={styles.statusBadgeText}>Mahasiswa Aktif</Text>
            </View>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>POLINELA</Text>
            </View>
          </View>
        </LinearGradient>

        {/* ==================== 2. INFORMASI DATA AKADEMIK ==================== */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="school-outline" size={18} color="#2563eb" />
            <Text style={styles.sectionTitle}>Identitas Akademik Mahasiswa</Text>
          </View>

          <View style={styles.infoList}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Nama Lengkap</Text>
              <Text style={styles.infoValue}>{profile.nama}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Nomor Induk Mahasiswa (NIM)</Text>
              <Text style={styles.infoValue}>{profile.nim}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Program Studi</Text>
              <Text style={styles.infoValue}>{profile.prodi}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Jurusan</Text>
              <Text style={styles.infoValue}>{profile.jurusan}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Email Kampus</Text>
              <Text style={styles.infoValue}>{profile.email}</Text>
            </View>
          </View>
        </View>

        {/* ==================== 3. AKSES & BANTUAN LAYANAN ==================== */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="help-buoy-outline" size={18} color="#2563eb" />
            <Text style={styles.sectionTitle}>Bantuan & Sarana Prasarana</Text>
          </View>

          <View style={styles.helpBox}>
            <Ionicons name="time-outline" size={20} color="#2563eb" />
            <View style={{ flex: 1 }}>
              <Text style={styles.helpTitle}>Jam Operasional Ruang Kuliah</Text>
              <Text style={styles.helpDesc}>
                Senin s/d Jumat: 07.30 - 17.30 WIB. Penggunaan di luar jam kerja harus berkoordinasi langsung dengan Subbag Umum & Perlengkapan.
              </Text>
            </View>
          </View>

          <View style={[styles.helpBox, { marginTop: 10 }]}>
            <Ionicons name="call-outline" size={20} color="#059669" />
            <View style={{ flex: 1 }}>
              <Text style={styles.helpTitle}>Pusat Bantuan Penjaga Gedung</Text>
              <Text style={styles.helpDesc}>
                Jika kunci ruangan belum dibuka pada jam peminjaman, hubungi petugas penjaga di pos gedung masing-masing.
              </Text>
            </View>
          </View>
        </View>

        {/* ==================== 4. TOMBOL LOGOUT ==================== */}
        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.8}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
          <Text style={styles.logoutButtonText}>Keluar dari Akun (Logout)</Text>
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Sistem Terpadu Kampus Politeknik Negeri Lampung • Versi Mahasiswa 2.0
        </Text>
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
    padding: 18,
    paddingBottom: 40,
  },
  profileHeaderCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 18,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
  },
  roleBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  infoList: {
    gap: 10,
  },
  infoItem: {
    gap: 3,
  },
  infoLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },
  helpBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  helpTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  helpDesc: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 6,
    marginBottom: 14,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 10,
  },
});

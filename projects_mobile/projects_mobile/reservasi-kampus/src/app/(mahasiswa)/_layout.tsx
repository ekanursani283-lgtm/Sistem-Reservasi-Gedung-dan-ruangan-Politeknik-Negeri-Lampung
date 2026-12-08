import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform, Modal, SafeAreaView } from 'react-native';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function MahasiswaLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const [userName, setUserName] = useState('Mahasiswa');
  const [menuDropdownOpen, setMenuDropdownOpen] = useState(false);

  useEffect(() => {
    const verifyMahasiswa = async () => {
      const userId = await AsyncStorage.getItem('user_id');
      const role = await AsyncStorage.getItem('user_role');
      const nama = await AsyncStorage.getItem('user_nama');

      if (!userId) {
        router.replace('/login');
        return;
      }

      if (role !== 'mahasiswa') {
        if (role === 'admin') router.replace('/dashboard-admin');
        else if (role === 'penjaga') router.replace('/(penjaga)/home');
        return;
      }

      if (nama) setUserName(nama);
    };

    verifyMahasiswa();
  }, [pathname]);

  const handleLogout = async () => {
    await AsyncStorage.clear();
    router.replace('/(tabs)/home');
  };

  const isActive = (route: string) => {
    if (route === 'home') {
      return pathname.includes('/(mahasiswa)/home') || pathname === '/(mahasiswa)' || pathname === '/(mahasiswa)/';
    }
    return pathname.includes(`/(mahasiswa)/${route}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* ==================== 1. TOP NAVBAR MAHASISWA MINIMALIS ==================== */}
      <View style={styles.topNavbar}>
        {/* Brand Kiri: Logo + Nama Portal */}
        <View style={styles.brandContainer}>
          <Image
            source={require('../../../assets/img/logo.png')}
            style={styles.logoImg}
            resizeMode="contain"
          />
          <View style={styles.brandTextContainer}>
            <Text style={styles.brandSub}>POLITEKNIK NEGERI LAMPUNG</Text>
            <Text style={styles.brandTitle} numberOfLines={1}>
              Portal Peminjaman Ruangan Mahasiswa
            </Text>
          </View>
        </View>

        {/* Bagian Kanan: Info Akun + Titik Tiga (⋮) + Tombol Keluar */}
        <View style={styles.rightSection}>
          {/* Identitas Mahasiswa */}
          <View style={styles.userBadgeBox}>
            <View style={styles.userDot} />
            <Text style={styles.userNameText} numberOfLines={1}>
              {userName}
            </Text>
            <View style={styles.roleTag}>
              <Text style={styles.roleTagText}>MAHASISWA</Text>
            </View>
          </View>

          {/* Tombol Menu Titik Tiga (⋮) */}
          <TouchableOpacity
            style={[styles.dotsMenuBtn, menuDropdownOpen && styles.dotsMenuBtnActive]}
            activeOpacity={0.7}
            onPress={() => setMenuDropdownOpen(!menuDropdownOpen)}
            accessibilityLabel="Menu Navigasi Mahasiswa"
          >
            <Ionicons
              name="ellipsis-vertical"
              size={22}
              color={menuDropdownOpen ? '#2563eb' : '#1e3a8a'}
            />
          </TouchableOpacity>

          {/* Tombol Keluar */}
          <TouchableOpacity
            style={styles.logoutBtn}
            activeOpacity={0.7}
            onPress={handleLogout}
            accessibilityLabel="Keluar / Logout"
          >
            <Ionicons name="log-out-outline" size={16} color="#dc2626" />
            <Text style={styles.logoutBtnText}>Keluar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ==================== 2. MODAL DROPDOWN MENU TITIK TIGA (⋮) ==================== */}
      <Modal
        visible={menuDropdownOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMenuDropdownOpen(false)}
      >
        {/* Overlay Transparan: Tutup jika diklik di luar area menu */}
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuDropdownOpen(false)}
        >
          <View style={styles.dropdownPositioner}>
            <TouchableOpacity activeOpacity={1} style={styles.dropdownCard}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownHeaderTitle}>MENU MAHASISWA</Text>
                <TouchableOpacity
                  onPress={() => setMenuDropdownOpen(false)}
                  style={styles.dropdownCloseBtn}
                >
                  <Ionicons name="close" size={16} color="#64748b" />
                </TouchableOpacity>
              </View>

              {/* 1. Beranda */}
              <TouchableOpacity
                style={[styles.dropdownItem, isActive('home') && styles.dropdownItemActive]}
                activeOpacity={0.7}
                onPress={() => {
                  setMenuDropdownOpen(false);
                  router.push('/(mahasiswa)/home');
                }}
              >
                <View style={[styles.dropdownIconBox, { backgroundColor: isActive('home') ? '#2563eb' : '#eff6ff' }]}>
                  <Ionicons
                    name={isActive('home') ? 'home' : 'home-outline'}
                    size={18}
                    color={isActive('home') ? '#ffffff' : '#2563eb'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownItemTitle, isActive('home') && styles.dropdownItemTitleActive]}>
                    Beranda
                  </Text>
                  <Text style={styles.dropdownItemSub}>Dashboard & ringkasan pengajuan</Text>
                </View>
                {isActive('home') && <View style={styles.activePillDot} />}
              </TouchableOpacity>

              {/* 2. Peminjaman Ruangan */}
              <TouchableOpacity
                style={[styles.dropdownItem, isActive('pinjam') && styles.dropdownItemActive]}
                activeOpacity={0.7}
                onPress={() => {
                  setMenuDropdownOpen(false);
                  router.push('/(mahasiswa)/pinjam');
                }}
              >
                <View style={[styles.dropdownIconBox, { backgroundColor: isActive('pinjam') ? '#2563eb' : '#eff6ff' }]}>
                  <Ionicons
                    name={isActive('pinjam') ? 'calendar' : 'calendar-outline'}
                    size={18}
                    color={isActive('pinjam') ? '#ffffff' : '#2563eb'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownItemTitle, isActive('pinjam') && styles.dropdownItemTitleActive]}>
                    Peminjaman Ruangan
                  </Text>
                  <Text style={styles.dropdownItemSub}>Cari ruangan kelas & ajukan jadwal</Text>
                </View>
                {isActive('pinjam') && <View style={styles.activePillDot} />}
              </TouchableOpacity>

              {/* 3. Riwayat Peminjaman */}
              <TouchableOpacity
                style={[styles.dropdownItem, isActive('riwayat') && styles.dropdownItemActive]}
                activeOpacity={0.7}
                onPress={() => {
                  setMenuDropdownOpen(false);
                  router.push('/(mahasiswa)/riwayat');
                }}
              >
                <View style={[styles.dropdownIconBox, { backgroundColor: isActive('riwayat') ? '#2563eb' : '#f5f3ff' }]}>
                  <Ionicons
                    name={isActive('riwayat') ? 'time' : 'time-outline'}
                    size={18}
                    color={isActive('riwayat') ? '#ffffff' : '#7c3aed'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownItemTitle, isActive('riwayat') && styles.dropdownItemTitleActive]}>
                    Riwayat Peminjaman
                  </Text>
                  <Text style={styles.dropdownItemSub}>Pantau persetujuan & status kelas</Text>
                </View>
                {isActive('riwayat') && <View style={styles.activePillDot} />}
              </TouchableOpacity>

              {/* 4. Akun */}
              <TouchableOpacity
                style={[styles.dropdownItem, isActive('akun') && styles.dropdownItemActive]}
                activeOpacity={0.7}
                onPress={() => {
                  setMenuDropdownOpen(false);
                  router.push('/(mahasiswa)/akun');
                }}
              >
                <View style={[styles.dropdownIconBox, { backgroundColor: isActive('akun') ? '#2563eb' : '#eff6ff' }]}>
                  <Ionicons
                    name={isActive('akun') ? 'person' : 'person-outline'}
                    size={18}
                    color={isActive('akun') ? '#ffffff' : '#2563eb'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownItemTitle, isActive('akun') && styles.dropdownItemTitleActive]}>
                    Akun
                  </Text>
                  <Text style={styles.dropdownItemSub}>Profil NIM, prodi, dan data diri</Text>
                </View>
                {isActive('akun') && <View style={styles.activePillDot} />}
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ==================== 3. TABS CONTAINER (NAVIGASI BAWAH DIHAPUS / DISEMBUNYIKAN) ==================== */}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            display: 'none', // Hapus navigasi bagian bawah layar agar tidak duplikat
          },
        }}
      >
        <Tabs.Screen name="home" options={{ title: 'Beranda' }} />
        <Tabs.Screen name="pinjam" options={{ title: 'Peminjaman' }} />
        <Tabs.Screen name="riwayat" options={{ title: 'Riwayat' }} />
        <Tabs.Screen name="akun" options={{ title: 'Akun' }} />
      </Tabs>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 3,
    flexWrap: 'wrap',
    gap: 10,
    zIndex: 50,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 240,
  },
  logoImg: {
    width: 38,
    height: 38,
  },
  brandTextContainer: {
    flex: 1,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#2563eb',
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  userDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  userNameText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e3a8a',
    maxWidth: 130,
  },
  roleTag: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleTagText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#2563eb',
  },
  dotsMenuBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  dotsMenuBtnActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#fee2e2',
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dc2626',
  },

  // Modal Dropdown Titik Tiga
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
  },
  dropdownPositioner: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 68 : 76,
    right: 20,
    zIndex: 9999,
  },
  dropdownCard: {
    width: 290,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 12,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 8,
  },
  dropdownHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
  },
  dropdownCloseBtn: {
    padding: 4,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    marginBottom: 4,
  },
  dropdownItemActive: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  dropdownIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  dropdownItemTitleActive: {
    color: '#2563eb',
    fontWeight: '800',
  },
  dropdownItemSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  activePillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563eb',
    marginLeft: 6,
  },
});

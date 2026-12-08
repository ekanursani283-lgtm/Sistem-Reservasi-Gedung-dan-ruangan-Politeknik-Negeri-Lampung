import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Modal,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api, { getImageUrl } from '../../api/axios';

export default function HomeScreen() {
  const router = useRouter();

  // User auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [menuDropdownOpen, setMenuDropdownOpen] = useState(false);

  // Real-time monitoring stats from MySQL
  const [stats, setStats] = useState({
    total_gedung: 8,
    total_gedung_kampus: 79,
    total_ruangan: 18,
    total_lahan: 25,
    total_reservasi_disetujui: 0,
    rata_rata_okupansi: 0,
    status_kampus: 'Seluruh gedung dalam kondisi Kosong / Tersedia',
  });

  // Featured buildings from database
  const [gedungList, setGedungList] = useState<any[]>([]);
  const [loadingGedung, setLoadingGedung] = useState(true);

  // Load user session and live monitoring data
  const loadData = async () => {
    try {
      const token = (await AsyncStorage.getItem('user_id')) || (await AsyncStorage.getItem('user_token'));
      const nama = await AsyncStorage.getItem('user_nama');
      const role = await AsyncStorage.getItem('user_role');

      if (token && nama) {
        // Jika akun yang login adalah Admin, arahkan langsung ke Dashboard Admin
        if (role === 'admin') {
          router.replace('/dashboard-admin' as any);
          return;
        }
        setIsLoggedIn(true);
        setUserName(nama);
        setUserRole(role || 'mahasiswa');
      } else {
        setIsLoggedIn(false);
        setUserName('');
        setUserRole('');
      }

      // 1. Fetch live monitoring summary
      try {
        const monRes = await api.get('/monitoring/gedung');
        if (monRes.data?.summary) {
          const s = monRes.data.summary;
          setStats({
            total_gedung: s.total_gedung || 8,
            total_gedung_kampus: 79,
            total_ruangan: s.total_ruangan || 18,
            total_lahan: 25,
            total_reservasi_disetujui: s.total_reservasi_disetujui || 0,
            rata_rata_okupansi: s.rata_rata_okupansi || 0,
            status_kampus: s.gedung_penuh > 0
              ? `${s.gedung_penuh} Gedung Penuh saat ini`
              : 'Seluruh gedung dalam kondisi Tersedia (0 reservasi aktif)',
          });
        }
      } catch (e) {
        // Fallback to basic stats API
        const statsRes = await api.get('/stats').catch(() => null);
        if (statsRes?.data?.data) {
          setStats((prev) => ({
            ...prev,
            total_gedung: statsRes.data.data.total_gedung || 8,
            total_ruangan: statsRes.data.data.total_ruangan || 18,
          }));
        }
      }

      // 2. Fetch list of buildings
      const gedungRes = await api.get('/gedung');
      if (gedungRes.data?.data) {
        setGedungList(gedungRes.data.data.slice(0, 5));
      }
    } catch (err) {
      console.log('Error loading home data:', err);
    } finally {
      setLoadingGedung(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleLogout = async () => {
    await AsyncStorage.clear();
    setIsLoggedIn(false);
    setUserName('');
    setUserRole('');
    loadData();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e3a8a']} />}
      >
        {/* ==================== 1. TOP NAVBAR DENGAN MENU TITIK TIGA (⋮) ==================== */}
        <View style={styles.topNavbar}>
          <View style={styles.topNavbarBrand}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../../assets/img/logo.png')}
                style={styles.logoImg}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={styles.polinelaTitle}>POLITEKNIK NEGERI LAMPUNG</Text>
              <Text style={styles.appTitle}>Sistem Terpadu Kampus</Text>
            </View>
          </View>

          {/* Tombol Titik Tiga (⋮) */}
          <TouchableOpacity
            style={[styles.menuDotsBtn, menuDropdownOpen && styles.menuDotsBtnActive]}
            activeOpacity={0.7}
            onPress={() => setMenuDropdownOpen(!menuDropdownOpen)}
            accessibilityLabel="Menu Navigasi"
          >
            <Ionicons
              name="ellipsis-vertical"
              size={22}
              color={menuDropdownOpen ? '#2563eb' : '#1e3a8a'}
            />
          </TouchableOpacity>
        </View>

        {/* ==================== MODAL DROPDOWN MENU TITIK TIGA ==================== */}
        <Modal
          visible={menuDropdownOpen}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setMenuDropdownOpen(false)}
        >
          {/* Overlay Transparan: klik di luar untuk menutup dropdown */}
          <TouchableOpacity
            style={styles.dropdownOverlay}
            activeOpacity={1}
            onPress={() => setMenuDropdownOpen(false)}
          >
            <View style={styles.dropdownPositioner}>
              <TouchableOpacity activeOpacity={1} style={styles.dropdownCard}>
                <View style={styles.dropdownHeader}>
                  <Text style={styles.dropdownHeaderTitle}>MENU NAVIGASI</Text>
                  <TouchableOpacity
                    onPress={() => setMenuDropdownOpen(false)}
                    style={styles.dropdownCloseBtn}
                  >
                    <Ionicons name="close" size={16} color="#64748b" />
                  </TouchableOpacity>
                </View>

                {/* 1. Beranda */}
                <TouchableOpacity
                  style={[styles.dropdownMenuItem, styles.dropdownMenuItemActive]}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuDropdownOpen(false);
                    router.push('/(tabs)/home');
                  }}
                >
                  <View style={[styles.dropdownIconBox, { backgroundColor: '#eff6ff' }]}>
                    <Ionicons name="home" size={18} color="#2563eb" />
                  </View>
                  <Text style={[styles.dropdownMenuText, styles.dropdownMenuTextActive]}>
                    Beranda
                  </Text>
                </TouchableOpacity>

                {/* 2. Riwayat */}
                <TouchableOpacity
                  style={styles.dropdownMenuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuDropdownOpen(false);
                    router.push('/(tabs)/riwayat');
                  }}
                >
                  <View style={[styles.dropdownIconBox, { backgroundColor: '#f5f3ff' }]}>
                    <Ionicons name="receipt-outline" size={18} color="#7c3aed" />
                  </View>
                  <Text style={styles.dropdownMenuText}>Riwayat</Text>
                </TouchableOpacity>

                {/* 3. Peta Kampus */}
                <TouchableOpacity
                  style={styles.dropdownMenuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuDropdownOpen(false);
                    router.push('/(tabs)/peta');
                  }}
                >
                  <View style={[styles.dropdownIconBox, { backgroundColor: '#ecfdf5' }]}>
                    <Ionicons name="map-outline" size={18} color="#059669" />
                  </View>
                  <Text style={styles.dropdownMenuText}>Peta Kampus</Text>
                </TouchableOpacity>

                {/* 4. Informasi Ruangan */}
                <TouchableOpacity
                  style={styles.dropdownMenuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuDropdownOpen(false);
                    router.push('/(tabs)/gedung');
                  }}
                >
                  <View style={[styles.dropdownIconBox, { backgroundColor: '#fff7ed' }]}>
                    <Ionicons name="business-outline" size={18} color="#ea580c" />
                  </View>
                  <Text style={styles.dropdownMenuText}>Informasi Ruangan</Text>
                </TouchableOpacity>

                {/* 5. Tentang */}
                <TouchableOpacity
                  style={styles.dropdownMenuItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setMenuDropdownOpen(false);
                    router.push('/tentang-kampus');
                  }}
                >
                  <View style={[styles.dropdownIconBox, { backgroundColor: '#f1f5f9' }]}>
                    <Ionicons name="information-circle-outline" size={18} color="#475569" />
                  </View>
                  <Text style={styles.dropdownMenuText}>Tentang</Text>
                </TouchableOpacity>

                <View style={styles.dropdownDivider} />

                {/* 6. Dashboard Akses Khusus jika sudah login */}
                {isLoggedIn && userRole === 'admin' && (
                  <TouchableOpacity
                    style={styles.dropdownMenuItem}
                    activeOpacity={0.7}
                    onPress={() => {
                      setMenuDropdownOpen(false);
                      router.push('/dashboard-admin' as any);
                    }}
                  >
                    <View style={[styles.dropdownIconBox, { backgroundColor: '#f3e8ff' }]}>
                      <Ionicons name="shield-checkmark" size={18} color="#7c3aed" />
                    </View>
                    <Text style={[styles.dropdownMenuText, { color: '#7c3aed', fontWeight: '700' }]}>
                      Dashboard Admin
                    </Text>
                  </TouchableOpacity>
                )}

                {isLoggedIn && userRole === 'mahasiswa' && (
                  <TouchableOpacity
                    style={styles.dropdownMenuItem}
                    activeOpacity={0.7}
                    onPress={() => {
                      setMenuDropdownOpen(false);
                      router.push('/(mahasiswa)/home' as any);
                    }}
                  >
                    <View style={[styles.dropdownIconBox, { backgroundColor: '#eff6ff' }]}>
                      <Ionicons name="school" size={18} color="#2563eb" />
                    </View>
                    <Text style={[styles.dropdownMenuText, { color: '#2563eb', fontWeight: '700' }]}>
                      Portal Mahasiswa
                    </Text>
                  </TouchableOpacity>
                )}

                {/* 7. Masuk / Keluar */}
                {isLoggedIn ? (
                  <TouchableOpacity
                    style={[styles.dropdownMenuItem, styles.dropdownItemLogout]}
                    activeOpacity={0.7}
                    onPress={() => {
                      setMenuDropdownOpen(false);
                      handleLogout();
                    }}
                  >
                    <View style={[styles.dropdownIconBox, { backgroundColor: '#fee2e2' }]}>
                      <Ionicons name="log-out-outline" size={18} color="#dc2626" />
                    </View>
                    <Text style={[styles.dropdownMenuText, { color: '#dc2626', fontWeight: '700' }]}>
                      Keluar (Logout)
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.dropdownMenuItem, styles.dropdownItemLogin]}
                    activeOpacity={0.7}
                    onPress={() => {
                      setMenuDropdownOpen(false);
                      router.push('/login');
                    }}
                  >
                    <View style={[styles.dropdownIconBox, { backgroundColor: '#1e3a8a' }]}>
                      <Ionicons name="log-in-outline" size={18} color="#ffffff" />
                    </View>
                    <Text style={[styles.dropdownMenuText, { color: '#1e3a8a', fontWeight: '800' }]}>
                      Masuk / Login
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color="#1e3a8a" style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* User Greeting Bar (If logged in or guest) */}
        <View style={styles.greetingBar}>
          <View style={styles.greetingLeft}>
            <Ionicons
              name={isLoggedIn ? 'person-circle' : 'people'}
              size={18}
              color={isLoggedIn ? '#2563eb' : '#64748b'}
            />
            <Text style={styles.greetingText}>
              {isLoggedIn ? (
                <>
                  Selamat Datang, <Text style={styles.boldText}>{userName}</Text>
                </>
              ) : (
                'Akses Tamu / Civitas Akademika'
              )}
            </Text>
          </View>
          {isLoggedIn && (
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{userRole.toUpperCase()}</Text>
            </View>
          )}
        </View>

        {/* ==================== 2. ROLE-BASED QUICK DASHBOARD CARD ==================== */}
        {isLoggedIn && userRole === 'admin' && (
          <TouchableOpacity
            style={styles.adminBanner}
            onPress={() => router.push('/dashboard-admin')}
          >
            <View style={styles.adminIconBox}>
              <Ionicons name="shield-checkmark" size={24} color="#f59e0b" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.adminBannerTitle}>Mode Administrator Aktif</Text>
              <Text style={styles.adminBannerDesc}>
                Buka panel manajemen ruangan, validasi reservasi, dan kelola user.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#f59e0b" />
          </TouchableOpacity>
        )}

        {isLoggedIn && userRole === 'penjaga' && (
          <TouchableOpacity
            style={styles.penjagaBanner}
            onPress={() => router.push('/(penjaga)/home')}
          >
            <View style={styles.penjagaIconBox}>
              <Ionicons name="key" size={24} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.penjagaBannerTitle}>Panel Petugas Gedung</Text>
              <Text style={styles.penjagaBannerDesc}>
                Periksa daftar peminjaman hari ini dan serah terima kunci ruangan.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#059669" />
          </TouchableOpacity>
        )}

        {/* ==================== 3. HERO BANNER TERPADU (PETA & RESERVASI) ==================== */}
        <LinearGradient
          colors={['#1e3a8a', '#2563eb', '#3b82f6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.heroContent}>
            <View style={styles.heroTagPill}>
              <Ionicons name="sparkles" size={12} color="#fbbf24" />
              <Text style={styles.heroTagText}>PLATFORM TERPADU POLINELA</Text>
            </View>
            <Text style={styles.heroTitle}>Navigasi Spasial & Reservasi Fasilitas</Text>
            <Text style={styles.heroDesc}>
              Eksplorasi denah 79 gedung, 25 lahan praktik, panduan rute jalan kampus, dan peminjaman ruangan dalam satu sistem.
            </Text>

            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                style={styles.heroBtnPrimary}
                onPress={() => router.push('/(tabs)/peta')}
              >
                <Ionicons name="map" size={16} color="#1e3a8a" />
                <Text style={styles.heroBtnPrimaryText}>Buka Peta SIG</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.heroBtnSecondary}
                onPress={() => router.push('/(tabs)/gedung')}
              >
                <Ionicons name="business" size={16} color="#ffffff" />
                <Text style={styles.heroBtnSecondaryText}>Daftar Ruangan</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Ionicons name="school" size={130} color="rgba(255,255,255,0.08)" style={styles.heroBackdropIcon} />
        </LinearGradient>

        {/* ==================== 4. INFORMASI FASILITAS KAMPUS ==================== */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Fasilitas Kampus</Text>
            <Text style={styles.sectionSubtitle}>Ringkasan ketersediaan sarana dan prasarana</Text>
          </View>
          <View style={styles.liveIndicator}>
            <View style={styles.pulseDot} />
            <Text style={styles.liveText}>AKTIF</Text>
          </View>
        </View>

        {/* Status Alert Banner */}
        <View style={styles.statusBannerBox}>
          <Ionicons name="information-circle" size={18} color="#2563eb" />
          <Text style={styles.statusBannerText}>{stats.status_kampus}</Text>
        </View>

        {/* 3 Metric Cards */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconBox, { backgroundColor: '#eff6ff' }]}>
              <Ionicons name="business" size={20} color="#2563eb" />
            </View>
            <Text style={styles.metricNumber}>{stats.total_gedung_kampus}</Text>
            <Text style={styles.metricLabel}>Gedung Kampus</Text>
            <Text style={styles.metricSub}>Kawasan Akademik</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={[styles.metricIconBox, { backgroundColor: '#ecfdf5' }]}>
              <Ionicons name="key-outline" size={20} color="#059669" />
            </View>
            <Text style={styles.metricNumber}>{stats.total_ruangan}</Text>
            <Text style={styles.metricLabel}>Ruangan Kuliah</Text>
            <Text style={styles.metricSub}>Siap Reservasi</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={[styles.metricIconBox, { backgroundColor: '#fef3c7' }]}>
              <Ionicons name="leaf-outline" size={20} color="#d97706" />
            </View>
            <Text style={styles.metricNumber}>{stats.total_lahan}</Text>
            <Text style={styles.metricLabel}>Lahan Praktik</Text>
            <Text style={styles.metricSub}>Pertanian & Kebun</Text>
          </View>
        </View>

        {/* ==================== 5. LAYANAN UTAMA TERPADU ==================== */}
        <View style={[styles.sectionHeaderRow, { marginTop: 22 }]}>
          <View>
            <Text style={styles.sectionTitle}>Layanan Terpadu</Text>
            <Text style={styles.sectionSubtitle}>Akses cepat fitur utama kampus</Text>
          </View>
        </View>

        <View style={styles.menuGrid}>
          {/* Card 1: Peta Spasial SIG */}
          <TouchableOpacity
            style={[styles.menuCard, styles.menuCardWide]}
            onPress={() => router.push('/(tabs)/peta')}
          >
            <View style={[styles.menuIconBox, { backgroundColor: '#e0f2fe' }]}>
              <Ionicons name="map" size={24} color="#0284c7" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.menuTitle}>Peta Interaktif Kampus (SIG)</Text>
                <View style={styles.badgeSIG}>
                  <Text style={styles.badgeSIGText}>SIG</Text>
                </View>
              </View>
              <Text style={styles.menuDesc}>
                Denah 79 gedung, 25 lahan praktik, navigasi rute pejalan kaki & kendaraan.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          {/* Card 2: Katalog & Reservasi Ruangan */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => router.push('/(tabs)/gedung')}
          >
            <View style={[styles.menuIconBox, { backgroundColor: '#eff6ff' }]}>
              <Ionicons name="business" size={24} color="#2563eb" />
            </View>
            <Text style={styles.menuTitle}>Reservasi Ruangan</Text>
            <Text style={styles.menuDesc}>Lihat ruangan kuliah, lab & aula</Text>
          </TouchableOpacity>

          {/* Card 3: Riwayat Reservasi */}
          <TouchableOpacity
            style={styles.menuCard}
            onPress={() => {
              if (isLoggedIn) {
                router.push('/(tabs)/riwayat');
              } else {
                router.push('/login');
              }
            }}
          >
            <View style={[styles.menuIconBox, { backgroundColor: '#fef2f2' }]}>
              <Ionicons name="receipt" size={24} color="#dc2626" />
            </View>
            <Text style={styles.menuTitle}>Riwayat Reservasi</Text>
            <Text style={styles.menuDesc}>Pantau persetujuan peminjaman</Text>
          </TouchableOpacity>

          {/* Card 4: Panduan & Profil POLINELA */}
          <TouchableOpacity
            style={[styles.menuCard, styles.menuCardWide]}
            onPress={() => router.push('/tentang-kampus')}
          >
            <View style={[styles.menuIconBox, { backgroundColor: '#f3e8ff' }]}>
              <Ionicons name="compass" size={24} color="#7c3aed" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Panduan & Profil Kampus POLINELA</Text>
              <Text style={styles.menuDesc}>
                Sejarah kampus vokasi, panduan penggunaan GIS, dan profil institusi.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>

          {/* Card 5: Menu Login Civitas Akademika (Jika Belum Login) */}
          {!isLoggedIn && (
            <TouchableOpacity
              style={[styles.menuCard, styles.menuCardWide, styles.loginPromptCard]}
              onPress={() => router.push('/login')}
            >
              <View style={[styles.menuIconBox, { backgroundColor: '#eff6ff' }]}>
                <Ionicons name="log-in" size={24} color="#1e3a8a" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.menuTitle}>Masuk ke Akun Civitas</Text>
                  <View style={styles.badgeLogin}>
                    <Text style={styles.badgeLoginText}>Login</Text>
                  </View>
                </View>
                <Text style={styles.menuDesc}>
                  Masuk sebagai mahasiswa, petugas, atau admin untuk meminjam fasilitas dan validasi.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#1e3a8a" />
            </TouchableOpacity>
          )}
        </View>

        {/* ==================== 6. LOKASI POPULER DI PETA ==================== */}
        <View style={[styles.sectionHeaderRow, { marginTop: 22 }]}>
          <View>
            <Text style={styles.sectionTitle}>Lokasi Populer di Peta</Text>
            <Text style={styles.sectionSubtitle}>Temukan gedung penting secara instan</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/peta')}>
            <Text style={styles.seeAllText}>Lihat Semua Peta ➔</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickLocScroll}
        >
          {[
            { id: 'NyyPAhErODL55WQEyPafMKpXAGg5NXJi', name: 'Gedung GKB', desc: 'Gedung Kuliah Bersama', icon: 'business' },
            { id: 'otpXHFFypbUwcUzzKZHZ1Rcgh08ekfKS', name: 'Gedung GSG', desc: 'Gedung Serba Guna', icon: 'easel' },
            { id: '1bezjQcg3HB8knNv7MXN1ETGDUsROMqi', name: 'Gedung SFS', desc: 'Smart Food Security', icon: 'nutrition' },
            { id: 'CtplSvOpo3dMVJrbQhTwrFNgOPP8kqz3', name: 'Perpustakaan', desc: 'Pusat Sumber Belajar', icon: 'library' },
            { id: '0Qd3dDMWCQvyrFEGkOgTNzePWaDauVzo', name: 'Gedung KHD', desc: 'Ki Hajar Dewantara', icon: 'school' },
          ].map((loc) => (
            <TouchableOpacity
              key={loc.id}
              style={styles.quickLocCard}
              onPress={() => {
                router.push({
                  pathname: '/(tabs)/peta',
                  params: { focusId: loc.id },
                });
              }}
            >
              <View style={styles.quickLocIcon}>
                <Ionicons name={loc.icon as any} size={22} color="#1e3a8a" />
              </View>
              <Text style={styles.quickLocName} numberOfLines={1}>{loc.name}</Text>
              <Text style={styles.quickLocDesc} numberOfLines={1}>{loc.desc}</Text>
              <View style={styles.quickLocAction}>
                <Text style={styles.quickLocActionText}>Fokus di Peta</Text>
                <Ionicons name="arrow-forward" size={12} color="#2563eb" />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ==================== 7. DAFTAR GEDUNG & RESERVASI CEPAT ==================== */}
        <View style={[styles.sectionHeaderRow, { marginTop: 22 }]}>
          <View>
            <Text style={styles.sectionTitle}>Gedung & Ruangan Aktif</Text>
            <Text style={styles.sectionSubtitle}>Pilih ruangan untuk pengajuan peminjaman</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/gedung')}>
            <Text style={styles.seeAllText}>Lihat Semua ➔</Text>
          </TouchableOpacity>
        </View>

        {loadingGedung ? (
          <ActivityIndicator size="small" color="#1e3a8a" style={{ marginVertical: 20 }} />
        ) : (
          gedungList.map((gedung) => (
            <View key={gedung.id} style={styles.gedungRowCard}>
              <View style={styles.gedungIconBox}>
                <Ionicons name="business" size={22} color="#2563eb" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.gedungRowTitle}>{gedung.nama_gedung}</Text>
                <Text style={styles.gedungRowSub}>
                  {gedung.jumlah_lantai} Lantai • {gedung.total_ruangan || 0} Ruangan
                </Text>
              </View>
              <View style={styles.gedungActionButtons}>
                {gedung.geojson_id && (
                  <TouchableOpacity
                    style={styles.btnSmallMap}
                    onPress={() => {
                      router.push({
                        pathname: '/(tabs)/peta',
                        params: { focusId: gedung.geojson_id },
                      });
                    }}
                  >
                    <Ionicons name="map-outline" size={14} color="#0284c7" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.btnSmallBook}
                  onPress={() => {
                    router.push({
                      pathname: '/pilih-ruangan',
                      params: { id: gedung.id.toString(), nama: gedung.nama_gedung },
                    });
                  }}
                >
                  <Text style={styles.btnSmallBookText}>Pilih Ruang</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Footer Note */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            © {new Date().getFullYear()} Politeknik Negeri Lampung
          </Text>
          <Text style={styles.footerSub}>Sistem Informasi Geografis & Manajemen Ruangan Terpadu</Text>
        </View>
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
    paddingTop: 16,
    paddingBottom: 40,
  },

  // Top Navbar Responsif
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  topNavbarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuDotsBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  menuDotsBtnActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },

  // Modal Dropdown Titik Tiga
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
  },
  dropdownPositioner: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 70 : 80,
    right: 20,
    zIndex: 9999,
  },
  dropdownCard: {
    width: 250,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 10,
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
    marginBottom: 6,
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
  dropdownMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
  },
  dropdownMenuItemActive: {
    backgroundColor: '#eff6ff',
  },
  dropdownIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownMenuText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  dropdownMenuTextActive: {
    fontWeight: '800',
    color: '#2563eb',
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 6,
  },
  dropdownItemLogin: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    marginTop: 2,
  },
  dropdownItemLogout: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    marginTop: 2,
  },

  // Web Navigation Bar
  webNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    flexWrap: 'wrap',
    gap: 12,
  },
  webNavBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  webLogoImg: {
    width: 36,
    height: 36,
  },
  webBrandSub: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d97706',
    letterSpacing: 0.8,
  },
  webBrandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  webNavLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  webNavLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  webNavLinkActive: {
    backgroundColor: '#eff6ff',
  },
  webNavLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  webNavLinkTextActive: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e3a8a',
  },
  webNavAuth: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  webUserPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  webUserName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
  },
  webUserBadge: {
    backgroundColor: '#bfdbfe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  webUserBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#1e3a8a',
  },
  webRoleBtn: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  webRoleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e3a8a',
  },
  webLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  webLogoutBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dc2626',
  },
  webLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  webLoginBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  loginPromptCard: {
    borderWidth: 1.5,
    borderColor: '#bfdbfe',
    backgroundColor: '#f8faff',
  },
  badgeLogin: {
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeLoginText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
  },

  // 1. Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  logoImg: {
    width: 32,
    height: 32,
  },
  polinelaTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d97706',
    letterSpacing: 0.8,
  },
  appTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  loginBtnSmallText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  // Greeting Bar
  greetingBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  greetingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greetingText: {
    fontSize: 12,
    color: '#64748b',
  },
  boldText: {
    fontWeight: '700',
    color: '#0f172a',
  },
  roleBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1e3a8a',
  },

  // Role Banners
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffbeb',
    padding: 14,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 12,
  },
  adminIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#fef3c7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400e',
  },
  adminBannerDesc: {
    fontSize: 11,
    color: '#b45309',
    marginTop: 2,
    lineHeight: 15,
  },

  penjagaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    padding: 14,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    gap: 12,
  },
  penjagaIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#d1fae5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  penjagaBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065f46',
  },
  penjagaBannerDesc: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
    lineHeight: 15,
  },

  // 2. Hero Banner
  heroBanner: {
    padding: 20,
    borderRadius: 22,
    marginBottom: 18,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  heroContent: {
    zIndex: 1,
  },
  heroTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: 10,
  },
  heroTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 6,
    lineHeight: 25,
  },
  heroDesc: {
    fontSize: 12,
    color: '#bfdbfe',
    marginBottom: 16,
    lineHeight: 17,
  },
  heroBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  heroBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
  },
  heroBtnPrimaryText: {
    color: '#1e3a8a',
    fontSize: 12,
    fontWeight: '800',
  },
  heroBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  heroBtnSecondaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  heroBackdropIcon: {
    position: 'absolute',
    right: -20,
    bottom: -25,
    zIndex: 0,
  },

  // 3. Section Header
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb',
  },

  // Status Banner
  statusBannerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    marginBottom: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  statusBannerText: {
    fontSize: 11,
    color: '#1e40af',
    fontWeight: '600',
    flex: 1,
  },

  // Metrics
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  metricIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  metricSub: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 2,
  },

  // 4. Menu Grid
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  menuCard: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  menuCardWide: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  menuTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 2,
  },
  menuDesc: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 15,
  },
  badgeSIG: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeSIGText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0284c7',
  },

  // 5. Quick Locations
  quickLocScroll: {
    paddingVertical: 6,
    gap: 10,
  },
  quickLocCard: {
    width: 145,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  quickLocIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickLocName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  quickLocDesc: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  quickLocAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
  },
  quickLocActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563eb',
  },

  // 6. Gedung Rows
  gedungRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  gedungIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gedungRowTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  gedungRowSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  gedungActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnSmallMap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#f0f9ff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  btnSmallBook: {
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  btnSmallBookText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },

  // Footer
  footer: {
    marginTop: 24,
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  footerText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
  },
  footerSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
    textAlign: 'center',
  },
});

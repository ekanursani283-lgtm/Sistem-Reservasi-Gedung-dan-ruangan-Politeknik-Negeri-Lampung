import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function MahasiswaHomeScreen() {
  const router = useRouter();
  const [userName, setUserName] = useState('Mahasiswa');
  const [userNim, setUserNim] = useState('');
  const [userProdi, setUserProdi] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [summary, setSummary] = useState({
    total_pengajuan: 0,
    menunggu: 0,
    disetujui: 0,
    ditolak: 0,
  });

  const [recentReservations, setRecentReservations] = useState<any[]>([]);

  const loadDashboardData = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      const role = await AsyncStorage.getItem('user_role');
      const nama = await AsyncStorage.getItem('user_nama');
      const nim = await AsyncStorage.getItem('user_nim');
      const prodi = await AsyncStorage.getItem('user_prodi');

      // RBAC Guard
      if (!userId || role !== 'mahasiswa') {
        if (role === 'admin') router.replace('/dashboard-admin');
        else if (role === 'penjaga') router.replace('/(penjaga)/home');
        else router.replace('/login');
        return;
      }

      if (nama) setUserName(nama);
      if (nim) setUserNim(nim);
      if (prodi) setUserProdi(prodi);

      // Ambil data statistik dan pengajuan terbaru dari API backend
      try {
        const statsRes = await api.get(`/stats-mahasiswa/${userId}`);
        if (statsRes.data?.status === 200) {
          const s = statsRes.data.summary;
          setSummary({
            total_pengajuan: Number(s.total_pengajuan) || 0,
            menunggu: Number(s.menunggu) || 0,
            disetujui: Number(s.disetujui) || 0,
            ditolak: Number(s.ditolak) || 0,
          });
          setRecentReservations(statsRes.data.recent || []);
        }
      } catch (err) {
        // Fallback jika memuat dari riwayat umum
        const riwayatRes = await api.get(`/reservasi-mahasiswa/${userId}`).catch(() => null);
        if (riwayatRes?.data?.data) {
          const all = riwayatRes.data.data;
          setSummary({
            total_pengajuan: all.length,
            menunggu: all.filter((r: any) => r.status === 'menunggu').length,
            disetujui: all.filter((r: any) => r.status === 'disetujui').length,
            ditolak: all.filter((r: any) => r.status === 'ditolak').length,
          });
          setRecentReservations(all.slice(0, 3));
        }
      }
    } catch (error) {
      console.log('Error dashboard mahasiswa:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'disetujui':
        return {
          bg: '#ecfdf5',
          text: '#059669',
          border: '#a7f3d0',
          label: 'Disetujui',
          icon: 'checkmark-circle',
        };
      case 'ditolak':
        return {
          bg: '#fef2f2',
          text: '#dc2626',
          border: '#fecaca',
          label: 'Ditolak',
          icon: 'close-circle',
        };
      default:
        return {
          bg: '#fffbeb',
          text: '#d97706',
          border: '#fde68a',
          label: 'Menunggu',
          icon: 'time',
        };
    }
  };

  const formatTanggal = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />
        }
      >
        {/* ==================== 1. HERO BANNER SAPAAN MAHASISWA ==================== */}
        <LinearGradient
          colors={['#1e3a8a', '#2563eb', '#3b82f6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroTextContainer}>
              <View style={styles.roleTag}>
                <Ionicons name="school" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.roleTagText}>PORTAL MAHASISWA POLINELA</Text>
              </View>
              <Text style={styles.heroGreeting}>Halo, {userName}!</Text>
              <Text style={styles.heroSub}>
                {userProdi ? `${userProdi}` : 'Program Studi Politeknik Negeri Lampung'}
                {userNim ? ` • NIM: ${userNim}` : ''}
              </Text>
            </View>

            <View style={styles.avatarBox}>
              <Ionicons name="person" size={28} color="#2563eb" />
            </View>
          </View>

          <View style={styles.heroInfoStrip}>
            <Ionicons name="information-circle" size={18} color="#93c5fd" />
            <Text style={styles.heroInfoStripText}>
              Gunakan portal ini untuk mengajukan dan memantau peminjaman ruang kelas perkuliahan.
            </Text>
          </View>
        </LinearGradient>

        {/* ==================== 2. QUICK ACTIONS ==================== */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/(mahasiswa)/pinjam')}
          >
            <View style={styles.actionIconCirclePrimary}>
              <Ionicons name="add-circle" size={22} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitlePrimary}>Ajukan Peminjaman Ruangan</Text>
              <Text style={styles.actionSubPrimary}>Cari ruang kelas yang tersedia & ajukan jadwal</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryActionBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/(mahasiswa)/riwayat')}
          >
            <View style={styles.actionIconCircleSecondary}>
              <Ionicons name="list-outline" size={20} color="#2563eb" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionTitleSecondary}>Lihat Semua Riwayat</Text>
              <Text style={styles.actionSubSecondary}>Pantau konfirmasi & catatan persetujuan</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748b" />
          </TouchableOpacity>
        </View>

        {/* ==================== 3. RINGKASAN JUMLAH PENGAJUAN (4 STATS CARDS) ==================== */}
        <View style={styles.sectionHeader}>
          <Ionicons name="stats-chart" size={18} color="#1e3a8a" />
          <Text style={styles.sectionTitle}>Ringkasan Aktivitas Peminjaman</Text>
        </View>

        <View style={styles.statsGrid}>
          {/* Card Total */}
          <View style={[styles.statCard, { borderLeftColor: '#3b82f6' }]}>
            <View style={[styles.statIconBox, { backgroundColor: '#eff6ff' }]}>
              <Ionicons name="folder-outline" size={20} color="#2563eb" />
            </View>
            <Text style={styles.statNumber}>{loading ? '-' : summary.total_pengajuan}</Text>
            <Text style={styles.statLabel}>Total Diajukan</Text>
          </View>

          {/* Card Menunggu */}
          <View style={[styles.statCard, { borderLeftColor: '#f59e0b' }]}>
            <View style={[styles.statIconBox, { backgroundColor: '#fffbeb' }]}>
              <Ionicons name="time-outline" size={20} color="#d97706" />
            </View>
            <Text style={[styles.statNumber, { color: '#d97706' }]}>
              {loading ? '-' : summary.menunggu}
            </Text>
            <Text style={styles.statLabel}>Menunggu</Text>
          </View>

          {/* Card Disetujui */}
          <View style={[styles.statCard, { borderLeftColor: '#10b981' }]}>
            <View style={[styles.statIconBox, { backgroundColor: '#ecfdf5' }]}>
              <Ionicons name="checkmark-done-circle-outline" size={20} color="#059669" />
            </View>
            <Text style={[styles.statNumber, { color: '#059669' }]}>
              {loading ? '-' : summary.disetujui}
            </Text>
            <Text style={styles.statLabel}>Disetujui</Text>
          </View>

          {/* Card Ditolak */}
          <View style={[styles.statCard, { borderLeftColor: '#ef4444' }]}>
            <View style={[styles.statIconBox, { backgroundColor: '#fef2f2' }]}>
              <Ionicons name="close-circle-outline" size={20} color="#dc2626" />
            </View>
            <Text style={[styles.statNumber, { color: '#dc2626' }]}>
              {loading ? '-' : summary.ditolak}
            </Text>
            <Text style={styles.statLabel}>Ditolak</Text>
          </View>
        </View>

        {/* ==================== 4. STATUS PENGAJUAN TERBARU ==================== */}
        <View style={styles.sectionHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="time" size={18} color="#1e3a8a" />
            <Text style={styles.sectionTitle}>Status Pengajuan Terbaru</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(mahasiswa)/riwayat')}>
            <Text style={styles.seeAllText}>Selengkapnya →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color="#2563eb" style={{ marginVertical: 20 }} />
        ) : recentReservations.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={44} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>Belum Ada Pengajuan Peminjaman</Text>
            <Text style={styles.emptyDesc}>
              Anda belum memiliki jadwal peminjaman ruangan. Tekan tombol di bawah untuk memilih ruang kelas yang dibutuhkan.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push('/(mahasiswa)/pinjam')}
            >
              <Text style={styles.emptyBtnText}>Pinjam Ruangan Sekarang</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.recentList}>
            {recentReservations.map((item: any) => {
              const badge = getStatusBadge(item.status);
              const waktuStr = `${String(item.waktu_mulai).substring(0, 5)} - ${String(item.waktu_selesai).substring(0, 5)}`;

              return (
                <View key={item.id} style={styles.recentCard}>
                  <View style={styles.recentTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.recentRoomName}>{item.nama_ruangan}</Text>
                      <Text style={styles.recentBuildingName}>
                        {item.nama_gedung} {item.lantai ? `• Lantai ${item.lantai}` : ''}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: badge.bg, borderColor: badge.border },
                      ]}
                    >
                      <Ionicons name={badge.icon as any} size={13} color={badge.text} />
                      <Text style={[styles.badgeText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.recentDetails}>
                    <View style={styles.detailItem}>
                      <Ionicons name="calendar-outline" size={14} color="#64748b" />
                      <Text style={styles.detailText}>{formatTanggal(item.tanggal)}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Ionicons name="time-outline" size={14} color="#64748b" />
                      <Text style={styles.detailText}>{waktuStr} WIB</Text>
                    </View>
                  </View>

                  <View style={styles.purposeBox}>
                    <Text style={styles.purposeLabel}>Keperluan:</Text>
                    <Text style={styles.purposeText} numberOfLines={2}>
                      {item.tujuan || 'Kegiatan akademik'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* ==================== 5. ALUR & TATA TERTIB PEMINJAMAN ==================== */}
        <View style={styles.sectionHeader}>
          <Ionicons name="bookmark" size={18} color="#1e3a8a" />
          <Text style={styles.sectionTitle}>Alur Peminjaman Ruang Kelas POLINELA</Text>
        </View>

        <View style={styles.guideCard}>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Pilih Ruangan Kelas</Text>
              <Text style={styles.stepDesc}>
                Buka menu Peminjaman Ruangan, lalu pilih ruangan kelas dan sesuaikan dengan kapasitas peserta.
              </Text>
            </View>
          </View>

          <View style={styles.stepDivider} />

          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Tentukan Tanggal & Waktu</Text>
              <Text style={styles.stepDesc}>
                Tentukan tanggal kegiatan, jam mulai, jam selesai, serta keperluan acara secara jelas.
              </Text>
            </View>
          </View>

          <View style={styles.stepDivider} />

          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Verifikasi oleh Penjaga Gedung</Text>
              <Text style={styles.stepDesc}>
                Pengajuan akan diperiksa oleh petugas jaga gedung. Pantau status berkala di menu Riwayat.
              </Text>
            </View>
          </View>

          <View style={styles.stepDivider} />

          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>4</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Penggunaan Ruangan</Text>
              <Text style={styles.stepDesc}>
                Setelah disetujui, ruangan dapat digunakan sesuai jadwal. Jagalah kebersihan dan fasilitas kelas.
              </Text>
            </View>
          </View>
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
    padding: 18,
    paddingBottom: 40,
  },
  heroBanner: {
    borderRadius: 16,
    padding: 22,
    marginBottom: 20,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heroTextContainer: {
    flex: 1,
    paddingRight: 14,
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.8,
  },
  heroGreeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  heroSub: {
    fontSize: 13,
    color: '#dbeafe',
    lineHeight: 18,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  heroInfoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  heroInfoStripText: {
    flex: 1,
    fontSize: 12,
    color: '#f0fdf4',
    lineHeight: 16,
  },
  actionRow: {
    gap: 12,
    marginBottom: 22,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 14,
    gap: 14,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  actionIconCirclePrimary: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTitlePrimary: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  actionSubPrimary: {
    fontSize: 12,
    color: '#dbeafe',
    marginTop: 2,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 14,
  },
  actionIconCircleSecondary: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTitleSecondary: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  actionSubSecondary: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1e293b',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  recentList: {
    gap: 12,
    marginBottom: 20,
  },
  recentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  recentTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  recentRoomName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  recentBuildingName: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  recentDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  purposeBox: {
    marginTop: 8,
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
  },
  purposeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 2,
  },
  purposeText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#334155',
    marginTop: 10,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
    maxWidth: 320,
  },
  emptyBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  guideCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2563eb',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  stepDesc: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 17,
  },
  stepDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
    marginLeft: 42,
  },
});

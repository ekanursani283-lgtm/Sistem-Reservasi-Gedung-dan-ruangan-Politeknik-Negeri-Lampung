import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function MahasiswaRiwayatScreen() {
  const router = useRouter();
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [filteredRiwayat, setFilteredRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'semua' | 'menunggu' | 'disetujui' | 'ditolak'>('semua');

  const fetchRiwayat = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) {
        router.replace('/login');
        return;
      }

      const response = await api.get(`/reservasi-mahasiswa/${userId}`);
      const data = response.data?.data || [];
      setRiwayat(data);
      applyFilter(data, activeFilter);
    } catch (error) {
      console.log('Error riwayat mahasiswa:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFilter = (data: any[], filter: 'semua' | 'menunggu' | 'disetujui' | 'ditolak') => {
    if (filter === 'semua') {
      setFilteredRiwayat(data);
    } else {
      setFilteredRiwayat(data.filter((item) => item.status === filter));
    }
  };

  const handleFilterChange = (filter: 'semua' | 'menunggu' | 'disetujui' | 'ditolak') => {
    setActiveFilter(filter);
    applyFilter(riwayat, filter);
  };

  useFocusEffect(
    useCallback(() => {
      fetchRiwayat();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchRiwayat();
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
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const counts = {
    semua: riwayat.length,
    menunggu: riwayat.filter((r) => r.status === 'menunggu').length,
    disetujui: riwayat.filter((r) => r.status === 'disetujui').length,
    ditolak: riwayat.filter((r) => r.status === 'ditolak').length,
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Riwayat Peminjaman</Text>
          <Text style={styles.headerSub}>
            Pantau status persetujuan pengajuan ruangan kelas Anda.
          </Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterSection}>
        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'semua' && styles.filterTabActive]}
          onPress={() => handleFilterChange('semua')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'semua' && styles.filterTabTextActive]}>
            Semua ({counts.semua})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'menunggu' && styles.filterTabActive]}
          onPress={() => handleFilterChange('menunggu')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'menunggu' && styles.filterTabTextActive]}>
            Menunggu ({counts.menunggu})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'disetujui' && styles.filterTabActive]}
          onPress={() => handleFilterChange('disetujui')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'disetujui' && styles.filterTabTextActive]}>
            Disetujui ({counts.disetujui})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, activeFilter === 'ditolak' && styles.filterTabActive]}
          onPress={() => handleFilterChange('ditolak')}
        >
          <Text style={[styles.filterTabText, activeFilter === 'ditolak' && styles.filterTabTextActive]}>
            Ditolak ({counts.ditolak})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Memuat riwayat peminjaman...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRiwayat}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={54} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>
                {activeFilter === 'semua'
                  ? 'Belum Ada Riwayat Peminjaman'
                  : `Tidak ada pengajuan berstatus ${activeFilter}`}
              </Text>
              <Text style={styles.emptySub}>
                {activeFilter === 'semua'
                  ? 'Anda belum pernah mengajukan peminjaman ruangan. Buka tab Peminjaman Ruangan untuk memulai.'
                  : `Pilih filter lain atau ajukan jadwal peminjaman ruangan baru.`}
              </Text>
              {activeFilter === 'semua' && (
                <TouchableOpacity
                  style={styles.btnEmptyAdd}
                  onPress={() => router.push('/(mahasiswa)/pinjam')}
                >
                  <Ionicons name="add-circle" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.btnEmptyAddText}>Pinjam Ruangan Sekarang</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const badge = getStatusBadge(item.status);
            const waktuStr = `${String(item.waktu_mulai).substring(0, 5)} - ${String(item.waktu_selesai).substring(0, 5)} WIB`;

            return (
              <View style={styles.card}>
                {/* Card Header: Ruangan & Badge */}
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.cardTitle}>{item.nama_ruangan}</Text>
                    <Text style={styles.cardSubTitle}>
                      <Ionicons name="business-outline" size={12} color="#64748b" /> {item.nama_gedung || 'Gedung Kuliah'}
                      {item.lantai ? ` • Lantai ${item.lantai}` : ''}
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

                {/* Info Jadwal Waktu */}
                <View style={styles.infoBox}>
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={15} color="#2563eb" />
                    <Text style={styles.infoLabel}>Tanggal:</Text>
                    <Text style={styles.infoValue}>{formatTanggal(item.tanggal)}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={15} color="#2563eb" />
                    <Text style={styles.infoLabel}>Waktu:</Text>
                    <Text style={styles.infoValue}>{waktuStr}</Text>
                  </View>
                </View>

                {/* Keperluan */}
                <View style={styles.purposeContainer}>
                  <Text style={styles.purposeTitle}>Keperluan Kegiatan:</Text>
                  <Text style={styles.purposeText}>{item.tujuan || '-'}</Text>
                </View>

                {/* Alasan Penolakan Jika Ada */}
                {item.status === 'ditolak' && (
                  <View style={styles.rejectionBox}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <Ionicons name="alert-circle" size={16} color="#dc2626" />
                      <Text style={styles.rejectionTitle}>Catatan / Alasan Penolakan:</Text>
                    </View>
                    <Text style={styles.rejectionText}>
                      {item.alasan_penolakan || 'Ruangan bentrok dengan jadwal perkuliahan lain atau sedang dalam pemeliharaan.'}
                    </Text>
                  </View>
                )}

                {/* Status Notice Sesuai Hasil */}
                {item.status === 'disetujui' && (
                  <View style={styles.approvedNotice}>
                    <Ionicons name="checkmark-done" size={15} color="#059669" />
                    <Text style={styles.approvedNoticeText}>
                      Pengajuan disetujui. Silakan hadir tepat waktu dan jaga fasilitas kelas dengan baik.
                    </Text>
                  </View>
                )}

                {item.status === 'menunggu' && (
                  <View style={styles.pendingNotice}>
                    <Ionicons name="hourglass-outline" size={14} color="#d97706" />
                    <Text style={styles.pendingNoticeText}>
                      Menunggu peninjauan oleh penjaga gedung. Silakan cek status secara berkala.
                    </Text>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerSub: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 3,
  },
  filterSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 8,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  filterTabActive: {
    backgroundColor: '#2563eb',
  },
  filterTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardSubTitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 3,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  infoBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    width: 60,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  purposeContainer: {
    paddingTop: 4,
    marginBottom: 10,
  },
  purposeTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 2,
  },
  purposeText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  rejectionBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
    marginTop: 4,
  },
  rejectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#b91c1c',
  },
  rejectionText: {
    fontSize: 12,
    color: '#dc2626',
    lineHeight: 16,
  },
  approvedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  approvedNoticeText: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '600',
    flex: 1,
  },
  pendingNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fffbeb',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  pendingNoticeText: {
    fontSize: 11,
    color: '#b45309',
    fontWeight: '600',
    flex: 1,
  },
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748b',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#334155',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 18,
  },
  btnEmptyAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 6,
  },
  btnEmptyAddText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});

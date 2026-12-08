import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  Modal,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function MahasiswaPinjamScreen() {
  const router = useRouter();

  const [ruanganList, setRuanganList] = useState<any[]>([]);
  const [filteredRuangan, setFilteredRuangan] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGedungFilter, setSelectedGedungFilter] = useState('Semua');

  // Modal Form Peminjaman State
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRuangan, setSelectedRuangan] = useState<any>(null);
  const [tanggal, setTanggal] = useState('');
  const [waktuMulai, setWaktuMulai] = useState('08:00');
  const [waktuSelesai, setWaktuSelesai] = useState('10:00');
  const [tujuan, setTujuan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Daftar gedung unik untuk filter chips
  const [gedungOptions, setGedungOptions] = useState<string[]>(['Semua']);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ruangan');
      const list = res.data?.data || [];
      setRuanganList(list);
      setFilteredRuangan(list);

      // Ekstrak nama gedung unik
      const uniqueGedung: string[] = Array.from(new Set(list.map((r: any) => r.nama_gedung || 'Lainnya')));
      setGedungOptions(['Semua', ...uniqueGedung]);
    } catch (error) {
      console.log('Error fetch ruangan:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();

    // Default tanggal ke hari ini dalam format YYYY-MM-DD
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setTanggal(`${yyyy}-${mm}-${dd}`);
  }, []);

  // Filter pencarian dan gedung
  useEffect(() => {
    let result = ruanganList;

    if (selectedGedungFilter !== 'Semua') {
      result = result.filter((r) => r.nama_gedung === selectedGedungFilter);
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.nama_ruangan.toLowerCase().includes(q) ||
          (r.nama_gedung && r.nama_gedung.toLowerCase().includes(q)) ||
          (r.lantai && r.lantai.toLowerCase().includes(q))
      );
    }

    setFilteredRuangan(result);
  }, [searchQuery, selectedGedungFilter, ruanganList]);

  const handleOpenModal = (ruangan: any) => {
    setSelectedRuangan(ruangan);
    setTujuan('');
    setModalVisible(true);
  };

  const handleQuickSlot = (mulai: string, selesai: string) => {
    setWaktuMulai(mulai);
    setWaktuSelesai(selesai);
  };

  const showAlert = (title: string, msg: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(`${title}: ${msg}`);
    } else {
      Alert.alert(title, msg);
    }
  };

  const handleSubmitPeminjaman = async () => {
    if (!tanggal || !tanggal.trim()) {
      showAlert('Peringatan', 'Silakan pilih atau masukkan tanggal peminjaman (YYYY-MM-DD).');
      return;
    }
    if (!waktuMulai || !waktuSelesai) {
      showAlert('Peringatan', 'Jam mulai dan jam selesai peminjaman wajib diisi.');
      return;
    }
    if (waktuSelesai <= waktuMulai) {
      showAlert('Peringatan', 'Jam selesai harus lebih lambat dari jam mulai.');
      return;
    }
    if (!tujuan || !tujuan.trim()) {
      showAlert('Peringatan', 'Silakan isi keperluan / tujuan peminjaman ruangan.');
      return;
    }

    const userId = await AsyncStorage.getItem('user_id');
    if (!userId) {
      showAlert('Sesi Habis', 'Sesi login Anda telah berakhir. Silakan login kembali.');
      router.replace('/login');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        user_id: Number(userId),
        ruangan_id: selectedRuangan.id,
        tanggal: tanggal.trim(),
        waktu_mulai: waktuMulai.trim().length === 5 ? `${waktuMulai}:00` : waktuMulai,
        waktu_selesai: waktuSelesai.trim().length === 5 ? `${waktuSelesai}:00` : waktuSelesai,
        tujuan: tujuan.trim(),
      };

      const res = await api.post('/reservasi', payload);
      if (res.data?.status === 200 || res.status === 200) {
        setModalVisible(false);
        showAlert(
          'Sukses Mengajukan',
          `Pengajuan peminjaman untuk ${selectedRuangan.nama_ruangan} berhasil dikirim! Menunggu konfirmasi penjaga gedung.`
        );
        // Arahkan ke tab riwayat
        router.push('/(mahasiswa)/riwayat');
      } else {
        showAlert('Gagal', res.data?.message || 'Gagal mengirim pengajuan peminjaman.');
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Terjadi kesalahan saat menyimpan reservasi.';
      showAlert('Gagal Mengajukan', errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* ==================== 1. HEADER HALAMAN ==================== */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Peminjaman Ruangan Kelas</Text>
          <Text style={styles.headerSub}>
            Pilih ruangan kelas yang tersedia dan ajukan jadwal peminjaman Anda.
          </Text>
        </View>
      </View>

      {/* ==================== 2. SEARCH & FILTER SECTION ==================== */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#64748b" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari nama ruangan, gedung, atau lantai..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Gedung Horizontal Scroll */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {gedungOptions.map((gedung) => {
            const isSelected = selectedGedungFilter === gedung;
            return (
              <TouchableOpacity
                key={gedung}
                style={[styles.filterChip, isSelected && styles.filterChipActive]}
                onPress={() => setSelectedGedungFilter(gedung)}
              >
                <Text
                  style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}
                >
                  {gedung}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ==================== 3. DAFTAR RUANGAN KELAS ==================== */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Memuat daftar ruangan kelas...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRuangan}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="business-outline" size={50} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>Ruangan Tidak Ditemukan</Text>
              <Text style={styles.emptySub}>
                Coba gunakan kata kunci pencarian lain atau pilih filter gedung 'Semua'.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.roomCard}>
              <View style={styles.roomIconBox}>
                <Ionicons name="easel-outline" size={26} color="#2563eb" />
              </View>

              <View style={styles.roomInfo}>
                <View style={styles.roomHeaderRow}>
                  <Text style={styles.roomName}>{item.nama_ruangan}</Text>
                  <View style={styles.availableBadge}>
                    <Text style={styles.availableBadgeText}>Tersedia</Text>
                  </View>
                </View>

                <Text style={styles.buildingName}>
                  <Ionicons name="business" size={12} color="#64748b" /> {item.nama_gedung || 'Gedung Kuliah'}
                </Text>

                <View style={styles.roomMetaRow}>
                  <View style={styles.metaBadge}>
                    <Ionicons name="layers-outline" size={12} color="#475569" />
                    <Text style={styles.metaText}>{item.lantai || 'Lantai 1'}</Text>
                  </View>

                  <View style={styles.metaBadge}>
                    <Ionicons name="people-outline" size={12} color="#475569" />
                    <Text style={styles.metaText}>{item.kapasitas || 40} Kursi</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.btnPinjam}
                activeOpacity={0.8}
                onPress={() => handleOpenModal(item)}
              >
                <Text style={styles.btnPinjamText}>Pinjam</Text>
                <Ionicons name="arrow-forward" size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* ==================== 4. MODAL FORM PENGAJUAN PEMINJAMAN ==================== */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Form Peminjaman Ruangan</Text>
                <Text style={styles.modalSub}>
                  {selectedRuangan?.nama_ruangan} • {selectedRuangan?.nama_gedung}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
              {/* Info Kapasitas & Gedung */}
              <View style={styles.modalInfoBanner}>
                <Ionicons name="information-circle-outline" size={18} color="#2563eb" />
                <Text style={styles.modalInfoText}>
                  Kapasitas maksimum: {selectedRuangan?.kapasitas || 40} orang • {selectedRuangan?.lantai || 'Lantai 1'}
                </Text>
              </View>

              {/* 1. Tanggal Peminjaman */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Tanggal Peminjaman <Text style={{ color: '#dc2626' }}>*</Text>
                </Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="calendar-outline" size={18} color="#64748b" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="YYYY-MM-DD (Contoh: 2026-11-25)"
                    value={tanggal}
                    onChangeText={setTanggal}
                  />
                </View>
                <Text style={styles.inputHelper}>Format tanggal: Tahun-Bulan-Hari (YYYY-MM-DD)</Text>
              </View>

              {/* 2. Pilihan Waktu Cepat (Quick Slots) */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Pilihan Jam Kuliah Standar:</Text>
                <View style={styles.slotRow}>
                  {[
                    { label: '08:00 - 10:00', start: '08:00', end: '10:00' },
                    { label: '10:00 - 12:00', start: '10:00', end: '12:00' },
                    { label: '13:00 - 15:00', start: '13:00', end: '15:00' },
                    { label: '15:00 - 17:00', start: '15:00', end: '17:00' },
                  ].map((slot) => {
                    const isSlotActive = waktuMulai === slot.start && waktuSelesai === slot.end;
                    return (
                      <TouchableOpacity
                        key={slot.label}
                        style={[styles.slotChip, isSlotActive && styles.slotChipActive]}
                        onPress={() => handleQuickSlot(slot.start, slot.end)}
                      >
                        <Text
                          style={[styles.slotChipText, isSlotActive && styles.slotChipTextActive]}
                        >
                          {slot.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* 3. Input Jam Manual */}
              <View style={styles.timeRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Jam Mulai</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="time-outline" size={18} color="#64748b" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="08:00"
                      value={waktuMulai}
                      onChangeText={setWaktuMulai}
                    />
                  </View>
                </View>

                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Jam Selesai</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="time-outline" size={18} color="#64748b" style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="10:00"
                      value={waktuSelesai}
                      onChangeText={setWaktuSelesai}
                    />
                  </View>
                </View>
              </View>

              {/* 4. Keperluan / Tujuan Peminjaman */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Keperluan / Agenda Peminjaman <Text style={{ color: '#dc2626' }}>*</Text>
                </Text>
                <TextInput
                  style={styles.textArea}
                  placeholder="Contoh: Perkuliahan pengganti mata kuliah Pemrograman Berbasis Mobile, Diskusi Kelompok Tugas Akhir, atau Rapat Himpunan Mahasiswa..."
                  placeholderTextColor="#94a3b8"
                  value={tujuan}
                  onChangeText={setTujuan}
                  multiline={true}
                  numberOfLines={4}
                />
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setModalVisible(false)}
                disabled={submitting}
              >
                <Text style={styles.btnCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSubmit}
                onPress={handleSubmitPeminjaman}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="paper-plane" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.btnSubmitText}>Kirim Pengajuan</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 12,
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
  searchSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
  },
  filterScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 40,
  },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  roomIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  roomInfo: {
    flex: 1,
  },
  roomHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  roomName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  availableBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  availableBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  buildingName: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 6,
  },
  roomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metaText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  btnPinjam: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  btnPinjamText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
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
    maxWidth: 280,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalSub: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '600',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  modalInfoText: {
    fontSize: 12,
    color: '#1e40af',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
  },
  inputHelper: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  slotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  slotChipActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  slotChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  slotChipTextActive: {
    color: '#1e40af',
    fontWeight: '700',
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  textArea: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
    color: '#0f172a',
    textAlignVertical: 'top',
    minHeight: 80,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 6,
  },
  btnCancel: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  btnCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  btnSubmit: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});

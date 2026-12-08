import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function ReservasiPenjaga() {
  const [reservasi, setReservasi] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [alasan, setAlasan] = useState('');

  const fetchReservasi = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (userId) {
        const response = await api.get(`/reservasi-penjaga/${userId}`);
        setReservasi(response.data.data);
      }
    } catch (error) {
      console.log('Gagal ambil data:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchReservasi();
    }, [])
  );

  const handleUpdateStatus = async (id: number, status: string, alasanPenolakan: string | null = null) => {
    try {
      await api.put(`/reservasi/${id}/status`, { status, alasan_penolakan: alasanPenolakan });
      Alert.alert('Sukses', `Reservasi telah di-${status}`);
      setModalVisible(false);
      setAlasan('');
      fetchReservasi(); 
    } catch (error) {
      Alert.alert('Gagal', 'Terjadi kesalahan sistem');
    }
  };

  const openTolakModal = (id: number) => {
    setSelectedId(id);
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Verifikasi Pengajuan</Text>
        <Text style={styles.subtitle}>Daftar permintaan reservasi masuk.</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#10b981" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={reservasi}
          keyExtractor={(item: any) => item.id.toString()}
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="checkmark-done-circle-outline" size={60} color="#cbd5e1" />
              <Text style={{ textAlign: 'center', marginTop: 10, color: '#64748b' }}>Belum ada pengajuan reservasi masuk.</Text>
            </View>
          }
          renderItem={({ item }: any) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.nama_mahasiswa}</Text>
                  <Text style={styles.cardSubTitle}>{item.nama_ruangan} • {item.nama_gedung}</Text>
                </View>
                <View style={[styles.badge, 
                  { backgroundColor: item.status === 'menunggu' ? '#fffbeb' : item.status === 'disetujui' ? '#ecfdf5' : '#fef2f2' }]}>
                  <Text style={{ fontSize: 11, fontWeight: 'bold', color: item.status === 'menunggu' ? '#d97706' : item.status === 'disetujui' ? '#059669' : '#dc2626' }}>
                    {item.status.toUpperCase()}
                  </Text>
                </View>
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={16} color="#64748b" />
                <Text style={styles.detailText}>{item.tanggal.split('T')[0]}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="time-outline" size={16} color="#64748b" />
                <Text style={styles.detailText}>{item.waktu_mulai} - {item.waktu_selesai}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="document-text-outline" size={16} color="#64748b" />
                <Text style={styles.detailText}>{item.tujuan}</Text>
              </View>

              {item.status === 'menunggu' && (
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.btnReject} onPress={() => openTolakModal(item.id)}>
                    <Ionicons name="close-circle" size={18} color="#dc2626" style={{ marginRight: 4 }} />
                    <Text style={styles.btnRejectText}>Tolak</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnApprove} onPress={() => handleUpdateStatus(item.id, 'disetujui')}>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginRight: 4 }} />
                    <Text style={styles.btnApproveText}>Setujui</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}

      {/* Modal Penolakan */}
      <Modal visible={modalVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconBox}>
              <Ionicons name="warning" size={30} color="#dc2626" />
            </View>
            <Text style={styles.modalTitle}>Alasan Penolakan</Text>
            <Text style={styles.modalSub}>Berikan alasan yang jelas agar mahasiswa mengerti.</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Contoh: Ruangan sedang dipakai untuk ujian."
              placeholderTextColor="#94a3b8"
              value={alasan}
              onChangeText={setAlasan}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalVisible(false)}>
                <Text style={{ color: '#64748b', fontWeight: 'bold' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnKirim} onPress={() => handleUpdateStatus(selectedId!, 'ditolak', alasan)}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Kirim Penolakan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { marginTop: 20, marginBottom: 24 },
  title: { fontSize: 24, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  
  emptyBox: { alignItems: 'center', marginTop: 60, opacity: 0.7 },
  
  card: { 
    backgroundColor: '#ffffff', 
    borderRadius: 20, 
    padding: 20, 
    marginBottom: 16, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 12, 
    elevation: 3 
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  cardSubTitle: { fontSize: 13, color: '#64748b', marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  
  divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  detailText: { fontSize: 14, color: '#475569', marginLeft: 8, flex: 1 },
  
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, gap: 10 },
  btnReject: { flex: 1, flexDirection: 'row', backgroundColor: '#fef2f2', paddingVertical: 12, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fecaca' },
  btnRejectText: { color: '#dc2626', fontWeight: 'bold', fontSize: 14 },
  btnApprove: { flex: 1, flexDirection: 'row', backgroundColor: '#10b981', paddingVertical: 12, borderRadius: 12, justifyContent: 'center', alignItems: 'center', shadowColor: '#10b981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 4 },
  btnApproveText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#ffffff', padding: 24, borderRadius: 24, alignItems: 'center' },
  modalIconBox: { width: 60, height: 60, backgroundColor: '#fee2e2', borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginBottom: 8 },
  modalSub: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 20 },
  modalInput: { width: '100%', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, padding: 16, height: 100, textAlignVertical: 'top', marginBottom: 20, backgroundColor: '#f8fafc' },
  modalActions: { flexDirection: 'row', width: '100%', gap: 12 },
  btnCancel: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center' },
  btnKirim: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: '#dc2626', alignItems: 'center', shadowColor: '#dc2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 4 }
});
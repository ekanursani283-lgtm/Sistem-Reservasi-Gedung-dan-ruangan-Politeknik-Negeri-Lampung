import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function KelolaRuanganScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [ruangan, setRuangan] = useState([]);
  const [loading, setLoading] = useState(true);

  // State Modal
  const [modalTambah, setModalTambah] = useState(false);
  const [modalEdit, setModalEdit] = useState(false);
  
  // State Form
  const [editId, setEditId] = useState<number | null>(null);
  const [namaRuangan, setNamaRuangan] = useState('');
  const [lantai, setLantai] = useState('');
  const [kapasitas, setKapasitas] = useState('');

  const fetchRuangan = async () => {
    try {
      const response = await api.get(`/ruangan/${params.gedung_id}`);
      setRuangan(response.data.data);
    } catch (error) {
      console.log('Gagal ambil data ruangan:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchRuangan(); }, []));

  const handleSimpan = async () => {
    if (!namaRuangan || !lantai || !kapasitas) return Alert.alert('Error', 'Semua kolom wajib diisi!');
    try {
      if (modalEdit) {
        await api.put(`/ruangan/${editId}`, { nama_ruangan: namaRuangan, lantai, kapasitas: parseInt(kapasitas) });
        Alert.alert('Sukses', 'Ruangan berhasil diupdate!');
      } else {
        await api.post('/ruangan', { gedung_id: params.gedung_id, nama_ruangan: namaRuangan, lantai, kapasitas: parseInt(kapasitas) });
        Alert.alert('Sukses', 'Ruangan berhasil ditambahkan!');
      }
      setModalTambah(false); setModalEdit(false);
      setNamaRuangan(''); setLantai(''); setKapasitas(''); setEditId(null);
      fetchRuangan();
    } catch (error: any) {
      Alert.alert('Gagal', 'Terjadi kesalahan saat menyimpan ruangan');
    }
  };

  const handleHapus = (id: number) => {
    Alert.alert('Hapus Ruangan', 'Yakin ingin menghapus ruangan ini?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
          try {
            await api.delete(`/ruangan/${id}`);
            fetchRuangan();
          } catch (error) { Alert.alert('Gagal', 'Gagal menghapus'); }
        }
      }
    ]);
  };

  const openEdit = (item: any) => {
    setEditId(item.id); setNamaRuangan(item.nama_ruangan); setLantai(item.lantai); setKapasitas(item.kapasitas.toString());
    setModalEdit(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Kelola Ruangan</Text>
          <Text style={styles.subtitle}>{params.nama_gedung}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.btnTambah} onPress={() => { setNamaRuangan(''); setLantai(''); setKapasitas(''); setModalTambah(true); }}>
        <Ionicons name="add-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.btnText}>Tambah Ruangan Baru</Text>
      </TouchableOpacity>

      {loading ? <ActivityIndicator size="large" color="#10b981" style={{ marginTop: 20 }} /> : (
        <FlatList
          data={ruangan}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>Belum ada ruangan. Silakan tambah.</Text>}
          renderItem={({ item }: any) => (
            <View style={styles.card}>
              <View style={styles.iconBox}>
                <Ionicons name="key-outline" size={22} color="#9333ea" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.nama_ruangan}</Text>
                <Text style={styles.cardDesc}>{item.lantai} • Kapasitas: {item.kapasitas} Org</Text>
              </View>
              
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.btnIconEdit} onPress={() => openEdit(item)}>
                  <Ionicons name="pencil" size={16} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnIconHapus} onPress={() => handleHapus(item.id)}>
                  <Ionicons name="trash" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Modal Tambah & Edit */}
      <Modal visible={modalTambah || modalEdit} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{modalEdit ? 'Edit Ruangan' : 'Tambah Ruangan Baru'}</Text>
            
            <Text style={styles.label}>Nama Ruangan</Text>
            <TextInput style={styles.input} placeholder="Cth: Ruang 3.11" value={namaRuangan} onChangeText={setNamaRuangan} />
            
            <Text style={styles.label}>Lantai</Text>
            <TextInput style={styles.input} placeholder="Cth: Lantai 3" value={lantai} onChangeText={setLantai} />
            
            <Text style={styles.label}>Kapasitas (Orang)</Text>
            <TextInput style={styles.input} placeholder="Cth: 40" keyboardType="numeric" value={kapasitas} onChangeText={setKapasitas} />
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => { setModalTambah(false); setModalEdit(false); }}><Text style={styles.btnCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSimpan} onPress={handleSimpan}><Text style={styles.btnSimpanText}>Simpan</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 20 },
  backBtn: { width: 44, height: 44, backgroundColor: '#ffffff', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16, elevation: 2 },
  title: { fontSize: 22, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 2 },
  
  btnTambah: { flexDirection: 'row', backgroundColor: '#10b981', padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 20, shadowColor: '#10b981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', padding: 16, borderRadius: 20, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  iconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#f3e8ff', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  cardDesc: { fontSize: 13, color: '#64748b', marginTop: 4 },
  
  actionRow: { flexDirection: 'row', gap: 8 },
  btnIconEdit: { backgroundColor: '#f59e0b', padding: 10, borderRadius: 10 },
  btnIconHapus: { backgroundColor: '#ef4444', padding: 10, borderRadius: 10 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#ffffff', padding: 24, borderRadius: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginBottom: 16, textAlign: 'center' },
  
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, marginBottom: 16, color: '#1e293b' },
  
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  btnCancel: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#f1f5f9' },
  btnCancelText: { color: '#64748b', fontWeight: 'bold' },
  btnSimpan: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#10b981' },
  btnSimpanText: { color: '#fff', fontWeight: 'bold' }
});
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../api/axios';

export default function KelolaGedungScreen() {
  const router = useRouter();
  const [gedung, setGedung] = useState([]);
  const [loading, setLoading] = useState(true);
  const [penjagaId, setPenjagaId] = useState<number | null>(null);

  // State Modal Gedung
  const [modalGedung, setModalGedung] = useState(false);
  const [namaGedung, setNamaGedung] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [jumlahLantai, setJumlahLantai] = useState('');

  // State Modal Ruangan (Otomatis setelah tambah gedung)
  const [modalRuangan, setModalRuangan] = useState(false);
  const [selectedGedungId, setSelectedGedungId] = useState<number | null>(null);
  const [namaGedungAktif, setNamaGedungAktif] = useState('');
  const [namaRuangan, setNamaRuangan] = useState('');
  const [lantai, setLantai] = useState('');
  const [kapasitas, setKapasitas] = useState('');

  const fetchGedung = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      setPenjagaId(userId ? parseInt(userId) : null);
      
      if (userId) {
        const response = await api.get(`/gedung-penjaga/${userId}`);
        setGedung(response.data.data);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchGedung(); }, []));

  const handleTambahGedung = async () => {
    if (!namaGedung || !jumlahLantai) return Alert.alert('Error', 'Nama dan Jumlah Lantai wajib diisi!');
    if (!penjagaId) return Alert.alert('Error', 'Sesi login tidak valid. Silakan logout dan login ulang.');

    try {
      const response = await api.post('/gedung', { 
        nama_gedung: namaGedung, 
        deskripsi, 
        jumlah_lantai: parseInt(jumlahLantai), 
        penjaga_id: penjagaId 
      });

      Alert.alert('Sukses', 'Gedung berhasil ditambahkan! Lanjut isi ruangan pertamanya.');
      setModalGedung(false); 
      openTambahRuangan(response.data.id, namaGedung);
      setNamaGedung(''); setDeskripsi(''); setJumlahLantai('');
      fetchGedung();
    } catch (error: any) { 
      Alert.alert('Gagal Menyimpan', error.response?.data?.error || 'Terjadi kesalahan sistem'); 
    }
  };

  const handleTambahRuangan = async () => {
    if (!namaRuangan || !lantai || !kapasitas) return Alert.alert('Error', 'Semua kolom ruangan wajib diisi!');
    try {
      await api.post('/ruangan', { 
        gedung_id: selectedGedungId, 
        nama_ruangan: namaRuangan, 
        lantai, 
        kapasitas: parseInt(kapasitas) 
      });
      Alert.alert('Sukses', 'Ruangan berhasil ditambahkan!');
      setModalRuangan(false); 
      setNamaRuangan(''); setLantai(''); setKapasitas('');
    } catch (error: any) { 
      Alert.alert('Gagal', 'Terjadi kesalahan saat menambah ruangan'); 
    }
  };

  const openTambahRuangan = (id: number, namaGedung: string) => {
    setSelectedGedungId(id);
    setNamaGedungAktif(namaGedung);
    setModalRuangan(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Kelola Gedung</Text>
        <Text style={styles.subtitle}>Daftar gedung yang Anda kelola.</Text>
      </View>

      <TouchableOpacity style={styles.btnTambahGedung} onPress={() => setModalGedung(true)}>
        <Ionicons name="add-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.btnText}>Tambah Gedung Baru</Text>
      </TouchableOpacity>

      {loading ? <ActivityIndicator size="large" color="#10b981" style={{ marginTop: 20 }} /> : (
        <FlatList
          data={gedung}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>Anda belum mengelola gedung apapun.</Text>}
          renderItem={({ item }: any) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBox}>
                  <Ionicons name="business" size={24} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.nama_gedung}</Text>
                  <Text style={styles.cardDesc} numberOfLines={1}>{item.deskripsi || 'Tanpa deskripsi'}</Text>
                </View>
                <View style={styles.badgeLantai}>
                  <Text style={styles.badgeText}>{item.jumlah_lantai} Lantai</Text>
                </View>
              </View>
              
              <TouchableOpacity 
                style={styles.btnKelolaRuangan} 
                onPress={() => router.push({ pathname: '/kelola-ruangan', params: { gedung_id: item.id, nama_gedung: item.nama_gedung } })}
              >
                <Ionicons name="settings-outline" size={18} color="#1e3a8a" style={{ marginRight: 6 }} />
                <Text style={styles.btnKelolaText}>Kelola Ruangan</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Modal Tambah Gedung */}
      <Modal visible={modalGedung} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Tambah Gedung Baru</Text>
            
            <Text style={styles.label}>Nama Gedung</Text>
            <TextInput style={styles.input} placeholder="Cth: Gedung GKB" value={namaGedung} onChangeText={setNamaGedung} />
            
            <Text style={styles.label}>Deskripsi Singkat</Text>
            <TextInput style={styles.input} placeholder="Cth: Gedung perkuliahan utama" value={deskripsi} onChangeText={setDeskripsi} />
            
            <Text style={styles.label}>Jumlah Lantai</Text>
            <TextInput style={styles.input} placeholder="Cth: 3" keyboardType="numeric" value={jumlahLantai} onChangeText={setJumlahLantai} />
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalGedung(false)}><Text style={styles.btnCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSimpan} onPress={handleTambahGedung}><Text style={styles.btnSimpanText}>Simpan Gedung</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Tambah Ruangan Otomatis */}
      <Modal visible={modalRuangan} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconBox}>
              <Ionicons name="enter-outline" size={30} color="#059669" />
            </View>
            <Text style={styles.modalTitle}>Tambah Ruangan Pertama</Text>
            <Text style={styles.modalSub}>Gedung: <Text style={{fontWeight: 'bold', color: '#1e293b'}}>{namaGedungAktif}</Text></Text>
            
            <Text style={styles.label}>Nama Ruangan</Text>
            <TextInput style={styles.input} placeholder="Cth: Ruang 3.11" value={namaRuangan} onChangeText={setNamaRuangan} />
            
            <Text style={styles.label}>Lantai</Text>
            <TextInput style={styles.input} placeholder="Cth: Lantai 3" value={lantai} onChangeText={setLantai} />
            
            <Text style={styles.label}>Kapasitas</Text>
            <TextInput style={styles.input} placeholder="Cth: 40" keyboardType="numeric" value={kapasitas} onChangeText={setKapasitas} />
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalRuangan(false)}><Text style={styles.btnCancelText}>Nanti Saja</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSimpan} onPress={handleTambahRuangan}><Text style={styles.btnSimpanText}>Simpan Ruangan</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { marginTop: 20, marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  
  btnTambahGedung: { flexDirection: 'row', backgroundColor: '#10b981', padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 20, shadowColor: '#10b981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  card: { backgroundColor: '#ffffff', padding: 16, borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#ecfdf5', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  cardDesc: { fontSize: 13, color: '#64748b', marginTop: 2 },
  badgeLantai: { backgroundColor: '#eff6ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: 'bold', color: '#1e3a8a' },
  
  btnKelolaRuangan: { flexDirection: 'row', backgroundColor: '#f8fafc', padding: 12, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  btnKelolaText: { color: '#1e3a8a', fontWeight: 'bold', fontSize: 14 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#ffffff', padding: 24, borderRadius: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginBottom: 16, textAlign: 'center' },
  modalSub: { fontSize: 14, color: '#64748b', marginBottom: 16, textAlign: 'center' },
  modalIconBox: { width: 60, height: 60, backgroundColor: '#ecfdf5', borderRadius: 30, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 12 },
  
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, marginBottom: 16, color: '#1e293b' },
  
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  btnCancel: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#f1f5f9' },
  btnCancelText: { color: '#64748b', fontWeight: 'bold' },
  btnSimpan: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#10b981' },
  btnSimpanText: { color: '#fff', fontWeight: 'bold' }
});
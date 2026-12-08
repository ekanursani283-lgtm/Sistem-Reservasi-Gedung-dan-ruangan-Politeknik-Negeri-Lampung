import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function KelolaUserScreen() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'mahasiswa' | 'penjaga'>('mahasiswa');

  // State Modal Tambah
  const [modalTambah, setModalTambah] = useState(false);
  const [namaBaru, setNamaBaru] = useState('');
  const [emailBaru, setEmailBaru] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [loadingSimpan, setLoadingSimpan] = useState(false);

  // State Modal Edit
  const [modalEdit, setModalEdit] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data.data);
    } catch (error) {
      console.log('Gagal ambil data user:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchUsers(); }, []));

  const filteredUsers = users.filter((u: any) => u.role === activeTab);

  const handleHapus = (id: number, role: string) => {
    if (role === 'admin') return Alert.alert('Ditolak', 'Akun Admin tidak boleh dihapus!');
    Alert.alert('Hapus Akun', 'Yakin ingin menghapus akun ini secara permanen?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
          try {
            await api.delete(`/users/${id}`);
            Alert.alert('Sukses', 'Akun berhasil dihapus');
            fetchUsers();
          } catch (error) { Alert.alert('Gagal', 'Gagal menghapus akun'); }
        }
      }
    ]);
  };

  const handleTambahPenjaga = async () => {
    if (!namaBaru || !emailBaru || !passwordBaru) return Alert.alert('Error', 'Semua kolom wajib diisi!');
    setLoadingSimpan(true);
    try {
      const response = await api.post('/tambah-penjaga', { nama: namaBaru, email: emailBaru, password: passwordBaru });
      Alert.alert('Sukses', response.data.message);
      setModalTambah(false);
      setNamaBaru(''); setEmailBaru(''); setPasswordBaru('');
      fetchUsers();
    } catch (error: any) {
      Alert.alert('Gagal', error.response?.data?.message || 'Terjadi kesalahan sistem');
    } finally { setLoadingSimpan(false); }
  };

  const openEdit = (item: any) => {
    setEditId(item.id); setEditNama(item.nama); setEditEmail(item.email); setEditPassword('');
    setModalEdit(true);
  };

  const handleSimpanEdit = async () => {
    if (!editNama || !editEmail) return Alert.alert('Error', 'Nama dan Email wajib diisi!');
    try {
      await api.put(`/users/${editId}`, { nama: editNama, email: editEmail, password: editPassword });
      Alert.alert('Sukses', 'Data akun berhasil diperbarui!');
      setModalEdit(false);
      fetchUsers();
    } catch (error: any) { Alert.alert('Gagal', 'Terjadi kesalahan saat update data'); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#1e293b" /></TouchableOpacity>
        <Text style={styles.title}>Kelola Akun</Text>
      </View>

      {/* TAB FILTER AESTHETIC */}
      <View style={styles.tabContainer}>
        <TouchableOpacity style={[styles.tabButton, activeTab === 'mahasiswa' && styles.tabActive]} onPress={() => setActiveTab('mahasiswa')}>
          <Text style={[styles.tabText, activeTab === 'mahasiswa' && styles.tabTextActive]}>Mahasiswa</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabButton, activeTab === 'penjaga' && styles.tabActive]} onPress={() => setActiveTab('penjaga')}>
          <Text style={[styles.tabText, activeTab === 'penjaga' && styles.tabTextActive]}>Penjaga Gedung</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'penjaga' && (
        <TouchableOpacity style={styles.btnTambah} onPress={() => setModalTambah(true)}>
          <Ionicons name="add-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.btnTambahText}>Buat Akun Penjaga</Text>
        </TouchableOpacity>
      )}

      {loading ? <ActivityIndicator size="large" color="#4c1d95" style={{ marginTop: 20 }} /> : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>Belum ada akun {activeTab}.</Text>}
          renderItem={({ item }: any) => (
            <View style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.nama.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.nama}</Text>
                <Text style={styles.cardDesc}>{item.email}</Text>
              </View>
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.btnIconEdit} onPress={() => openEdit(item)}>
                  <Ionicons name="pencil" size={16} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnIconHapus} onPress={() => handleHapus(item.id, item.role)}>
                  <Ionicons name="trash" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Modal Tambah Penjaga */}
      <Modal visible={modalTambah} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Buat Akun Penjaga</Text>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput style={styles.input} placeholder="Cth: Pak Joko" value={namaBaru} onChangeText={setNamaBaru} />
            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} placeholder="Cth: joko@polinela.ac.id" value={emailBaru} onChangeText={setEmailBaru} keyboardType="email-address" autoCapitalize="none" />
            <Text style={styles.label}>Password</Text>
            <TextInput style={styles.input} placeholder="Cth: 12345" value={passwordBaru} onChangeText={setPasswordBaru} />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalTambah(false)}><Text style={styles.btnCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSimpan} onPress={handleTambahPenjaga} disabled={loadingSimpan}>
                <Text style={styles.btnSimpanText}>{loadingSimpan ? '...' : 'Simpan'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Edit User */}
      <Modal visible={modalEdit} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Data Akun</Text>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput style={styles.input} placeholder="Nama" value={editNama} onChangeText={setEditNama} />
            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} placeholder="Email" value={editEmail} onChangeText={setEditEmail} keyboardType="email-address" autoCapitalize="none" />
            <Text style={styles.label}>Password Baru (Opsional)</Text>
            <TextInput style={styles.input} placeholder="Kosongkan jika tidak diganti" value={editPassword} onChangeText={setEditPassword} />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalEdit(false)}><Text style={styles.btnCancelText}>Batal</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnSimpan} onPress={handleSimpanEdit}><Text style={styles.btnSimpanText}>Simpan</Text></TouchableOpacity>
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
  
  tabContainer: { flexDirection: 'row', backgroundColor: '#e2e8f0', padding: 4, borderRadius: 12, marginBottom: 20 },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  tabTextActive: { color: '#4c1d95', fontWeight: 'bold' },

  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', padding: 16, borderRadius: 20, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#f3e8ff', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { fontSize: 20, fontWeight: 'bold', color: '#4c1d95' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  cardDesc: { fontSize: 13, color: '#64748b', marginTop: 2 },
  
  actionRow: { flexDirection: 'row', gap: 8 },
  btnIconEdit: { backgroundColor: '#f59e0b', padding: 10, borderRadius: 10 },
  btnIconHapus: { backgroundColor: '#ef4444', padding: 10, borderRadius: 10 },

  btnTambah: { flexDirection: 'row', backgroundColor: '#4c1d95', padding: 14, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 16, shadowColor: '#4c1d95', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnTambahText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#ffffff', padding: 24, borderRadius: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1e293b', marginBottom: 16, textAlign: 'center' },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, marginBottom: 16, color: '#1e293b' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  btnCancel: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#f1f5f9' },
  btnCancelText: { color: '#64748b', fontWeight: 'bold' },
  btnSimpan: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#4c1d95' },
  btnSimpanText: { color: '#fff', fontWeight: 'bold' }
});
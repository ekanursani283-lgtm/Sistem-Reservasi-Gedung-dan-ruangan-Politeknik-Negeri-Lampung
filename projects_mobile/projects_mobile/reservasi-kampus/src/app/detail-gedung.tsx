import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../api/axios';

export default function DetailGedungScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const [tanggal, setTanggal] = useState(new Date());
  const [waktuMulai, setWaktuMulai] = useState(new Date());
  const [waktuSelesai, setWaktuSelesai] = useState(new Date());
  const [tujuan, setTujuan] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPicker, setShowPicker] = useState<'tanggal' | 'mulai' | 'selesai' | null>(null);

  const formatTanggal = (date: Date) => {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [year, month, day].join('-');
  };

  const formatTanggalTampilan = (date: Date) => {
    const d = new Date(date);
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
    return d.toLocaleDateString('id-ID', options);
  };

  const formatWaktu = (date: Date) => {
    const d = new Date(date);
    let hours = '' + d.getHours();
    let minutes = '' + d.getMinutes();
    if (hours.length < 2) hours = '0' + hours;
    if (minutes.length < 2) minutes = '0' + minutes;
    return [hours, minutes].join(':');
  };

  const onChangePicker = (event: any, selectedDate?: Date) => {
    const currentPicker = showPicker;
    setShowPicker(Platform.OS === 'ios' ? currentPicker : null);
    if (event.type === 'dismissed') return;
    if (selectedDate) {
      if (currentPicker === 'tanggal') setTanggal(selectedDate);
      if (currentPicker === 'mulai') setWaktuMulai(selectedDate);
      if (currentPicker === 'selesai') setWaktuSelesai(selectedDate);
    }
  };

  const handleReservasi = async () => {
    if (!tujuan) return Alert.alert('Error', 'Mohon isi tujuan kegiatan!');
    if (waktuSelesai <= waktuMulai) return Alert.alert('Error', 'Waktu selesai harus lebih lambat dari waktu mulai!');

    const userId = await AsyncStorage.getItem('user_id');
    if (!userId) {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const toLogin = window.confirm('Anda harus masuk (login) terlebih dahulu untuk mengajukan reservasi ruangan. Lanjutkan ke halaman login?');
        if (toLogin) router.push('/login');
      } else {
        Alert.alert(
          'Perlu Login',
          'Anda harus masuk (login) terlebih dahulu untuk mengajukan reservasi ruangan.',
          [
            { text: 'Batal', style: 'cancel' },
            { text: 'Masuk Sekarang', onPress: () => router.push('/login') }
          ]
        );
      }
      return;
    }

    setLoading(true);
    try {
      await api.post('/reservasi', {
        user_id: userId,
        ruangan_id: params.ruangan_id,
        tanggal: formatTanggal(tanggal),
        waktu_mulai: formatWaktu(waktuMulai),
        waktu_selesai: formatWaktu(waktuSelesai),
        tujuan: tujuan
      });
      Alert.alert('Sukses', 'Reservasi berhasil diajukan! Menunggu persetujuan penjaga.');
      const userRole = await AsyncStorage.getItem('user_role');
      if (userRole === 'mahasiswa') {
        router.push('/(mahasiswa)/riwayat' as any);
      } else {
        router.push('/(tabs)/riwayat' as any);
      }
    } catch (error: any) {
      Alert.alert('Gagal', error.response?.data?.message || 'Gagal mengajukan reservasi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.title}>Formulir Reservasi</Text>
      </View>

      {/* Card Info Ruangan */}
      <LinearGradient colors={['#1e3a8a', '#3b82f6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.infoCard}>
        <Text style={styles.infoGedung}>{params.nama_gedung}</Text>
        <View style={styles.ruanganRow}>
          <Ionicons name="location" size={16} color="#bfdbfe" />
          <Text style={styles.infoRuangan}>{params.nama_ruangan} • {params.lantai}</Text>
        </View>
      </LinearGradient>

      <Text style={styles.sectionTitle}>Detail Kegiatan</Text>
      
      <View style={styles.formContainer}>
        
        {/* Input Tanggal */}
        <Text style={styles.label}>Tanggal Kegiatan</Text>
        <TouchableOpacity style={styles.pickerBox} onPress={() => setShowPicker('tanggal')}>
          <View style={styles.iconBox}><Ionicons name="calendar-outline" size={20} color="#1e3a8a" /></View>
          <Text style={styles.pickerValue}>{formatTanggalTampilan(tanggal)}</Text>
          <Ionicons name="chevron-down" size={20} color="#cbd5e1" />
        </TouchableOpacity>

        {/* Input Waktu */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ width: '48%' }}>
            <Text style={styles.label}>Jam Mulai</Text>
            <TouchableOpacity style={styles.pickerBox} onPress={() => setShowPicker('mulai')}>
              <View style={styles.iconBox}><Ionicons name="time-outline" size={20} color="#1e3a8a" /></View>
              <Text style={styles.pickerValue}>{formatWaktu(waktuMulai)}</Text>
            </TouchableOpacity>
          </View>
          <View style={{ width: '48%' }}>
            <Text style={styles.label}>Jam Selesai</Text>
            <TouchableOpacity style={styles.pickerBox} onPress={() => setShowPicker('selesai')}>
              <View style={styles.iconBox}><Ionicons name="time-outline" size={20} color="#1e3a8a" /></View>
              <Text style={styles.pickerValue}>{formatWaktu(waktuSelesai)}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Input Tujuan */}
        <Text style={styles.label}>Tujuan / Nama Kegiatan</Text>
        <View style={[styles.textAreaBox, { paddingTop: 16 }]}>
          <TextInput 
            style={styles.textArea} 
            placeholder="Contoh: Rapat Pengurus HIMA" 
            placeholderTextColor="#94a3b8"
            multiline 
            value={tujuan} 
            onChangeText={setTujuan} 
          />
        </View>

        {/* Tombol Submit */}
        <TouchableOpacity style={styles.submitBtn} onPress={handleReservasi} disabled={loading}>
          <Text style={styles.submitText}>{loading ? 'Memproses...' : 'Ajukan Reservasi'}</Text>
          {!loading && <Ionicons name="checkmark-circle" size={20} color="#fff" style={{ marginLeft: 8 }} />}
        </TouchableOpacity>
      </View>

      {showPicker && (
        <DateTimePicker
          value={showPicker === 'tanggal' ? tanggal : showPicker === 'mulai' ? waktuMulai : waktuSelesai}
          mode={showPicker === 'tanggal' ? 'date' : 'time'}
          display="default"
          onChange={onChangePicker}
          minimumDate={new Date()}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 20 },
  backBtn: { width: 44, height: 44, backgroundColor: '#ffffff', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16, elevation: 2 },
  title: { fontSize: 22, fontWeight: '800', color: '#1e293b' },
  
  infoCard: { padding: 20, borderRadius: 20, marginBottom: 24, shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  infoGedung: { fontSize: 20, fontWeight: 'bold', color: '#ffffff', marginBottom: 8 },
  ruanganRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-start' },
  infoRuangan: { fontSize: 14, fontWeight: '600', color: '#ffffff', marginLeft: 6 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 16 },
  formContainer: { backgroundColor: '#ffffff', padding: 20, borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, marginBottom: 40 },
  
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  
  pickerBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 12, marginBottom: 16 },
  iconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  pickerValue: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1e293b' },

  textAreaBox: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 16, marginBottom: 24 },
  textArea: { fontSize: 15, color: '#1e293b', textAlignVertical: 'top', minHeight: 80 },

  submitBtn: { backgroundColor: '#1e3a8a', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 16, borderRadius: 12, shadowColor: '#1e3a8a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  submitText: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 }
});
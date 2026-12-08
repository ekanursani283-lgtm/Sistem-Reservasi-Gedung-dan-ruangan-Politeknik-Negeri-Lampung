import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, SafeAreaView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function RiwayatScreen() {
  const router = useRouter();
  const [riwayat, setRiwayat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchRiwayat = async () => {
        try {
          const userId = await AsyncStorage.getItem('user_id');
          if (userId) {
            if (isActive) setIsLoggedIn(true);
            const response = await api.get(`/reservasi-mahasiswa/${userId}`);
            if (isActive) setRiwayat(response.data.data);
          } else {
            if (isActive) {
              setIsLoggedIn(false);
              setRiwayat([]);
            }
          }
        } catch (error) {
          console.log("Error riwayat:", error);
        } finally {
          if (isActive) setLoading(false);
        }
      };
      fetchRiwayat();
      return () => { isActive = false; };
    }, [])
  );

  const getStatusStyle = (status: string) => {
    if (status === 'disetujui') return { bg: '#ecfdf5', text: '#059669', icon: 'checkmark-circle' };
    if (status === 'ditolak') return { bg: '#fef2f2', text: '#dc2626', icon: 'close-circle' };
    return { bg: '#fffbeb', text: '#d97706', icon: 'time' };
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Riwayat Saya</Text>
        <Text style={styles.subtitle}>Pantau status pengajuan tempatmu.</Text>
      </View>

      {!isLoggedIn && !loading ? (
        <View style={styles.guestCard}>
          <View style={styles.guestIconCircle}>
            <Ionicons name="lock-closed" size={36} color="#1e3a8a" />
          </View>
          <Text style={styles.guestTitle}>Akses Riwayat Terbatas</Text>
          <Text style={styles.guestDesc}>
            Fitur riwayat peminjaman khusus untuk pengguna yang telah masuk ke sistem. Silakan masuk untuk melihat daftar dan status reservasi ruangan Anda.
          </Text>
          <TouchableOpacity
            style={styles.guestLoginBtn}
            onPress={() => router.push('/login')}
          >
            <Ionicons name="log-in-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.guestLoginBtnText}>Masuk ke Akun Anda</Text>
          </TouchableOpacity>
        </View>
      ) : loading ? (
        <ActivityIndicator size="large" color="#1e3a8a" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={riwayat}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="document-text-outline" size={60} color="#cbd5e1" />
              <Text style={{ textAlign: 'center', marginTop: 10, color: '#64748b' }}>Belum ada riwayat reservasi.</Text>
            </View>
          }
          renderItem={({ item }: any) => {
            const statusStyle = getStatusStyle(item.status);
            
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.nama_ruangan}</Text>
                    <Text style={styles.cardSubTitle}>{item.nama_gedung}</Text>
                  </View>
                  
                  {/* Badge Status */}
                  <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                    <Ionicons name={statusStyle.icon as any} size={14} color={statusStyle.text} />
                    <Text style={[styles.badgeText, { color: statusStyle.text }]}>
                      {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.divider} />
                
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={16} color="#64748b" />
                  <Text style={styles.detailText}>
                    {new Date(item.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={16} color="#64748b" />
                  <Text style={styles.detailText}>{item.waktu_mulai} - {item.waktu_selesai}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons name="document-text-outline" size={16} color="#64748b" />
                  <Text style={styles.detailText} numberOfLines={2}>Tujuan: {item.tujuan}</Text>
                </View>
                
                {/* Kotak Alasan Penolakan */}
                {item.status === 'ditolak' && item.alasan_penolakan && (
                  <View style={styles.alasanBox}>
                    <Ionicons name="alert-circle" size={18} color="#dc2626" style={{ marginTop: 2 }} />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.alasanTitle}>Alasan Penolakan:</Text>
                      <Text style={styles.alasanText}>{item.alasan_penolakan}</Text>
                    </View>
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
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { marginTop: 20, marginBottom: 24 },
  title: { fontSize: 24, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  
  guestCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  guestIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  guestTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 8,
  },
  guestDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  guestLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  guestLoginBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },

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
  
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: 'bold', marginLeft: 4 },
  
  divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 16 },
  
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  detailText: { fontSize: 14, color: '#475569', marginLeft: 8, flex: 1 },
  
  alasanBox: { flexDirection: 'row', backgroundColor: '#fef2f2', padding: 12, borderRadius: 12, marginTop: 8, borderWidth: 1, borderColor: '#fee2e2' },
  alasanTitle: { fontSize: 12, fontWeight: 'bold', color: '#dc2626', marginBottom: 4 },
  alasanText: { fontSize: 13, color: '#dc2626', lineHeight: 18 }
});
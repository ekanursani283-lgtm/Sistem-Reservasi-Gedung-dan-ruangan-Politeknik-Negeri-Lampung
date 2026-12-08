import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function SemuaReservasiAdmin() {
  const router = useRouter();
  const [reservasi, setReservasi] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchReservasi = async () => {
        try {
          const response = await api.get('/semua-reservasi');
          setReservasi(response.data.data);
        } catch (error) { console.log(error); } finally { setLoading(false); }
      };
      fetchReservasi();
    }, [])
  );

  const getStatusStyle = (status: string) => {
    if (status === 'disetujui') return { bg: '#ecfdf5', text: '#059669' };
    if (status === 'ditolak') return { bg: '#fef2f2', text: '#dc2626' };
    return { bg: '#fffbeb', text: '#d97706' };
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#1e293b" /></TouchableOpacity>
        <Text style={styles.title}>Semua Reservasi</Text>
      </View>

      {loading ? <ActivityIndicator size="large" color="#4c1d95" /> : (
        <FlatList
          data={reservasi}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>Belum ada aktivitas reservasi.</Text>}
          renderItem={({ item }: any) => {
            const statusStyle = getStatusStyle(item.status);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.nama_mahasiswa}</Text>
                    <Text style={styles.cardSubTitle}>{item.nama_gedung} - {item.nama_ruangan}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.badgeText, { color: statusStyle.text }]}>{item.status.toUpperCase()}</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 20 },
  backBtn: { width: 44, height: 44, backgroundColor: '#ffffff', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16, elevation: 2 },
  title: { fontSize: 22, fontWeight: '800', color: '#1e293b' },
  
  card: { backgroundColor: '#ffffff', padding: 20, borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  cardSubTitle: { fontSize: 13, color: '#64748b', marginTop: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: 'bold' },
  
  divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  detailText: { fontSize: 14, color: '#475569', marginLeft: 8, flex: 1 },
});
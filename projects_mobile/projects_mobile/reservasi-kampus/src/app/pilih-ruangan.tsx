import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function PilihRuanganScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [ruangan, setRuangan] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRuangan = async () => {
      try {
        const response = await api.get(`/ruangan/${params.id}`);
        setRuangan(response.data.data);
      } catch (error) {
        console.log('Gagal ambil ruangan:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRuangan();
  }, [params.id]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header dengan Tombol Back */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Pilih Ruangan</Text>
          <Text style={styles.subtitle}>{params.nama}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1e3a8a" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={ruangan}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>Belum ada ruangan di gedung ini.</Text>}
          renderItem={({ item }: any) => (
            <TouchableOpacity 
              style={styles.card}
              onPress={() => router.push({ 
                pathname: '/detail-gedung', 
                params: { 
                  gedung_id: params.id, 
                  nama_gedung: params.nama, 
                  ruangan_id: item.id, 
                  nama_ruangan: item.nama_ruangan, 
                  lantai: item.lantai 
                } 
              })}
            >
              <View style={styles.iconContainer}>
                <Ionicons name="key-outline" size={24} color="#9333ea" />
              </View>
              
              <View style={styles.textContainer}>
                <Text style={styles.cardTitle}>{item.nama_ruangan}</Text>
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={14} color="#64748b" />
                  <Text style={styles.cardDesc}>{item.lantai}</Text>
                  <Text style={styles.dot}>•</Text>
                  <Ionicons name="people-outline" size={14} color="#64748b" />
                  <Text style={styles.cardDesc}> {item.kapasitas} Orang</Text>
                </View>
              </View>

              <View style={styles.arrowBtn}>
                <Ionicons name="chevron-forward" size={18} color="#fff" />
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 24 },
  backBtn: { width: 44, height: 44, backgroundColor: '#ffffff', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  title: { fontSize: 22, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 2 },
  
  card: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#ffffff', 
    padding: 16, 
    borderRadius: 20, 
    marginBottom: 16, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 12, 
    elevation: 3 
  },
  iconContainer: { 
    width: 56, 
    height: 56, 
    borderRadius: 16, 
    backgroundColor: '#f3e8ff', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 16 
  },
  textContainer: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 6 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  cardDesc: { fontSize: 13, color: '#64748b', marginLeft: 4 },
  dot: { color: '#cbd5e1', marginHorizontal: 8 },
  arrowBtn: { width: 32, height: 32, backgroundColor: '#1e3a8a', borderRadius: 10, justifyContent: 'center', alignItems: 'center' }
});
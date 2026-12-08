import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function DataGedungAdmin() {
  const router = useRouter();
  const [gedung, setGedung] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchGedung = async () => {
        try {
          const response = await api.get('/semua-gedung');
          setGedung(response.data.data || []);
        } catch (error) {
          console.log(error);
        } finally {
          setLoading(false);
        }
      };
      fetchGedung();
    }, [])
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Data Master Gedung</Text>
          <Text style={styles.subtitle}>Kelola gedung & ruangan terpadu</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4c1d95" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={gedung}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>
              Belum ada gedung di sistem.
            </Text>
          }
          renderItem={({ item }: any) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBox}>
                  <Ionicons name="business" size={24} color="#4c1d95" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.nama_gedung}</Text>
                  <Text style={styles.cardDesc}>
                    {item.jumlah_lantai} Lantai • {item.total_ruangan || 0} Ruangan
                  </Text>
                  {item.deskripsi ? (
                    <Text style={styles.cardSub} numberOfLines={1}>{item.deskripsi}</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.penjagaBox}>
                <Ionicons
                  name="shield-checkmark"
                  size={16}
                  color={item.nama_penjaga ? '#059669' : '#d97706'}
                />
                <Text
                  style={[
                    styles.penjagaText,
                    { color: item.nama_penjaga ? '#059669' : '#d97706' },
                  ]}
                >
                  Penjaga: {item.nama_penjaga ? item.nama_penjaga : 'Belum ditugaskan'}
                </Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                {item.geojson_id && (
                  <TouchableOpacity
                    style={styles.mapBtn}
                    onPress={() => {
                      router.push({
                        pathname: '/peta-admin',
                        params: { focusId: item.geojson_id },
                      } as any);
                    }}
                  >
                    <Ionicons name="location" size={14} color="#0284c7" />
                    <Text style={styles.mapBtnText}>Peta Spasial</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.roomBtn}
                  onPress={() =>
                    router.push({
                      pathname: '/kelola-ruangan',
                      params: { gedung_id: item.id.toString(), nama_gedung: item.nama_gedung },
                    })
                  }
                >
                  <Ionicons name="key" size={14} color="#ffffff" />
                  <Text style={styles.roomBtnText}>Kelola Ruangan</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 18 },
  backBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    elevation: 2,
  },
  title: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 12, color: '#64748b', marginTop: 1 },

  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 20,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f3e8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  cardDesc: { fontSize: 12, color: '#64748b', marginTop: 2, fontWeight: '500' },
  cardSub: { fontSize: 11, color: '#94a3b8', marginTop: 2 },

  penjagaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  penjagaText: { fontSize: 12, fontWeight: '600', marginLeft: 8 },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f8fafc',
  },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 5,
  },
  mapBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
  },
  roomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4c1d95',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 5,
  },
  roomBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function GedungScreen() {
  const router = useRouter();
  const [dataGedung, setDataGedung] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchGedung = async () => {
    try {
      const response = await api.get('/gedung');
      setDataGedung(response.data.data || []);
    } catch (error) {
      console.log('Gagal ambil data gedung:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGedung();
  }, []);

  const filteredGedung = useMemo(() => {
    if (!searchQuery.trim()) return dataGedung;
    const q = searchQuery.toLowerCase();
    return dataGedung.filter(
      (g) =>
        g.nama_gedung.toLowerCase().includes(q) ||
        (g.deskripsi && g.deskripsi.toLowerCase().includes(q))
    );
  }, [dataGedung, searchQuery]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Daftar Gedung Kampus</Text>
          <Text style={styles.subtitle}>Pilih gedung untuk reservasi ruangan atau telusuri lokasinya di peta.</Text>
        </View>
      </View>

      {/* Banner Shortcut Peta */}
      <TouchableOpacity
        style={styles.mapBanner}
        onPress={() => router.push('/(tabs)/peta')}
      >
        <View style={styles.mapBannerIcon}>
          <Ionicons name="map" size={24} color="#0284c7" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.mapBannerTitle}>Buka Peta Interaktif Polinela</Text>
          <Text style={styles.mapBannerSub}>Lihat denah spasial, foto dokumentasi, dan rute jalan kaki</Text>
        </View>
        <Ionicons name="arrow-forward-circle" size={24} color="#0284c7" />
      </TouchableOpacity>

      {/* Search Input */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari gedung..."
          placeholderTextColor="#94a3b8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1e3a8a" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredGedung}
          keyExtractor={(item: any) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 25 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="business-outline" size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>Tidak ada gedung yang cocok dengan pencarian.</Text>
            </View>
          }
          renderItem={({ item }: any) => (
            <View style={styles.card}>
              <View style={styles.cardTopRow}>
                <View style={styles.iconContainer}>
                  <Ionicons name="business" size={24} color="#2563eb" />
                </View>

                <View style={styles.textContainer}>
                  <Text style={styles.cardTitle}>{item.nama_gedung}</Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>
                    {item.deskripsi || 'Fasilitas perkuliahan dan akademik Politeknik Negeri Lampung.'}
                  </Text>

                  <View style={styles.badgeRow}>
                    <View style={styles.badgeContainer}>
                      <Ionicons name="layers-outline" size={12} color="#059669" />
                      <Text style={styles.badgeText}>{item.jumlah_lantai} Lantai</Text>
                    </View>

                    {item.total_ruangan !== undefined && (
                      <View style={[styles.badgeContainer, { backgroundColor: '#eff6ff' }]}>
                        <Ionicons name="key-outline" size={12} color="#2563eb" />
                        <Text style={[styles.badgeText, { color: '#2563eb' }]}>
                          {item.total_ruangan} Ruangan
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {/* Action Buttons: Lihat di Peta & Pilih Ruangan */}
              <View style={styles.actionRow}>
                {item.geojson_id && (
                  <TouchableOpacity
                    style={styles.mapBtn}
                    onPress={() => {
                      router.push({
                        pathname: '/(tabs)/peta',
                        params: { focusId: item.geojson_id },
                      });
                    }}
                  >
                    <Ionicons name="location" size={15} color="#0284c7" />
                    <Text style={styles.mapBtnText}>Lihat di Peta</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.roomBtn}
                  onPress={() =>
                    router.push({
                      pathname: '/pilih-ruangan',
                      params: { id: item.id.toString(), nama: item.nama_gedung },
                    })
                  }
                >
                  <Ionicons name="key" size={15} color="#ffffff" />
                  <Text style={styles.roomBtnText}>Pilih Ruangan</Text>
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
  header: { marginTop: 18, marginBottom: 14 },
  title: { fontSize: 22, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 4, lineHeight: 18 },

  mapBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e0f2fe',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 12,
  },
  mapBannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0369a1',
  },
  mapBannerSub: {
    fontSize: 11,
    color: '#0284c7',
    marginTop: 2,
  },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
  },

  emptyBox: {
    alignItems: 'center',
    marginTop: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
  },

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
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  textContainer: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  cardDesc: { fontSize: 12, color: '#64748b', marginBottom: 8, lineHeight: 17 },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#059669', marginLeft: 4 },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f8fafc',
  },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 6,
  },
  mapBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
  },
  roomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  roomBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
});

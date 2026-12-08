import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function DashboardAdmin() {
  const router = useRouter();
  const [nama, setNama] = useState('Admin');
  const [stats, setStats] = useState({
    total_gedung: 8,
    total_ruangan: 18,
    total_reservasi: 7,
    reservasi_menunggu: 4,
  });

  useFocusEffect(
    useCallback(() => {
      const getNama = async () => {
        const storedRole = await AsyncStorage.getItem('user_role');
        if (storedRole !== 'admin') {
          if (storedRole === 'mahasiswa') {
            router.replace('/(mahasiswa)/home' as any);
          } else if (storedRole === 'penjaga') {
            router.replace('/(penjaga)/home' as any);
          } else {
            router.replace('/login' as any);
          }
          return;
        }
        const storedNama = await AsyncStorage.getItem('user_nama');
        if (storedNama) setNama(storedNama);

        try {
          const res = await api.get('/stats');
          if (res.data?.data) {
            setStats(res.data.data);
          }
        } catch (e) {
          // offline fallback
        }
      };
      getNama();
    }, [])
  );

  const handleLogout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 35 }}>
        
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>Halo,</Text>
            <Text style={styles.nameText}>{nama} 🛡️</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => router.push('/tentang-kampus')} style={styles.infoBtn}>
              <Ionicons name="information-circle-outline" size={22} color="#4c1d95" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <Ionicons name="log-out-outline" size={22} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Banner Admin (Tema Deep Purple) */}
        <LinearGradient
          colors={['#4c1d95', '#7c3aed', '#8b5cf6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.banner}
        >
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>Panel Administrator Terpadu</Text>
            <Text style={styles.bannerSub}>Kelola data gedung, ruangan, akun pengguna, dan pantau seluruh aktivitas GIS dan reservasi kampus.</Text>
          </View>
          <Ionicons name="shield" size={130} color="rgba(255,255,255,0.1)" style={styles.bannerIcon} />
        </LinearGradient>

        {/* Live Admin Quick Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{stats.total_gedung}</Text>
            <Text style={styles.statLbl}>Gedung DB</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{stats.total_ruangan}</Text>
            <Text style={styles.statLbl}>Ruangan</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: '#d97706' }]}>{stats.reservasi_menunggu}</Text>
            <Text style={styles.statLbl}>Menunggu</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>79</Text>
            <Text style={styles.statLbl}>Gedung GIS</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Menu Manajemen</Text>
        
        <View style={styles.menuGrid}>
          {/* Kelola Akun */}
          <TouchableOpacity style={styles.menuCard} onPress={() => router.push('/kelola-user')}>
            <View style={[styles.iconBox, { backgroundColor: '#eff6ff' }]}>
              <Ionicons name="people" size={28} color="#2563eb" />
            </View>
            <Text style={styles.menuText}>Kelola Akun</Text>
            <Text style={styles.menuSubText}>Atur Mahasiswa & Penjaga</Text>
          </TouchableOpacity>

          {/* Data Gedung */}
          <TouchableOpacity style={styles.menuCard} onPress={() => router.push('/data-gedung-admin')}>
            <View style={[styles.iconBox, { backgroundColor: '#ecfdf5' }]}>
              <Ionicons name="business" size={28} color="#059669" />
            </View>
            <Text style={styles.menuText}>Data Gedung</Text>
            <Text style={styles.menuSubText}>Lihat & atur semua gedung</Text>
          </TouchableOpacity>

          {/* Semua Reservasi */}
          <TouchableOpacity style={styles.menuCard} onPress={() => router.push('/semua-reservasi-admin')}>
            <View style={[styles.iconBox, { backgroundColor: '#fef2f2' }]}>
              <Ionicons name="clipboard" size={28} color="#dc2626" />
            </View>
            <Text style={styles.menuText}>Semua Reservasi</Text>
            <Text style={styles.menuSubText}>Pantau aktivitas booking</Text>
          </TouchableOpacity>

          {/* Peta Interaktif Kampus */}
          <TouchableOpacity
            style={[styles.menuCard, { width: '100%', flexDirection: 'row', alignItems: 'center' }]}
            onPress={() => router.push('/peta-admin' as any)}
          >
            <View style={[styles.iconBox, { backgroundColor: '#e0f2fe', marginBottom: 0, marginRight: 16 }]}>
              <Ionicons name="map" size={28} color="#0284c7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuText}>Peta Interaktif Kampus</Text>
              <Text style={styles.menuSubText}>Buka peta spasial 79 gedung dan 25 lahan Polinela</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 20 },
  greetingText: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  nameText: { fontSize: 24, fontWeight: '800', color: '#1e293b' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoBtn: { padding: 12, backgroundColor: '#f3e8ff', borderRadius: 12 },
  logoutBtn: { padding: 12, backgroundColor: '#fee2e2', borderRadius: 12 },
  
  banner: { padding: 24, borderRadius: 24, marginBottom: 20, overflow: 'hidden', shadowColor: '#4c1d95', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
  bannerContent: { zIndex: 1 },
  bannerTitle: { fontSize: 22, fontWeight: 'bold', color: '#ffffff', marginBottom: 8 },
  bannerSub: { fontSize: 13, color: '#ddd6fe', marginBottom: 8, lineHeight: 19, width: '88%' },
  bannerIcon: { position: 'absolute', right: -25, bottom: -25 },

  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  statBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  statVal: { fontSize: 16, fontWeight: '800', color: '#1e293b', marginBottom: 2 },
  statLbl: { fontSize: 10, color: '#64748b', fontWeight: '600' },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 14 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  menuCard: { width: '48%', backgroundColor: '#ffffff', padding: 18, borderRadius: 20, marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, borderWidth: 1, borderColor: '#f1f5f9' },
  iconBox: { width: 52, height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  menuText: { fontSize: 15, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  menuSubText: { fontSize: 11, color: '#94a3b8', lineHeight: 16 }
});

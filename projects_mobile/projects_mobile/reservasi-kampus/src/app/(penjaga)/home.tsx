import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

export default function HomePenjaga() {
  const router = useRouter();
  const [nama, setNama] = useState('Penjaga');

  useFocusEffect(
    useCallback(() => {
      const getNama = async () => {
        const storedRole = await AsyncStorage.getItem('user_role');
        if (storedRole !== 'penjaga' && storedRole !== 'admin') {
          if (storedRole === 'mahasiswa') {
            router.replace('/(mahasiswa)/home' as any);
          } else {
            router.replace('/login' as any);
          }
          return;
        }
        const storedNama = await AsyncStorage.getItem('user_nama');
        if (storedNama) setNama(storedNama);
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
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
        
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>Halo,</Text>
            <Text style={styles.nameText}>{nama} 👮‍♂️</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={22} color="#ef4444" />
          </TouchableOpacity>
        </View>

        {/* Banner Penjaga (Tema Hijau Emerald) */}
        <LinearGradient
          colors={['#064e3b', '#10b981']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.banner}
        >
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>Selamat Bekerja!</Text>
            <Text style={styles.bannerSub}>Kelola pengajuan reservasi dan data gedung yang Anda tanggung jawabkan hari ini.</Text>
          </View>
          <Ionicons name="shield-checkmark" size={120} color="rgba(255,255,255,0.1)" style={styles.bannerIcon} />
        </LinearGradient>

        <Text style={styles.sectionTitle}>Menu Pengelola</Text>
        
        <View style={styles.menuGrid}>
          {/* Menu Verifikasi */}
          <TouchableOpacity style={styles.menuCard} onPress={() => router.push('/(penjaga)/reservasi')}>
            <View style={[styles.iconBox, { backgroundColor: '#eff6ff' }]}>
              <Ionicons name="clipboard" size={28} color="#2563eb" />
            </View>
            <Text style={styles.menuText}>Verifikasi Reservasi</Text>
            <Text style={styles.menuSubText}>Setujui atau tolak pengajuan</Text>
          </TouchableOpacity>

          {/* Menu Kelola Gedung */}
          <TouchableOpacity style={styles.menuCard} onPress={() => router.push('/(penjaga)/gedung')}>
            <View style={[styles.iconBox, { backgroundColor: '#ecfdf5' }]}>
              <Ionicons name="business" size={28} color="#059669" />
            </View>
            <Text style={styles.menuText}>Kelola Gedung</Text>
            <Text style={styles.menuSubText}>Atur data ruangan Anda</Text>
          </TouchableOpacity>

          {/* Menu Peta Kampus */}
          <TouchableOpacity
            style={[styles.menuCard, { width: '100%', flexDirection: 'row', alignItems: 'center' }]}
            onPress={() => router.push('/(tabs)/peta')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#e0f2fe', marginBottom: 0, marginRight: 16 }]}>
              <Ionicons name="map" size={28} color="#0284c7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuText}>Peta Interaktif Kampus</Text>
              <Text style={styles.menuSubText}>Lihat denah spasial dan lokasi gedung binaan</Text>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 24 },
  greetingText: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  nameText: { fontSize: 24, fontWeight: '800', color: '#1e293b' },
  logoutBtn: { padding: 12, backgroundColor: '#fee2e2', borderRadius: 12 },
  
  banner: { padding: 24, borderRadius: 24, marginBottom: 30, overflow: 'hidden', shadowColor: '#064e3b', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
  bannerContent: { zIndex: 1 },
  bannerTitle: { fontSize: 22, fontWeight: 'bold', color: '#ffffff', marginBottom: 8 },
  bannerSub: { fontSize: 14, color: '#a7f3d0', marginBottom: 8, lineHeight: 20, width: '85%' },
  bannerIcon: { position: 'absolute', right: -20, bottom: -20 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 16 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  
  menuCard: { width: '48%', backgroundColor: '#ffffff', padding: 20, borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  iconBox: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  menuText: { fontSize: 15, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  menuSubText: { fontSize: 12, color: '#94a3b8' }
});

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function TentangKampusScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header with Gradient */}
        <LinearGradient
          colors={['#1e3a8a', '#2563eb', '#3b82f6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerHero}
        >
          {/* Back Button */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.logoCircle}>
            <Image
              source={require('../../assets/img/logo.png')}
              style={styles.logoImg}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.heroTitle}>Peta Digital & Reservasi Kampus</Text>
          <Text style={styles.heroSubtitle}>Politeknik Negeri Lampung</Text>
          <Text style={styles.heroDesc}>
            Platform terpadu Sistem Informasi Geografis (SIG) interaktif dan layanan reservasi ruangan kampus secara mandiri.
          </Text>

          {/* Quick Action Buttons */}
          <View style={styles.heroActionRow}>
            <TouchableOpacity
              style={styles.heroBtnPrimary}
              onPress={() => router.push('/(tabs)/peta')}
            >
              <Ionicons name="map" size={16} color="#1e3a8a" style={{ marginRight: 6 }} />
              <Text style={styles.heroBtnPrimaryText}>Buka Peta Kampus</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.heroBtnSecondary}
              onPress={() => router.push('/(tabs)/gedung')}
            >
              <Ionicons name="business" size={16} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.heroBtnSecondaryText}>Daftar Ruangan</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.bodyContent}>
          {/* Section: Panduan Fitur */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionBadge}>
              <Ionicons name="compass" size={18} color="#1e3a8a" />
            </View>
            <View>
              <Text style={styles.sectionTitle}>Panduan Penggunaan</Text>
              <Text style={styles.sectionSubtitle}>Langkah mudah memanfaatkan fitur platform terpadu</Text>
            </View>
          </View>

          <View style={styles.guideGrid}>
            {/* Step 1 */}
            <View style={styles.guideCard}>
              <View style={[styles.stepNumberBox, { backgroundColor: '#eff6ff' }]}>
                <Text style={[styles.stepNumber, { color: '#2563eb' }]}>1</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guideCardTitle}>Cari & Telusuri Lokasi</Text>
                <Text style={styles.guideCardDesc}>
                  Gunakan kolom pencarian di bagian atas peta kampus untuk menemukan 79 gedung kuliah, laboratorium, pos, dan lahan praktik secara instan.
                </Text>
              </View>
            </View>

            {/* Step 2 */}
            <View style={styles.guideCard}>
              <View style={[styles.stepNumberBox, { backgroundColor: '#fef3c7' }]}>
                <Text style={[styles.stepNumber, { color: '#d97706' }]}>2</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guideCardTitle}>Lihat Detail & Foto Gedung</Text>
                <Text style={styles.guideCardDesc}>
                  Klik gedung pada peta untuk melihat galeri foto dokumentasi asli, deskripsi fasilitas, serta jumlah lantai dan kapasitas ruangan.
                </Text>
              </View>
            </View>

            {/* Step 3 */}
            <View style={styles.guideCard}>
              <View style={[styles.stepNumberBox, { backgroundColor: '#ecfdf5' }]}>
                <Text style={[styles.stepNumber, { color: '#059669' }]}>3</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guideCardTitle}>Navigasi Rute Terpendek</Text>
                <Text style={styles.guideCardDesc}>
                  Tentukan titik awal dan gedung tujuan. Algoritma cerdas akan menghitung jalur jalan kaki terpendek di lingkungan kampus secara real-time.
                </Text>
              </View>
            </View>

            {/* Step 4 */}
            <View style={styles.guideCard}>
              <View style={[styles.stepNumberBox, { backgroundColor: '#f3e8ff' }]}>
                <Text style={[styles.stepNumber, { color: '#7c3aed' }]}>4</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guideCardTitle}>Reservasi Ruangan Terpadu</Text>
                <Text style={styles.guideCardDesc}>
                  Langsung ajukan reservasi ruangan untuk kegiatan organisasi, perkuliahan, atau rapat melalui tombol reservasi di dalam detail gedung.
                </Text>
              </View>
            </View>
          </View>

          {/* Section: Sejarah Kampus */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionBadge}>
              <Ionicons name="school" size={18} color="#1e3a8a" />
            </View>
            <View>
              <Text style={styles.sectionTitle}>Sejarah Politeknik Negeri Lampung</Text>
              <Text style={styles.sectionSubtitle}>Mengenal jejak langkah kampus vokasi terkemuka</Text>
            </View>
          </View>

          <View style={styles.historyCard}>
            <Text style={styles.historyParagraph}>
              Politeknik Negeri Lampung (POLINELA) merupakan pendidikan tinggi penyelenggara program vokasi yang berdiri teguh mengemban fungsi membentuk watak dan peradaban yang bermartabat dalam rangka mencerdaskan kehidupan bangsa.
            </Text>
            <Text style={styles.historyParagraph}>
              Politeknik Pertanian Negeri di Propinsi Lampung ini resmi terbentuk dengan diterbitkannya SK. Dirjen Dikti Depdikbud No.14/Dikti/Kep/1984, tanggal 7 April 1984 tentang Pembentukan Politeknik Pertanian Universitas Lampung.
            </Text>
            <Text style={styles.historyParagraph}>
              Pada tanggal 3 Nopember 1988, kampus baru di Jalan Soekarno-Hatta, Rajabasa, Bandar Lampung mulai ditempati. Selanjutnya pada tanggal 7 April 2001, melalui SK. Mendiknas RI No. 036/O/2001, kampus ini resmi mandiri menjadi Perguruan Tinggi Negeri (PTN) mandiri berstatus Politeknik Negeri Lampung.
            </Text>
          </View>

          {/* Section: Kontak & Informasi */}
          <View style={styles.contactCard}>
            <View style={styles.contactRow}>
              <Ionicons name="location-outline" size={20} color="#1e3a8a" />
              <Text style={styles.contactText}>
                Jl. Soekarno Hatta No.10, Rajabasa Raya, Kec. Rajabasa, Kota Bandar Lampung, Lampung 35144
              </Text>
            </View>
            <View style={styles.contactRow}>
              <Ionicons name="globe-outline" size={20} color="#1e3a8a" />
              <Text style={styles.contactText}>www.polinela.ac.id</Text>
            </View>
            <View style={styles.contactRow}>
              <Ionicons name="mail-outline" size={20} color="#1e3a8a" />
              <Text style={styles.contactText}>humas@polinela.ac.id</Text>
            </View>
          </View>

          <Text style={styles.copyrightText}>
            © {new Date().getFullYear()} Politeknik Negeri Lampung. Seluruh hak cipta dilindungi.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  headerHero: {
    paddingTop: 30,
    paddingBottom: 35,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: 'center',
    position: 'relative',
  },
  backBtn: {
    position: 'absolute',
    top: 24,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  logoImg: {
    width: 55,
    height: 55,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fef08a',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  heroDesc: {
    fontSize: 13,
    color: '#dbeafe',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  heroActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  heroBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef08a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  heroBtnPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e3a8a',
  },
  heroBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  heroBtnSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    marginTop: 8,
  },
  sectionBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 1,
  },
  guideGrid: {
    gap: 12,
    marginBottom: 24,
  },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  stepNumberBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumber: {
    fontSize: 15,
    fontWeight: '800',
  },
  guideCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  guideCardDesc: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 18,
  },
  historyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  historyParagraph: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
    marginBottom: 12,
    textAlign: 'justify',
  },
  contactCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 18,
    padding: 18,
    gap: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  contactText: {
    flex: 1,
    fontSize: 12,
    color: '#1e40af',
    lineHeight: 18,
  },
  copyrightText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 8,
  },
});


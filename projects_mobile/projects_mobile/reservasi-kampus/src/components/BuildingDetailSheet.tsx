import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CampusFeature } from '../utils/navigation';
import api, { getImageUrl } from '../api/axios';

const { width } = Dimensions.get('window');

interface BuildingDetailSheetProps {
  feature: CampusFeature | null;
  onClose: () => void;
  startNode: CampusFeature | null;
  onSetStart: (feature: CampusFeature) => void;
  onSetEnd: (feature: CampusFeature) => void;
  onResetNavigation: () => void;
}

export function BuildingDetailSheet({
  feature,
  onClose,
  startNode,
  onSetStart,
  onSetEnd,
  onResetNavigation,
}: BuildingDetailSheetProps) {
  const router = useRouter();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [dbGedung, setDbGedung] = useState<any>(null);
  const [loadingDb, setLoadingDb] = useState(false);

  useEffect(() => {
    setPhotoIndex(0);
    setDbGedung(null);

    if (feature && feature.properties?.id) {
      setLoadingDb(true);
      api
        .get(`/gedung/by-geojson/${feature.properties.id}`)
        .then((res) => {
          if (res.data?.data) {
            setDbGedung(res.data.data);
          }
        })
        .catch(() => {
          // Building might not be registered in DB yet
        })
        .finally(() => {
          setLoadingDb(false);
        });
    }
  }, [feature]);

  if (!feature) return null;

  const { properties } = feature;
  const rawPhotos = properties.foto_urls || [];
  const photos = rawPhotos.filter((url) => url && typeof url === 'string' && !url.endsWith('/.jpg'));
  const hasPhotos = photos.length > 0;

  const isStartNode = startNode && (startNode.properties.id === properties.id || startNode.id === feature.id);

  const categories = Array.isArray(properties.kategori)
    ? properties.kategori
    : properties.kategori
    ? [properties.kategori]
    : [];

  const handleNextPhoto = () => {
    setPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrevPhoto = () => {
    setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleGoToReservation = () => {
    if (dbGedung) {
      onClose();
      router.push({
        pathname: '/pilih-ruangan',
        params: { id: dbGedung.id.toString(), nama: dbGedung.nama_gedung },
      });
    }
  };

  return (
    <View style={styles.sheetContainer}>
      {/* Drag Indicator */}
      <View style={styles.dragHandle} />

      {/* Close Button Floating */}
      <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
        <Ionicons name="close" size={20} color="#1e293b" />
      </TouchableOpacity>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Photo Gallery Header */}
        <View style={styles.imageBox}>
          {hasPhotos ? (
            <>
              <Image
                source={{ uri: getImageUrl(photos[photoIndex]) || '' }}
                style={styles.buildingImage}
                resizeMode="cover"
              />
              {photos.length > 1 && (
                <>
                  <TouchableOpacity style={[styles.arrowBtn, styles.arrowLeft]} onPress={handlePrevPhoto}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.arrowBtn, styles.arrowRight]} onPress={handleNextPhoto}>
                    <Ionicons name="chevron-forward" size={20} color="#fff" />
                  </TouchableOpacity>
                  <View style={styles.photoDots}>
                    {photos.map((_, i) => (
                      <View
                        key={i}
                        style={[
                          styles.dot,
                          i === photoIndex ? styles.activeDot : null,
                        ]}
                      />
                    ))}
                  </View>
                </>
              )}
            </>
          ) : (
            <View style={styles.noImageBox}>
              <Ionicons name="business" size={44} color="#94a3b8" />
              <Text style={styles.noImageText}>Foto Dokumentasi Kampus</Text>
            </View>
          )}
        </View>

        {/* Title & Categories */}
        <View style={styles.titleSection}>
          <Text style={styles.buildingTitle}>{properties.nama}</Text>

          {categories.length > 0 && (
            <View style={styles.categoryWrap}>
              {categories.map((kat, index) => (
                <View key={index} style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{kat}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Description */}
        {properties.deskripsi ? (
          <View style={styles.sectionBox}>
            <Text style={styles.sectionHeading}>Deskripsi & Fasilitas</Text>
            <Text style={styles.descText}>{properties.deskripsi}</Text>
          </View>
        ) : null}

        {/* Database Reservation Info */}
        <View style={styles.reservationBox}>
          <View style={styles.resHeader}>
            <Ionicons name="calendar" size={20} color="#1e3a8a" />
            <Text style={styles.resTitle}>Status Reservasi Ruangan</Text>
          </View>

          {loadingDb ? (
            <ActivityIndicator size="small" color="#1e3a8a" style={{ marginVertical: 10 }} />
          ) : dbGedung ? (
            <View>
              <View style={styles.roomBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#059669" />
                <Text style={styles.roomBadgeText}>
                  Tersedia {dbGedung.total_ruangan || (dbGedung.ruangan ? dbGedung.ruangan.length : 0)} Ruangan ({dbGedung.jumlah_lantai} Lantai)
                </Text>
              </View>
              <Text style={styles.resSubText}>
                Gedung ini terdaftar dalam sistem reservasi kampus. Anda dapat memilih dan mereservasi ruangan.
              </Text>
              <TouchableOpacity style={styles.bookingBtn} onPress={handleGoToReservation}>
                <Ionicons name="key" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.bookingBtnText}>Reservasi Ruangan di Gedung Ini</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={styles.resSubText}>
                Fasilitas ini tercatat dalam peta kampus POLINELA. Untuk keperluan peminjaman ruangan khusus, silakan hubungi pengelola fakultas atau admin kampus.
              </Text>
            </View>
          )}
        </View>

        {/* Navigation Action Buttons */}
        <View style={styles.navSection}>
          <Text style={styles.sectionHeading}>Navigasi Rute Kampus</Text>

          {!startNode ? (
            <TouchableOpacity style={styles.startBtn} onPress={() => onSetStart(feature)}>
              <Ionicons name="location" size={18} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.startBtnText}>Mulai Jalan dari Sini</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.activeNavBox}>
              <View style={styles.startOriginRow}>
                <Ionicons name="pin" size={16} color="#10b981" />
                <Text style={styles.originText} numberOfLines={1}>
                  Titik Awal: <Text style={{ fontWeight: 'bold' }}>{startNode.properties.nama}</Text>
                </Text>
              </View>

              {!isStartNode ? (
                <TouchableOpacity style={styles.endBtn} onPress={() => onSetEnd(feature)}>
                  <Ionicons name="navigate" size={18} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.endBtnText}>Tuju ke Sini (Hitung Rute Terpendek)</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.chosenOriginPill}>
                  <Text style={styles.chosenOriginText}>Ini adalah titik awal perjalanan</Text>
                </View>
              )}

              <TouchableOpacity style={styles.resetBtn} onPress={onResetNavigation}>
                <Ionicons name="close-circle-outline" size={16} color="#ef4444" style={{ marginRight: 6 }} />
                <Text style={styles.resetBtnText}>Batal / Reset Pilihan Rute</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '68%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 20,
    zIndex: 999,
  },
  dragHandle: {
    width: 44,
    height: 5,
    backgroundColor: '#cbd5e1',
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 18,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },
  imageBox: {
    width: '100%',
    height: 180,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#f1f5f9',
    marginTop: 8,
    marginBottom: 16,
    position: 'relative',
  },
  buildingImage: {
    width: '100%',
    height: '100%',
  },
  noImageBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noImageText: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 6,
    fontWeight: '500',
  },
  arrowBtn: {
    position: 'absolute',
    top: '40%',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowLeft: { left: 10 },
  arrowRight: { right: 10 },
  photoDots: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  activeDot: {
    backgroundColor: '#ffffff',
    width: 16,
  },
  titleSection: {
    marginBottom: 14,
  },
  buildingTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 26,
    paddingRight: 35,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  categoryBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  categoryText: {
    fontSize: 11,
    color: '#1d4ed8',
    fontWeight: '700',
  },
  sectionBox: {
    marginBottom: 16,
    backgroundColor: '#f8fafc',
    padding: 14,
    borderRadius: 14,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  descText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
  },
  reservationBox: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  resHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  resTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e3a8a',
  },
  roomBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  roomBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
  },
  resSubText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 12,
  },
  bookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e3a8a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    elevation: 3,
  },
  bookingBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  navSection: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    paddingVertical: 12,
    borderRadius: 12,
  },
  startBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  activeNavBox: {
    gap: 10,
  },
  startOriginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    padding: 10,
    borderRadius: 10,
    gap: 6,
  },
  originText: {
    fontSize: 12,
    color: '#065f46',
    flex: 1,
  },
  endBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284c7',
    paddingVertical: 12,
    borderRadius: 12,
  },
  endBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  chosenOriginPill: {
    backgroundColor: '#e2e8f0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  chosenOriginText: {
    fontSize: 12,
    color: '#64748b',
    fontStyle: 'italic',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  resetBtnText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
  },
});


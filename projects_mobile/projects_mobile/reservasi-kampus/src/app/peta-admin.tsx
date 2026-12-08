import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Platform,
  Image,
} from 'react-native';
import { Link, useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { CampusMap, CampusMapRef } from '../components/CampusMap';
import { MapSearchBar } from '../components/MapSearchBar';
import { BuildingDetailSheet } from '../components/BuildingDetailSheet';
import {
  CampusFeature,
  RouteResult,
  RouteStep,
  allFeatures,
  getFeatureById,
  getFeatureCenter,
  calculateOptimalRoute,
} from '../utils/navigation';

interface LocationPoint {
  name: string;
  coords: [number, number]; // [lat, lng]
  feature?: CampusFeature;
  isGps?: boolean;
}

export default function PetaAdminScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const mapRef = useRef<CampusMapRef>(null);

  // Admin Auth & RBAC State
  const [adminNama, setAdminNama] = useState('Admin');
  const [authChecking, setAuthChecking] = useState(true);

  // Map States
  const [selectedFeature, setSelectedFeature] = useState<CampusFeature | null>(null);
  const [mapMode, setMapMode] = useState<'street' | 'satellite'>('satellite');
  const [mapIsReady, setMapIsReady] = useState(false);

  // Navigation states
  const [isNavigating, setIsNavigating] = useState(false);
  const [navTravelMode, setNavTravelMode] = useState<'foot' | 'driving'>('foot');
  const [startPoint, setStartPoint] = useState<LocationPoint | null>(null);
  const [endPoint, setEndPoint] = useState<LocationPoint | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [showStepsSheet, setShowStepsSheet] = useState(false);
  const [userGpsCoords, setUserGpsCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Location selector picker modal
  const [pickerTarget, setPickerTarget] = useState<'start' | 'end' | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // 1. RBAC Check: Ensure only authenticated admin can access
  useFocusEffect(
    useCallback(() => {
      const verifyAdminSession = async () => {
        try {
          const userId = await AsyncStorage.getItem('user_id');
          const role = await AsyncStorage.getItem('user_role');
          const nama = await AsyncStorage.getItem('user_nama');

          if (!userId || role !== 'admin') {
            console.warn('[PetaAdmin] Akses ditolak: bukan akun admin!');
            if (role === 'mahasiswa') {
              router.replace('/(mahasiswa)/home' as any);
            } else if (role === 'penjaga') {
              router.replace('/(penjaga)/home' as any);
            } else {
              router.replace('/login' as any);
            }
            return;
          }

          if (nama) setAdminNama(nama);
        } catch (e) {
          console.error('[PetaAdmin] Error verifikasi session:', e);
          router.replace('/login' as any);
        } finally {
          setAuthChecking(false);
        }
      };

      verifyAdminSession();
    }, [])
  );

  // Handle incoming focusId from params (e.g. from Data Gedung Admin)
  useEffect(() => {
    if (params.focusId && typeof params.focusId === 'string') {
      const feat = getFeatureById(params.focusId);
      if (feat) {
        setSelectedFeature(feat);
        if (mapRef.current) {
          mapRef.current.focusOnFeature(feat.properties.id);
        }
      }
    }
  }, [params.focusId, mapIsReady]);

  // Toggle Street vs Satellite Map Mode
  const handleToggleMode = () => {
    const nextMode = mapMode === 'satellite' ? 'street' : 'satellite';
    setMapMode(nextMode);
    if (mapRef.current) {
      mapRef.current.setMode(nextMode);
    }
  };

  // Recenter map to whole campus
  const handleRecenter = () => {
    if (mapRef.current) {
      mapRef.current.recenter();
    }
    setSelectedFeature(null);
  };

  // Locate user with GPS button
  const handleLocateUser = () => {
    if (mapRef.current) {
      mapRef.current.locateUser();
    }
  };

  // On receiving user location from Leaflet
  const handleUserLocation = (coords: { lat: number; lng: number; isFallback?: boolean }) => {
    setUserGpsCoords({ lat: coords.lat, lng: coords.lng });
  };

  // Select feature from map click or search bar
  const handleSelectFeature = (feature: CampusFeature) => {
    setSelectedFeature(feature);
    if (mapRef.current && feature.properties?.id) {
      mapRef.current.focusOnFeature(feature.properties.id);
    }
  };

  // Calculate Route between startPoint and endPoint
  const executeRouting = async (
    origin: LocationPoint,
    dest: LocationPoint,
    mode: 'foot' | 'driving'
  ) => {
    setIsLoadingRoute(true);
    try {
      const result = await calculateOptimalRoute(
        origin.coords,
        dest.coords,
        mode,
        origin.name,
        dest.name
      );

      if (result && result.coordinates.length >= 2) {
        setActiveRoute(result);
        if (mapRef.current) {
          mapRef.current.drawRoute(result.coordinates);
        }
      } else {
        setActiveRoute(null);
        if (mapRef.current) {
          mapRef.current.clearRoute();
        }
        Alert.alert(
          'Rute Internal Tidak Ditemukan',
          'Rute internal belum tersedia untuk menghubungkan kedua lokasi ini di dalam kawasan kampus POLINELA. Silakan pilih fasilitas atau persimpangan terdekat.'
        );
      }
    } catch (err) {
      console.error('Error saat menghitung rute:', err);
      Alert.alert('Gagal', 'Terjadi kesalahan saat memproses rute.');
    } finally {
      setIsLoadingRoute(false);
    }
  };

  // Set Start from Building Detail Sheet
  const handleSetStartFromSheet = (feature: CampusFeature) => {
    const center = getFeatureCenter(feature);
    if (!center) {
      Alert.alert('Error', 'Titik koordinat gedung tidak valid.');
      return;
    }
    const origin: LocationPoint = {
      name: feature.properties.nama,
      coords: center,
      feature,
    };
    setStartPoint(origin);
    setIsNavigating(true);
    setSelectedFeature(null);

    if (endPoint) {
      executeRouting(origin, endPoint, navTravelMode);
    }
  };

  // Set Destination from Building Detail Sheet
  const handleSetEndFromSheet = (feature: CampusFeature) => {
    const center = getFeatureCenter(feature);
    if (!center) {
      Alert.alert('Error', 'Titik koordinat gedung tidak valid.');
      return;
    }
    const dest: LocationPoint = {
      name: feature.properties.nama,
      coords: center,
      feature,
    };
    setEndPoint(dest);
    setIsNavigating(true);
    setSelectedFeature(null);

    // If start is not yet set, default to user GPS if available, or prompt
    if (startPoint) {
      executeRouting(startPoint, dest, navTravelMode);
    } else if (userGpsCoords) {
      const gpsStart: LocationPoint = {
        name: 'Lokasi Saya Saat Ini (GPS)',
        coords: [userGpsCoords.lat, userGpsCoords.lng],
        isGps: true,
      };
      setStartPoint(gpsStart);
      executeRouting(gpsStart, dest, navTravelMode);
    }
  };

  // Change Travel Mode (foot vs driving)
  const handleChangeTravelMode = (mode: 'foot' | 'driving') => {
    if (mode === navTravelMode) return;
    setNavTravelMode(mode);
    if (startPoint && endPoint) {
      executeRouting(startPoint, endPoint, mode);
    }
  };

  // Swap Start and Destination
  const handleSwapPoints = () => {
    if (!startPoint && !endPoint) return;
    const oldStart = startPoint;
    const oldEnd = endPoint;
    setStartPoint(oldEnd);
    setEndPoint(oldStart);

    if (oldEnd && oldStart) {
      executeRouting(oldEnd, oldStart, navTravelMode);
    }
  };

  // Cancel / Reset Navigation
  const handleResetNavigation = () => {
    setStartPoint(null);
    setEndPoint(null);
    setActiveRoute(null);
    setIsNavigating(false);
    setShowStepsSheet(false);
    if (mapRef.current) {
      mapRef.current.clearRoute();
    }
  };

  // Select item in picker modal
  const handleSelectPickerItem = (item: 'GPS' | CampusFeature) => {
    let point: LocationPoint;
    if (item === 'GPS') {
      const coords: [number, number] = userGpsCoords
        ? [userGpsCoords.lat, userGpsCoords.lng]
        : [-5.3582, 105.2341]; // Polinela campus gate fallback
      point = {
        name: 'Lokasi Saya Saat Ini (GPS)',
        coords,
        isGps: true,
      };
    } else {
      const center = getFeatureCenter(item);
      if (!center) {
        Alert.alert('Error', 'Titik koordinat gedung tidak valid.');
        return;
      }
      point = {
        name: item.properties.nama,
        coords: center,
        feature: item,
      };
    }

    if (pickerTarget === 'start') {
      setStartPoint(point);
      setPickerTarget(null);
      if (endPoint) {
        executeRouting(point, endPoint, navTravelMode);
      }
    } else if (pickerTarget === 'end') {
      setEndPoint(point);
      setPickerTarget(null);
      if (startPoint) {
        executeRouting(startPoint, point, navTravelMode);
      }
    }
  };

  // Filter features for picker modal
  const filteredFeatures = allFeatures.filter((f) => {
    if (!pickerSearch.trim()) return true;
    const q = pickerSearch.toLowerCase().trim();
    return (
      f.properties.nama?.toLowerCase().includes(q) ||
      f.properties.deskripsi?.toLowerCase().includes(q)
    );
  });

  // Render Step Maneuver Icon
  const getStepIcon = (step: RouteStep) => {
    if (step.type === 'depart') return 'navigate';
    if (step.type === 'arrive') return 'location';
    if (step.modifier === 'left' || step.modifier === 'slight left') return 'arrow-back';
    if (step.modifier === 'right' || step.modifier === 'slight right') return 'arrow-forward';
    return 'arrow-up';
  };

  if (authChecking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
        <ActivityIndicator size="large" color="#38bdf8" />
        <Text style={{ marginTop: 12, color: '#94a3b8', fontSize: 13, fontWeight: '600' }}>
          Memverifikasi Sesi Administrator...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* ==================== 1. DEDICATED TOP ADMIN HEADER BAR ==================== */}
      <View style={styles.adminTopHeader}>
        <Link href="/dashboard-admin" asChild replace>
          <TouchableOpacity
            style={styles.adminBackBtn}
            onPress={() => router.replace('/dashboard-admin' as any)}
            activeOpacity={0.8}
            accessibilityLabel="Kembali ke Dashboard Admin"
          >
            <Ionicons name="arrow-back" size={18} color="#ffffff" />
            <Text style={styles.adminBackText}>Dashboard Admin</Text>
          </TouchableOpacity>
        </Link>

        <View style={styles.adminTitleCenter}>
          <View style={styles.adminBadge}>
            <Ionicons name="shield-checkmark" size={14} color="#fbbf24" style={{ marginRight: 5 }} />
            <Text style={styles.adminBadgeText}>ADMINISTRATOR GIS</Text>
          </View>
        </View>

        <View style={styles.adminSessionBox}>
          <View style={styles.livePulseDot} />
          <Text style={styles.adminSessionName} numberOfLines={1}>
            {adminNama}
          </Text>
        </View>
      </View>

      <View style={styles.container}>
        {/* Full-Screen Interactive GIS Map with accurate roads & GPS */}
        <CampusMap
          ref={mapRef}
          initialMode={mapMode}
          onSelectFeature={handleSelectFeature}
          onMapReady={() => setMapIsReady(true)}
          onUserLocation={handleUserLocation}
        />

        {/* Floating Top Header: Standard Search Bar OR Google Maps Route Box */}
        {!isNavigating ? (
          <View style={styles.searchBarWrapper}>
            <MapSearchBar
              onSelectFeature={handleSelectFeature}
              currentMode={mapMode}
              onToggleMode={handleToggleMode}
              onRecenter={handleRecenter}
              onOpenInfo={() => router.push('/tentang-kampus' as any)}
              onBackHome={() => router.replace('/dashboard-admin' as any)}
            />
          </View>
        ) : (
          <View style={styles.navHeaderCard}>
            {/* Top Bar: Mode Switcher & Close Button */}
            <View style={styles.navTopRow}>
              <View style={styles.modeSwitcher}>
                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    navTravelMode === 'foot' && styles.modeBtnActive,
                  ]}
                  onPress={() => handleChangeTravelMode('foot')}
                >
                  <Ionicons
                    name="walk"
                    size={16}
                    color={navTravelMode === 'foot' ? '#ffffff' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.modeBtnText,
                      navTravelMode === 'foot' && styles.modeBtnTextActive,
                    ]}
                  >
                    Jalan Kaki
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    navTravelMode === 'driving' && styles.modeBtnActive,
                  ]}
                  onPress={() => handleChangeTravelMode('driving')}
                >
                  <Ionicons
                    name="bicycle"
                    size={16}
                    color={navTravelMode === 'driving' ? '#ffffff' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.modeBtnText,
                      navTravelMode === 'driving' && styles.modeBtnTextActive,
                    ]}
                  >
                    Kendaraan
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.closeNavBtn} onPress={handleResetNavigation}>
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Origin & Destination Inputs with Swap */}
            <View style={styles.inputsRow}>
              <View style={styles.pinsCol}>
                <View style={styles.greenDot} />
                <View style={styles.dottedLine} />
                <View style={styles.redDot} />
              </View>

              <View style={styles.fieldsCol}>
                <TouchableOpacity
                  style={styles.fieldBox}
                  onPress={() => {
                    setPickerTarget('start');
                    setPickerSearch('');
                  }}
                >
                  <Text
                    style={[
                      styles.fieldText,
                      !startPoint && styles.fieldPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {startPoint ? startPoint.name : 'Pilih titik awal perjalanan...'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.fieldBox}
                  onPress={() => {
                    setPickerTarget('end');
                    setPickerSearch('');
                  }}
                >
                  <Text
                    style={[
                      styles.fieldText,
                      !endPoint && styles.fieldPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {endPoint ? endPoint.name : 'Pilih gedung/fasilitas tujuan...'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.swapBtn} onPress={handleSwapPoints}>
                <Ionicons name="swap-vertical" size={20} color="#0284c7" />
              </TouchableOpacity>
            </View>

            {/* Loading Indicator */}
            {isLoadingRoute && (
              <View style={styles.loadingRouteRow}>
                <ActivityIndicator size="small" color="#0284c7" />
                <Text style={styles.loadingRouteText}>Menghitung rute optimal jalan kampus...</Text>
              </View>
            )}
          </View>
        )}

        {/* Floating Quick Action Buttons on Right */}
        <View style={styles.floatingActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleLocateUser}
            accessibilityLabel="Lokasi Saya"
          >
            <Ionicons name="locate" size={22} color="#0284c7" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleToggleMode}
            accessibilityLabel="Ganti Tampilan Peta"
          >
            <Ionicons
              name={mapMode === 'satellite' ? 'map-outline' : 'earth'}
              size={22}
              color="#0f172a"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleRecenter}
            accessibilityLabel="Pusatkan Peta"
          >
            <Ionicons name="scan-outline" size={22} color="#0f172a" />
          </TouchableOpacity>
        </View>

        {/* Google Maps Bottom Directions Card */}
        {activeRoute && startPoint && endPoint && (
          <View style={styles.directionsCard}>
            <View style={styles.directionsHeader}>
              <View style={styles.timeDistanceCol}>
                <View style={styles.timeRow}>
                  <Text style={styles.durationBig}>{activeRoute.durationMinutes}</Text>
                  <Text style={styles.durationUnit}>Menit</Text>
                  <View style={styles.routeBadge}>
                    <Ionicons
                      name={activeRoute.mode === 'driving' ? 'bicycle' : 'walk'}
                      size={14}
                      color="#0284c7"
                    />
                    <Text style={styles.routeBadgeText}>
                      {activeRoute.mode === 'driving' ? 'Kendaraan' : 'Jalan Kaki'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.distanceSub}>
                  {activeRoute.distanceMeters >= 1000
                    ? `${(activeRoute.distanceMeters / 1000).toFixed(1)} km`
                    : `${activeRoute.distanceMeters} meter`}{' '}
                  • Melalui {activeRoute.source === 'osrm' ? 'Jalan Raya' : 'Jalur Internal Kampus POLINELA'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.stepsToggleBtn}
                onPress={() => setShowStepsSheet(!showStepsSheet)}
              >
                <Ionicons
                  name={showStepsSheet ? 'chevron-down' : 'list'}
                  size={18}
                  color="#0284c7"
                />
                <Text style={styles.stepsToggleText}>
                  {showStepsSheet ? 'Tutup Panduan' : 'Petunjuk Arah'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Turn-by-Turn Guidance Accordion */}
            {showStepsSheet && (
              <ScrollView style={styles.stepsList} showsVerticalScrollIndicator={false}>
                <Text style={styles.stepsTitle}>Rincian Petunjuk Arah Belokan:</Text>
                {activeRoute.steps.map((step, idx) => (
                  <View key={idx} style={styles.stepItem}>
                    <View style={styles.stepIconBox}>
                      <Ionicons name={getStepIcon(step) as any} size={16} color="#0284c7" />
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepInstruction}>{step.instruction}</Text>
                      {step.distanceMeters > 0 && (
                        <Text style={styles.stepDistance}>{step.distanceMeters} m</Text>
                      )}
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}

            {/* Action Bar: Exit Navigation */}
            <View style={styles.directionsFooter}>
              <TouchableOpacity
                style={styles.exitNavBtn}
                onPress={handleResetNavigation}
              >
                <Ionicons name="close-circle-outline" size={18} color="#dc2626" />
                <Text style={styles.exitNavBtnText}>Selesai / Keluar Rute</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Selected Building Detail Bottom Sheet */}
        <BuildingDetailSheet
          feature={selectedFeature}
          onClose={() => setSelectedFeature(null)}
          startNode={startPoint?.feature || null}
          onSetStart={handleSetStartFromSheet}
          onSetEnd={handleSetEndFromSheet}
          onResetNavigation={handleResetNavigation}
        />

        {/* Location Picker Modal (Start / Destination) */}
        <Modal
          visible={pickerTarget !== null}
          transparent
          animationType="slide"
          onRequestClose={() => setPickerTarget(null)}
        >
          <SafeAreaView style={styles.pickerModalBackdrop}>
            <View style={styles.pickerModalBox}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>
                  {pickerTarget === 'start' ? 'Pilih Titik Awal' : 'Pilih Gedung Tujuan'}
                </Text>
                <TouchableOpacity onPress={() => setPickerTarget(null)}>
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>

              {/* Search Box inside Modal */}
              <View style={styles.pickerSearchRow}>
                <Ionicons name="search" size={18} color="#94a3b8" />
                <TextInput
                  style={styles.pickerInput}
                  placeholder="Cari nama gedung atau fasilitas..."
                  placeholderTextColor="#94a3b8"
                  value={pickerSearch}
                  onChangeText={setPickerSearch}
                  autoFocus
                />
                {pickerSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setPickerSearch('')}>
                    <Ionicons name="close-circle" size={18} color="#94a3b8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* GPS Quick Option for Origin */}
              {pickerTarget === 'start' && (
                <TouchableOpacity
                  style={styles.gpsOption}
                  onPress={() => handleSelectPickerItem('GPS')}
                >
                  <View style={styles.gpsIconCircle}>
                    <Ionicons name="locate" size={20} color="#0284c7" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gpsOptionTitle}>Lokasi Saya Saat Ini (GPS)</Text>
                    <Text style={styles.gpsOptionSub}>Gunakan posisi koordinat GPS terkini Anda</Text>
                  </View>
                </TouchableOpacity>
              )}

              {/* List of Buildings / Facilities */}
              <FlatList
                data={filteredFeatures}
                keyExtractor={(item) => item.properties.id || item.id || item.properties.nama}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.featureItem}
                    onPress={() => handleSelectPickerItem(item)}
                  >
                    <View style={styles.featureIconBox}>
                      <Ionicons name="business" size={18} color="#0284c7" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.featureName}>{item.properties.nama}</Text>
                      {item.properties.deskripsi ? (
                        <Text style={styles.featureDesc} numberOfLines={1}>
                          {item.properties.deskripsi}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
          </SafeAreaView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  // Dedicated Top Admin Bar
  adminTopHeader: {
    height: 52,
    backgroundColor: '#1e1b4b',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 1000,
  },
  adminBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#312e81',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: '#4338ca',
  },
  adminBackText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  adminTitleCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#7c3aed',
  },
  adminBadgeText: {
    color: '#c4b5fd',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  adminSessionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  livePulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  adminSessionName: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '600',
    maxWidth: 100,
  },

  container: {
    flex: 1,
    position: 'relative',
  },
  searchBarWrapper: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    zIndex: 900,
  },

  // Google Maps Style Nav Header Card
  navHeaderCard: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 10,
    zIndex: 900,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  navTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modeSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 9,
    gap: 6,
  },
  modeBtnActive: {
    backgroundColor: '#0284c7',
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  modeBtnTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  closeNavBtn: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
  },
  inputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pinsCol: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    width: 14,
  },
  greenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10b981',
  },
  dottedLine: {
    width: 2,
    height: 22,
    backgroundColor: '#cbd5e1',
    marginVertical: 3,
  },
  redDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: '#ef4444',
  },
  fieldsCol: {
    flex: 1,
    gap: 8,
  },
  fieldBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  fieldText: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
  },
  fieldPlaceholder: {
    color: '#94a3b8',
    fontWeight: 'normal',
  },
  swapBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingRouteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  loadingRouteText: {
    fontSize: 12,
    color: '#0284c7',
    fontWeight: '500',
  },

  // Floating Action Buttons (Right)
  floatingActions: {
    position: 'absolute',
    right: 16,
    bottom: 220,
    gap: 10,
    zIndex: 850,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },

  // Directions Card (Bottom)
  directionsCard: {
    position: 'absolute',
    bottom: 20,
    left: 14,
    right: 14,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
    zIndex: 920,
    maxHeight: 360,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  directionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  timeDistanceCol: {
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  durationBig: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0f172a',
  },
  durationUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  routeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 4,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  routeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0284c7',
  },
  distanceSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  stepsToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  stepsToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
  },
  stepsList: {
    marginTop: 12,
    maxHeight: 180,
  },
  stepsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
    gap: 10,
  },
  stepIconBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#f0f9ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  stepContent: {
    flex: 1,
  },
  stepInstruction: {
    fontSize: 13,
    color: '#1e293b',
    lineHeight: 18,
  },
  stepDistance: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  directionsFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  exitNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
  },
  exitNavBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dc2626',
  },

  // Location Picker Modal
  pickerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalBox: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    height: '80%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    gap: 8,
  },
  pickerInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
  },
  gpsOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 12,
  },
  gpsIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284c7',
  },
  gpsOptionSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  featureIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  featureDesc: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
});

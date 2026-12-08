import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CampusFeature, searchCampusFeatures } from '../utils/navigation';

interface MapSearchBarProps {
  onSelectFeature: (feature: CampusFeature) => void;
  currentMode: 'street' | 'satellite';
  onToggleMode: () => void;
  onRecenter: () => void;
  onOpenInfo: () => void;
  onBackHome?: () => void;
}

const CATEGORIES = [
  'Semua',
  'Fasilitas Akademik',
  'Laboratorium',
  'Gerbang',
  'Masjid',
  'Kantin',
  'Kandang',
  'Area Parkir',
];

export function MapSearchBar({
  onSelectFeature,
  currentMode,
  onToggleMode,
  onRecenter,
  onOpenInfo,
  onBackHome,
}: MapSearchBarProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [isFocused, setIsFocused] = useState(false);

  const filteredFeatures = useMemo(() => {
    return searchCampusFeatures(query, selectedCategory).slice(0, 10);
  }, [query, selectedCategory]);

  const handleSelectItem = (item: CampusFeature) => {
    setQuery(item.properties.nama);
    setIsFocused(false);
    onSelectFeature(item);
  };

  const handleClear = () => {
    setQuery('');
  };

  return (
    <View style={styles.container}>
      {/* Search Input Bar */}
      <View style={styles.searchRow}>
        {onBackHome && (
          <TouchableOpacity style={styles.actionBtn} onPress={onBackHome} accessibilityLabel="Kembali ke Dashboard">
            <Ionicons name="home-outline" size={18} color="#1e3a8a" />
          </TouchableOpacity>
        )}
        <View style={styles.inputBox}>
          <Ionicons name="search" size={18} color="#64748b" style={styles.searchIcon} />
          <TextInput
            style={styles.input}
            placeholder="Cari gedung, lab, fasilitas..."
            placeholderTextColor="#94a3b8"
            value={query}
            onChangeText={setQuery}
            onFocus={() => setIsFocused(true)}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Satellite / Street Mode Toggle */}
        <TouchableOpacity
          style={[styles.actionBtn, currentMode === 'satellite' ? styles.satelliteActive : null]}
          onPress={onToggleMode}
        >
          <Ionicons
            name={currentMode === 'satellite' ? 'earth' : 'map'}
            size={18}
            color={currentMode === 'satellite' ? '#ffffff' : '#1e3a8a'}
          />
        </TouchableOpacity>

        {/* Recenter Campus Button */}
        <TouchableOpacity style={styles.actionBtn} onPress={onRecenter}>
          <Ionicons name="locate" size={18} color="#1e3a8a" />
        </TouchableOpacity>

        {/* Info Guide Button */}
        <TouchableOpacity style={styles.actionBtn} onPress={onOpenInfo}>
          <Ionicons name="information-circle-outline" size={20} color="#1e3a8a" />
        </TouchableOpacity>
      </View>

      {/* Category Pills (Horizontal Scroll) */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryPill, isActive ? styles.categoryPillActive : null]}
                onPress={() => {
                  setSelectedCategory(cat);
                  if (!isFocused && cat !== 'Semua') {
                    setIsFocused(true);
                  }
                }}
              >
                <Text style={[styles.categoryPillText, isActive ? styles.categoryPillTextActive : null]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Autocomplete Dropdown */}
      {isFocused && filteredFeatures.length > 0 && (
        <View style={styles.dropdown}>
          <View style={styles.dropdownHeader}>
            <Text style={styles.dropdownTitle}>Hasil Pencarian ({filteredFeatures.length})</Text>
            <TouchableOpacity onPress={() => setIsFocused(false)}>
              <Text style={styles.closeDropdownText}>Tutup</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={filteredFeatures}
            keyExtractor={(item) => item.properties.id || item.properties.nama}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectItem(item)}>
                <View style={styles.resultIconBox}>
                  <Ionicons
                    name={item.properties.tipe === 'lahan' ? 'leaf' : 'business'}
                    size={16}
                    color="#1e3a8a"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {item.properties.nama}
                  </Text>
                  {item.properties.kategori && (
                    <Text style={styles.resultCat} numberOfLines={1}>
                      {Array.isArray(item.properties.kategori)
                        ? item.properties.kategori.join(' • ')
                        : item.properties.kategori}
                    </Text>
                  )}
                </View>
                <Ionicons name="arrow-forward" size={14} color="#94a3b8" />
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    zIndex: 900,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputBox: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  satelliteActive: {
    backgroundColor: '#1e3a8a',
  },
  categoryContainer: {
    marginTop: 8,
  },
  categoryScroll: {
    gap: 6,
    paddingRight: 10,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryPillActive: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  categoryPillTextActive: {
    color: '#ffffff',
  },
  dropdown: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginTop: 8,
    maxHeight: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 10,
    padding: 10,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  closeDropdownText: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '600',
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
    gap: 10,
  },
  resultIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  resultCat: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
});


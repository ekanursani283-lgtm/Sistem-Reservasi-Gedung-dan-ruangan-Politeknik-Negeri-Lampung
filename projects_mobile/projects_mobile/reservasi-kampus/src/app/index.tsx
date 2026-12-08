import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function IndexScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkRoleAndRedirect = async () => {
      try {
        const userId = await AsyncStorage.getItem('user_id');
        const role = await AsyncStorage.getItem('user_role');

        if (userId && role) {
          if (role === 'admin') {
            router.replace('/dashboard-admin' as any);
          } else if (role === 'penjaga') {
            router.replace('/(penjaga)/home' as any);
          } else if (role === 'mahasiswa') {
            router.replace('/(mahasiswa)/home' as any);
          } else {
            router.replace('/(tabs)/home' as any);
          }
        } else {
          // Belum login -> Langsung ke Dashboard Awal (Halaman Publik)
          router.replace('/(tabs)/home' as any);
        }
      } catch (e) {
        router.replace('/(tabs)/home' as any);
      } finally {
        setLoading(false);
      }
    };

    checkRoleAndRedirect();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' }}>
      <ActivityIndicator size="large" color="#1e3a8a" />
    </View>
  );
}

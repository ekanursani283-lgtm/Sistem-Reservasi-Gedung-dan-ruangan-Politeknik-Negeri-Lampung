import React, { useState, useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function TabLayout() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkLoginStatus = async () => {
      const token = await AsyncStorage.getItem('user_id');
      setIsLoggedIn(!!token);
    };
    checkLoginStatus();
  }, []);

  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: '#1e3a8a',
      tabBarInactiveTintColor: '#94a3b8',
      headerShown: false,
      tabBarStyle: {
        backgroundColor: '#ffffff',
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        height: 65,
        paddingBottom: 10,
        paddingTop: 8,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.05,
        shadowRadius: 10
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700'
      }
    }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={22} color={color as string} />
          )
        }}
      />
      <Tabs.Screen
        name="peta"
        options={{
          title: 'Peta Kampus',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'map' : 'map-outline'} size={22} color={color as string} />
          )
        }}
      />
      <Tabs.Screen
        name="gedung"
        options={{
          title: 'Ruangan',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'business' : 'business-outline'} size={22} color={color as string} />
          )
        }}
      />
      <Tabs.Screen
        name="riwayat"
        options={{
          title: 'Riwayat',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'receipt' : 'receipt-outline'} size={22} color={color as string} />
          )
        }}
      />
      <Tabs.Screen
        name="auth"
        options={{
          title: isLoggedIn ? 'Dashboard' : 'Masuk',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={isLoggedIn ? (focused ? 'apps' : 'apps-outline') : (focused ? 'log-in' : 'log-in-outline')}
              size={22}
              color={color as string}
            />
          )
        }}
        listeners={{
          tabPress: async (e) => {
            e.preventDefault();
            if (!isLoggedIn) {
              router.push('/login');
            } else {
              const role = await AsyncStorage.getItem('user_role');
              if (role === 'admin') {
                router.push('/dashboard-admin');
              } else if (role === 'penjaga') {
                router.push('/(penjaga)/home');
              } else {
                router.push('/(mahasiswa)/home');
              }
            }
          }
        }}
      />
    </Tabs>
  );
}
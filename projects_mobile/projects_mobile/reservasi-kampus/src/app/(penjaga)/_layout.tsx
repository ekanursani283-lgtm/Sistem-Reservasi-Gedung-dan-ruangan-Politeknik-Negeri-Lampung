import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function PenjagaLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#1e40af', headerShown: false }}>
      <Tabs.Screen
        name="home"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color as string} /> }}
      />
      <Tabs.Screen
        name="reservasi"
        options={{ title: 'Verifikasi', tabBarIcon: ({ color }) => <Ionicons name="checkmark-done-circle" size={24} color={color as string} /> }}
      />
      <Tabs.Screen
        name="gedung"
        options={{ title: 'Gedung Saya', tabBarIcon: ({ color }) => <Ionicons name="business" size={24} color={color as string} /> }}
      />
    </Tabs>
  );
}
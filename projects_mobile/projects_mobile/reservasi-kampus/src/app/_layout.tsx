import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(mahasiswa)" options={{ headerShown: false }} />
      <Stack.Screen name="(penjaga)" options={{ headerShown: false }} />
      <Stack.Screen name="detail-gedung" options={{ headerShown: false }} />
      <Stack.Screen name="pilih-ruangan" options={{ headerShown: false }} />
      <Stack.Screen name="dashboard-admin" options={{ headerShown: false }} />
      <Stack.Screen name="data-gedung-admin" options={{ headerShown: false }} />
      <Stack.Screen name="kelola-ruangan" options={{ headerShown: false }} />
      <Stack.Screen name="kelola-user" options={{ headerShown: false }} />
      <Stack.Screen name="semua-reservasi-admin" options={{ headerShown: false }} />
      <Stack.Screen name="peta-admin" options={{ headerShown: false }} />
      <Stack.Screen name="tentang-kampus" options={{ headerShown: false }} />
    </Stack>
  );
}

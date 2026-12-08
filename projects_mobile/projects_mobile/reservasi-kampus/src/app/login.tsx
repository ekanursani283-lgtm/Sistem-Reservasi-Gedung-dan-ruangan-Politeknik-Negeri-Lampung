import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../api/axios';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const router = useRouter();

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleLogin = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      const msg = 'Email dan Password wajib diisi!';
      setErrorMessage(msg);
      showAlert('Peringatan', msg);
      return;
    }

    setLoading(true);

    try {
      console.log('[LOGIN] Mengirim request login ke backend:', cleanEmail);
      const response = await api.post('/login', {
        email: cleanEmail,
        password: cleanPassword,
      });

      console.log('[LOGIN] Respons diterima:', response.data);

      const user = response.data?.user;

      if (!user) {
        throw new Error('Data pengguna tidak ditemukan dalam respons server.');
      }

      // Simpan session user ke AsyncStorage
      await AsyncStorage.setItem('user_id', String(user.id));
      await AsyncStorage.setItem('user_nama', String(user.nama || ''));
      await AsyncStorage.setItem('user_role', String(user.role || 'mahasiswa'));
      await AsyncStorage.setItem('user_email', String(user.email || ''));
      if (user.nim) await AsyncStorage.setItem('user_nim', String(user.nim));
      if (user.prodi) await AsyncStorage.setItem('user_prodi', String(user.prodi));
      if (user.jurusan) await AsyncStorage.setItem('user_jurusan', String(user.jurusan));

      setSuccessMessage(`Selamat datang kembali, ${user.nama}! Mengalihkan ke dashboard...`);
      showAlert('Sukses', `Selamat datang kembali, ${user.nama}!`);

      // Arahkan sesuai peran pengguna (RBAC)
      setTimeout(() => {
        if (user.role === 'admin') {
          router.replace('/dashboard-admin' as any);
        } else if (user.role === 'penjaga') {
          router.replace('/(penjaga)/home' as any);
        } else {
          router.replace('/(mahasiswa)/home' as any);
        }
      }, 500);

    } catch (error: any) {
      console.error('[LOGIN ERROR]', error);
      let pesan = 'Gagal terhubung ke server backend.';

      if (error.response?.data?.message) {
        pesan = error.response.data.message;
      } else if (error.message?.includes('timeout') || error.code === 'ECONNABORTED') {
        pesan = 'Koneksi ke server timeout. Pastikan backend di port 3000 sedang berjalan.';
      } else if (error.message?.includes('Network Error') || !error.response) {
        pesan = 'Tidak dapat menghubungi server (port 3000). Periksa koneksi backend Anda.';
      } else if (error.message) {
        pesan = error.message;
      }

      setErrorMessage(pesan);
      showAlert('Login Gagal', pesan);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Background Gradient Elegan (pointerEvents none agar tidak memblokir sentuhan) */}
      <LinearGradient
        colors={['#1e3a8a', '#3b82f6']}
        style={styles.topBackground}
        pointerEvents="none"
      />

      {/* Tombol Kembali ke Beranda */}
      <TouchableOpacity
        style={styles.backHomeBtn}
        activeOpacity={0.7}
        onPress={() => router.replace('/(tabs)/home' as any)}
      >
        <Ionicons name="arrow-back" size={20} color="#ffffff" style={{ marginRight: 6 }} />
        <Text style={styles.backHomeText}>Kembali ke Beranda</Text>
      </TouchableOpacity>

      <KeyboardAvoidingView
        style={styles.contentContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
        >
          {/* Header Identitas */}
          <View style={styles.headerContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="school" size={48} color="#1e3a8a" />
            </View>
            <Text style={styles.title}>Portal Masuk Sistem</Text>
            <Text style={styles.subtitle}>Politeknik Negeri Lampung</Text>
          </View>

          {/* Kartu Formulir Login */}
          <View style={styles.formCard}>
            <Text style={styles.welcomeText}>Masuk ke Akun Anda</Text>
            <Text style={styles.instructionText}>
              Silakan masukkan email dan password akun terdaftar Anda untuk melanjutkan.
            </Text>

            {/* Banner Pesan Error */}
            {errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color="#dc2626" style={{ marginRight: 8 }} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Banner Pesan Sukses */}
            {successMessage ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle" size={18} color="#16a34a" style={{ marginRight: 8 }} />
                <Text style={styles.successText}>{successMessage}</Text>
              </View>
            ) : null}

            {/* Input Email */}
            <View style={styles.inputContainer}>
              <Ionicons
                name="mail-outline"
                size={20}
                color="#94a3b8"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Alamat Email"
                placeholderTextColor="#94a3b8"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errorMessage) setErrorMessage('');
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                editable={!loading}
              />
            </View>

            {/* Input Password */}
            <View style={styles.inputContainer}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color="#94a3b8"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Kata Sandi"
                placeholderTextColor="#94a3b8"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errorMessage) setErrorMessage('');
                }}
                secureTextEntry={!showPassword}
                editable={!loading}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                activeOpacity={0.6}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              >
                <Ionicons
                  name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color="#94a3b8"
                />
              </TouchableOpacity>
            </View>

            {/* Tombol Masuk Sekarang */}
            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              activeOpacity={0.7}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#ffffff" size="small" style={{ marginRight: 8 }} />
                  <Text style={styles.loginButtonText}>Memproses Masuk...</Text>
                </View>
              ) : (
                <Text style={styles.loginButtonText}>Masuk Sekarang</Text>
              )}
            </TouchableOpacity>

            {/* Link Navigasi ke Halaman Registrasi */}
            <TouchableOpacity
              onPress={() => router.push('/register')}
              style={styles.registerLink}
              activeOpacity={0.6}
            >
              <Text style={styles.registerText}>
                Belum punya akun?{' '}
                <Text style={styles.registerTextBold}>Daftar di sini</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '42%',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  backHomeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    top: Platform.OS === 'android' ? 36 : 24,
    left: 20,
    zIndex: 50,
    elevation: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  backHomeText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  contentContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 85,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoCircle: {
    width: 80,
    height: 80,
    backgroundColor: '#ffffff',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#bfdbfe',
    marginTop: 4,
    letterSpacing: 1,
  },
  formCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  instructionText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 16,
    marginTop: 4,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '600',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  successText: {
    flex: 1,
    color: '#16a34a',
    fontSize: 13,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 14,
    height: 52,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
  },
  loginButton: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 15,
    borderRadius: 12,
    marginTop: 6,
    elevation: 4,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonDisabled: {
    backgroundColor: '#93c5fd',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    color: '#ffffff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 15,
  },
  registerLink: {
    marginTop: 22,
    alignItems: 'center',
    padding: 6,
  },
  registerText: {
    color: '#64748b',
    fontSize: 13,
  },
  registerTextBold: {
    fontWeight: 'bold',
    color: '#1e3a8a',
  },
});

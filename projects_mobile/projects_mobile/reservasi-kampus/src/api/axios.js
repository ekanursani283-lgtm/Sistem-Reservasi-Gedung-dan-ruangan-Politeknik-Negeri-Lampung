import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getHostIp = () => {
  if (Platform.OS === 'web') {
    return 'localhost';
  }

  // Ambil IP laptop dari alamat Metro Expo
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost;

  if (hostUri) {
    const ip = hostUri.split(':')[0];

    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return ip;
    }
  }

  // Fallback khusus Android Emulator
  if (Platform.OS === 'android') {
    return '10.0.2.2';
  }

  return '192.168.18.52';
};

const HOST_IP = getHostIp();

export const SERVER_URL = `http://${HOST_IP}:3000`;
export const BASE_URL = `${SERVER_URL}/api`;

console.log('[API CONFIG] Platform.OS:', Platform.OS);
console.log('[API CONFIG] HOST_IP:', HOST_IP);
console.log('[API CONFIG] BASE_URL:', BASE_URL);

export const getImageUrl = (urlPath) => {
  if (!urlPath) return null;

  if (urlPath.startsWith('http://') || urlPath.startsWith('https://')) {
    return urlPath;
  }

  const cleanPath = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
  return `${SERVER_URL}${cleanPath}`;
};

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;

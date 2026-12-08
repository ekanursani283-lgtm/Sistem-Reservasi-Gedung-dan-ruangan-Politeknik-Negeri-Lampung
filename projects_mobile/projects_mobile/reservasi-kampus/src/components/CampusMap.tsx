import React, { useRef, useImperativeHandle, forwardRef, useEffect, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { getCampusMapHtml } from './mapHtml';
import { CampusFeature } from '../utils/navigation';

export interface CampusMapRef {
  setMode: (mode: 'street' | 'satellite') => void;
  focusOnFeature: (featureId: string) => void;
  focusOnCoordinates: (lat: number, lng: number, zoom?: number) => void;
  drawRoute: (coordinates: [number, number][]) => void;
  clearRoute: () => void;
  recenter: () => void;
  locateUser: () => void;
}

interface CampusMapProps {
  initialMode?: 'street' | 'satellite';
  onSelectFeature?: (feature: CampusFeature) => void;
  onMapReady?: () => void;
  onUserLocation?: (coords: { lat: number; lng: number; isFallback?: boolean }) => void;
}

export const CampusMap = forwardRef<CampusMapRef, CampusMapProps>(
  ({ initialMode = 'satellite', onSelectFeature, onMapReady, onUserLocation }, ref) => {
    const webViewRef = useRef<any>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [isMapReady, setIsMapReady] = useState(false);
    const [htmlContent] = useState(() => getCampusMapHtml(initialMode));

    const postToMap = (data: any) => {
      if (Platform.OS === 'web') {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          iframeRef.current.contentWindow.postMessage(JSON.stringify(data), '*');
        }
      } else {
        if (webViewRef.current) {
          const jsCode = `
            if (window.mapBridge) {
              ${data.action === 'SET_MODE' ? `window.mapBridge.setMapMode('${data.mode}');` : ''}
              ${data.action === 'FOCUS_FEATURE' ? `window.mapBridge.focusOnFeature('${data.featureId}');` : ''}
              ${data.action === 'FOCUS_COORDS' ? `window.mapBridge.focusOnCoordinates(${data.lat}, ${data.lng}, ${data.zoom || 17.5});` : ''}
              ${data.action === 'DRAW_ROUTE' ? `window.mapBridge.drawRoute(${JSON.stringify(data.coordinates)});` : ''}
              ${data.action === 'CLEAR_ROUTE' ? `window.mapBridge.clearRoute();` : ''}
              ${data.action === 'RECENTER' ? `window.mapBridge.recenter();` : ''}
              ${data.action === 'LOCATE_USER' ? `window.mapBridge.locateUser();` : ''}
            }
            true;
          `;
          webViewRef.current.injectJavaScript(jsCode);
        }
      }
    };

    useImperativeHandle(ref, () => ({
      setMode: (mode: 'street' | 'satellite') => {
        postToMap({ action: 'SET_MODE', mode });
      },
      focusOnFeature: (featureId: string) => {
        postToMap({ action: 'FOCUS_FEATURE', featureId });
      },
      focusOnCoordinates: (lat: number, lng: number, zoom?: number) => {
        postToMap({ action: 'FOCUS_COORDS', lat, lng, zoom });
      },
      drawRoute: (coordinates: [number, number][]) => {
        postToMap({ action: 'DRAW_ROUTE', coordinates });
      },
      clearRoute: () => {
        postToMap({ action: 'CLEAR_ROUTE' });
      },
      recenter: () => {
        postToMap({ action: 'RECENTER' });
      },
      locateUser: () => {
        postToMap({ action: 'LOCATE_USER' });
      },
    }));

    const handleMessage = (event: any) => {
      try {
        const rawData = event.nativeEvent ? event.nativeEvent.data : event.data;
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (!parsed || !parsed.type) return;

        if (parsed.type === 'MAP_READY') {
          setIsMapReady(true);
          if (onMapReady) onMapReady();
        } else if (parsed.type === 'SELECT_FEATURE') {
          if (onSelectFeature && parsed.payload?.feature) {
            onSelectFeature(parsed.payload.feature);
          }
        } else if (parsed.type === 'USER_LOCATION') {
          if (onUserLocation && parsed.payload) {
            onUserLocation(parsed.payload);
          }
        }
      } catch (err) {
        console.warn('Map message handler error:', err);
      }
    };

    // Web-specific event listener
    useEffect(() => {
      if (Platform.OS === 'web') {
        const webMessageHandler = (event: MessageEvent) => {
          handleMessage(event);
        };
        window.addEventListener('message', webMessageHandler);
        return () => window.removeEventListener('message', webMessageHandler);
      }
    }, []);

    if (Platform.OS === 'web') {
      return (
        <View style={styles.container}>
          <iframe
            ref={iframeRef as any}
            srcDoc={htmlContent}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
            }}
            title="Peta Kampus Polinela"
          />
        </View>
      );
    }

    const WebViewComponent = WebView as any;
    return (
      <View style={styles.container}>
        <WebViewComponent
          ref={webViewRef}
          source={{ html: htmlContent }}
          style={styles.webview}
          originWhitelist={['*']}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          onMessage={handleMessage}
          scalesPageToFit={true}
          scrollEnabled={false}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        />
        {!isMapReady && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#1e3a8a" />
          </View>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

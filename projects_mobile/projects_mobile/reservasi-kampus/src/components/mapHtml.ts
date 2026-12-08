import gedungData from '../../assets/data/gedung.json';
import lahanData from '../../assets/data/lahan.json';
import polinelaData from '../../assets/data/polinela.json';
import jalanData from '../../assets/data/jalan.json';
import lineData from '../../assets/data/line.json';

export function getCampusMapHtml(initialMode: 'street' | 'satellite' = 'satellite'): string {
  const gedungJson = JSON.stringify(gedungData);
  const lahanJson = JSON.stringify(lahanData);
  const polinelaJson = JSON.stringify(polinelaData);
  const jalanJson = JSON.stringify(jalanData);
  const lineJson = JSON.stringify(lineData);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Peta Kampus Polinela</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background-color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .leaflet-control-attribution {
      font-size: 9px !important;
      background: rgba(255,255,255,0.7) !important;
    }
    .custom-tooltip {
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(255,255,255,0.3);
      border-radius: 6px;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      box-shadow: 0 4px 8px rgba(0,0,0,0.3);
    }
    .road-tooltip {
      background: rgba(30, 41, 59, 0.92);
      border: 1px solid #38bdf8;
      border-radius: 4px;
      color: #f8fafc;
      font-size: 10px;
      font-weight: 600;
      padding: 2px 6px;
    }
    .leaflet-tooltip-top:before {
      border-top-color: rgba(15, 23, 42, 0.9);
    }

    /* GPS User Marker Pulse */
    .user-gps-pulse {
      width: 18px;
      height: 18px;
      background-color: #2563eb;
      border: 3px solid #ffffff;
      border-radius: 50%;
      box-shadow: 0 0 12px rgba(37, 99, 235, 0.9);
      animation: gps-pulse 1.8s infinite;
    }
    @keyframes gps-pulse {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.7); }
      70% { transform: scale(1.15); box-shadow: 0 0 0 12px rgba(37, 99, 235, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(37, 99, 235, 0); }
    }

    /* Route Markers A & B */
    .route-marker-badge {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 800;
      font-size: 13px;
      border: 2px solid #ffffff;
      box-shadow: 0 3px 10px rgba(0,0,0,0.5);
    }
    .route-marker-start { background-color: #10b981; }
    .route-marker-end { background-color: #ef4444; }

    /* Custom Leaflet GPS Control */
    .leaflet-control-gps {
      background: #ffffff;
      border-radius: 8px !important;
      border: 1px solid #cbd5e1 !important;
      box-shadow: 0 2px 6px rgba(0,0,0,0.15) !important;
      overflow: hidden;
    }
    .leaflet-control-gps a {
      width: 36px !important;
      height: 36px !important;
      line-height: 36px !important;
      display: flex !important;
      align-items: center;
      justify-content: center;
      color: #1e3a8a;
      text-decoration: none;
      font-size: 18px;
      cursor: pointer;
    }
    .leaflet-control-gps a:hover {
      background-color: #f1f5f9;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function() {
      var campusCenter = [-5.3566, 105.2309];
      var currentMode = '${initialMode}';

      // 1. Initialize Leaflet Map
      var map = L.map('map', {
        center: campusCenter,
        zoom: 16.5,
        minZoom: 15,
        maxZoom: 19,
        zoomControl: false,
        maxBounds: [
          [-5.3680, 105.2150],
          [-5.3450, 105.2460]
        ]
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // 2. Tile Layers (Satellite & Street)
      var satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Esri World Imagery'
      });

      var streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      });

      if (currentMode === 'satellite') {
        satelliteLayer.addTo(map);
      } else {
        streetLayer.addTo(map);
      }

      // GeoJSON Data Injected
      var gedungGeoJson = ${gedungJson};
      var lahanGeoJson = ${lahanJson};
      var polinelaGeoJson = ${polinelaJson};
      var jalanGeoJson = ${jalanJson};
      var lineGeoJson = ${lineJson};

      // 3. Masking Kawasan Polinela
      try {
        var campusCoords = polinelaGeoJson.features[0].geometry.coordinates[0];
        var worldRing = [[-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90]];
        var invertedMask = {
          type: 'FeatureCollection',
          features: [{
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [worldRing, campusCoords]
            }
          }]
        };

        L.geoJSON(invertedMask, {
          style: {
            fillColor: '#0f172a',
            fillOpacity: 0.45,
            stroke: false
          }
        }).addTo(map);

        L.geoJSON(polinelaGeoJson, {
          style: {
            color: '#38bdf8',
            weight: 2,
            opacity: 0.8,
            fill: false,
            dashArray: '4, 4'
          }
        }).addTo(map);
      } catch (e) {
        console.error('Mask error:', e);
      }

      // 4. Area Aspal Jalan (Pavement Polygons)
      try {
        L.geoJSON(jalanGeoJson, {
          style: {
            fillColor: '#334155',
            fillOpacity: 0.65,
            color: '#1e293b',
            weight: 1.5,
            lineJoin: 'round'
          }
        }).addTo(map);
      } catch (e) {
        console.error('Jalan pavement layer error:', e);
      }

      // 5. Jaringan Jalan Kampus Riil (55 Centerline LineStrings dengan Casing + Core)
      var roadNetworkLayers = [];
      try {
        // Casing luar gelap untuk kontras di atas citra satelit
        L.geoJSON(lineGeoJson, {
          style: {
            color: '#0f172a',
            weight: 5.5,
            opacity: 0.75,
            lineCap: 'round',
            lineJoin: 'round'
          }
        }).addTo(map);

        // Core putih/terang untuk garis jalan yang terlihat jelas
        L.geoJSON(lineGeoJson, {
          style: {
            color: '#f8fafc',
            weight: 2.8,
            opacity: 0.95,
            lineCap: 'round',
            lineJoin: 'round'
          },
          onEachFeature: function(feature, layer) {
            roadNetworkLayers.push(layer);
            var roadName = feature.properties ? feature.properties.nama : '';
            if (roadName) {
              layer.bindTooltip('Jalur ' + roadName.replace('+', ' \u2192 '), {
                className: 'road-tooltip',
                direction: 'top',
                sticky: true
              });
            }
          }
        }).addTo(map);
      } catch (e) {
        console.error('Jaringan jalan line layer error:', e);
      }

      // 6. Lahan Layer
      var lahanLayerGroup = L.geoJSON(lahanGeoJson, {
        style: function() {
          return {
            fillColor: '#059669',
            fillOpacity: 0.45,
            color: '#047857',
            weight: 1.5,
            opacity: 0.9
          };
        },
        onEachFeature: function(feature, layer) {
          layer.on({
            mouseover: function() {
              this.setStyle({ fillOpacity: 0.75, weight: 2.5, color: '#10b981' });
            },
            mouseout: function() {
              lahanLayerGroup.resetStyle(this);
            },
            click: function() {
              sendToApp('SELECT_FEATURE', { feature: feature });
            }
          });
          if (feature.properties && feature.properties.nama) {
            layer.bindTooltip(feature.properties.nama, {
              className: 'custom-tooltip',
              direction: 'center',
              permanent: false
            });
          }
        }
      }).addTo(map);

      // 7. Gedung Layer (Interactive)
      var buildingLayersMap = {};
      var gedungLayerGroup = L.geoJSON(gedungGeoJson, {
        style: function() {
          return {
            fillColor: '#3b82f6',
            fillOpacity: 0.55,
            color: '#1e3a8a',
            weight: 2,
            opacity: 0.95
          };
        },
        onEachFeature: function(feature, layer) {
          var id = feature.properties ? feature.properties.id : null;
          if (id) {
            buildingLayersMap[id] = layer;
          }

          layer.on({
            mouseover: function() {
              this.setStyle({ fillColor: '#60a5fa', fillOpacity: 0.85, weight: 3, color: '#2563eb' });
            },
            mouseout: function() {
              if (selectedBuildingId !== id) {
                gedungLayerGroup.resetStyle(this);
              }
            },
            click: function() {
              highlightBuilding(id);
              sendToApp('SELECT_FEATURE', { feature: feature });
            }
          });

          if (feature.properties && feature.properties.nama) {
            layer.bindTooltip(feature.properties.nama, {
              className: 'custom-tooltip',
              direction: 'center',
              permanent: false
            });
          }
        }
      }).addTo(map);

      // Selected Building & Route State
      var selectedBuildingId = null;
      var activeRouteCasing = null;
      var activeRoutePolyline = null;
      var startMarker = null;
      var endMarker = null;
      var userLocationMarker = null;
      var userAccuracyCircle = null;

      function highlightBuilding(id) {
        if (selectedBuildingId && buildingLayersMap[selectedBuildingId]) {
          gedungLayerGroup.resetStyle(buildingLayersMap[selectedBuildingId]);
        }
        selectedBuildingId = id;
        if (id && buildingLayersMap[id]) {
          buildingLayersMap[id].setStyle({
            fillColor: '#f59e0b',
            fillOpacity: 0.85,
            color: '#d97706',
            weight: 3.5
          });
        }
      }

      function sendToApp(type, payload) {
        var message = JSON.stringify({ type: type, payload: payload });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(message);
        } else if (window.parent && window.parent.postMessage) {
          window.parent.postMessage(message, '*');
        }
      }

      // 8. Custom GPS Control
      var GPSControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function() {
          var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-gps');
          var link = L.DomUtil.create('a', '', container);
          link.innerHTML = '&#9678;';
          link.title = 'Lokasi Saya Saat Ini (GPS)';
          L.DomEvent.on(link, 'click', function(e) {
            L.DomEvent.stopPropagation(e);
            L.DomEvent.preventDefault(e);
            locateUser();
          });
          return container;
        }
      });
      map.addControl(new GPSControl());

      function locateUser() {
        if (!navigator.geolocation) {
          alert('Geolokasi tidak didukung oleh browser Anda.');
          return;
        }
        navigator.geolocation.getCurrentPosition(
          function(pos) {
            var lat = pos.coords.latitude;
            var lng = pos.coords.longitude;

            if (userLocationMarker) map.removeLayer(userLocationMarker);
            if (userAccuracyCircle) map.removeLayer(userAccuracyCircle);

            var pulseIcon = L.divIcon({
              className: 'user-gps-pulse',
              iconSize: [18, 18],
              iconAnchor: [9, 9]
            });

            userLocationMarker = L.marker([lat, lng], { icon: pulseIcon }).addTo(map);
            userAccuracyCircle = L.circle([lat, lng], {
              radius: pos.coords.accuracy || 25,
              color: '#3b82f6',
              fillColor: '#60a5fa',
              fillOpacity: 0.15,
              weight: 1
            }).addTo(map);

            map.flyTo([lat, lng], 18, { animate: true, duration: 1.2 });
            sendToApp('USER_LOCATION', { lat: lat, lng: lng, accuracy: pos.coords.accuracy });
          },
          function(err) {
            console.warn('Geolocation error:', err.message);
            // Fallback: gunakan gerbang masuk Polinela jika diuji di lingkungan desktop/lokal
            var fallbackLat = -5.3585;
            var fallbackLng = 105.2338;
            map.flyTo([fallbackLat, fallbackLng], 17.5, { animate: true, duration: 1.2 });
            sendToApp('USER_LOCATION', { lat: fallbackLat, lng: fallbackLng, isFallback: true });
          },
          { enableHighAccuracy: true, timeout: 6000 }
        );
      }

      // API exposed for React Native wrapper
      window.mapBridge = {
        setMapMode: function(mode) {
          if (mode === currentMode) return;
          currentMode = mode;
          if (mode === 'satellite') {
            map.removeLayer(streetLayer);
            satelliteLayer.addTo(map);
          } else {
            map.removeLayer(satelliteLayer);
            streetLayer.addTo(map);
          }
        },

        focusOnCoordinates: function(lat, lng, zoom) {
          map.flyTo([lat, lng], zoom || 17.5, {
            animate: true,
            duration: 1.2
          });
        },

        focusOnFeature: function(featureId) {
          highlightBuilding(featureId);
          var layer = buildingLayersMap[featureId];
          if (layer) {
            var bounds = layer.getBounds();
            map.flyToBounds(bounds, {
              padding: [50, 50],
              maxZoom: 18,
              animate: true,
              duration: 1.2
            });
          }
        },

        recenter: function() {
          map.flyTo(campusCenter, 16.5, { animate: true, duration: 1.2 });
          if (selectedBuildingId && buildingLayersMap[selectedBuildingId]) {
            gedungLayerGroup.resetStyle(buildingLayersMap[selectedBuildingId]);
            selectedBuildingId = null;
          }
        },

        locateUser: function() {
          locateUser();
        },

        drawRoute: function(latLngCoordinates) {
          // Clear old route
          window.mapBridge.clearRoute();

          if (!latLngCoordinates || latLngCoordinates.length === 0) return;

          // Outer Casing White Border (Google Maps style)
          activeRouteCasing = L.polyline(latLngCoordinates, {
            color: '#ffffff',
            weight: 8,
            opacity: 1,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);

          // Inner Vibrant Core Line
          activeRoutePolyline = L.polyline(latLngCoordinates, {
            color: '#0284c7',
            weight: 5,
            opacity: 1,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);

          // Start Marker (A - Hijau)
          var startCoord = latLngCoordinates[0];
          var startIcon = L.divIcon({
            className: 'route-marker-badge route-marker-start',
            html: 'A',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          startMarker = L.marker(startCoord, { icon: startIcon }).addTo(map);

          // End Marker (B - Merah)
          var endCoord = latLngCoordinates[latLngCoordinates.length - 1];
          var endIcon = L.divIcon({
            className: 'route-marker-badge route-marker-end',
            html: 'B',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          endMarker = L.marker(endCoord, { icon: endIcon }).addTo(map);

          // Fit bounds to entire route
          map.fitBounds(activeRoutePolyline.getBounds(), {
            padding: [70, 70],
            animate: true,
            duration: 1.2
          });
        },

        clearRoute: function() {
          if (activeRouteCasing) {
            map.removeLayer(activeRouteCasing);
            activeRouteCasing = null;
          }
          if (activeRoutePolyline) {
            map.removeLayer(activeRoutePolyline);
            activeRoutePolyline = null;
          }
          if (startMarker) {
            map.removeLayer(startMarker);
            startMarker = null;
          }
          if (endMarker) {
            map.removeLayer(endMarker);
            endMarker = null;
          }
        }
      };

      // Listen for window postMessage in Web mode
      window.addEventListener('message', function(event) {
        try {
          var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (!data || !data.action) return;
          if (data.action === 'SET_MODE') window.mapBridge.setMapMode(data.mode);
          if (data.action === 'FOCUS_FEATURE') window.mapBridge.focusOnFeature(data.featureId);
          if (data.action === 'FOCUS_COORDS') window.mapBridge.focusOnCoordinates(data.lat, data.lng, data.zoom);
          if (data.action === 'DRAW_ROUTE') window.mapBridge.drawRoute(data.coordinates);
          if (data.action === 'CLEAR_ROUTE') window.mapBridge.clearRoute();
          if (data.action === 'RECENTER') window.mapBridge.recenter();
          if (data.action === 'LOCATE_USER') window.mapBridge.locateUser();
        } catch (err) {
          console.error('Map message error:', err);
        }
      });

      sendToApp('MAP_READY', { status: 'ready' });
    })();
  </script>
</body>
</html>`;
}

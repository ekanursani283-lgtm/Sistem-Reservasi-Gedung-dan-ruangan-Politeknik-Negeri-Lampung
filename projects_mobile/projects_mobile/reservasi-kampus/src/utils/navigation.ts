import * as turf from '@turf/turf';
import gedungDataRaw from '../../assets/data/gedung.json';
import lahanDataRaw from '../../assets/data/lahan.json';
import lineDataRaw from '../../assets/data/line.json';
import polinelaDataRaw from '../../assets/data/polinela.json';

// Import geojson-path-finder safely
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pfModule = require('geojson-path-finder');
const PathFinder = pfModule.default || pfModule;

export interface FeatureProperties {
  id: string;
  nama: string;
  tipe?: string;
  kategori?: string | string[];
  deskripsi?: string;
  foto_urls?: string[];
  [key: string]: any;
}

export interface CampusFeature {
  id?: string;
  type: 'Feature';
  properties: FeatureProperties;
  geometry: {
    type: 'Polygon' | 'MultiPolygon' | 'Point' | 'LineString';
    coordinates: any;
  };
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds?: number;
  streetName: string;
  type: 'depart' | 'turn' | 'straight' | 'arrive' | string;
  modifier?: string; // 'left' | 'right' | 'slight left' | 'slight right'
}

export interface RouteResult {
  coordinates: [number, number][]; // [lat, lng] for Leaflet polyline
  distanceMeters: number;
  durationMinutes: number;
  mode: 'foot' | 'driving';
  steps: RouteStep[];
  source: 'osrm' | 'campus-network';
}

// In-memory cache for all features
export const gedungFeatures: CampusFeature[] = (gedungDataRaw as any).features || [];
export const lahanFeatures: CampusFeature[] = (lahanDataRaw as any).features || [];
export const allFeatures: CampusFeature[] = [...gedungFeatures, ...lahanFeatures];

// 1. Batas Geografis (Geofence) Resmi Kawasan Kampus POLINELA (polinela.json)
export const campusPolygon: any = (polinelaDataRaw as any).features[0];
export const campusBoundaryLine: any = turf.polygonToLine(campusPolygon);

/**
 * Memeriksa apakah titik [lat, lng] berada di dalam kawasan kampus POLINELA.
 * Toleransi default 85 meter agar gerbang utama, gerbang samping, dan gerbang belakang
 * yang terletak persis di batas terluar lahan kampus tetap teridentifikasi sebagai titik internal.
 */
export function isPointInsideCampus(coords: [number, number], toleranceMeters = 85): boolean {
  try {
    const pt = turf.point([coords[1], coords[0]]); // [lng, lat]
    if (turf.booleanPointInPolygon(pt, campusPolygon)) {
      return true;
    }
    const distToBoundary = turf.pointToLineDistance(pt, campusBoundaryLine, { units: 'meters' });
    return distToBoundary <= toleranceMeters;
  } catch (err) {
    return true; // Fallback aman jika evaluasi geometri bermasalah
  }
}

/**
 * Memeriksa apakah seluruh segmen koordinat rute tetap berada di dalam atau di batas koridor kampus.
 * Berfungsi mencegah rute bocor / memutar ke jalan raya umum (bypass) di luar kawasan kampus.
 */
export function isRouteConfinedToCampus(
  latLngCoords: [number, number][],
  maxAllowedOutsideMeters = 60
): boolean {
  try {
    for (const [lat, lng] of latLngCoords) {
      const pt = turf.point([lng, lat]);
      if (!turf.booleanPointInPolygon(pt, campusPolygon)) {
        const dist = turf.pointToLineDistance(pt, campusBoundaryLine, { units: 'meters' });
        if (dist > maxAllowedOutsideMeters) {
          return false;
        }
      }
    }
    return true;
  } catch (err) {
    return true;
  }
}

// 2. Pemisahan Jaringan Jalan Internal Kampus (Jalan Kaki vs Kendaraan)
// Jaringan Pejalan Kaki: mencakup seluruh 55 centerline (jalan utama, koridor penghubung, jalur gazebo, setapak taman)
let footPathFinderInstance: any = null;
let footVerticesCache: any = null;

// Jaringan Kendaraan: mencakup jalan internal beraspal/paving yang dapat dilalui mobil/motor,
// mengecualikan koridor pejalan kaki sempit (gazebo, jalan setapak belakang sekretariat/sawah)
let drivePathFinderInstance: any = null;
let driveVerticesCache: any = null;

const pedestrianOnlyKeywords = ['3gazebo', 'sekret hmj', 'lahannya', 'sawah', 'gudang+buntu'];

const getFootPathFinder = () => {
  if (!footPathFinderInstance) {
    footPathFinderInstance = new PathFinder(lineDataRaw as any, { precision: 1e-4 });
    footVerticesCache = turf.explode(lineDataRaw as any);
  }
  return { pathFinder: footPathFinderInstance, vertices: footVerticesCache };
};

const getDrivePathFinder = () => {
  if (!drivePathFinderInstance) {
    const vehicleLinesData: any = {
      type: 'FeatureCollection',
      features: (lineDataRaw as any).features.filter((f: any) => {
        const name = (f.properties?.nama || '').toLowerCase();
        return !pedestrianOnlyKeywords.some((k) => name.includes(k));
      }),
    };
    drivePathFinderInstance = new PathFinder(vehicleLinesData, { precision: 1e-4 });
    driveVerticesCache = turf.explode(vehicleLinesData);
  }
  return { pathFinder: drivePathFinderInstance, vertices: driveVerticesCache };
};

/**
 * Get center coordinates [latitude, longitude] of a feature
 */
export function getFeatureCenter(feature: CampusFeature): [number, number] | null {
  try {
    const centerPoint = turf.center(feature as any);
    const [lng, lat] = centerPoint.geometry.coordinates;
    return [lat, lng];
  } catch (err) {
    console.warn('Gagal menghitung titik pusat feature:', err);
    return null;
  }
}

/**
 * Translate OSRM step maneuver to friendly Indonesian turn-by-turn guidance
 */
function translateOsrmStep(step: any, isFirst: boolean, isLast: boolean): RouteStep {
  const streetName = step.name && step.name.trim() !== '' ? step.name : 'Jalan Kampus';
  const distance = Math.round(step.distance || 0);
  const duration = Math.round(step.duration || 0);

  let instruction = '';
  const type = step.maneuver?.type || 'turn';
  const modifier = step.maneuver?.modifier || '';

  if (isFirst || type === 'depart') {
    instruction = `Mulai perjalanan ke arah ${streetName}`;
  } else if (isLast || type === 'arrive') {
    instruction = `Tiba di lokasi tujuan (${streetName})`;
  } else if (modifier === 'left') {
    instruction = `Belok kiri ke ${streetName}`;
  } else if (modifier === 'right') {
    instruction = `Belok kanan ke ${streetName}`;
  } else if (modifier === 'slight left') {
    instruction = `Ambil jalur serong kiri ke ${streetName}`;
  } else if (modifier === 'slight right') {
    instruction = `Ambil jalur serong kanan ke ${streetName}`;
  } else if (modifier === 'sharp left') {
    instruction = `Belok tajam ke kiri menuju ${streetName}`;
  } else if (modifier === 'sharp right') {
    instruction = `Belok tajam ke kanan menuju ${streetName}`;
  } else if (modifier === 'straight' || type === 'continue') {
    instruction = `Lurus terus mengikuti ${streetName}`;
  } else if (modifier === 'uturn') {
    instruction = `Putar balik di ${streetName}`;
  } else {
    instruction = `Lanjutkan perjalanan di ${streetName}`;
  }

  return {
    instruction,
    distanceMeters: distance,
    durationSeconds: duration,
    streetName,
    type,
    modifier,
  };
}

/**
 * Generate turn-by-turn guidance dari koordinat rute internal kampus
 */
function generateLocalSteps(
  pathLngLat: [number, number][],
  startName: string = 'Titik Awal',
  endName: string = 'Titik Tujuan',
  mode: 'foot' | 'driving' = 'foot'
): RouteStep[] {
  const steps: RouteStep[] = [];
  const startVerb = mode === 'driving' ? 'Mulai berkendara dari' : 'Mulai berjalan kaki dari';

  steps.push({
    instruction: `${startVerb} ${startName} melalui jalur internal kampus`,
    type: 'depart',
    distanceMeters: 0,
    streetName: 'Jalur Kampus POLINELA',
  });

  if (pathLngLat.length > 2) {
    let accumulatedDistance = 0;
    for (let i = 1; i < pathLngLat.length - 1; i++) {
      const pPrev = pathLngLat[i - 1];
      const pCurr = pathLngLat[i];
      const pNext = pathLngLat[i + 1];

      const segDist = turf.distance(turf.point(pPrev), turf.point(pCurr), { units: 'meters' });
      accumulatedDistance += segDist;

      const bearing1 = turf.bearing(turf.point(pPrev), turf.point(pCurr));
      const bearing2 = turf.bearing(turf.point(pCurr), turf.point(pNext));
      let diff = bearing2 - bearing1;
      while (diff < -180) diff += 360;
      while (diff > 180) diff -= 360;

      // Deteksi belokan jika perubahan sudut > 30 derajat dan jarak akumulasi > 25 meter
      if (Math.abs(diff) > 30 && accumulatedDistance > 25) {
        const isRight = diff > 0;
        const turnText = isRight ? 'Belok kanan' : 'Belok kiri';
        steps.push({
          instruction: `${turnText} di persimpangan koridor kampus`,
          type: 'turn',
          modifier: isRight ? 'right' : 'left',
          distanceMeters: Math.round(accumulatedDistance),
          streetName: 'Jalur Penghubung Antar Gedung',
        });
        accumulatedDistance = 0;
      }
    }
  }

  steps.push({
    instruction: `Tiba di lokasi tujuan (${endName})`,
    type: 'arrive',
    distanceMeters: 0,
    streetName: endName,
  });

  return steps;
}

/**
 * Membangun objek RouteResult lengkap dengan menyambungkan titik asal dan tujuan ke node jalan terdekat
 */
function buildRouteResult(
  networkPath: [number, number][], // Array of [lng, lat]
  startCoords: [number, number],
  endCoords: [number, number],
  startName: string = 'Titik Awal',
  endName: string = 'Titik Tujuan',
  mode: 'foot' | 'driving' = 'foot'
): RouteResult | null {
  const [startLat, startLng] = startCoords;
  const [endLat, endLng] = endCoords;

  const fullLngLatCoords: [number, number][] = [...networkPath];

  // Sambungkan titik awal aktual ke awal jalur jika ada selisih jarak
  const startDist = turf.distance(turf.point([startLng, startLat]), turf.point(networkPath[0]), { units: 'meters' });
  if (startDist > 2) {
    fullLngLatCoords.unshift([startLng, startLat]);
  }

  // Sambungkan akhir jalur ke titik tujuan aktual jika ada selisih jarak
  const endDist = turf.distance(turf.point([endLng, endLat]), turf.point(networkPath[networkPath.length - 1]), { units: 'meters' });
  if (endDist > 2) {
    fullLngLatCoords.push([endLng, endLat]);
  }

  // Validasi batas geografis kampus: rute tidak boleh keluar ke jalan raya luar
  const latLngCoordinates: [number, number][] = fullLngLatCoords.map((c) => [c[1], c[0]]);
  if (!isRouteConfinedToCampus(latLngCoordinates, 75)) {
    console.warn('[ROUTING] Rute dibatalkan karena terdeteksi keluar dari kawasan kampus.');
    return null;
  }

  const lineStr = turf.lineString(fullLngLatCoords);
  const distanceMeters = Math.round(turf.length(lineStr, { units: 'meters' }));

  // Kecepatan realistis kawasan kampus:
  // Jalan kaki: ~75 meter/menit (4.5 km/jam)
  // Kendaraan: ~300 meter/menit (18 km/jam, batas kecepatan lingkungan akademik)
  const speedPerMin = mode === 'driving' ? 300 : 75;
  const durationMinutes = Math.max(1, Math.round(distanceMeters / speedPerMin));

  const steps = generateLocalSteps(fullLngLatCoords, startName, endName, mode);

  return {
    coordinates: latLngCoordinates,
    distanceMeters,
    durationMinutes,
    mode,
    steps,
    source: 'campus-network',
  };
}

/**
 * Kalkulasi Rute Internal Kawasan Kampus POLINELA (line.json)
 */
function calculateCampusInternalRoute(
  startCoords: [number, number],
  endCoords: [number, number],
  mode: 'foot' | 'driving' = 'foot',
  startName: string = 'Titik Awal',
  endName: string = 'Titik Tujuan'
): RouteResult | null {
  try {
    const [startLat, startLng] = startCoords;
    const [endLat, endLng] = endCoords;

    const { pathFinder, vertices } = mode === 'driving' ? getDrivePathFinder() : getFootPathFinder();

    const startPt = turf.point([startLng, startLat]);
    const endPt = turf.point([endLng, endLat]);

    const nearestStart = turf.nearestPoint(startPt, vertices);
    const nearestEnd = turf.nearestPoint(endPt, vertices);

    if (!nearestStart || !nearestEnd) {
      console.warn('[ROUTING] Titik jaringan jalan kampus terdekat tidak ditemukan.');
      return null;
    }

    const distToStartRoad = turf.distance(startPt, nearestStart, { units: 'meters' });
    const distToEndRoad = turf.distance(endPt, nearestEnd, { units: 'meters' });

    // Toleransi jarak maksimum dari titik gedung/fasilitas ke jalan kampus terdekat (350m)
    if (distToStartRoad > 350 || distToEndRoad > 350) {
      console.warn('[ROUTING] Lokasi berada di luar jangkauan jaringan jalan kampus:', distToStartRoad, distToEndRoad);
      return null;
    }

    const pathResult = pathFinder.findPath(nearestStart, nearestEnd);
    if (!pathResult || !pathResult.path || pathResult.path.length < 2) {
      // Jika mode kendaraan tidak menemukan rute (misal tujuan berada di koridor khusus pejalan kaki),
      // coba fallback ke jaringan jalan kaki internal kampus
      if (mode === 'driving') {
        const { pathFinder: footPf, vertices: footVerts } = getFootPathFinder();
        const nStartFoot = turf.nearestPoint(startPt, footVerts);
        const nEndFoot = turf.nearestPoint(endPt, footVerts);
        const altResult = footPf.findPath(nStartFoot, nEndFoot);
        if (altResult && altResult.path && altResult.path.length >= 2) {
          return buildRouteResult(altResult.path, startCoords, endCoords, startName, endName, 'driving');
        }
      }
      return null;
    }

    return buildRouteResult(pathResult.path, startCoords, endCoords, startName, endName, mode);
  } catch (err) {
    console.error('[ROUTING ERROR] Gagal kalkulasi rute internal kampus:', err);
    return null;
  }
}

/**
 * Routing Engine Terpadu Kampus POLINELA:
 * 1. Jika titik awal dan tujuan berada dalam batas kawasan kampus POLINELA:
 *    - Menggunakan 100% jaringan jalan internal kampus (55 centerlines line.json).
 *    - TIDAK PERNAH memanggil OSRM atau mengambil jalur memutar jalan umum luar kampus.
 * 2. Mode Jalan Kaki vs Kendaraan:
 *    - Jalan Kaki: memanfaatkan seluruh jalur pejalan kaki, koridor, dan jalan kampus.
 *    - Kendaraan: membatasi rute pada jalan beraspal/paving yang aman untuk kendaraan.
 * 3. Jika titik tidak terhubung:
 *    - Mengembalikan null agar aplikasi memberi tahu pengguna bahwa rute internal belum tersedia,
 *      dan TIDAK mengalihkan secara liar ke jalan raya luar kampus.
 */
export async function calculateOptimalRoute(
  startCoords: [number, number], // [lat, lng]
  endCoords: [number, number],   // [lat, lng]
  mode: 'foot' | 'driving' = 'foot',
  startName?: string,
  endName?: string
): Promise<RouteResult | null> {
  const [startLat, startLng] = startCoords;
  const [endLat, endLng] = endCoords;

  const isStartCampus = isPointInsideCampus(startCoords);
  const isEndCampus = isPointInsideCampus(endCoords);

  // KETENTUAN UTAMA: Jika kedua titik berada dalam kawasan kampus, utamakan mutlak jalur internal
  if (isStartCampus && isEndCampus) {
    const internalRoute = calculateCampusInternalRoute(startCoords, endCoords, mode, startName, endName);
    if (internalRoute) {
      return internalRoute;
    }
    // Jika tidak ditemukan rute internal, kembalikan null (jangan dialihkan ke rute luar kampus)
    console.warn('[ROUTING] Tidak ditemukan rute internal terhubung antar kedua titik kampus.');
    return null;
  }

  // Jika salah satu titik berada di luar kampus (misal navigasi GPS dari luar menuju gerbang POLINELA)
  try {
    const osrmMode = mode === 'driving' ? 'driving' : 'foot';
    const osrmUrl = `https://router.project-osrm.org/route/v1/${osrmMode}/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson&steps=true`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(osrmUrl, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const rawCoords: [number, number][] = route.geometry.coordinates; // [lng, lat]
        const latLngCoords: [number, number][] = rawCoords.map((c) => [c[1], c[0]]);

        const distanceMeters = Math.round(route.distance);
        const durationMinutes = Math.max(1, Math.round(route.duration / 60));

        const rawSteps = route.legs?.[0]?.steps || [];
        const steps: RouteStep[] = rawSteps.map((s: any, idx: number) =>
          translateOsrmStep(s, idx === 0, idx === rawSteps.length - 1)
        );

        return {
          coordinates: latLngCoords,
          distanceMeters,
          durationMinutes,
          mode,
          steps: steps.length > 0 ? steps : generateLocalSteps(rawCoords, startName, endName, mode),
          source: 'osrm',
        };
      }
    }
  } catch (osrmError) {
    // Lanjut fallback ke rute internal jika memungkinkan
  }

  return calculateCampusInternalRoute(startCoords, endCoords, mode, startName, endName);
}

/**
 * Helper sinkron untuk kompatibilitas antarmuka lama
 */
export function calculateCampusRoute(
  startFeature: CampusFeature,
  endFeature: CampusFeature
): RouteResult | null {
  const startCenter = getFeatureCenter(startFeature);
  const endCenter = getFeatureCenter(endFeature);
  if (!startCenter || !endCenter) return null;

  return calculateCampusInternalRoute(
    startCenter,
    endCenter,
    'foot',
    startFeature.properties.nama,
    endFeature.properties.nama
  );
}

/**
 * Filter features by keyword and optional category
 */
export function searchCampusFeatures(keyword: string, categoryFilter?: string): CampusFeature[] {
  let list = allFeatures;
  if (categoryFilter && categoryFilter !== 'Semua') {
    list = list.filter((f) => {
      const kat = f.properties.kategori;
      if (Array.isArray(kat)) {
        return kat.some((k) => k.toLowerCase().includes(categoryFilter.toLowerCase()));
      }
      if (typeof kat === 'string') {
        return kat.toLowerCase().includes(categoryFilter.toLowerCase());
      }
      return false;
    });
  }

  if (!keyword || keyword.trim() === '') {
    return list;
  }

  const query = keyword.toLowerCase().trim();
  return list.filter((f) => {
    const nama = f.properties.nama?.toLowerCase() || '';
    const deskripsi = f.properties.deskripsi?.toLowerCase() || '';
    return nama.includes(query) || deskripsi.includes(query);
  });
}

/**
 * Find feature by GeoJSON ID
 */
export function getFeatureById(id: string): CampusFeature | undefined {
  return allFeatures.find((f) => f.properties.id === id || f.id === id);
}

/**
 * Find feature by building name
 */
export function getFeatureByName(name: string): CampusFeature | undefined {
  const clean = name.toLowerCase().trim();
  return allFeatures.find((f) => {
    const fName = f.properties.nama?.toLowerCase() || '';
    return fName.includes(clean) || clean.includes(fName);
  });
}

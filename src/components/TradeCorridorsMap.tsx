import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Globe2,
  MapPin,
  Package,
  Plane,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { SourcingRequest, TravelerTrip } from '../types/marketplace';
import {
  resolveTradeCityCoord,
  TRADE_CITY_COORDS,
  TradeCityCoord,
} from '../utils/tradeHubCoordinates';
import { hasGoogleMapsApiKey } from './MasarMapsProvider';

export type MapLayerMode = 'all' | 'trips' | 'requests';

interface HubAggregate {
  coord: TradeCityCoord;
  requests: SourcingRequest[];
  trips: TravelerTrip[];
}

interface SearchedMarketResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface TradeCorridorsMapProps {
  requests: SourcingRequest[];
  trips: TravelerTrip[];
  initialLayer?: MapLayerMode;
  selectedCountry?: string;
  onSelectRequest?: (req: SourcingRequest) => void;
  onSelectTrip?: (trip: TravelerTrip) => void;
  onFilterByCountry?: (country: string, targetTab: 'requests' | 'trips') => void;
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const upper = raw.toUpperCase();
  return (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('QUOTA') ||
    upper.includes('429')
  );
}

interface CorridorArcsLayerProps {
  selectedHub: HubAggregate | null;
  trips: TravelerTrip[];
  layerMode: MapLayerMode;
}

function CorridorArcsLayer({
  selectedHub,
  trips,
  layerMode,
}: CorridorArcsLayerProps) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!map || !mapsLib) return;

    const created: google.maps.Polyline[] = [];

    if (selectedHub) {
      const relatedTrips = selectedHub.trips;
      if (relatedTrips.length > 0) {
        relatedTrips.forEach((trip) => {
          const originCoord = resolveTradeCityCoord(
            trip.destinationCity,
            trip.destinationCountry,
          );
          const destCoord = resolveTradeCityCoord(trip.originCity, 'السعودية');
          const line = new mapsLib.Polyline({
            path: [
              { lat: originCoord.lat, lng: originCoord.lng },
              { lat: destCoord.lat, lng: destCoord.lng },
            ],
            geodesic: true,
            strokeColor: '#114B55',
            strokeOpacity: 0.85,
            strokeWeight: 3,
          });
          line.setMap(map);
          created.push(line);
        });
      } else if (selectedHub.coord.hubKind === 'origin') {
        const riyadh = resolveTradeCityCoord('الرياض', 'السعودية');
        const line = new mapsLib.Polyline({
          path: [
            { lat: selectedHub.coord.lat, lng: selectedHub.coord.lng },
            { lat: riyadh.lat, lng: riyadh.lng },
          ],
          geodesic: true,
          strokeColor: '#8F6B30',
          strokeOpacity: 0.75,
          strokeWeight: 2.5,
        });
        line.setMap(map);
        created.push(line);
      }
    } else if (layerMode === 'all' || layerMode === 'trips') {
      const seenRoutes: Record<string, boolean> = {};
      trips.forEach((trip) => {
        const originCoord = resolveTradeCityCoord(
          trip.destinationCity,
          trip.destinationCountry,
        );
        const destCoord = resolveTradeCityCoord(trip.originCity, 'السعودية');
        const routeKey = `${originCoord.id}->${destCoord.id}`;
        if (seenRoutes[routeKey]) return;
        seenRoutes[routeKey] = true;

        const line = new mapsLib.Polyline({
          path: [
            { lat: originCoord.lat, lng: originCoord.lng },
            { lat: destCoord.lat, lng: destCoord.lng },
          ],
          geodesic: true,
          strokeColor: '#114B55',
          strokeOpacity: 0.45,
          strokeWeight: 2,
        });
        line.setMap(map);
        created.push(line);
      });
    }

    polylinesRef.current = created;

    return () => {
      created.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, mapsLib, selectedHub, trips, layerMode]);

  return null;
}

interface HubMarkerWithInfoWindowProps {
  hub: HubAggregate;
  isSelected: boolean;
  layerMode: MapLayerMode;
  onSelect: () => void;
  onClose: () => void;
  onSelectRequest?: (req: SourcingRequest) => void;
  onSelectTrip?: (trip: TravelerTrip) => void;
  onFilterByCountry?: (country: string, targetTab: 'requests' | 'trips') => void;
}

function HubMarkerWithInfoWindow({
  hub,
  isSelected,
  layerMode,
  onSelect,
  onClose,
  onSelectRequest,
  onSelectTrip,
  onFilterByCountry,
}: HubMarkerWithInfoWindowProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const totalCount =
    layerMode === 'trips'
      ? hub.trips.length
      : layerMode === 'requests'
        ? hub.requests.length
        : hub.trips.length + hub.requests.length;

  const isDestination = hub.coord.hubKind === 'destination';
  const pinBg = isDestination
    ? '#0B354D'
    : hub.trips.length > 0 && layerMode !== 'requests'
      ? '#114B55'
      : '#8F6B30';
  const pinBorder = isDestination ? '#E5C891' : '#FFFFFF';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: hub.coord.lat, lng: hub.coord.lng }}
        title={`${hub.coord.cityAr} — ${hub.coord.countryAr}`}
        onClick={onSelect}
      >
        <Pin
          background={pinBg}
          borderColor={pinBorder}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.25 : 1.05}
        >
          <span className="text-[11px] font-mono font-bold">
            {totalCount > 0 ? totalCount : isDestination ? '★' : '•'}
          </span>
        </Pin>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={320} onCloseClick={onClose}>
          <div dir="rtl" className="text-right space-y-2.5 p-1 min-w-[240px]">
            <div className="border-b border-[#E6DFD1] pb-2">
              <div className="text-[11px] font-semibold text-[#8F6B30]">
                {hub.coord.countryAr} ·{' '}
                {isDestination ? 'مركز استلام ووجهة' : 'مركز توريد دولي'}
              </div>
              <div className="text-sm font-bold text-[#102A30] mt-0.5">
                {hub.coord.cityAr}
              </div>
              <div className="text-[11px] text-[#4A6066] mt-0.5">
                {hub.coord.marketTag}
              </div>
            </div>

            {hub.trips.length > 0 && layerMode !== 'requests' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#114B55] flex items-center gap-1">
                  <Plane className="w-3.5 h-3.5" />
                  <span>رحلات مسافرين متاحة ({hub.trips.length})</span>
                </div>
                {hub.trips.slice(0, 2).map((trip) => (
                  <div
                    key={trip.id}
                    className="p-2 rounded-lg bg-[#FAF8F3] border border-[#E6DFD1] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#102A30] truncate">
                        {trip.travelerName}
                      </div>
                      <div className="text-[11px] text-[#4A6066] font-mono tabular-nums">
                        {Math.max(0, trip.availableWeightKg - (trip.reservedWeightKg ?? 0))} كجم · عودة {trip.returnDate}
                      </div>
                    </div>
                    {onSelectTrip && (
                      <button
                        type="button"
                        onClick={() => onSelectTrip(trip)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-md shrink-0 whitespace-nowrap"
                      >
                        حجز
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {hub.requests.length > 0 && layerMode !== 'trips' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#8F6B30] flex items-center gap-1">
                  <Package className="w-3.5 h-3.5" />
                  <span>طلبات تجار مفتوحة ({hub.requests.length})</span>
                </div>
                {hub.requests.slice(0, 2).map((req) => (
                  <div
                    key={req.id}
                    className="p-2 rounded-lg bg-[#FAF5EB] border border-[#E5C891] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#102A30] truncate">
                        {req.title}
                      </div>
                      <div className="text-[11px] text-[#4A6066] font-mono tabular-nums">
                        عمولة ${req.travelerCommissionUsd} · {req.estimatedWeightKg} كجم
                      </div>
                    </div>
                    {onSelectRequest && (
                      <button
                        type="button"
                        onClick={() => onSelectRequest(req)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#8F6B30] hover:bg-[#745624] rounded-md shrink-0 whitespace-nowrap"
                      >
                        عرض
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {hub.trips.length === 0 && hub.requests.length === 0 && (
              <div className="text-[11px] text-[#4A6066]">
                {isDestination
                  ? 'نقطة وصول واستلام معتمدة لشحنات التجار القادمة مع المسافرين.'
                  : 'لا توجد رحلات أو طلبات مطابقة للتصفية الحالية في هذه المدينة.'}
              </div>
            )}

            {onFilterByCountry && hub.coord.hubKind === 'origin' && (
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onFilterByCountry(
                      hub.coord.countryAr,
                      layerMode === 'trips' ? 'trips' : 'requests',
                    )
                  }
                  className="w-full py-1.5 px-3 text-[11px] font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] rounded-md transition-colors"
                >
                  تصفية السوق بدولة {hub.coord.countryAr}
                </button>
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface SearchedPlaceMarkerProps {
  place: SearchedMarketResult;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}

function SearchedPlaceMarker({
  place,
  isSelected,
  onSelect,
  onClose,
}: SearchedPlaceMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.name}
        onClick={onSelect}
      >
        <Pin
          background="#059669"
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 1}
        >
          <span className="text-[10px] font-bold">M</span>
        </Pin>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div dir="rtl" className="text-right p-1 space-y-1">
            <div className="text-[10px] font-semibold text-emerald-700">
              نتيجة بحث أسواق Google Maps
            </div>
            <div className="text-xs font-bold text-[#102A30]">{place.name}</div>
            {place.address && (
              <div className="text-[11px] text-[#4A6066] leading-snug">
                {place.address}
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapCameraFocusController({
  focusCoord,
}: {
  focusCoord: { lat: number; lng: number; zoom: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusCoord) return;
    map.panTo({ lat: focusCoord.lat, lng: focusCoord.lng });
    map.setZoom(focusCoord.zoom);
  }, [map, focusCoord]);

  return null;
}

export function TradeCorridorsMap({
  requests,
  trips,
  initialLayer = 'all',
  selectedCountry = 'الكل',
  onSelectRequest,
  onSelectTrip,
  onFilterByCountry,
}: TradeCorridorsMapProps) {
  const hasKey = hasGoogleMapsApiKey();
  const isApiLoaded = useApiIsLoaded();
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const [layerMode, setLayerMode] = useState<MapLayerMode>(initialLayer);
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [focusCoord, setFocusCoord] = useState<{
    lat: number;
    lng: number;
    zoom: number;
  } | null>(null);

  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<SearchedMarketResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const lastSearchKeyRef = useRef<string>('');

  const hubs = useMemo<HubAggregate[]>(() => {
    const byId: Record<string, HubAggregate> = {};
    TRADE_CITY_COORDS.forEach((coord) => {
      byId[coord.id] = { coord, requests: [], trips: [] };
    });

    requests.forEach((req) => {
      if (selectedCountry !== 'الكل' && req.country !== selectedCountry) return;
      const coord = resolveTradeCityCoord(req.targetCity, req.country);
      if (byId[coord.id]) {
        byId[coord.id].requests.push(req);
      }
    });

    trips.forEach((trip) => {
      if (
        selectedCountry !== 'الكل' &&
        trip.destinationCountry !== selectedCountry
      ) {
        return;
      }
      const coord = resolveTradeCityCoord(
        trip.destinationCity,
        trip.destinationCountry,
      );
      if (byId[coord.id]) {
        byId[coord.id].trips.push(trip);
      }
    });

    return Object.values(byId).filter((hub) => {
      if (hub.coord.hubKind === 'destination') return true;
      if (layerMode === 'trips') return hub.trips.length > 0;
      if (layerMode === 'requests') return hub.requests.length > 0;
      return hub.trips.length > 0 || hub.requests.length > 0;
    });
  }, [requests, trips, layerMode, selectedCountry]);

  const selectedHub = useMemo(
    () => hubs.find((h) => h.coord.id === selectedHubId) || null,
    [hubs, selectedHubId],
  );

  const handleMarketSearch = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = placeQuery.trim();
      if (!trimmed || !placesLib) return;
      if (lastSearchKeyRef.current === trimmed && placeResults.length > 0) return;

      lastSearchKeyRef.current = trimmed;
      setIsSearchingPlaces(true);
      setPlacesError(null);

      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: trimmed,
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
          maxResultCount: 6,
          language: 'ar',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        });

        const parsed: SearchedMarketResult[] = (places || [])
          .filter((p: google.maps.places.Place) => Boolean(p.location))
          .map((p: google.maps.places.Place) => ({
            id: p.id || `place-${Math.random().toString(36).slice(2, 8)}`,
            name: p.displayName || trimmed,
            address: p.formattedAddress || '',
            lat: p.location!.lat(),
            lng: p.location!.lng(),
          }));

        setPlaceResults(parsed);
        if (parsed.length > 0) {
          setSelectedHubId(null);
          setSelectedPlaceId(parsed[0].id);
          setFocusCoord({ lat: parsed[0].lat, lng: parsed[0].lng, zoom: 11 });
        } else {
          setPlacesError('لم يتم العثور على أسواق مطابقة لبحثك. جرّب كتابة اسم السوق والمدينة.');
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setPlacesError(
            'تم بلوغ الحد اليومي المؤقت لبحث الأماكن على خرائط Google.',
          );
        } else {
          setPlacesError('تعذر إتمام البحث في الخريطة حالياً. حاول مرة أخرى.');
        }
      } finally {
        setIsSearchingPlaces(false);
      }
    },
    [placeQuery, placesLib, placeResults.length],
  );

  const handleClearSearch = () => {
    setPlaceQuery('');
    setPlaceResults([]);
    setSelectedPlaceId(null);
    setPlacesError(null);
    lastSearchKeyRef.current = '';
    setFocusCoord({ lat: 31.5, lng: 56.0, zoom: 3 });
  };

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-2xl overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-[#F0EAE0] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8F6B30]">
              <Globe2 className="w-3.5 h-3.5" />
              <span>خريطة الأسواق والمسارات التفاعلية · Google Maps</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#102A30]">
              توزّع طلبات التجار ورحلات المسافرين ومراكز الجملة العالمية
            </h3>
            <p className="text-xs sm:text-sm text-[#4A6066]">
              انقر على أي مدينة لعرض الرحلات والطلبات النشطة فيها، أو ابحث عن أسواق الجملة والمصانع عبر خرائط Google مباشرة.
            </p>
          </div>

          {/* Layer Segmented Switch */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5EFE3] rounded-xl self-start lg:self-auto">
            {(
              [
                { key: 'all', label: 'الكل (طلبات + رحلات)' },
                { key: 'trips', label: 'رحلات المسافرين' },
                { key: 'requests', label: 'طلبات التجار' },
              ] as Array<{ key: MapLayerMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setLayerMode(opt.key);
                  setSelectedHubId(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  layerMode === opt.key
                    ? 'bg-white text-[#114B55] shadow-xs'
                    : 'text-[#4A6066] hover:text-[#114B55]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Wholesale Market Live Search via Places API (New) */}
        <form
          onSubmit={handleMarketSearch}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A6066] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              placeholder="ابحث في Google Maps عن سوق جملة (مثال: Huaqiangbei Shenzhen أو Merter Istanbul أو Dragon Mart Dubai)..."
              className="w-full pr-10 pl-9 py-2.5 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
            />
            {placeQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#4A6066] hover:text-[#102A30] p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={!hasKey || !placesLib || isSearchingPlaces || !placeQuery.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E5C891]" />
            <span>{isSearchingPlaces ? 'جاري البحث...' : 'بحث في الخريطة'}</span>
          </button>
        </form>

        {/* Quick Hub Jump Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#4A6066] font-medium">انتقال سريع:</span>
          {hubs
            .filter((h) => h.coord.hubKind === 'origin')
            .map((h) => (
              <button
                key={h.coord.id}
                type="button"
                onClick={() => {
                  setSelectedPlaceId(null);
                  setSelectedHubId(h.coord.id);
                  setFocusCoord({ lat: h.coord.lat, lng: h.coord.lng, zoom: 6 });
                }}
                className={`px-2.5 py-1 rounded-md border font-semibold transition-colors whitespace-nowrap ${
                  selectedHubId === h.coord.id
                    ? 'bg-[#114B55] text-white border-[#114B55]'
                    : 'bg-[#FAF8F3] text-[#102A30] border-[#E6DFD1] hover:border-[#C7A163]'
                }`}
              >
                {h.coord.cityAr} ({h.trips.length + h.requests.length})
              </button>
            ))}
          <button
            type="button"
            onClick={() => {
              setSelectedHubId(null);
              setSelectedPlaceId(null);
              setFocusCoord({ lat: 31.5, lng: 56.0, zoom: 3 });
            }}
            className="px-2.5 py-1 rounded-md border border-[#E6DFD1] bg-white text-[#4A6066] hover:text-[#114B55] font-medium transition-colors whitespace-nowrap"
          >
            عرض الشبكة الكاملة
          </button>
        </div>

        {placesError && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
            {placesError}
          </div>
        )}
      </div>

      {/* Map Canvas Container with Explicit Height */}
      <div className="relative h-[430px] sm:h-[480px] w-full bg-[#EAF2F8]">
        {!hasKey ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <MapPin className="w-8 h-8 text-[#114B55]" />
            <div className="text-sm font-bold text-[#102A30]">
              خرائط Google غير مهيأة بعد
            </div>
            <p className="text-xs text-[#4A6066] max-w-md">
              يتطلب عرض خريطة الأسواق والمسارات التفاعلية توفر مفتاح Google Maps API في إعدادات البيئة.
            </p>
          </div>
        ) : apiStatus === APILoadingStatus.FAILED ||
          apiStatus === APILoadingStatus.AUTH_FAILURE ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <MapPin className="w-8 h-8 text-amber-700" />
            <div className="text-sm font-bold text-[#102A30]">
              تعذر تحميل خرائط Google حالياً
            </div>
            <p className="text-xs text-[#4A6066] max-w-md">
              يرجى التحقق من اتصال الشبكة أو حصة الاستخدام اليومية لمفتاح Google Maps Platform.
            </p>
          </div>
        ) : (
          <>
            {!isApiLoaded && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#FAF8F3]/80 text-xs font-semibold text-[#114B55]">
                جاري تحميل خريطة المسارات والأسواق العالمية...
              </div>
            )}
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: 31.5, lng: 56.0 }}
              defaultZoom={3}
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              <MapCameraFocusController focusCoord={focusCoord} />

              <CorridorArcsLayer
                selectedHub={selectedHub}
                trips={trips}
                layerMode={layerMode}
              />

              {hubs.map((hub) => (
                <HubMarkerWithInfoWindow
                  key={hub.coord.id}
                  hub={hub}
                  isSelected={selectedHubId === hub.coord.id}
                  layerMode={layerMode}
                  onSelect={() => {
                    setSelectedPlaceId(null);
                    setSelectedHubId(hub.coord.id);
                  }}
                  onClose={() => setSelectedHubId(null)}
                  onSelectRequest={onSelectRequest}
                  onSelectTrip={onSelectTrip}
                  onFilterByCountry={onFilterByCountry}
                />
              ))}

              {placeResults.map((place) => (
                <SearchedPlaceMarker
                  key={place.id}
                  place={place}
                  isSelected={selectedPlaceId === place.id}
                  onSelect={() => {
                    setSelectedHubId(null);
                    setSelectedPlaceId(place.id);
                  }}
                  onClose={() => setSelectedPlaceId(null)}
                />
              ))}
            </GoogleMap>
          </>
        )}
      </div>

      {/* Map Legend & Live Results Footer */}
      <div className="px-5 py-3 bg-[#FAF8F3] border-t border-[#E6DFD1] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A6066]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#114B55]" />
            <span>مركز منشأ برحلات نشطة</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8F6B30]" />
            <span>طلبات تجار مفتوحة</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0B354D] ring-1 ring-[#E5C891]" />
            <span>مركز استلام (الخليج)</span>
          </span>
          {placeResults.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <span>أسواق Google Maps ({placeResults.length})</span>
            </span>
          )}
        </div>

        <span className="font-mono tabular-nums">
          {hubs.length} محطة تجارية نشطة
        </span>
      </div>
    </div>
  );
}

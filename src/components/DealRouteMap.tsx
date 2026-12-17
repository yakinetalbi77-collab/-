import { useEffect, useMemo, useRef } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Plane, Truck } from 'lucide-react';
import { DealTrackingInfo } from '../types/marketplace';
import {
  interpolateCargoPosition,
  resolveTradeCityCoord,
} from '../utils/tradeHubCoordinates';
import { hasGoogleMapsApiKey } from './MasarMapsProvider';

interface DealRouteMapProps {
  tracking: DealTrackingInfo;
  country: string;
  targetCity: string;
}

function DealPolylineAndBounds({
  origin,
  destination,
}: {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const coreLib = useMapsLibrary('core');
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  const originLat = origin.lat;
  const originLng = origin.lng;
  const destLat = destination.lat;
  const destLng = destination.lng;

  useEffect(() => {
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }
    if (!map || !mapsLib || !coreLib) return;

    const line = new mapsLib.Polyline({
      path: [
        { lat: originLat, lng: originLng },
        { lat: destLat, lng: destLng },
      ],
      geodesic: true,
      strokeColor: '#114B55',
      strokeOpacity: 0.9,
      strokeWeight: 3,
    });
    line.setMap(map);
    polylineRef.current = line;

    const bounds = new coreLib.LatLngBounds();
    bounds.extend({ lat: originLat, lng: originLng });
    bounds.extend({ lat: destLat, lng: destLng });
    map.fitBounds(bounds, 48);

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }
    };
  }, [map, mapsLib, coreLib, originLat, originLng, destLat, destLng]);

  return null;
}

export function DealRouteMap({
  tracking,
  country,
  targetCity,
}: DealRouteMapProps) {
  const hasKey = hasGoogleMapsApiKey();

  const originCoord = useMemo(
    () => resolveTradeCityCoord(tracking.originHub || targetCity, country),
    [tracking.originHub, targetCity, country],
  );
  const destCoord = useMemo(
    () => resolveTradeCityCoord(tracking.destinationHub, 'السعودية'),
    [tracking.destinationHub],
  );
  const cargoPos = useMemo(
    () =>
      interpolateCargoPosition(
        { lat: originCoord.lat, lng: originCoord.lng },
        { lat: destCoord.lat, lng: destCoord.lng },
        tracking.progressPercent,
      ),
    [originCoord, destCoord, tracking.progressPercent],
  );

  const isGround =
    tracking.transportMode === 'domestic_courier' ||
    tracking.currentStatus === 'out_for_courier_delivery';

  if (!hasKey) {
    return (
      <div className="h-[220px] w-full rounded-xl border border-[#E6DFD1] bg-[#FAF8F3] flex items-center justify-center p-4 text-center text-xs text-[#4A6066]">
        تتوفر معاينة المسار الجغرافي عبر Google Maps عند تهيئة مفتاح الخرائط.
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-[#E6DFD1] bg-[#EAF2F8]">
      <div className="h-[240px] w-full">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={cargoPos}
          defaultZoom={3}
          gestureHandling="cooperative"
          disableDefaultUI={true}
          zoomControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="w-full h-full"
        >
          <DealPolylineAndBounds
            origin={{ lat: originCoord.lat, lng: originCoord.lng }}
            destination={{ lat: destCoord.lat, lng: destCoord.lng }}
          />

          <AdvancedMarker
            position={{ lat: originCoord.lat, lng: originCoord.lng }}
            title={tracking.originHub}
          >
            <Pin background="#8F6B30" borderColor="#FFFFFF" glyphColor="#FFFFFF">
              <span className="text-[10px] font-bold">منشأ</span>
            </Pin>
          </AdvancedMarker>

          <AdvancedMarker
            position={{ lat: destCoord.lat, lng: destCoord.lng }}
            title={tracking.destinationHub}
          >
            <Pin background="#114B55" borderColor="#FFFFFF" glyphColor="#FFFFFF">
              <span className="text-[10px] font-bold">وصول</span>
            </Pin>
          </AdvancedMarker>

          <AdvancedMarker position={cargoPos} title={tracking.lastLocation}>
            <div className="w-8 h-8 rounded-full bg-[#0B354D] border-2 border-[#E5C891] text-[#E5C891] flex items-center justify-center shadow-md">
              {isGround ? (
                <Truck className="w-4 h-4" />
              ) : (
                <Plane className="w-4 h-4" />
              )}
            </div>
          </AdvancedMarker>
        </GoogleMap>
      </div>
    </div>
  );
}

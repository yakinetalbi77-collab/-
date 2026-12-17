import { ReactNode } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

export function hasGoogleMapsApiKey(): boolean {
  return Boolean(MAPS_API_KEY);
}

interface MasarMapsProviderProps {
  children: ReactNode;
}

export function MasarMapsProvider({ children }: MasarMapsProviderProps) {
  if (!MAPS_API_KEY) {
    return <>{children}</>;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      language="ar"
      region="SA"
      libraries={['marker', 'places']}
    >
      {children}
    </APIProvider>
  );
}

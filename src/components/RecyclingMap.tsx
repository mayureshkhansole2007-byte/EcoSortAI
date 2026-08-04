import React, { useState, useEffect, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, InfoWindow, Pin, useMap, useMapsLibrary, useAdvancedMarkerRef } from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Search, Star, Phone, ExternalLink, RefreshCw, AlertTriangle, Layers, LocateFixed } from 'lucide-react';
import { translations, Language } from '../lib/translations';

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

interface PlaceResult {
  id: string;
  displayName: string;
  formattedAddress?: string;
  location?: google.maps.LatLngLiteral;
  rating?: number;
  userRatingCount?: number;
  googleMapsURI?: string;
  nationalPhoneNumber?: string;
}

interface RecyclingMapProps {
  language: Language;
  selectedCategory?: string;
}

const CATEGORY_QUERIES: Record<string, string> = {
  all: 'recycling center',
  e_waste: 'e-waste recycling center',
  plastic: 'plastic recycling drop off',
  paper: 'paper recycling depot',
  metal: 'scrap metal recycling dealer',
  organic: 'compost facility organic waste'
};

function MapContent({
  searchQuery,
  userLocation,
  onPlacesFound,
  selectedPlace,
  onSelectPlace
}: {
  searchQuery: string;
  userLocation: google.maps.LatLngLiteral;
  onPlacesFound: (places: PlaceResult[]) => void;
  selectedPlace: PlaceResult | null;
  onSelectPlace: (place: PlaceResult | null) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);

  const executeSearch = useCallback(async () => {
    if (!placesLib || !map) return;
    setLoading(true);

    try {
      // Use Places API (New) - searchByText
      const response = await placesLib.Place.searchByText({
        textQuery: searchQuery || 'recycling center',
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount', 'googleMapsURI', 'nationalPhoneNumber'],
        locationBias: userLocation,
        maxResultCount: 15,
      });

      const items: PlaceResult[] = (response.places || []).map((p: any) => ({
        id: p.id || Math.random().toString(),
        displayName: typeof p.displayName === 'string' ? p.displayName : p.displayName?.text || 'Recycling Center',
        formattedAddress: p.formattedAddress,
        location: p.location ? { lat: typeof p.location.lat === 'function' ? p.location.lat() : p.location.lat, lng: typeof p.location.lng === 'function' ? p.location.lng() : p.location.lng } : undefined,
        rating: p.rating,
        userRatingCount: p.userRatingCount,
        googleMapsURI: p.googleMapsURI,
        nationalPhoneNumber: p.nationalPhoneNumber
      }));

      setPlaces(items);
      onPlacesFound(items);

      if (items.length > 0 && items[0].location) {
        map.panTo(items[0].location);
      }
    } catch (err) {
      console.warn('Places Search Error:', err);
    } finally {
      setLoading(false);
    }
  }, [placesLib, map, searchQuery, userLocation, onPlacesFound]);

  useEffect(() => {
    executeSearch();
  }, [executeSearch]);

  return (
    <>
      {/* User location marker */}
      <AdvancedMarker position={userLocation} title="Your Location">
        <div className="relative flex items-center justify-center">
          <span className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-blue-400 opacity-75"></span>
          <div className="relative w-6 h-6 bg-blue-600 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-white">
            <div className="w-2 h-2 bg-white rounded-full"></div>
          </div>
        </div>
      </AdvancedMarker>

      {/* Places markers */}
      {places.map((place) => {
        if (!place.location) return null;
        const isSelected = selectedPlace?.id === place.id;

        return (
          <AdvancedMarker
            key={place.id}
            position={place.location}
            onClick={() => onSelectPlace(place)}
          >
            <Pin
              background={isSelected ? '#059669' : '#10B981'}
              glyphColor="#FFFFFF"
              borderColor="#047857"
              scale={isSelected ? 1.25 : 1.0}
            />
          </AdvancedMarker>
        );
      })}

      {/* InfoWindow for selected place */}
      {selectedPlace && selectedPlace.location && (
        <InfoWindow
          position={selectedPlace.location}
          onCloseClick={() => onSelectPlace(null)}
        >
          <div className="p-2 max-w-xs font-sans text-slate-800">
            <h4 className="font-bold text-sm text-emerald-900 mb-1">{selectedPlace.displayName}</h4>
            {selectedPlace.formattedAddress && (
              <p className="text-xs text-slate-600 mb-2 leading-tight">{selectedPlace.formattedAddress}</p>
            )}
            {selectedPlace.rating && (
              <div className="flex items-center gap-1 text-xs text-amber-600 font-semibold mb-2">
                <Star size={14} className="fill-amber-400 text-amber-500" />
                <span>{selectedPlace.rating}</span>
                {selectedPlace.userRatingCount && (
                  <span className="text-slate-400 font-normal">({selectedPlace.userRatingCount})</span>
                )}
              </div>
            )}
            {selectedPlace.googleMapsURI && (
              <a
                href={selectedPlace.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition-colors"
              >
                <Navigation size={12} />
                Get Directions
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export const RecyclingMap: React.FC<RecyclingMapProps> = ({
  language,
  selectedCategory = 'all'
}) => {
  const t = translations[language] || translations.en;
  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral>({ lat: 19.0760, lng: 72.8777 }); // Default Mumbai center
  const [filterCategory, setFilterCategory] = useState<string>(selectedCategory);
  const [customSearch, setCustomSearch] = useState<string>('');
  const [activeQuery, setActiveQuery] = useState<string>(CATEGORY_QUERIES[selectedCategory] || 'recycling center');
  const [foundPlaces, setFoundPlaces] = useState<PlaceResult[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceResult | null>(null);
  const [locating, setLocating] = useState(false);

  // Sync category prop changes
  useEffect(() => {
    if (selectedCategory && CATEGORY_QUERIES[selectedCategory]) {
      setFilterCategory(selectedCategory);
      setActiveQuery(CATEGORY_QUERIES[selectedCategory]);
    }
  }, [selectedCategory]);

  // Request user geolocation
  const handleLocateUser = () => {
    if ('geolocation' in navigator) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
          setLocating(false);
        },
        (err) => {
          console.warn('Geolocation error:', err);
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  useEffect(() => {
    handleLocateUser();
  }, []);

  const handleCategorySelect = (catKey: string) => {
    setFilterCategory(catKey);
    setCustomSearch('');
    setActiveQuery(CATEGORY_QUERIES[catKey] || 'recycling center');
  };

  const handleCustomSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customSearch.trim()) {
      setActiveQuery(`${customSearch.trim()} recycling`);
    }
  };

  if (!hasValidKey) {
    return (
      <div className="bg-white dark:bg-emerald-950/20 border-2 border-emerald-100 dark:border-emerald-800/30 rounded-[2rem] p-8 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/50 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
          <MapPin size={32} />
        </div>
        <div className="max-w-lg mx-auto space-y-3">
          <h3 className="text-2xl font-display font-extrabold text-emerald-950 dark:text-emerald-50">
            {t.maps_key_required || 'Google Maps Integration Ready'}
          </h3>
          <p className="text-sm text-slate-600 dark:text-emerald-200/70 leading-relaxed">
            To view interactive live maps and find nearby recycling facilities, add your Google Maps Platform API key.
          </p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 text-left text-xs space-y-3 max-w-md mx-auto text-emerald-950 dark:text-emerald-100">
          <p className="font-bold flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
            <AlertTriangle size={16} /> Quick Setup Instructions:
          </p>
          <ol className="list-decimal list-inside space-y-2 leading-relaxed">
            <li>
              Get an API key at{' '}
              <a
                href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-600"
              >
                Google Cloud Console
              </a>
            </li>
            <li>Open <strong>Settings</strong> (⚙️ gear icon in top-right corner)</li>
            <li>Select <strong>Secrets</strong></li>
            <li>Add key named <code className="bg-emerald-200 dark:bg-emerald-800 px-1.5 py-0.5 rounded font-mono font-bold text-emerald-900 dark:text-emerald-100">GOOGLE_MAPS_PLATFORM_KEY</code></li>
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-800/30 rounded-[2.5rem] p-6 sm:p-8 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-black text-xs uppercase tracking-wider mb-1">
            <MapPin size={16} />
            <span>{t.nearby_centers}</span>
          </div>
          <h3 className="text-2xl font-display font-black text-emerald-950 dark:text-emerald-50">
            {t.nearby_centers}
          </h3>
          <p className="text-sm text-slate-600 dark:text-emerald-200/70">
            {t.recycling_centers_desc}
          </p>
        </div>

        <button
          onClick={handleLocateUser}
          disabled={locating}
          className="self-start md:self-auto flex items-center gap-2 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 px-4 py-2.5 rounded-xl font-bold text-xs hover:bg-emerald-200 dark:hover:bg-emerald-800/60 transition-all active:scale-95 disabled:opacity-50"
        >
          <LocateFixed size={16} className={locating ? 'animate-spin' : ''} />
          <span>{locating ? 'Locating...' : 'Locate Me'}</span>
        </button>
      </div>

      {/* Filter Chips & Search Bar */}
      <div className="space-y-3">
        <form onSubmit={handleCustomSearchSubmit} className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={customSearch}
            onChange={(e) => setCustomSearch(e.target.value)}
            placeholder={t.search_centers}
            className="w-full bg-slate-50 dark:bg-emerald-950/40 border border-slate-200 dark:border-emerald-800/40 rounded-2xl pl-11 pr-24 py-3 text-sm text-slate-900 dark:text-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Centers' },
            { id: 'e_waste', label: 'E-Waste' },
            { id: 'plastic', label: 'Plastic' },
            { id: 'paper', label: 'Paper' },
            { id: 'metal', label: 'Scrap & Metal' },
            { id: 'organic', label: 'Compost & Organic' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategorySelect(cat.id)}
              className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                filterCategory === cat.id && !customSearch
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-100 dark:bg-emerald-900/30 text-slate-700 dark:text-emerald-200 hover:bg-slate-200 dark:hover:bg-emerald-800/50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map & List Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map View */}
        <div className="lg:col-span-2 h-[420px] sm:h-[480px] rounded-3xl overflow-hidden shadow-lg border border-slate-200 dark:border-emerald-800/40 relative">
          <APIProvider apiKey={API_KEY} version="weekly">
            <Map
              defaultCenter={userLocation}
              center={userLocation}
              defaultZoom={12}
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              gestureHandling="greedy"
              disableDefaultUI={false}
            >
              <MapContent
                searchQuery={activeQuery}
                userLocation={userLocation}
                onPlacesFound={setFoundPlaces}
                selectedPlace={selectedPlace}
                onSelectPlace={setSelectedPlace}
              />
            </Map>
          </APIProvider>
        </div>

        {/* Places List Panel */}
        <div className="space-y-3 h-[420px] sm:h-[480px] overflow-y-auto pr-1">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-emerald-900/30">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Found {foundPlaces.length} Locations
            </span>
          </div>

          {foundPlaces.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3 text-slate-400 dark:text-emerald-300/40">
              <MapPin size={32} className="mx-auto opacity-50" />
              <p className="text-xs leading-relaxed">{t.no_centers_found}</p>
            </div>
          ) : (
            foundPlaces.map((place) => {
              const isSelected = selectedPlace?.id === place.id;

              return (
                <div
                  key={place.id}
                  onClick={() => setSelectedPlace(place)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-900/40 border-emerald-500 dark:border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 dark:bg-emerald-950/30 border-slate-100 dark:border-emerald-900/30 hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-emerald-100 leading-snug">
                      {place.displayName}
                    </h4>
                    {place.rating && (
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md shrink-0">
                        <Star size={12} className="fill-amber-400" />
                        <span>{place.rating}</span>
                      </div>
                    )}
                  </div>

                  {place.formattedAddress && (
                    <p className="text-xs text-slate-500 dark:text-emerald-200/60 leading-relaxed">
                      {place.formattedAddress}
                    </p>
                  )}

                  {place.nationalPhoneNumber && (
                    <p className="text-xs text-slate-600 dark:text-emerald-300 flex items-center gap-1.5">
                      <Phone size={12} />
                      <span>{place.nationalPhoneNumber}</span>
                    </p>
                  )}

                  {place.googleMapsURI && (
                    <div className="pt-1">
                      <a
                        href={place.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        <Navigation size={12} />
                        <span>{t.directions}</span>
                        <ExternalLink size={10} />
                      </a>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

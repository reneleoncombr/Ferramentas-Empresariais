import React, { useState, useEffect } from 'react';
import { 
  APIProvider, Map, AdvancedMarker, Pin, useMap, useMapsLibrary 
} from '@vis.gl/react-google-maps';
import { 
  Search, MapPin, Plus, Check, Loader, Compass, AlertCircle, Navigation, Eye, EyeOff 
} from 'lucide-react';
import { MapsSearchResult } from '../types';

interface LeadMapSearchProps {
  apiKey: string;
  hasValidKey: boolean;
  onAddLeads: (leads: MapsSearchResult[]) => void;
  crmLeadIds: Set<string>;
}

export default function LeadMapSearch({
  apiKey,
  hasValidKey,
  onAddLeads,
  crmLeadIds
}: LeadMapSearchProps) {
  const [gmpError, setGmpError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationName, setLocationName] = useState('Buscando localização...');
  const [radius, setRadius] = useState(2000); // 2km radius
  const [results, setResults] = useState<MapsSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedResult, setSelectedResult] = useState<MapsSearchResult | null>(null);
  const [showMap, setShowMap] = useState(true);
  
  // Map center coords tracking
  const [mapCenter, setMapCenter] = useState({ lat: -23.5615, lng: -46.6559 }); // Av Paulista default
  const [importStatus, setImportStatus] = useState<Record<string, boolean>>({});

  // Obter localização inicial baseada no GPS/Navegador do usuário
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setMapCenter({ lat, lng });
          
          // Tentar obter o nome amigável da cidade/local usando reverse geocoding via OpenStreetMap nominatim
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`, {
            headers: {
              'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
            }
          })
            .then(res => {
              if (!res.ok) throw new Error();
              return res.json();
            })
            .then(data => {
              const address = data.address || {};
              const city = address.city || address.town || address.village || address.municipality || address.suburb || address.state_district || 'Minha Localização';
              const state = address.state || address.region;
              const displayText = state ? `${city}, ${state}` : city;
              setLocationName(displayText);
            })
            .catch(() => {
              // Fallback com texto amigável genérico se falhar a conversão de endereço
              setLocationName('Minha Localização');
            });
        },
        (error) => {
          console.warn("Permissão de Geolocalização desativada ou indisponível:", error);
          setLocationName('São Paulo, SP'); // Fallback padrão caso bloqueado ou offline
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
      );
    } else {
      setLocationName('São Paulo, SP');
    }
  }, []);

  // Fallback automatically and set user-friendly notice on maps authentication failures
  useEffect(() => {
    const handleAuthFailure = () => {
      console.warn("Google Maps authentication failure or unactivated API key detected.");
      setGmpError(
        "A chave da API do Google Maps fornecida não foi ativada ou não possui as rotas corretas liberadas (ApiNotActivatedMapError)."
      );
    };

    // @ts-ignore
    window.gm_authFailure = handleAuthFailure;

    return () => {
      // @ts-ignore
      if (window.gm_authFailure === handleAuthFailure) {
        // @ts-ignore
        window.gm_authFailure = null;
      }
    };
  }, []);

  // Listen to custom search errors dispatched from search controller downstream
  useEffect(() => {
    const handleSearchError = (e: Event) => {
      const customEvent = e as CustomEvent;
      const errorDetail = customEvent.detail;
      const errorMsg = errorDetail?.message || String(errorDetail);
      console.warn("GMP search request error:", errorMsg);

      if (errorMsg.includes("ApiNotActivatedMapError") || errorMsg.includes("ApiKey")) {
        setGmpError(
          "A API do Google Maps (Maps JavaScript / Places) não está ativa neste projeto Google Cloud (ApiNotActivatedMapError)."
        );
      } else {
        setGmpError(`Erro no Google Maps: ${errorMsg}`);
      }
    };

    window.addEventListener('gmp-search-error', handleSearchError);
    return () => {
      window.removeEventListener('gmp-search-error', handleSearchError);
    };
  }, []);

  // Trigger search execution
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) return;

    setSearching(true);
    setSelectedResult(null);

    // Real map handle triggered inside maps components downstream
    const event = new CustomEvent('trigger-gmp-search', {
      detail: { term: searchTerm, location: locationName, radius }
    });
    window.dispatchEvent(event);
    
    // Defer searching indicator turn-off
    setTimeout(() => {
      setSearching(false);
    }, 1500);
  };

  const handleImportLead = (item: MapsSearchResult) => {
    onAddLeads([item]);
    setImportStatus(prev => ({ ...prev, [item.placeId]: true }));
    setTimeout(() => {
      setImportStatus(prev => ({ ...prev, [item.placeId]: false }));
    }, 2000);
  };

  const handleImportAll = () => {
    const unimported = results.filter(r => !crmLeadIds.has(r.placeId));
    if (unimported.length === 0) return;
    onAddLeads(unimported);
    
    const newStatus: Record<string, boolean> = {};
    unimported.forEach(item => {
      newStatus[item.placeId] = true;
    });
    setImportStatus(prev => ({ ...prev, ...newStatus }));
    setTimeout(() => {
      setImportStatus({});
    }, 2000);
  };

  const handleLocationSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch();
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full" id="leads_map_search_layout">
      {/* Search Sidebar Console */}
      <div className={`bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col h-full min-h-[450px] transition-all duration-350 ${
        showMap ? 'w-full lg:w-[360px]' : 'w-full flex-1'
      }`}>
        <div className="flex justify-between items-start gap-4 pb-2 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-emerald-600 animate-spin-slow" />
              Scanner de Negócios Locais
            </h2>
            <p className="text-[11px] text-slate-500 mt-1 leading-normal">
              Defina o nicho, o centro geográfico e faça uma varredura para extrair endereços, telefones e websites do Google Maps em tempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMap(!showMap)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:text-emerald-700 bg-slate-55 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 rounded-lg transition-all duration-200 shrink-0 shadow-sm"
            title={showMap ? "Ocultar mada para ampliar a lista" : "Mostrar mapa de localização"}
          >
            {showMap ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                <span>Ocultar Mapa</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                <span>Mostrar Mapa</span>
              </>
            )}
          </button>
        </div>

        {gmpError && (
          <div className="mt-3 p-2.5 rounded bg-red-50 border border-red-105 flex items-start gap-2 text-[10px] text-red-800 leading-normal font-medium">
            <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Aviso da API de Mapas:</p>
              <p className="mt-0.5 opacity-90">{gmpError}</p>
              <button 
                type="button" 
                onClick={() => setGmpError(null)} 
                className="mt-1 text-[9px] underline font-semibold text-red-900 hover:text-red-950 block"
              >
                Dispensar Aviso
              </button>
            </div>
          </div>
        )}

        {/* Options forms */}
        <div className="mt-4 space-y-3 flex-1 overflow-y-auto">
          {/* Form grid to stay responsive and optimized when map is hidden */}
          <div className={`grid gap-3 ${!showMap ? 'sm:grid-cols-3 items-end' : 'grid-cols-1'}`}>
            {/* Location input */}
            <form onSubmit={handleLocationSearch}>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Local / Cidade</label>
              <div className="relative">
                <MapPin className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Ex: Curitiba, PR ou Paulista, SP"
                  className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </form>

            {/* Search Term / Niche */}
            <form onSubmit={handleSearch} className={!showMap ? 'sm:col-span-2 grid sm:grid-cols-3 gap-3 items-end' : 'space-y-3'}>
              <div className={!showMap ? 'sm:col-span-1' : ''}>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Palavra-chave / Segmento</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Ex: dentistas, contabilidade, academia"
                    className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>
              
              {/* Radius selector */}
              <div className={!showMap ? 'sm:col-span-1' : 'mt-3.5'}>
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                  <span>Raio de Busca</span>
                  <span className="font-bold text-emerald-600">{radius / 1000} km</span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="10000"
                  step="500"
                  value={radius}
                  onChange={(e) => setRadius(parseInt(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <button
                type="submit"
                disabled={searching}
                className={`w-full py-2 bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-xs rounded transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 ${
                  !showMap ? 'h-[32px] mb-0.5' : 'mt-4'
                }`}
                id="btn_run_scanner"
              >
                {searching ? (
                  <>
                    <Loader className="w-3.5 h-3.5 animate-spin" />
                    Escaneando...
                  </>
                ) : (
                  <>
                    <Navigation className="w-3.5 h-3.5" />
                    Escanear Negócios
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Results Bench list - Expand automatically if map is hidden */}
          <div className={`pt-3 border-t border-slate-100 flex-1 overflow-hidden flex flex-col ${
            showMap ? 'max-h-[300px]' : 'min-h-[400px]'
          }`}>
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] font-bold text-slate-800 uppercase tracking-wider">Lista de Resultados ({results.length})</span>
              {results.length > 0 && (
                <button
                  type="button"
                  onClick={handleImportAll}
                  className="text-[10px] text-emerald-600 hover:text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded"
                >
                  Importar Todos
                </button>
              )}
            </div>

            <div className={`flex-1 overflow-y-auto space-y-2 pr-1 ${
              !showMap ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 auto-rows-max' : ''
            }`}>
              {results.length === 0 ? (
                <div className={`text-[11px] text-slate-400 text-center py-6 ${!showMap ? 'col-span-full' : ''}`}>
                  Faça um escaneamento acima para ver negócios organizados.
                </div>
              ) : (
                results.map((item) => {
                  const alreadySaved = crmLeadIds.has(item.placeId);
                  const isSelected = selectedResult?.placeId === item.placeId;

                  return (
                    <div
                      key={item.placeId}
                      onClick={() => {
                        setSelectedResult(item);
                        setMapCenter({ lat: item.latitude, lng: item.longitude });
                      }}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                        isSelected 
                          ? 'border-emerald-500 bg-emerald-50/20 ring-1 ring-emerald-500 shadow-sm' 
                          : 'border-slate-200/75 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-1">
                        <p className="text-xs font-bold text-slate-900 truncate flex-1 leading-tight">{item.name}</p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!alreadySaved) handleImportLead(item);
                          }}
                          disabled={alreadySaved}
                          className={`p-1 rounded transition shrink-0 ${
                            alreadySaved 
                              ? 'bg-slate-150 text-slate-450 bg-slate-100 text-slate-400 cursor-default' 
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {alreadySaved || importStatus[item.placeId] ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{item.address}</p>
                      
                      {item.phone && (
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{item.phone}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Map Box - Bounded Height & Dynamic Placement (Hidden if showMap is false) */}
      <div className={`flex-1 h-[340px] lg:h-[480px] bg-slate-50 border border-slate-200 rounded-xl shadow-sm overflow-hidden relative flex flex-col transition-all duration-350 ${
        showMap ? 'block' : 'hidden'
      }`} id="crm_maps_frame">
        <GoogleMapsLayoutContainer
          apiKey={apiKey}
          searchTerm={searchTerm}
          radius={radius}
          locationName={locationName}
          mapCenter={mapCenter}
          results={results}
          selectedResult={selectedResult}
          crmLeadIds={crmLeadIds}
          onSetResults={setResults}
          onSelectResult={setSelectedResult}
          onImport={handleImportLead}
        />
      </div>
    </div>
  );
}

// Helper component to smoothly center/pan the Google Map when coordinates change
function MapCenterHandler({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    if (map && center) {
      map.panTo(center);
    }
  }, [map, center]);
  return null;
}

// Inner Component handles real google maps instance loading using React-Google-Maps Context
function GoogleMapsLayoutContainer({
  apiKey,
  searchTerm,
  radius,
  locationName,
  mapCenter,
  results,
  selectedResult,
  crmLeadIds,
  onSetResults,
  onSelectResult,
  onImport
}: {
  apiKey: string;
  searchTerm: string;
  radius: number;
  locationName: string;
  mapCenter: { lat: number; lng: number };
  results: MapsSearchResult[];
  selectedResult: MapsSearchResult | null;
  crmLeadIds: Set<string>;
  onSetResults: (results: MapsSearchResult[]) => void;
  onSelectResult: (result: MapsSearchResult | null) => void;
  onImport: (item: MapsSearchResult) => void;
}) {
  return (
    <APIProvider apiKey={apiKey} version="weekly">
      <div className="absolute inset-0 flex flex-col">
        {/* Real map active title */}
        <div className="bg-emerald-600 text-white font-medium p-3 text-xs flex justify-between items-center shadow-sm z-15">
          <span className="flex items-center gap-1.5 font-semibold">
            <Check className="w-4 h-4 bg-white text-emerald-600 rounded-full p-0.5 animate-pulse" />
            Mapa Interativo em Tempo Real do Google Maps
          </span>
        </div>

        {/* Dynamic map viewport */}
        <div className="flex-1 relative">
          <Map
            defaultCenter={mapCenter}
            defaultZoom={14}
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {/* Sync map center with dynamic coordinates state (e.g. GPS location or clicked lead) */}
            <MapCenterHandler center={mapCenter} />

            {/* Markers */}
            {results.map((p) => {
              const isSelected = selectedResult?.placeId === p.placeId;
              const saved = crmLeadIds.has(p.placeId);
              return (
                <AdvancedMarker
                  key={p.placeId}
                  position={{ lat: p.latitude, lng: p.longitude }}
                  title={p.name}
                  onClick={() => onSelectResult(p)}
                >
                  <Pin 
                    background={isSelected ? '#EF4444' : saved ? '#10B981' : '#4F46E5'} 
                    glyphColor="#fff" 
                    scale={isSelected ? 1.2 : 1.0}
                  />
                </AdvancedMarker>
              );
            })}
          </Map>

          {/* Internal API query handlers */}
          <GmpPlaceQueryController 
            searchTerm={searchTerm} 
            radius={radius} 
            locationName={locationName}
            onSetResults={onSetResults} 
          />
        </div>

        {/* Selected target preview info box */}
        {selectedResult && (
          <div className="p-4 bg-white border-t border-gray-100 shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 z-10">
            <div>
              <p className="text-sm font-bold text-gray-900">{selectedResult.name}</p>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" /> {selectedResult.address}
              </p>
            </div>

            <div className="flex gap-2 shrink-0 self-stretch sm:self-auto justify-end">
              <button
                onClick={() => onImport(selectedResult)}
                disabled={crmLeadIds.has(selectedResult.placeId)}
                className="w-full sm:w-auto px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
              >
                {crmLeadIds.has(selectedResult.placeId) ? 'Já salvo ✓' : 'Adicionar ao CRM'}
              </button>
            </div>
          </div>
        )}
      </div>
    </APIProvider>
  );
}

// Invisible Controller utilizing React hook maps libraries load
function GmpPlaceQueryController({
  searchTerm,
  radius,
  locationName,
  onSetResults
}: {
  searchTerm: string;
  radius: number;
  locationName: string;
  onSetResults: (items: MapsSearchResult[]) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!placesLib || !map) return;

    // Listen for custom trigger scanner events
    const triggerSearchHandler = (e: Event) => {
      const customEvent = e as CustomEvent;
      const term = customEvent.detail?.term || searchTerm;
      const loc = customEvent.detail?.location || locationName;
      const rd = customEvent.detail?.radius || radius;

      const queryText = loc ? `${term} em ${loc}` : `${term} perto de mim`;

      // Exec Places API (New) - Text Search with location bias
      placesLib.Place.searchByText({
        textQuery: queryText,
        locationBias: map.getCenter() || undefined,
        // Fetch only exact fields needed to keep Billing Tier costs minimal
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'nationalPhoneNumber', 'websiteURI', 'rating', 'userRatingCount', 'types'],
        maxResultCount: 15,
      }).then(({ places }) => {
        if (!places) return;

        const leadsMapped: MapsSearchResult[] = places.map((p: any) => ({
          placeId: p.id || `gmp_${Date.now()}_${Math.random()}`,
          name: p.displayName || 'Empresa sem Nome',
          address: p.formattedAddress || 'Endereço Indisponível',
          phone: p.nationalPhoneNumber || undefined,
          website: p.websiteURI || p.websiteUri || undefined,
          latitude: p.location?.lat() || map.getCenter()?.lat() || 0,
          longitude: p.location?.lng() || map.getCenter()?.lng() || 0,
          rating: p.rating || undefined,
          userRatingsTotal: p.userRatingCount || undefined,
          types: p.types || []
        }));

        onSetResults(leadsMapped);
        if (leadsMapped.length > 0 && map) {
          map.panTo({ lat: leadsMapped[0].latitude, lng: leadsMapped[0].longitude });
        }
      }).catch(err => {
        console.error('GMP text search error details:', err);
        const errorEvent = new CustomEvent('gmp-search-error', { detail: err });
        window.dispatchEvent(errorEvent);
      });
    };

    window.addEventListener('trigger-gmp-search', triggerSearchHandler);
    return () => {
      window.removeEventListener('trigger-gmp-search', triggerSearchHandler);
    };
  }, [placesLib, map, searchTerm, radius, locationName, onSetResults]);

  return null;
}

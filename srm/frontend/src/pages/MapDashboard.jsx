import React, { useState, useRef, useCallback, useMemo, useEffect, Suspense, lazy, memo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MapPin, SlidersHorizontal, BarChart2, MapPinned, TrendingUp, TrendingDown, Minus, Activity, Maximize2, Minimize2 } from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import { dashboardAPI, forecastAPI } from '../api/endpoints'

// react-leaflet + leaflet pèsent plusieurs centaines de Ko : on les charge
// uniquement quand ce composant est monté, en parallèle du reste de la page
// plutôt que de bloquer le premier rendu du dashboard.
const MapView = lazy(() => import('./MapView'))

const legends = [
  { label: 'Très élevé', color: '#C74634' },
  { label: 'Élevé', color: '#E8A735' },
  { label: 'Moyen', color: '#D4A017' },
  { label: 'Faible', color: '#548235' },
  { label: 'Très faible', color: '#0572CE' },
]

const SidebarCard = ({ icon: Icon, iconColor, title, children }) => (
  <div className="apex-region">
    <div className="apex-region-header">
      <div className="flex items-center gap-2">
        <Icon size={14} style={{ color: iconColor }} />
        <h3 className="apex-region-title">{title}</h3>
      </div>
    </div>
    <div className="p-3">{children}</div>
  </div>
)

// Le sparkline recalculait un polyline SVG à chaque rendu du parent, pour
// chaque quartier de la liste. On l'isole et on le mémoïse : il ne se
// recalcule que si les prédictions du quartier changent réellement.
const ForecastSparkline = memo(function ForecastSparkline({ predictions }) {
  const points = useMemo(() => {
    if (!predictions?.length) return null
    const vals = predictions.map(p => p.value)
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    const range = max - min || 1
    const w = predictions.length * 10
    return vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * (w - 4) + 2
      const y = 18 - ((v - min) / range) * 14
      return `${x},${y}`
    }).join(' ')
  }, [predictions])

  if (!points) return null
  return (
    <svg viewBox={`0 0 ${predictions.length * 10} 20`} className="w-full h-4 mt-1">
      <polyline points={points} fill="none" stroke="#0572CE" strokeWidth="1.2" strokeLinecap="square" />
    </svg>
  )
})

const ForecastRow = memo(function ForecastRow({ name, data }) {
  return (
    <div className="p-2 border border-oracle-border bg-oracle-lightgray">
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-[11px] font-semibold text-oracle-text truncate">{name}</span>
        <span className="text-[9px] font-semibold font-mono shrink-0 ml-1" style={{
          color: data.evolution_pct > 0 ? '#C74634' : data.evolution_pct < 0 ? '#548235' : '#707070'
        }}>
          {data.evolution_pct > 0 ? '+' : ''}{data.evolution_pct}%
        </span>
      </div>
      <div className="flex items-center gap-1">
        {data.evolution_pct > 0 ? (
          <TrendingUp size={9} className="text-oracle-red shrink-0" />
        ) : data.evolution_pct < 0 ? (
          <TrendingDown size={9} className="text-oracle-green shrink-0" />
        ) : (
          <Minus size={9} className="text-oracle-muted shrink-0" />
        )}
        <span className="text-[10px] text-oracle-muted">
          Prédit: <span className="font-semibold font-mono text-oracle-text">{data.total_predicted?.toFixed(0)}</span> kWh
        </span>
      </div>
      <ForecastSparkline predictions={data.predictions} />
    </div>
  )
})

// Squelette affiché pendant le chargement du chunk de la carte : garde la
// même hauteur pour éviter tout saut de mise en page (CLS).
function MapSkeleton({ isFullscreen }) {
  return (
    <div className={`flex items-center justify-center ${isFullscreen ? 'h-screen bg-white' : 'h-[70vh]'} bg-oracle-lightgray animate-pulse`}>
      <div className="flex flex-col items-center gap-2 text-oracle-muted">
        <MapPin size={22} className="opacity-40" />
        <span className="text-xs">Chargement de la carte…</span>
      </div>
    </div>
  )
}

export default function MapDashboard() {
  const { state } = useApp()
  const { mapData, neighborhoods } = state

  const [sliderValue, setSliderValue] = useState(100)
  const [timeFilter, setTimeFilter] = useState([0, 100])
  const debounceRef = useRef(null)

  const [pins, setPins] = useState([])
  const [pinMode, setPinMode] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const mapContainerRef = useRef(null)

  const toggleFullscreen = useCallback(() => {
    if (!mapContainerRef.current) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      mapContainerRef.current.requestFullscreen()
    }
  }, [])

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const { data: substations = [] } = useQuery({
    queryKey: ['substations'],
    queryFn: () => dashboardAPI.substations().then(r => r.data || []),
    staleTime: 300_000,
  })

  const { data: hoodForecasts = {}, isLoading: forecastsLoading } = useQuery({
    queryKey: ['neighborhoodForecasts'],
    queryFn: () => forecastAPI.allNeighborhoods().then(r => r.data || {}),
    staleTime: 120_000,
  })

  const handleSliderChange = useCallback((val) => {
    setSliderValue(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setTimeFilter([0, val]), 150)
  }, [])

  useEffect(() => () => clearTimeout(debounceRef.current), [])

  // reduce() plutôt que Math.max(...array) : évite un dépassement de pile
  // possible sur de gros volumes et une double itération du tableau.
  const maxConsumption = useMemo(
    () => neighborhoods.reduce((m, h) => Math.max(m, h.total_consumption || 0), 1),
    [neighborhoods]
  )

  const filteredHoods = useMemo(() => {
    const lo = (timeFilter[0] / 100) * maxConsumption
    const hi = (timeFilter[1] / 100) * maxConsumption
    return neighborhoods.filter(h => h.total_consumption >= lo && h.total_consumption <= hi)
  }, [neighborhoods, timeFilter, maxConsumption])

  // Ancienne version : pour CHAQUE quartier on refiltrait la totalité des
  // clients (O(quartiers * clients)). Ici on parcourt les clients une seule
  // fois et on accumule les sommes par quartier (O(clients)).
  const hoodCenters = useMemo(() => {
    const sums = {}
    const clients = mapData?.clients || []
    for (const c of clients) {
      const bucket = sums[c.neighborhood] || (sums[c.neighborhood] = { sumLat: 0, sumLon: 0, count: 0 })
      bucket.sumLat += c.lat
      bucket.sumLon += c.lon
      bucket.count += 1
    }
    const centers = {}
    for (const h of neighborhoods) {
      const b = sums[h.name]
      centers[h.name] = b
        ? { avgLat: b.sumLat / b.count, avgLon: b.sumLon / b.count }
        : { avgLat: null, avgLon: null }
    }
    return centers
  }, [neighborhoods, mapData])

  const handleMapClick = useCallback((latlng) => {
    if (!pinMode) return
    setPins(prev => [...prev, { id: Date.now(), lat: latlng.lat, lng: latlng.lng }])
  }, [pinMode])

  const removePin = useCallback((id) => setPins(prev => prev.filter(p => p.id !== id)), [])

  const sortedForecasts = useMemo(
    () => Object.entries(hoodForecasts).sort(([, a], [, b]) => b.total_predicted - a.total_predicted),
    [hoodForecasts]
  )

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold text-oracle-text">Dashboard Cartographique</h1>
        <p className="text-xs text-oracle-muted mt-0.5">Répartition Géographique</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3">
          <div className="apex-region overflow-hidden">
            <div className={`relative ${isFullscreen ? 'h-screen bg-white' : 'h-[70vh]'}`} ref={mapContainerRef}>
              <Suspense fallback={<MapSkeleton isFullscreen={isFullscreen} />}>
                <MapView
                  pins={pins}
                  substations={substations}
                  filteredHoods={filteredHoods}
                  hoodCenters={hoodCenters}
                  hoodForecasts={hoodForecasts}
                  maxConsumption={maxConsumption}
                  pinMode={pinMode}
                  isFullscreen={isFullscreen}
                  onMapClick={handleMapClick}
                  onRemovePin={removePin}
                />
              </Suspense>

              {pinMode && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-oracle-red text-white text-xs font-semibold px-3 py-1.5 shadow-md flex items-center gap-1.5 pointer-events-none">
                  <MapPinned size={12} />
                  Cliquez sur la carte pour placer un pin
                </div>
              )}
              <button
                onClick={toggleFullscreen}
                className="absolute top-3 right-3 z-[1000] bg-white/80 hover:bg-white text-oracle-text p-1.5 shadow-md flex items-center justify-center transition-colors"
                title={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
              >
                {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <SidebarCard icon={MapPin} iconColor="#0572CE" title="Légende">
            <div className="flex flex-col gap-1.5">
              {legends.map((l, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-3 h-3 flex-shrink-0" style={{ backgroundColor: l.color }} />
                  <span className="text-xs text-oracle-text">{l.label}</span>
                </div>
              ))}
              <div className="border-t border-oracle-border pt-1.5 mt-1">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-3 h-3 bg-[#012B5B] rounded-full text-[6px]">⚡</span>
                  <span className="text-xs text-oracle-text">Poste électrique</span>
                </div>
              </div>
            </div>
          </SidebarCard>

          <SidebarCard icon={SlidersHorizontal} iconColor="#012B5B" title="Filtre Temporel">
            <input
              type="range"
              min={0}
              max={100}
              value={sliderValue}
              onChange={e => handleSliderChange(Number(e.target.value))}
              className="w-full h-1 bg-oracle-border appearance-none cursor-pointer accent-apex-600"
            />
            <div className="flex justify-between mt-1">
              <span className="text-[10px] text-oracle-muted">Min</span>
              <span className="text-[10px] text-oracle-muted">Max</span>
            </div>
            <div className="text-center text-sm font-semibold font-mono text-oracle-text mt-1">
              {sliderValue}%
            </div>
          </SidebarCard>

          <SidebarCard icon={BarChart2} iconColor="#548235" title="Statistiques">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-oracle-muted">Quartiers</span>
                <span className="text-xs font-semibold font-mono text-oracle-text">{neighborhoods.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-oracle-muted">Clients géolocalisés</span>
                <span className="text-xs font-semibold font-mono text-oracle-text">{mapData?.clients?.length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-oracle-muted">Postes électriques</span>
                <span className="text-xs font-semibold font-mono text-oracle-text">{substations.length}</span>
              </div>
            </div>
          </SidebarCard>

          {sortedForecasts.length > 0 && (
            <SidebarCard icon={Activity} iconColor="#0572CE" title="Prévisions par Quartier">
              {forecastsLoading ? (
                <p className="text-xs text-oracle-muted italic">Chargement...</p>
              ) : (
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                  {sortedForecasts.map(([name, data]) => (
                    <ForecastRow key={name} name={name} data={data} />
                  ))}
                </div>
              )}
            </SidebarCard>
          )}
        </div>
      </div>
    </div>
  )
}
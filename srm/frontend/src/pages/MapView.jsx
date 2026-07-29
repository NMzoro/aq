import React, { memo, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Zap, TrendingUp, TrendingDown, Minus, Activity, X } from 'lucide-react'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const substationIcon = L.divIcon({
  className: '',
  html: `<div style="width:28px;height:28px;background:#012B5B;border:2px solid #fff;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.3);font-size:14px;color:#FFD700;font-weight:bold;">⚡</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -16],
})

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="width:24px;height:24px;background:#C74634;border:2px solid #fff;border-radius:2px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.3);font-size:12px;color:#fff;font-weight:bold;">&#128205;</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -14],
})

// Cache module-level : les divIcon sont coûteuses à créer, on les réutilise
const hoodIconCache = {}
function getHoodIcon(color, evolutionPct) {
  const evoKey = evolutionPct != null ? (evolutionPct > 0 ? 'up' : evolutionPct < 0 ? 'down' : 'flat') : ''
  const cacheKey = `${color}_${evoKey}`
  if (!hoodIconCache[cacheKey]) {
    let badge = ''
    if (evolutionPct != null) {
      const badgeColor = evolutionPct > 0 ? '#C74634' : evolutionPct < 0 ? '#548235' : '#707070'
      const arrow = evolutionPct > 0 ? '&#9650;' : evolutionPct < 0 ? '&#9660;' : '&#9644;'
      badge = `<div style="position:absolute;top:-4px;right:-4px;width:12px;height:12px;background:${badgeColor};border:1.5px solid #fff;border-radius:2px;display:flex;align-items:center;justify-content:center;font-size:6px;color:#fff;line-height:1;">${arrow}</div>`
    }
    hoodIconCache[cacheKey] = L.divIcon({
      className: '',
      html: `<div style="position:relative;width:20px;height:20px;background:${color};border:2px solid #fff;border-radius:2px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.25);font-size:9px;color:#fff;font-weight:bold;">&#128205;${badge}</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    })
  }
  return hoodIconCache[cacheKey]
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (e.originalEvent.target.classList.contains('leaflet-container')) {
        onMapClick(e.latlng)
      }
    },
  })
  return null
}

function MapReadyHandler() {
  const map = useMapEvents({})
  useEffect(() => {
    const t1 = setTimeout(() => map.invalidateSize(), 100)
    const t2 = setTimeout(() => map.invalidateSize(), 400)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [map])
  return null
}

function FullscreenHandler({ isFullscreen }) {
  const map = useMap()
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 100)
    return () => clearTimeout(t)
  }, [isFullscreen, map])
  return null
}

// Chaque marker est mémoïsé individuellement : un changement de sliderValue,
// de pinMode ou de fullscreen ne force plus le re-rendu de TOUS les markers,
// seulement de ceux dont les props ont réellement changé.
const PinMarker = memo(function PinMarker({ pin, onRemove }) {
  return (
    <Marker position={[pin.lat, pin.lng]} icon={pinIcon}>
      <Popup>
        <div className="text-center">
          <p className="text-xs text-gray-500 mb-1">{pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}</p>
          <button onClick={() => onRemove(pin.id)} className="text-[11px] text-red-600 hover:text-red-800 font-medium flex items-center gap-1 mx-auto">
            <X size={10} /> Supprimer
          </button>
        </div>
      </Popup>
    </Marker>
  )
})

const SubstationMarker = memo(function SubstationMarker({ station }) {
  return (
    <Marker position={[station.lat, station.lon]} icon={substationIcon}>
      <Popup>
        <div className="text-center min-w-[140px]">
          <div className="flex items-center gap-1.5 justify-center mb-2">
            <Zap size={14} className="text-[#FFD700]" />
            <p className="font-bold text-sm text-oracle-text">{station.name}</p>
          </div>
          <div className="space-y-1 text-left">
            <p className="text-xs text-oracle-muted">
              Quartier: <span className="font-semibold text-oracle-text">{station.neighborhood}</span>
            </p>
            <p className="text-xs text-oracle-muted">
              Puissance: <span className="font-semibold font-mono text-oracle-text">{station.puissance_kva} kVA</span>
            </p>
            <p className="text-xs text-oracle-muted">
              Tension: <span className="font-semibold font-mono text-oracle-text">{station.tension_kv} kV</span>
            </p>
            <p className="text-xs text-oracle-muted">
              État: <span className={`font-semibold ${station.etat === 'Actif' ? 'text-oracle-green' : 'text-oracle-red'}`}>{station.etat}</span>
            </p>
          </div>
        </div>
      </Popup>
    </Marker>
  )
}, (prev, next) => prev.station.id === next.station.id)

const HoodMarker = memo(function HoodMarker({ hood, center, color, radius, forecast }) {
  const icon = getHoodIcon(color, forecast?.evolution_pct)
  return (
    <>
      <Circle
        center={center}
        radius={radius}
        pathOptions={{ color, fillColor: color, fillOpacity: 0.35, weight: 2 }}
      />
      <Marker position={center} icon={icon}>
        <Popup>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="w-2.5 h-2.5" style={{ backgroundColor: color }} />
            <p className="font-bold text-sm text-oracle-text">{hood.name}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-oracle-muted">
              <span className="font-semibold text-oracle-text">{hood.client_count}</span> client{hood.client_count > 1 ? 's' : ''}
            </p>
            <p className="text-xs text-oracle-muted">
              Total: <span className="font-semibold font-mono text-oracle-text">{hood.total_consumption?.toFixed(0)}</span> kWh
            </p>
            <p className="text-xs text-oracle-muted">
              Moyenne: <span className="font-semibold font-mono text-oracle-text">{hood.avg_consumption?.toFixed(1)}</span> kWh
            </p>
          </div>
          {forecast && (
            <div className="mt-2 pt-2 border-t border-gray-200 space-y-1">
              <div className="flex items-center gap-1">
                <Activity size={10} className="text-apex-600" />
                <p className="text-[10px] font-bold text-apex-600 uppercase tracking-wider">Prévisions 12 mois</p>
              </div>
              <p className="text-xs text-oracle-muted">
                Prédit: <span className="font-semibold font-mono text-apex-600">{forecast.total_predicted?.toFixed(0)}</span> kWh
              </p>
              <div className="flex items-center gap-1">
                {forecast.evolution_pct > 0 ? (
                  <TrendingUp size={10} className="text-oracle-red" />
                ) : forecast.evolution_pct < 0 ? (
                  <TrendingDown size={10} className="text-oracle-green" />
                ) : (
                  <Minus size={10} className="text-oracle-muted" />
                )}
                <span className="text-[10px] font-semibold font-mono" style={{
                  color: forecast.evolution_pct > 0 ? '#C74634' : forecast.evolution_pct < 0 ? '#548235' : '#707070'
                }}>
                  {forecast.evolution_pct > 0 ? '+' : ''}{forecast.evolution_pct}%
                </span>
              </div>
            </div>
          )}
        </Popup>
      </Marker>
    </>
  )
}, (prev, next) =>
  prev.color === next.color &&
  prev.radius === next.radius &&
  prev.center[0] === next.center[0] &&
  prev.center[1] === next.center[1] &&
  prev.forecast?.evolution_pct === next.forecast?.evolution_pct &&
  prev.forecast?.total_predicted === next.forecast?.total_predicted &&
  prev.hood.total_consumption === next.hood.total_consumption
)

// MapView regroupe tout ce qui dépend de react-leaflet/leaflet, chargé en
// lazy-loading depuis MapDashboard pour ne pas plomber le bundle initial.
function MapView({
  pins,
  substations,
  filteredHoods,
  hoodCenters,
  hoodForecasts,
  maxConsumption,
  pinMode,
  isFullscreen,
  onMapClick,
  onRemovePin,
}) {
  return (
    <MapContainer
      center={[34.2619, -6.6057]}
      zoom={13}
      style={{ height: '100%', width: '100%' }}
      preferCanvas
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; OpenStreetMap contributors'
        // Réduit le nombre de requêtes de tuiles pendant le pan/zoom : on ne
        // recharge qu'une fois le geste terminé, avec un petit tampon autour
        // de la zone visible.
        updateWhenZooming={false}
        updateWhenIdle
        keepBuffer={2}
      />
      <MapClickHandler onMapClick={onMapClick} />
      <MapReadyHandler />
      <FullscreenHandler isFullscreen={isFullscreen} />

      {pins.map(p => (
        <PinMarker key={p.id} pin={p} onRemove={onRemovePin} />
      ))}

      {substations.map(s => (
        <SubstationMarker key={s.id} station={s} />
      ))}

      {filteredHoods.map((h, i) => {
        const c = hoodCenters[h.name]
        if (!c || !c.avgLat || !c.avgLon) return null
        const ratio = h.total_consumption / (maxConsumption || 1)
        const color = ratio > 0.8 ? '#C74634' : ratio > 0.6 ? '#E8A735' : ratio > 0.4 ? '#D4A017' : ratio > 0.2 ? '#548235' : '#0572CE'
        const radius = Math.sqrt(h.total_consumption / maxConsumption) * 800 + 200
        return (
          <HoodMarker
            key={h.name || i}
            hood={h}
            center={[c.avgLat, c.avgLon]}
            color={color}
            radius={radius}
            forecast={hoodForecasts[h.name]}
          />
        )
      })}
    </MapContainer>
  )
}

export default MapView
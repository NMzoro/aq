import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet.heat'

export default function EnergyHeatmap({ data }) {
  const map = useMap()

  useEffect(() => {
    if (!data || data.length === 0) return

    const points = data
      .filter(c => c.lat && c.lon)
      .map(c => [c.lat, c.lon, 0.5])

    if (points.length === 0) return

    const heat = L.heatLayer(points, {
      radius: 30,
      blur: 20,
      maxZoom: 15,
      max: 1.0,
      gradient: { 0.2: '#1a73e8', 0.4: '#00c853', 0.6: '#ffab00', 0.8: '#ff6d00', 1.0: '#d50000' },
    })

    heat.addTo(map)
    return () => map.removeLayer(heat)
  }, [data, map])

  return null
}

import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import { locations } from './data/editorial'

const regions = ['All places', 'Kildare', 'The Liberties', 'North Dublin']
const points = locations.map(({ lat, lon }) => [lat, lon])
const route = [1, 7, 11, 12]
const overviewPins = new Set([1, 3, 7, 10, 13, 14])

export function MigrationMap({ openRecord }) {
  const surface = useRef(null)
  const mapRef = useRef(null)
  const markers = useRef([])
  const [region, setRegion] = useState(regions[0])
  const [selected, setSelected] = useState(1)
  const place = locations[selected]

  useEffect(() => {
    const map = L.map(surface.current, { scrollWheelZoom: false })
    mapRef.current = map
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(map)
    L.polyline(route.map(i => points[i]), { color: '#9a722e', weight: 3, dashArray: '7 8', interactive: false }).addTo(map)
    markers.current = locations.map(({ name }, i) => L.marker(points[i], {
      icon: L.divIcon({ className: 'map-marker', iconSize: [12, 12] }),
      title: name, alt: name,
    }).addTo(map).bindTooltip(name).on('click', () => setSelected(i)))
    const resize = new ResizeObserver(() => map.invalidateSize())
    resize.observe(surface.current)
    return () => { resize.disconnect(); map.remove(); mapRef.current = null }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const indices = locations.flatMap((l, i) => region === regions[0] || l.region === region ? [i] : [])
    markers.current.forEach((marker, i) => {
      if (indices.includes(i) && (region !== regions[0] || overviewPins.has(i))) marker.addTo(map)
      else marker.remove()
    })
    map.fitBounds(indices.map(i => points[i]), { padding: [44, 44], maxZoom: 16 })
  }, [region])

  useEffect(() => {
    const map = mapRef.current
    markers.current.forEach((marker, i) => marker.getElement()?.classList.toggle('is-selected', i === selected))
    if (map && !map.getBounds().contains(points[selected])) map.panTo(points[selected])
  }, [region, selected])

  return <>
    <div className="filters" aria-label="Map regions">
      {regions.map(r => <button key={r} aria-pressed={r === region} onClick={() => {
        setRegion(r)
        if (r !== regions[0] && place.region !== r) setSelected(locations.findIndex(l => l.region === r))
      }}>{r}</button>)}
    </div>
    <div className="map-layout">
      <div ref={surface} className="map-surface" role="region" aria-label="Interactive family locations map" />
      <div className="map-side">
        <div className="map-selected">
          <span className="eyebrow"><MapPin size={14} /> {place.region}</span>
          <h3>{place.name}</h3><p>{place.text}</p>
          {place.record && <button className="text-button" onClick={() => openRecord(place.record)}>View record {place.record} →</button>}
        </div>
        <div className="map-places" aria-label="Places on the map">
          {locations.map((l, i) => (region === regions[0] || l.region === region) && (
            <button key={l.name} aria-pressed={i === selected} onClick={() => {
              setSelected(i)
              if (region === regions[0] && !overviewPins.has(i)) setRegion(l.region)
            }}><MapPin size={14} />{l.name}</button>
          ))}
        </div>
      </div>
    </div>
    <p className="map-note">Choose a region to see every pin up close. The dashed line follows the Creevey branch only; it does not show an exact journey. Pins mark localities or street centres.</p>
  </>
}

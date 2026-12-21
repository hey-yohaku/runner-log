import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Theme } from '../../hooks/useTheme'

const LIGHT_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
const DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
const ACCENT = '#FF5500'

interface Props {
  route: [number, number][]
  theme: Theme
}

export default function SingleRouteMap({ route, theme }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [mapError, setMapError] = useState(false)
  const routeRef = useRef(route)
  routeRef.current = route

  const geo = (): GeoJSON.FeatureCollection<GeoJSON.LineString> => ({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: routeRef.current.map(([lat, lng]) => [lng, lat]),
        },
      },
    ],
  })

  const fittedRef = useRef(false)
  const ensure = (map: maplibregl.Map) => {
    if (!map.getSource('single-route')) {
      map.addSource('single-route', { type: 'geojson', data: geo() })
    } else {
      ;(map.getSource('single-route') as maplibregl.GeoJSONSource).setData(geo())
    }
    if (!map.getLayer('single-route-glow')) {
      map.addLayer({
        id: 'single-route-glow',
        type: 'line',
        source: 'single-route',
        paint: { 'line-color': ACCENT, 'line-width': 12, 'line-opacity': 0.18, 'line-blur': 4 },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      })
    }
    if (!map.getLayer('single-route-line')) {
      map.addLayer({
        id: 'single-route-line',
        type: 'line',
        source: 'single-route',
        paint: { 'line-color': ACCENT, 'line-width': 3.5, 'line-opacity': 1 },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      })
    }
    if (routeRef.current.length > 1 && !fittedRef.current) {
      fittedRef.current = true
      const b = new maplibregl.LngLatBounds()
      for (const [lat, lng] of routeRef.current) b.extend([lng, lat])
      map.fitBounds(b, { padding: 36, duration: 0, maxZoom: 15 })
      // start / end markers (persist across style changes)
      const start = routeRef.current[0]
      const end = routeRef.current[routeRef.current.length - 1]
      new maplibregl.Marker({ element: makeDot('var(--bg-card)', ACCENT) }).setLngLat([start[1], start[0]]).addTo(map)
      new maplibregl.Marker({ element: makeDot(ACCENT, ACCENT) }).setLngLat([end[1], end[0]]).addTo(map)
    }
  }

  useEffect(() => {
    if (!containerRef.current || route.length < 2) return
    let map: maplibregl.Map
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: theme === 'dark' ? DARK_STYLE : LIGHT_STYLE,
        center: [route[0][1], route[0][0]],
        zoom: 13,
        attributionControl: false,
        interactive: true,
      })
    } catch {
      setMapError(true)
      return
    }
    mapRef.current = map
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
    let styleLoaded = false
    const styleTimeout = window.setTimeout(() => {
      if (!styleLoaded) setMapError(true)
    }, 10000)
    map.on('style.load', () => {
      styleLoaded = true
      window.clearTimeout(styleTimeout)
      setMapError(false)
      ensure(map)
    })
    map.on('error', () => {
      if (!styleLoaded) setMapError(true)
    })
    map.on('idle', () => {
      if (!map.getSource('single-route')) ensure(map)
    })
    return () => {
      window.clearTimeout(styleTimeout)
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const prevThemeRef = useRef(theme)
  useEffect(() => {
    if (prevThemeRef.current === theme) return
    prevThemeRef.current = theme
    const map = mapRef.current
    if (!map) return
    map.setStyle(theme === 'dark' ? DARK_STYLE : LIGHT_STYLE)
  }, [theme])

  if (route.length < 2) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-xl border border-line bg-subtle text-xs text-muted">
        该记录没有 GPS 轨迹数据
      </div>
    )
  }

  if (mapError) {
    return (
      <div className="flex h-[220px] flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-subtle px-6 text-center text-xs text-muted">
        <span className="font-semibold text-fg">地图无法加载</span>
        <span>当前浏览器不支持 WebGL，或地图资源加载失败。</span>
      </div>
    )
  }

  return <div ref={containerRef} className="h-[220px] w-full overflow-hidden rounded-xl border border-line bg-subtle" />
}

function makeDot(bg: string, border: string): HTMLElement {
  const el = document.createElement('div')
  el.style.width = '12px'
  el.style.height = '12px'
  el.style.borderRadius = '9999px'
  el.style.background = bg
  el.style.border = `2.5px solid ${border}`
  el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.35)'
  return el
}

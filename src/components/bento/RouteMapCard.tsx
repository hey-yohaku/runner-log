import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Activity } from '../../types/activity'
import type { Theme } from '../../hooks/useTheme'
import { fmtKm } from '../../utils/format'
import SelectMenu from '../common/SelectMenu'

const LIGHT_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
const DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
const ACCENT = '#FF5500'

interface Props {
  activities: Activity[]
  theme: Theme
}

type Geo = GeoJSON.FeatureCollection<GeoJSON.LineString, { id: string }>

function toGeo(acts: Activity[]): Geo {
  return {
    type: 'FeatureCollection',
    features: acts
      .filter((a) => a.route && a.route.length > 1)
      .map((a) => ({
        type: 'Feature',
        properties: { id: a.id },
        geometry: {
          type: 'LineString',
          coordinates: a.route.map(([lat, lng]) => [lng, lat]),
        },
      })),
  }
}

function boundsOf(acts: Activity[]): maplibregl.LngLatBounds | null {
  const b = new maplibregl.LngLatBounds()
  let hasPoint = false
  for (const a of acts) {
    for (const [lat, lng] of a.route || []) {
      b.extend([lng, lat])
      hasPoint = true
    }
  }
  return hasPoint ? b : null
}

export default function RouteMapCard({ activities, theme }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [mapError, setMapError] = useState(false)
  const [city, setCity] = useState<string>(() => {
    const counts = new Map<string, number>()
    for (const a of activities) {
      if (!a.city || a.city === '未知') continue
      counts.set(a.city, (counts.get(a.city) || 0) + 1)
    }
    let best = '全部'
    let max = 0
    counts.forEach((v, k) => {
      if (v > max) {
        max = v
        best = k
      }
    })
    return best
  })


  const cities = useMemo(() => {
    const counts = new Map<string, number>()
    for (const a of activities) {
      if (!a.city || a.city === '未知') continue
      counts.set(a.city, (counts.get(a.city) || 0) + 1)
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name)
    return ['全部', ...sorted]
  }, [activities])

  // 切换年份/数据后，若当前选中的城市不在列表里则自动回退
  useEffect(() => {
    if (!cities.includes(city)) setCity(cities[0] ?? '全部')
  }, [cities, city])

  const visible = useMemo(
    () => (city === '全部' ? activities : activities.filter((a) => a.city === city)),
    [activities, city],
  )

  const geo = useMemo(() => toGeo(visible), [visible])
  const routeCount = geo.features.length
  const totalRouteCount = useMemo(() => activities.filter((a) => a.route && a.route.length > 1).length, [activities])
  const visibleKm = useMemo(
    () => visible.reduce((s, a) => s + (a.route && a.route.length > 1 ? a.distanceKm : 0), 0),
    [visible],
  )
  const geoRef = useRef(geo)
  geoRef.current = geo
  const visibleRef = useRef(visible)
  visibleRef.current = visible

  const fitToVisible = (map: maplibregl.Map, animate = true) => {
    const b = boundsOf(visibleRef.current)
    if (b) map.fitBounds(b, { padding: 48, duration: animate ? 700 : 0, maxZoom: 14 })
  }

  const ensureLayers = (map: maplibregl.Map) => {
    if (!map.getSource('routes')) {
      map.addSource('routes', { type: 'geojson', data: geoRef.current })
    } else {
      ;(map.getSource('routes') as maplibregl.GeoJSONSource).setData(geoRef.current)
    }
    if (!map.getLayer('routes-glow')) {
      map.addLayer({
        id: 'routes-glow',
        type: 'line',
        source: 'routes',
        paint: {
          'line-color': ACCENT,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 3, 13, 7],
          'line-opacity': 0.07,
          'line-blur': 2,
        },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      })
    }
    if (!map.getLayer('routes-line')) {
      map.addLayer({
        id: 'routes-line',
        type: 'line',
        source: 'routes',
        paint: {
          'line-color': ACCENT,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 13, 2],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.22, 12, 0.42, 15, 0.7],
        },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      })
    }
  }

  // init map once
  useEffect(() => {
    if (!containerRef.current) return
    let map: maplibregl.Map
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: theme === 'dark' ? DARK_STYLE : LIGHT_STYLE,
        center: [121.47, 31.23],
        zoom: 11,
        attributionControl: false,
      })
    } catch {
      setMapError(true)
      return
    }
    mapRef.current = map
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')

    let firstStyle = true
    let styleLoaded = false
    const styleTimeout = window.setTimeout(() => {
      if (!styleLoaded) setMapError(true)
    }, 10000)
    const onStyle = () => {
      styleLoaded = true
      window.clearTimeout(styleTimeout)
      setMapError(false)
      ensureLayers(map)
      if (firstStyle) {
        firstStyle = false
        fitToVisible(map, false)
      }
      setReady(true)
    }
    map.on('style.load', onStyle)
    map.on('error', () => {
      // 底图样式/瓦片加载失败时给出兜底提示，避免地图区域空白
      if (!styleLoaded) setMapError(true)
    })
    // MapLibre does not emit style.load after setStyle(URL); re-add our layers on idle
    map.on('idle', () => {
      if (!map.getSource('routes')) {
        ensureLayers(map)
        setReady(true)
      }
    })

    return () => {
      window.clearTimeout(styleTimeout)
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // theme switch: only when theme actually changes after the map was constructed
  const prevThemeRef = useRef(theme)
  useEffect(() => {
    if (prevThemeRef.current === theme) return
    prevThemeRef.current = theme
    const map = mapRef.current
    if (!map) return
    map.setStyle(theme === 'dark' ? DARK_STYLE : LIGHT_STYLE)
  }, [theme])

  // data updates
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const src = map.getSource('routes') as maplibregl.GeoJSONSource | undefined
    if (src) src.setData(geo)
  }, [geo, ready])

  // 首次 ready 时已在 style.load 中完成无动画定位，跳过重复的动画缩放
  const skipInitialFitRef = useRef(true)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    if (skipInitialFitRef.current) {
      skipInitialFitRef.current = false
      return
    }
    fitToVisible(map, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, ready, activities])

  return (
    <section className="card relative col-span-12 overflow-hidden lg:col-span-7" aria-label="跑步路线地图">
      <div className="absolute left-3 top-3 z-20">
        <SelectMenu
          value={city}
          options={cities.map((c) => ({ value: c, label: c }))}
          onChange={setCity}
          ariaLabel="选择城市"
          buttonClassName="min-w-[72px] justify-between rounded-full border border-line bg-card/90 px-2.5 py-1.5 text-[11px] font-semibold text-fg backdrop-blur-md hover:border-line-strong"
        />
      </div>
      <div
        className="absolute right-3 top-3 z-10 max-w-[62%] truncate rounded-full border border-line bg-card/85 px-3 py-1.5 text-[11px] font-medium text-muted backdrop-blur-md"
        title={city === '全部' ? `全部 ${routeCount} 条轨迹` : `${city}：当前筛选 ${routeCount} / ${totalRouteCount} 条轨迹`}
      >
        {city === '全部' ? (
          <>
            <span className="num font-semibold text-fg">{routeCount}</span> 条轨迹 ·{' '}
            <span className="num font-semibold text-fg">{fmtKm(visibleKm, 0)}</span> km
          </>
        ) : (
          <>
            {city} · <span className="num font-semibold text-fg">{routeCount}</span>
            {routeCount !== totalRouteCount && <>/<span className="num text-fg">{totalRouteCount}</span></>} 条 ·{' '}
            <span className="num font-semibold text-fg">{fmtKm(visibleKm, 0)}</span> km
          </>
        )}
      </div>
      <div ref={containerRef} className="h-[340px] w-full bg-subtle sm:h-[400px] lg:h-[452px]" />
      {mapError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-subtle px-6 text-center text-xs text-muted">
          <p className="font-semibold text-fg">地图无法加载</p>
          <p>当前浏览器不支持 WebGL，或地图资源加载失败。</p>
        </div>
      )}
    </section>
  )
}

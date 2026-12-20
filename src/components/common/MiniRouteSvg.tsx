interface Props {
  route: [number, number][]
  className?: string
  strokeWidth?: number
  color?: string
  showEndpoints?: boolean
}

/** Renders a GPS route as a normalized SVG path (viewBox 100x64). */
export default function MiniRouteSvg({ route, className, strokeWidth = 2.2, color = 'var(--accent)', showEndpoints = false }: Props) {
  if (!route || route.length < 2) {
    return (
      <svg viewBox="0 0 100 64" className={className} aria-hidden>
        <line x1="20" y1="32" x2="80" y2="32" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>
    )
  }
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const [lat, lng] of route) {
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
  }
  const pad = 7
  const w = 100 - pad * 2
  const h = 64 - pad * 2
  const spanLat = maxLat - minLat || 1e-6
  const spanLng = maxLng - minLng || 1e-6
  // preserve aspect ratio using cosine correction
  const midLat = (minLat + maxLat) / 2
  const aspect = (spanLng * Math.cos((midLat * Math.PI) / 180)) / spanLat
  let scale = Math.min(w / (aspect || 1), h)
  const drawW = (aspect || 1) * scale
  const drawH = scale
  const offX = pad + (w - drawW) / 2
  const offY = pad + (h - drawH) / 2
  const pts = route.map(([lat, lng]) => {
    const x = offX + ((lng - minLng) / spanLng) * drawW
    const y = offY + (1 - (lat - minLat) / spanLat) * drawH
    return [Number(x.toFixed(2)), Number(y.toFixed(2))] as const
  })
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`).join(' ')
  const first = pts[0]
  const last = pts[pts.length - 1]
  return (
    <svg viewBox="0 0 100 64" className={className} aria-hidden preserveAspectRatio="xMidYMid meet">
      <path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
      {showEndpoints && (
        <>
          <circle cx={first[0]} cy={first[1]} r={2.4} fill="var(--bg-card)" stroke={color} strokeWidth={1.4} />
          <circle cx={last[0]} cy={last[1]} r={2.4} fill={color} />
        </>
      )}
    </svg>
  )
}

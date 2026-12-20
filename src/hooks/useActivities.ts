import { useEffect, useState } from 'react'
import type { Activity } from '../types/activity'

let cache: Activity[] | null = null

export function useActivities() {
  const [activities, setActivities] = useState<Activity[]>(cache ?? [])
  const [loading, setLoading] = useState(!cache)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (cache) return
    let alive = true
    fetch(`${import.meta.env.BASE_URL}data/activities.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((data: Activity[]) => {
        cache = data
        if (alive) {
          setActivities(data)
          setLoading(false)
        }
      })
      .catch((e) => {
        if (alive) {
          setError(String(e?.message || e))
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [])

  return { activities, loading, error }
}

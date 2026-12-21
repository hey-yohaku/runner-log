import { useCallback, useEffect, useRef, useState } from 'react'

export type Theme = 'light' | 'dark'

function getInitial(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) return 'dark'
  return 'light'
}

function readSavedTheme(): boolean {
  try {
    return !!localStorage.getItem('runner-theme')
  } catch {
    return false
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitial)
  const manualRef = useRef<boolean | null>(null)
  if (manualRef.current === null) manualRef.current = readSavedTheme()

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#090a0c' : '#f5f5f4')
    if (manualRef.current) {
      try {
        localStorage.setItem('runner-theme', theme)
      } catch {
        /* ignore */
      }
    }
  }, [theme])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      if (!manualRef.current) setTheme(e.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggleTheme = useCallback(() => {
    manualRef.current = true
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [])
  return { theme, toggleTheme }
}

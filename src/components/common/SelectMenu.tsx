import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
}

interface Props {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  buttonClassName?: string
  menuClassName?: string
  ariaLabel?: string
  align?: 'left' | 'right'
}

export default function SelectMenu({
  value,
  options,
  onChange,
  buttonClassName = '',
  menuClassName = '',
  ariaLabel,
  align = 'left',
}: Props) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])

  const currentIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )

  useEffect(() => {
    if (!open) return
    const onDoc = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [open])

  useEffect(() => {
    if (!open) return
    optionRefs.current[activeIndex]?.focus()
  }, [open, activeIndex])

  const openMenu = (index = currentIndex) => {
    setActiveIndex(index)
    setOpen(true)
  }

  const closeMenu = (restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }

  const current = options.find((o) => o.value === value) ?? options[0]

  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            openMenu(currentIndex)
          }
        }}
        className={`relative flex items-center gap-1.5 transition-colors after:absolute after:-inset-1.5 after:content-[''] ${buttonClassName}`}
      >
        <span className="whitespace-nowrap">{current?.label}</span>
        <ChevronDown size={13} className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              closeMenu()
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActiveIndex((i) => (i + 1) % options.length)
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActiveIndex((i) => (i - 1 + options.length) % options.length)
            } else if (e.key === 'Home') {
              e.preventDefault()
              setActiveIndex(0)
            } else if (e.key === 'End') {
              e.preventDefault()
              setActiveIndex(options.length - 1)
            } else if (e.key === 'Tab') {
              setOpen(false)
            }
          }}
          className={`no-scrollbar animate-fade-in absolute z-50 mt-1.5 max-h-72 w-max min-w-full max-w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overflow-x-hidden rounded-xl border border-line bg-card shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuClassName}`}
        >
          {options.map((o, idx) => {
            const active = o.value === value
            return (
              <button
                key={o.value}
                ref={(el) => {
                  optionRefs.current[idx] = el
                }}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={active}
                onClick={() => {
                  onChange(o.value)
                  closeMenu()
                }}
                className={`flex w-full items-center justify-between whitespace-nowrap gap-2 px-2.5 py-2 text-left text-xs font-semibold transition-colors first:rounded-t-[11px] last:rounded-b-[11px] ${
                  active ? 'bg-accent-soft text-accent-text' : 'text-fg hover:bg-subtle'
                }`}
              >
                <span className="truncate">{o.label}</span>
                {active && <Check size={13} className="shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

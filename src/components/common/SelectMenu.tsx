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
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const current = options.find((o) => o.value === value) ?? options[0]

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 transition-colors ${buttonClassName}`}
      >
        <span className="whitespace-nowrap">{current?.label}</span>
        <ChevronDown size={13} className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className={`no-scrollbar animate-fade-in absolute z-50 mt-1.5 max-h-72 w-full overflow-y-auto overflow-x-hidden rounded-xl border border-line bg-card shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuClassName}`}
        >
          {options.map((o) => {
            const active = o.value === value
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(o.value)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between whitespace-nowrap gap-2 px-2.5 py-2 text-left text-xs font-semibold transition-colors first:rounded-t-[11px] last:rounded-b-[11px] ${
                  active ? 'bg-accent-soft text-accent' : 'text-fg hover:bg-subtle'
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

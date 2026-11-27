import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './opine-cn'
import './tab-switcher.css'

export interface TabSwitcherItem<T extends string = string> {
  value: T
  label: ReactNode
  icon?: ReactNode
  count?: number | string
  badge?: ReactNode
  disabled?: boolean
  title?: string
}

export type TabSwitcherVariant = 'underline' | 'pill' | 'segmented' | 'track'
export type TabSwitcherSize = 'sm' | 'md' | 'lg'

export interface TabSwitcherProps<T extends string = string>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  items: ReadonlyArray<TabSwitcherItem<T>>
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  /** Visual variant (`underline` | `pill` | `segmented` | `track`). Defaults to `'segmented'`. */
  variant?: TabSwitcherVariant
  /** Height density (`sm` | `md` | `lg`). Defaults to `'md'`. */
  size?: TabSwitcherSize
  /** Stretch tabs evenly across the full container width. */
  stretch?: boolean
  /** Scroll horizontally with wheel & drag when tabs overflow. */
  scrollable?: boolean
  /** Enable spring squash/swell feedback on selection changes (respects `prefers-reduced-motion`). */
  jelly?: boolean
  /** Accessible `aria-label` for the tablist. */
  label?: string
  style?: CSSProperties
}

export function TabSwitcher<T extends string = string>({
  items,
  value,
  defaultValue,
  onChange,
  variant = 'segmented',
  size = 'md',
  stretch = false,
  scrollable = false,
  jelly = true,
  label,
  className,
  onPointerDown,
  onKeyDown,
  ...props
}: TabSwitcherProps<T>) {
  const [inner, setInner] = useState<T | undefined>(
    defaultValue ?? items[0]?.value,
  )
  const isControlled = value !== undefined
  const current = isControlled ? value : inner

  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const previousValueRef = useRef(current)

  const pointerDownRef = useRef(false)
  const draggingRef = useRef(false)
  const startXRef = useRef(0)
  const startScrollLeftRef = useRef(0)
  const hasDraggedRef = useRef(false)
  const [isDragging, setIsDragging] = useState(false)

  const select = (next: T) => {
    if (!isControlled) setInner(next)
    onChange?.(next)
  }

  // Optional zero-dependency spring squash/swell via Web Animations API
  useEffect(() => {
    const changed = previousValueRef.current !== current
    previousValueRef.current = current
    if (!changed || !jelly || typeof window === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const group = containerRef.current
    if (!group) return
    const buttons = Array.from(
      group.querySelectorAll<HTMLButtonElement>(':scope > button'),
    )
    const selectedIndex = buttons.findIndex(
      (btn) => btn.getAttribute('aria-selected') === 'true',
    )
    if (selectedIndex < 0) return

    const animations: Animation[] = []
    buttons.forEach((button, index) => {
      if (typeof button.animate !== 'function') return
      const active = index === selectedIndex
      const push = Math.sign(index - selectedIndex) * 2.5
      const delay = Math.abs(index - selectedIndex) * 18
      const anim = button.animate(
        [
          { transform: 'translateX(0) scale(1, 1)' },
          {
            transform: `translateX(${push}px) scale(${active ? 1.06 : 0.98}, ${active ? 1.04 : 0.98})`,
            offset: 0.45,
          },
          { transform: 'translateX(0) scale(1, 1)' },
        ],
        {
          duration: 260,
          delay,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      )
      animations.push(anim)
    })

    return () => {
      animations.forEach((a) => a.cancel())
    }
  }, [current, jelly])

  // Horizontal mouse wheel scroll
  useEffect(() => {
    const el = containerRef.current
    if (!el || !scrollable) return
    const handleWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        let delta = e.deltaY
        if (e.deltaMode === 1) delta *= 16
        else if (e.deltaMode === 2) delta *= el.clientWidth
        el.scrollLeft += delta
        e.preventDefault()
      }
    }
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [scrollable])

  // Drag-to-scroll on pointer drag
  useEffect(() => {
    if (!scrollable) return
    let dragTimeout: ReturnType<typeof setTimeout> | null = null

    const onMove = (e: PointerEvent) => {
      if (!pointerDownRef.current || !containerRef.current) return
      const deltaX = e.clientX - startXRef.current
      if (!draggingRef.current && Math.abs(deltaX) > 4) {
        draggingRef.current = true
        hasDraggedRef.current = true
        setIsDragging(true)
      }
      if (draggingRef.current) {
        containerRef.current.scrollLeft = startScrollLeftRef.current - deltaX
      }
    }

    const onUp = () => {
      if (!pointerDownRef.current) return
      pointerDownRef.current = false
      if (draggingRef.current) {
        draggingRef.current = false
        setIsDragging(false)
        if (dragTimeout) clearTimeout(dragTimeout)
        dragTimeout = setTimeout(() => {
          hasDraggedRef.current = false
        }, 80)
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      if (dragTimeout) clearTimeout(dragTimeout)
    }
  }, [scrollable])

  // Keep active tab scrolled into view
  useEffect(() => {
    if (!scrollable || !current) return
    const button = buttonRefs.current[current]
    const container = containerRef.current
    if (!button || !container) return
    const left = button.offsetLeft
    const right = left + button.offsetWidth
    if (left < container.scrollLeft) {
      container.scrollLeft = Math.max(0, left - 16)
    } else if (right > container.scrollLeft + container.clientWidth) {
      container.scrollLeft = right - container.clientWidth + 16
    }
  }, [current, scrollable])

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return
    const enabled = items.filter((i) => !i.disabled)
    if (enabled.length === 0) return
    const at = enabled.findIndex((i) => i.value === current)
    let next: TabSwitcherItem<T> | undefined
    if (e.key === 'ArrowRight') next = enabled[(at + 1) % enabled.length]
    else if (e.key === 'ArrowLeft')
      next = enabled[(at - 1 + enabled.length) % enabled.length]
    else if (e.key === 'Home') next = enabled[0]
    else if (e.key === 'End') next = enabled[enabled.length - 1]
    if (!next) return
    e.preventDefault()
    select(next.value)
    buttonRefs.current[next.value]?.focus()
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e)
    if (!scrollable || e.button !== 0 || e.pointerType === 'touch') return
    const el = containerRef.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    pointerDownRef.current = true
    draggingRef.current = false
    hasDraggedRef.current = false
    startXRef.current = e.clientX
    startScrollLeftRef.current = el.scrollLeft
  }

  return (
    <div
      ref={containerRef}
      data-slot="tab-switcher"
      data-variant={variant}
      data-size={size}
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      className={cn(
        'opine-tabs',
        `opine-tabs--${variant}`,
        `opine-tabs--${size}`,
        stretch && 'opine-tabs--stretch',
        scrollable && 'opine-tabs--scrollable',
        isDragging && 'opine-tabs--dragging',
        className,
      )}
      {...props}
    >
      {items.map((item) => {
        const selected = item.value === current
        return (
          <button
            key={item.value}
            ref={(el) => {
              buttonRefs.current[item.value] = el
            }}
            type="button"
            role="tab"
            title={item.title}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={item.disabled}
            onClick={(e) => {
              if (hasDraggedRef.current) {
                e.preventDefault()
                e.stopPropagation()
                return
              }
              select(item.value)
            }}
            className="opine-tab-btn"
          >
            {item.icon ? (
              <span className="opine-tab-icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span className="opine-tab-count">{item.count}</span>
            ) : null}
            {item.badge}
          </button>
        )
      })}
    </div>
  )
}

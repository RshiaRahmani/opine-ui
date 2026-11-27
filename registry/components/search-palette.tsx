import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { ChevronRightIcon, SearchIcon } from './opine-icons'
import { cn } from './opine-cn'
import './search-palette.css'

export interface SearchScope {
  id: string
  label: string
  /** Optional category/app tag used to filter static `groups`. */
  category?: string
  icon?: ReactNode
  /** Used in the auto placeholder: `"Search <noun>..."`. */
  noun?: string
}

export interface SearchItem {
  id: string
  title: string
  meta?: ReactNode
  category?: string
  icon?: ReactNode
  kbd?: string
  keywords?: string
  onSelect?: () => void
  /** Selecting this item fills the search input instead of closing. */
  fillQuery?: string
}

export interface SearchGroup {
  label: string
  items: SearchItem[]
  category?: string
  count?: number
  more?: ReactNode
}

export interface SearchPaletteLabels {
  title?: string
  recent?: string
  actions?: string
  minChars?: string
  noResults?: (query: string) => string
  unavailable?: string
  retry?: string
  askAI?: (query: string) => string
  navigate?: string
  select?: string
  scope?: string
  close?: string
}

export interface SearchPaletteProps {
  /** Controlled open state (ignored when `inline` is true). */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onClose?: () => void
  /** Render inline inside a container/preview instead of a fixed modal overlay. */
  inline?: boolean
  /** Bind `⌘K` / `Ctrl+K` globally to toggle the palette. Defaults to `false`. */
  enableShortcut?: boolean
  scopes?: SearchScope[]
  scope?: string
  onScopeChange?: (id: string) => void
  groups?: SearchGroup[]
  search?: (query: string, scope: SearchScope) => SearchGroup[] | Promise<SearchGroup[]>
  searchDelay?: number
  minChars?: number
  recent?: SearchItem[]
  actions?: SearchItem[]
  onSelect?: (item: SearchItem, scope: SearchScope, query: string) => void
  onAskAI?: (query: string, scope: SearchScope) => void
  aiIcon?: ReactNode
  placeholder?: string
  labels?: SearchPaletteLabels
  className?: string
  style?: CSSProperties
}

type Phase =
  | { type: 'idle' }
  | { type: 'min-chars' }
  | { type: 'loading' }
  | { type: 'results'; groups: SearchGroup[] }
  | { type: 'empty' }
  | { type: 'error' }

const EVERYWHERE: SearchScope = { id: 'all', label: 'Everywhere' }

function highlightMatch(text: string, query: string): ReactNode {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  if (terms.length === 0) return text
  const regex = new RegExp(
    `(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'ig',
  )
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, idx) =>
        terms.some((t) => part.toLowerCase() === t.toLowerCase()) ? (
          <mark key={idx} className="opine-palette-mark">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}

function itemMatches(item: SearchItem, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const haystack = `${item.title} ${item.keywords ?? ''} ${typeof item.meta === 'string' ? item.meta : ''}`.toLowerCase()
  return haystack.includes(q)
}

export function SearchPalette({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  onClose,
  inline = false,
  enableShortcut = false,
  scopes = [EVERYWHERE],
  scope: scopeProp,
  onScopeChange,
  groups,
  search,
  searchDelay = 0,
  minChars = 1,
  recent = [],
  actions = [],
  onSelect,
  onAskAI,
  aiIcon,
  placeholder,
  labels,
  className,
  style,
}: SearchPaletteProps) {
  const isControlled = controlledOpen !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const open = inline ? true : isControlled ? controlledOpen : uncontrolledOpen

  const [query, setQuery] = useState('')
  const [innerScope, setInnerScope] = useState(
    scopeProp ?? scopes[0]?.id ?? 'all',
  )
  const [active, setActive] = useState(-1)
  const [phase, setPhase] = useState<Phase>({ type: 'idle' })
  const [attempt, setAttempt] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef(search)
  searchRef.current = search

  const l = {
    title: labels?.title ?? 'Search palette',
    recent: labels?.recent ?? 'Recent',
    actions: labels?.actions ?? 'Quick access',
    minChars: labels?.minChars ?? 'Type at least 2 characters to search',
    noResults:
      labels?.noResults ?? ((q: string) => `No results for “${q}”`),
    unavailable: labels?.unavailable ?? 'Search is unavailable. Try again.',
    retry: labels?.retry ?? 'Retry',
    askAI: labels?.askAI ?? ((q: string) => `Ask AI about “${q}”`),
    navigate: labels?.navigate ?? 'navigate',
    select: labels?.select ?? 'select',
    scope: labels?.scope ?? 'scope',
    close: labels?.close ?? 'close',
  }

  const scopeId = scopeProp ?? innerScope
  const scope = scopes.find((s) => s.id === scopeId) ?? scopes[0] ?? EVERYWHERE

  const setOpenState = (nextOpen: boolean) => {
    if (!isControlled) setUncontrolledOpen(nextOpen)
    onOpenChange?.(nextOpen)
    if (!nextOpen) onClose?.()
  }

  const setScope = (id: string) => {
    if (scopeProp === undefined) setInnerScope(id)
    onScopeChange?.(id)
    setActive(-1)
  }

  useEffect(() => {
    if (!enableShortcut || inline) return
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpenState(!open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableShortcut, inline, open])

  useEffect(() => {
    if (open && !inline) {
      const id = setTimeout(() => inputRef.current?.focus(), 0)
      return () => clearTimeout(id)
    }
    if (!open) {
      setQuery('')
      setActive(-1)
      setPhase({ type: 'idle' })
    }
  }, [open, inline])

  const staticGroups = useMemo(() => {
    if (!groups || search) return null
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) =>
            (!scope.category || !item.category || item.category === scope.category) &&
            itemMatches(item, query),
        ),
      }))
      .filter((g) => g.items.length > 0)
  }, [groups, search, scope.category, query])

  useEffect(() => {
    if (!search) return
    if (query === '') {
      setPhase({ type: 'idle' })
      return
    }
    if (query.length < minChars) {
      setPhase({ type: 'min-chars' })
      return
    }
    let cancelled = false
    const run = async () => {
      try {
        const result = searchRef.current!(query, scope)
        if (result instanceof Promise) setPhase({ type: 'loading' })
        const found = await result
        if (cancelled) return
        if (found.some((g) => g.items.length > 0)) {
          setPhase({ type: 'results', groups: found })
          setActive(0)
        } else {
          setPhase({ type: 'empty' })
          setActive(-1)
        }
      } catch {
        if (!cancelled) setPhase({ type: 'error' })
      }
    }
    const id = setTimeout(run, searchDelay)
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [search, query, scope, searchDelay, minChars, attempt])

  const shown: Phase = search
    ? phase
    : staticGroups
      ? query === ''
        ? { type: 'idle' }
        : staticGroups.length > 0
          ? { type: 'results', groups: staticGroups }
          : { type: 'empty' }
      : { type: 'idle' }

  const idleGroups: SearchGroup[] = [
    ...(recent.length > 0 ? [{ label: l.recent, items: recent }] : []),
    ...(actions.length > 0 ? [{ label: l.actions, items: actions }] : []),
  ]
  const listed: SearchGroup[] =
    shown.type === 'results'
      ? shown.groups
      : shown.type === 'idle'
        ? idleGroups
        : []
  const flat = listed.flatMap((g) => g.items)
  const showAIRow =
    Boolean(onAskAI) && query.trim().length > 0 && shown.type !== 'loading'
  const totalCount = flat.length + (showAIRow ? 1 : 0)

  const choose = (item: SearchItem) => {
    if (item.fillQuery !== undefined) {
      setQuery(item.fillQuery)
      setActive(-1)
      inputRef.current?.focus()
      return
    }
    item.onSelect?.()
    onSelect?.(item, scope, query)
    if (!inline) setOpenState(false)
  }

  const triggerAskAI = () => {
    onAskAI?.(query, scope)
    if (!inline) setOpenState(false)
  }

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !inline) {
      event.preventDefault()
      setOpenState(false)
      return
    }
    if (event.key === 'Tab' && scopes.length > 1) {
      event.preventDefault()
      const idx = scopes.findIndex((s) => s.id === scope.id)
      const nextScope =
        scopes[(idx + (event.shiftKey ? scopes.length - 1 : 1)) % scopes.length]
      if (nextScope) setScope(nextScope.id)
      return
    }
    if (event.key === 'Backspace' && query === '' && scopes.length > 1) {
      if (scope.id !== 'all') {
        event.preventDefault()
        setScope(scopes.find((s) => s.id === 'all')?.id ?? scopes[0]!.id)
      }
      return
    }
    if (totalCount === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => (i === -1 ? 0 : (i + 1) % totalCount))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => (i <= 0 ? totalCount - 1 : i - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const idx = active >= 0 ? active : 0
      if (idx < flat.length) choose(flat[idx]!)
      else if (showAIRow && active === flat.length) triggerAskAI()
    }
  }

  if (!open) return null

  const effectivePlaceholder =
    placeholder ??
    `Search ${scope.noun ?? (scope.id === 'all' ? 'everything' : scope.label.toLowerCase())}…`

  let rowCounter = 0

  const panel = (
    <div
      role={inline ? 'region' : 'dialog'}
      aria-modal={inline ? undefined : true}
      aria-label={l.title}
      data-slot="command-palette"
      data-inline={inline ? 'true' : undefined}
      onKeyDown={handleKeyDown}
      className={cn(
        'opine-palette',
        inline && 'opine-palette--inline',
        className,
      )}
      style={style}
    >
      <div className="opine-palette-search-row">
        <SearchIcon size={16} className="opine-palette-search-icon" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          placeholder={effectivePlaceholder}
          aria-label={l.title}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(-1)
          }}
          className="opine-palette-input"
        />
      </div>

      {scopes.length > 1 && (
        <div
          role="group"
          aria-label={l.scope}
          className="opine-palette-scopes"
        >
          {scopes.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === scope.id}
              onClick={() => {
                setScope(s.id)
                inputRef.current?.focus()
              }}
              className="opine-palette-scope-btn"
            >
              {s.icon}
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      )}

      <div ref={listRef} className="opine-palette-list">
        {shown.type === 'min-chars' && (
          <p className="opine-palette-status">{l.minChars}</p>
        )}

        {shown.type === 'loading' && (
          <div data-slot="palette-loading" className="opine-palette-loading">
            {[0, 1, 2].map((i) => (
              <div key={i} className="opine-palette-skeleton-row">
                <div className="opine-palette-skeleton-avatar" />
                <div className="opine-palette-skeleton-lines">
                  <div className="opine-palette-skeleton-line" style={{ width: '62%' }} />
                  <div className="opine-palette-skeleton-line" style={{ width: '40%' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {shown.type === 'empty' && (
          <p className="opine-palette-status">{l.noResults(query)}</p>
        )}

        {shown.type === 'error' && (
          <div className="opine-palette-error">
            <span>{l.unavailable}</span>
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              className="opine-palette-retry-btn"
            >
              {l.retry}
            </button>
          </div>
        )}

        {listed.map((group, gi) => (
          <div
            key={`${group.label}-${gi}`}
            role="group"
            aria-label={group.label}
          >
            <div className="opine-palette-group-header">
              <span>{group.label}</span>
              {group.count != null && (
                <span className="opine-palette-group-count">
                  {group.count} {group.count === 1 ? 'match' : 'matches'}
                </span>
              )}
            </div>

            {group.items.map((item) => {
              const idx = rowCounter++
              const isSelected = active === idx
              return (
                <button
                  key={`${group.label}-${item.id}`}
                  type="button"
                  aria-selected={isSelected}
                  data-active={isSelected ? 'true' : undefined}
                  onMouseMove={() => setActive(idx)}
                  onClick={() => choose(item)}
                  className="opine-palette-item"
                >
                  <span className="opine-palette-item-icon" aria-hidden="true">
                    {item.icon ?? <ChevronRightIcon size={14} />}
                  </span>
                  <span className="opine-palette-item-text">
                    <span className="opine-palette-item-title">
                      {highlightMatch(
                        item.title,
                        shown.type === 'results' ? query : '',
                      )}
                    </span>
                    {item.meta && (
                      <span className="opine-palette-item-meta">
                        {item.meta}
                      </span>
                    )}
                  </span>
                  {item.kbd ? (
                    <kbd className="opine-palette-kbd">{item.kbd}</kbd>
                  ) : (
                    <span className="opine-palette-enter" aria-hidden="true">
                      ↵
                    </span>
                  )}
                </button>
              )
            })}
            {group.more && (
              <div className="opine-palette-more">{group.more}</div>
            )}
          </div>
        ))}

        {showAIRow && (
          <button
            type="button"
            data-slot="ask-ai-item"
            aria-selected={active === flat.length}
            data-active={active === flat.length ? 'true' : undefined}
            onMouseMove={() => setActive(flat.length)}
            onClick={triggerAskAI}
            className="opine-palette-item opine-palette-ai-item"
          >
            <span className="opine-palette-item-icon" aria-hidden="true">
              {aiIcon ?? '✦'}
            </span>
            <span className="opine-palette-item-title">
              {l.askAI(query)}
            </span>
            <span className="opine-palette-enter" aria-hidden="true">
              ↵
            </span>
          </button>
        )}
      </div>

      <div className="opine-palette-footer">
        <span className="opine-palette-hint">
          <kbd className="opine-palette-kbd">↑↓</kbd>
          {l.navigate}
        </span>
        <span className="opine-palette-hint">
          <kbd className="opine-palette-kbd">↵</kbd>
          {l.select}
        </span>
        {scopes.length > 1 && (
          <span className="opine-palette-hint">
            <kbd className="opine-palette-kbd">Tab</kbd>
            {l.scope}
          </span>
        )}
        {!inline && (
          <span className="opine-palette-hint opine-palette-hint--right">
            <kbd className="opine-palette-kbd">esc</kbd>
            {l.close}
          </span>
        )}
      </div>
    </div>
  )

  if (inline) return panel

  return (
    <div
      className="opine-palette-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpenState(false)
      }}
    >
      {panel}
    </div>
  )
}

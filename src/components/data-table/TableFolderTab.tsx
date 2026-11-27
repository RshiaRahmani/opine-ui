import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { ChevronDownIcon } from '../../icons'
import { cn } from '../../utils/cn'

export interface TableFolderAction {
  id?: string
  label: string
  icon?: ReactNode
  tone?: 'default' | 'danger'
  disabled?: boolean
  onClick: () => void
}

export interface TableFolderTabLabels {
  selectedCount?: (count: number) => string
  bulkActions?: string
  expandAllGroups?: string
  collapseAllGroups?: string
  noMatchesFound?: string
}

export interface TableFolderTabProps {
  selectedCount: number
  expanded: boolean
  onToggleExpand: () => void
  actions?: TableFolderAction[]
  showExpandToggle?: boolean
  noMatches?: boolean
  noMatchesLabel?: ReactNode
  labels?: TableFolderTabLabels
  className?: string
  style?: CSSProperties
}

/**
 * Top-left folder tab sitting flush above a table: shows an expand/collapse
 * toggle when idle, bulk actions when rows are selected, or a no-matches status.
 */
export function TableFolderTab({
  selectedCount,
  expanded,
  onToggleExpand,
  actions = [],
  showExpandToggle = true,
  noMatches = false,
  noMatchesLabel,
  labels,
  className,
  style,
}: TableFolderTabProps) {
  const hasSelection = selectedCount > 0
  const visible = hasSelection || showExpandToggle || noMatches
  const rootRef = useRef<HTMLDivElement>(null)
  const tabRef = useRef<HTMLDivElement>(null)
  const selectionRef = useRef<HTMLDivElement>(null)
  const expandButtonRef = useRef<HTMLButtonElement>(null)
  const noMatchesRef = useRef<HTMLSpanElement>(null)
  const [tabWidth, setTabWidth] = useState(
    noMatches ? 140 : showExpandToggle ? 132 : 0,
  )
  const [compact, setCompact] = useState(false)

  const selectedText = labels?.selectedCount
    ? labels.selectedCount(selectedCount)
    : `${selectedCount} selected`
  const bulkActionsLabel = labels?.bulkActions ?? 'Bulk actions'
  const expandLabel = expanded
    ? (labels?.collapseAllGroups ?? 'Collapse all')
    : (labels?.expandAllGroups ?? 'Expand all')
  const noMatchesText = noMatchesLabel ?? labels?.noMatchesFound ?? 'No matches found'

  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCompact(entry.contentRect.width < 480)
    })
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (rootRef.current) {
      rootRef.current.inert = !visible
    }
  }, [visible])

  useLayoutEffect(() => {
    if (!hasSelection) {
      if (noMatches) {
        const tab = tabRef.current
        const noMatchesEl = noMatchesRef.current
        if (!tab || !noMatchesEl) {
          setTabWidth(140)
          return
        }
        const computed = window.getComputedStyle(tab)
        const horizontalSpace =
          (Number.parseFloat(computed.paddingLeft) || 0) +
          (Number.parseFloat(computed.paddingRight) || 0) +
          (Number.parseFloat(computed.borderLeftWidth) || 0) +
          (Number.parseFloat(computed.borderRightWidth) || 0)
        const calculatedWidth = Math.ceil(
          noMatchesEl.getBoundingClientRect().width + horizontalSpace + 16,
        )
        setTabWidth(calculatedWidth > 0 ? calculatedWidth : 140)
        return
      }
      setTabWidth(showExpandToggle ? 132 : 0)
      return
    }

    const tab = tabRef.current
    const selection = selectionRef.current
    if (!tab || !selection) return
    const computed = window.getComputedStyle(tab)
    const horizontalSpace =
      (Number.parseFloat(computed.paddingLeft) || 0) +
      (Number.parseFloat(computed.paddingRight) || 0) +
      (Number.parseFloat(computed.borderLeftWidth) || 0) +
      (Number.parseFloat(computed.borderRightWidth) || 0)
    const selectionStyle = window.getComputedStyle(selection)
    const itemGap = Number.parseFloat(selectionStyle.columnGap) || 0
    const contentWidth = Array.from(selection.children).reduce((width, child) => {
      const childStyle = window.getComputedStyle(child)
      const childWidth =
        child.getAttribute('role') === 'toolbar'
          ? (child as HTMLElement).scrollWidth
          : child.getBoundingClientRect().width
      return (
        width +
        childWidth +
        (Number.parseFloat(childStyle.marginLeft) || 0) +
        (Number.parseFloat(childStyle.marginRight) || 0)
      )
    }, Math.max(0, selection.children.length - 1) * itemGap)
    const expandWidth = showExpandToggle
      ? (expandButtonRef.current?.getBoundingClientRect().width ?? 0)
      : 0
    const gap = showExpandToggle ? 8 : 0
    const calculatedWidth = Math.ceil(
      contentWidth + expandWidth + gap + horizontalSpace + 4,
    )
    if (!Number.isNaN(calculatedWidth) && calculatedWidth > 0) {
      setTabWidth(Math.max(calculatedWidth, 160))
    }
  }, [
    hasSelection,
    selectedCount,
    actions.length,
    showExpandToggle,
    expanded,
    compact,
    noMatches,
    noMatchesLabel,
  ])

  return (
    <div
      ref={rootRef}
      data-slot="table-folder-tab-root"
      data-visible={visible ? 'true' : 'false'}
      aria-hidden={!visible}
      className={cn(
        'opine-folder-tab-root',
        visible && 'opine-folder-tab-root--visible',
        className,
      )}
      style={style}
    >
      <div
        ref={tabRef}
        data-slot="table-folder-tab"
        data-has-selection={hasSelection ? 'true' : 'false'}
        data-no-matches={noMatches ? 'true' : 'false'}
        style={{ width: tabWidth, maxWidth: '100%' }}
        className={cn(
          'opine-folder-tab',
          visible ? 'opine-folder-tab--visible' : 'opine-folder-tab--hidden',
          hasSelection && 'opine-folder-tab--selection',
        )}
      >
        <svg
          className="opine-folder-tab-ear"
          viewBox="0 0 24 34"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M0 16C0 26 21 34 24 34H0V16Z" />
          <path
            d="M0 16C0 26 21 34 24 34"
            fill="none"
            stroke="var(--opine-border)"
            strokeWidth="1"
          />
        </svg>

        <div
          ref={selectionRef}
          aria-hidden={!hasSelection}
          className={cn(
            'opine-folder-tab-selection',
            hasSelection
              ? 'opine-folder-tab-selection--visible'
              : 'opine-folder-tab-selection--hidden',
          )}
        >
          <span aria-live="polite" className="opine-folder-tab-count">
            {selectedText}
          </span>
          <span aria-hidden="true" className="opine-folder-tab-divider" />
          <div
            role="toolbar"
            aria-label={bulkActionsLabel}
            className="opine-folder-tab-toolbar"
          >
            {actions.map((action) => (
              <button
                key={action.id ?? action.label}
                type="button"
                disabled={action.disabled}
                data-tone={action.tone ?? 'default'}
                aria-label={action.label}
                tabIndex={hasSelection ? 0 : -1}
                onClick={action.onClick}
                className="opine-folder-tab-action"
              >
                {action.icon ? (
                  <span className="opine-folder-tab-action-icon" aria-hidden="true">
                    {action.icon}
                  </span>
                ) : null}
                <span
                  className={
                    compact && action.icon ? 'opine-folder-tab-sr-only' : undefined
                  }
                >
                  {action.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {noMatches && !hasSelection && (
          <span
            ref={noMatchesRef}
            data-slot="no-matches-tab-label"
            className="opine-folder-tab-nomatches"
          >
            {noMatchesText}
          </span>
        )}

        {showExpandToggle && !noMatches && (
          <button
            ref={expandButtonRef}
            type="button"
            aria-label={expandLabel}
            title={expandLabel}
            onClick={onToggleExpand}
            className="opine-folder-tab-expand"
          >
            <ChevronDownIcon
              size={14}
              className={cn(
                'opine-folder-tab-chevron',
                expanded && 'opine-folder-tab-chevron--expanded',
              )}
            />
            <span
              className={
                compact && hasSelection ? 'opine-folder-tab-sr-only' : undefined
              }
            >
              {expandLabel}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}

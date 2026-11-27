import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  ChevronUpIcon,
} from './opine-icons'
import { cn } from './opine-cn'
import {
  PopupMenu,
  type PopupMenuEntry,
  type PopupMenuPresetsProp,
} from './popup-menu'
import {
  TableFolderTab,
  type TableFolderAction,
  type TableFolderTabLabels,
} from './table-folder-tab'
import './data-table.css'

export type DataTableRowKey = string | number

export interface DataTableColumn<R = Record<string, unknown>> {
  key: string
  header: ReactNode
  width?: number | string
  minWidth?: number
  flex?: boolean
  reorderable?: boolean
  align?: 'left' | 'right'
  sortable?: boolean
  sortValue?: (row: R) => unknown
  render?: (row: R) => ReactNode
  cell?: (row: R) => ReactNode
  className?: string
}

export interface DataTableGroup<R = Record<string, unknown>> {
  key?: string
  label: ReactNode
  title?: string
  count?: number | null
  rows: R[]
  loading?: boolean
  error?: ReactNode
  footer?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface DataTablePaging {
  currentPage: number
  totalPages: number
  totalCount: number
  perPage: number
  summary?: ReactNode
  onPageChange: (page: number) => void
  onPerPageChange?: (perPage: number) => void
  perPageOptions?: number[]
}

export interface DataTableRowMenuConfig {
  presets?: PopupMenuPresetsProp
  items?: PopupMenuEntry[]
}

export interface DataTableLabels extends TableFolderTabLabels {
  noData?: string
  nothingToShow?: string
  selectAllRows?: string
  selectGroup?: (groupTitle: string) => string
  selectRow?: (key: string) => string
  rowActions?: string
  sortBy?: (column: string) => string
  sort?: string
  previousPage?: string
  nextPage?: string
  pageOf?: (page: number, totalPages: number) => string
}

export interface DataTableProps<R = Record<string, unknown>> {
  columns: DataTableColumn<R>[]
  rows?: R[]
  data?: R[]
  groups?: DataTableGroup<R>[]
  /** Show the top-left folder tab with group expand/collapse controls. */
  groupControls?: boolean
  /** Always show the folder tab when bulk actions or custom folder tab state is active. */
  showFolderTab?: boolean
  /** Allow drag resizing of column widths from headers. */
  resizable?: boolean
  /** Allow drag-and-drop column reordering from headers (`id` and `actions` stay fixed). */
  reorderable?: boolean
  onColumnOrderChange?: (columnKeys: string[]) => void
  /** Below this table width (px), rows switch into stacked mobile cards. */
  cardBelow?: number
  renderCard?: (row: R) => {
    title: ReactNode
    meta?: ReactNode
    footer?: ReactNode
  }
  /** Optional row action menu rendered with Opine UI `<PopupMenu>`. */
  rowMenu?: (row: R) => DataTableRowMenuConfig
  rowMenuHeader?: ReactNode
  rowKey?: string | ((row: R) => DataTableRowKey)
  getRowId?: (row: R) => DataTableRowKey
  selectable?: boolean
  selected?: DataTableRowKey[]
  selectedIds?: DataTableRowKey[]
  defaultSelected?: DataTableRowKey[]
  onSelectionChange?: (keys: DataTableRowKey[]) => void
  onRowClick?: (row: R) => void
  activeKey?: DataTableRowKey
  density?: 'compact' | 'default' | 'standard' | 'comfortable' | 'roomy'
  loading?: boolean
  loadingRows?: number
  empty?: ReactNode
  emptyState?: ReactNode
  noMatches?: boolean
  noMatchesLabel?: ReactNode
  /** Bulk actions displayed inside the folder tab when rows are selected. */
  bulkActions?: Array<
    Omit<TableFolderAction, 'onClick'> & {
      onClick: (keys: DataTableRowKey[]) => void
    }
  >
  defaultSort?: { key: string; dir: 'asc' | 'desc' }
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  onSortChange?: (column: string, order: 'asc' | 'desc') => void
  pagination?: DataTablePaging
  labels?: DataTableLabels
  rowProps?: (
    row: R,
  ) => HTMLAttributes<HTMLTableRowElement> & Record<string, unknown>
  headerRowProps?: HTMLAttributes<HTMLTableRowElement> & Record<string, unknown>
  className?: string
  tableContainerClassName?: string
  style?: CSSProperties
}

const SKELETON_WIDTHS = ['75%', '55%', '85%', '60%', '70%', '50%', '80%', '65%']

function compareValues(a: unknown, b: unknown) {
  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  })
}

function getLabelText(label: ReactNode): string {
  if (typeof label === 'string') return label
  if (typeof label === 'number') return String(label)
  return ''
}

function handleHorizontalWheel(
  event: WheelEvent,
  container: HTMLElement | null,
): boolean {
  if (event.ctrlKey || !container) return false
  if (container.scrollWidth <= container.clientWidth + 1) return false
  let delta =
    Math.abs(event.deltaY) >= Math.abs(event.deltaX)
      ? event.deltaY
      : event.deltaX
  if (delta === 0) return false
  if (event.deltaMode === 1) delta *= 24
  else if (event.deltaMode === 2) delta *= container.clientWidth
  event.preventDefault()
  container.scrollLeft += delta
  return true
}

function isLockedColumn<R>(col: DataTableColumn<R>): boolean {
  return (
    col.reorderable === false ||
    col.key === 'id' ||
    col.key === 'actions' ||
    col.key === '__actions'
  )
}

function SelectionCheckbox({
  checked,
  indeterminate,
  onChange,
  ariaLabel,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: (checked: boolean) => void
  ariaLabel: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = Boolean(indeterminate)
    }
  }, [indeterminate])

  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={ariaLabel}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="opine-table-checkbox"
    />
  )
}

export function DataTable<R = Record<string, unknown>>({
  columns: allColumns,
  rows: rowsProp,
  data,
  groups,
  groupControls = false,
  showFolderTab: forceFolderTab,
  resizable = false,
  reorderable = true,
  onColumnOrderChange,
  cardBelow,
  renderCard,
  rowMenu,
  rowMenuHeader = 'Options',
  rowKey,
  getRowId,
  selectable = false,
  selected: selectedProp,
  selectedIds,
  defaultSelected = [],
  onSelectionChange,
  onRowClick,
  activeKey,
  density = 'default',
  loading = false,
  loadingRows = 5,
  empty,
  emptyState,
  noMatches = false,
  noMatchesLabel,
  bulkActions,
  defaultSort,
  sortBy,
  sortOrder,
  onSortChange,
  pagination,
  labels,
  rowProps,
  headerRowProps,
  className,
  tableContainerClassName,
  style,
}: DataTableProps<R>) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const folderTabWrapperRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number>()
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({})
  const [draggedColKey, setDraggedColKey] = useState<string | null>(null)
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null)
  const [folded, setFolded] = useState<Record<string, boolean>>({})
  const [uncontrolledSelected, setUncontrolledSelected] =
    useState<DataTableRowKey[]>(defaultSelected)
  const dragRef = useRef<{
    key: string
    x: number
    width: number
    min: number
  } | null>(null)
  const draggedColRef = useRef<string | null>(null)

  const [columnOrder, setColumnOrder] = useState<string[]>(() =>
    allColumns.map((c) => c.key),
  )

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const columns = useMemo(() => {
    if (!reorderable) return allColumns
    const movableCols = allColumns.filter((col) => !isLockedColumn(col))
    const movableByKey = new Map(movableCols.map((col) => [col.key, col]))
    const orderedMovableKeys = columnOrder.filter((key) => movableByKey.has(key))
    for (const col of movableCols) {
      if (!orderedMovableKeys.includes(col.key)) orderedMovableKeys.push(col.key)
    }
    let movableCursor = 0
    return allColumns.map((col) =>
      isLockedColumn(col)
        ? col
        : (movableByKey.get(orderedMovableKeys[movableCursor++]!) ?? col),
    )
  }, [allColumns, columnOrder, reorderable])

  const reorderColumn = (fromKey: string, toKey: string) => {
    if (!reorderable || fromKey === toKey) return
    const fromCol = columns.find((c) => c.key === fromKey)
    const toCol = columns.find((c) => c.key === toKey)
    if (!fromCol || !toCol || isLockedColumn(fromCol) || isLockedColumn(toCol)) {
      return
    }
    const movableKeys = columns
      .filter((c) => !isLockedColumn(c))
      .map((c) => c.key)
    const fromIndex = movableKeys.indexOf(fromKey)
    const toIndex = movableKeys.indexOf(toKey)
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return
    const nextMovable = [...movableKeys]
    const [moved] = nextMovable.splice(fromIndex, 1)
    nextMovable.splice(toIndex, 0, moved!)
    let cursor = 0
    const nextOrder = columns.map((col) =>
      isLockedColumn(col) ? col.key : nextMovable[cursor++]!,
    )
    setColumnOrder(nextOrder)
    onColumnOrderChange?.(nextOrder)
  }

  const keyOf = useCallback(
    (row: R): DataTableRowKey => {
      if (typeof rowKey === 'function') return rowKey(row)
      if (typeof rowKey === 'string') {
        return (row as Record<string, DataTableRowKey>)[rowKey]!
      }
      if (getRowId) return getRowId(row)
      return (row as { id: DataTableRowKey }).id
    },
    [rowKey, getRowId],
  )

  const serverSort = sortBy !== undefined || onSortChange !== undefined
  const [innerSort, setInnerSort] = useState<
    { key: string; dir: 'asc' | 'desc' } | undefined
  >(defaultSort)
  const sort = useMemo(
    () =>
      serverSort
        ? sortBy
          ? { key: sortBy, dir: sortOrder ?? ('asc' as const) }
          : undefined
        : innerSort,
    [serverSort, sortBy, sortOrder, innerSort],
  )

  const controlledSelection = selectedProp ?? selectedIds
  const isSelectionControlled = controlledSelection !== undefined
  const picked = isSelectionControlled
    ? controlledSelection
    : uncontrolledSelected

  const updateSelection = useCallback(
    (next: DataTableRowKey[]) => {
      if (!isSelectionControlled) {
        setUncontrolledSelected(next)
      }
      onSelectionChange?.(next)
    },
    [isSelectionControlled, onSelectionChange],
  )

  const densityClass =
    density === 'standard'
      ? 'opine-table-td--default'
      : `opine-table-td--${density}`

  const sorted = useCallback(
    (list: R[]) => {
      if (serverSort || !sort) return list
      const col = columns.find((c) => c.key === sort.key)
      if (!col) return list
      const value =
        col.sortValue ?? ((r: R) => (r as Record<string, unknown>)[col.key])
      const out = [...list].sort((a, b) => compareValues(value(a), value(b)))
      return sort.dir === 'desc' ? out.reverse() : out
    },
    [columns, sort, serverSort],
  )

  const sections = useMemo<DataTableGroup<R>[]>(
    () =>
      groups
        ? groups.map((g) => ({ ...g, rows: sorted(g.rows) }))
        : [{ label: null, count: undefined, rows: sorted(rowsProp ?? data ?? []) }],
    [groups, rowsProp, data, sorted],
  )

  const all = sections.flatMap((s) => s.rows)
  const isSectionOpen = (section: DataTableGroup<R>, index: number) => {
    const key = section.key ?? String(index)
    const hasContent =
      section.rows.length > 0 || Boolean(section.loading) || Boolean(section.error)
    return section.open !== undefined
      ? Boolean(section.open)
      : hasContent && !folded[key]
  }
  const hasOpenSection =
    !groups || sections.some((section, index) => isSectionOpen(section, index))
  const selectionRows = groups
    ? sections.flatMap((section, index) =>
        isSectionOpen(section, index) ? section.rows : [],
      )
    : all
  const allRowKeys = all.map(keyOf)
  const allKeys = selectionRows.map(keyOf)
  const allSelected =
    allKeys.length > 0 && allKeys.every((k) => picked.includes(k))
  const someSelected = !allSelected && allKeys.some((k) => picked.includes(k))
  const isCardView = cardBelow != null && width != null && width < cardBelow
  const colSpan = isCardView
    ? 1
    : (selectable ? 1 : 0) + columns.length + (rowMenu ? 1 : 0)

  const expandableSections = sections.filter(
    (section) =>
      section.rows.length > 0 ||
      Boolean(section.loading) ||
      Boolean(section.error) ||
      (section.open !== undefined && (section.count ?? 0) > 0),
  )
  const allGroupsExpanded =
    expandableSections.length > 0 &&
    expandableSections.every((section) => {
      const key = section.key ?? String(sections.indexOf(section))
      return section.open !== undefined ? section.open : !folded[key]
    })

  const showGroupToggle =
    groupControls && expandableSections.length > 0 && !noMatches
  const showFolderTab =
    forceFolderTab ??
    (showGroupToggle ||
      (selectable && Boolean(bulkActions) && picked.length > 0) ||
      noMatches)
  const keepFolderTabMounted =
    forceFolderTab ||
    groupControls ||
    (selectable && Boolean(bulkActions)) ||
    noMatches

  const toggleSort = (key: string) => {
    const dir = sort?.key === key && sort.dir === 'asc' ? 'desc' : 'asc'
    if (serverSort) onSortChange?.(key, dir)
    else setInnerSort({ key, dir })
  }

  const toggleRow = (key: DataTableRowKey, on: boolean) => {
    updateSelection(on ? [...picked, key] : picked.filter((k) => k !== key))
  }

  const setAllGroups = (open: boolean) => {
    const nextFolded: Record<string, boolean> = {}
    sections.forEach((section, index) => {
      if (section.onOpenChange) section.onOpenChange(open)
      else if (!open) nextFolded[section.key ?? String(index)] = true
    })
    setFolded(nextFolded)
  }

  const toggleVisibleRows = (on: boolean) => {
    if (on && groups && !hasOpenSection && expandableSections.length > 0) {
      setAllGroups(true)
      updateSelection([
        ...picked,
        ...allRowKeys.filter((key) => !picked.includes(key)),
      ])
      return
    }
    const visibleKeys = new Set(allKeys)
    updateSelection(
      on
        ? [...picked, ...allKeys.filter((key) => !picked.includes(key))]
        : picked.filter((key) => !visibleKeys.has(key)),
    )
  }

  const cellContent = (col: DataTableColumn<R>, row: R) =>
    (col.render ?? col.cell)?.(row) ??
    ((row as Record<string, ReactNode>)[col.key] as ReactNode)

  const cardContent = (row: R) => {
    if (renderCard) return renderCard(row)
    const [first, ...rest] = allColumns
    return {
      title: first ? cellContent(first, row) : null,
      meta:
        rest.length > 0
          ? rest.map((col) => (
              <Fragment key={col.key}>{cellContent(col, row)}</Fragment>
            ))
          : undefined,
      footer: undefined,
    }
  }

  useEffect(() => {
    const folderTab = folderTabWrapperRef.current
    const scrollEl = scrollRef.current
    if (!folderTab || !scrollEl) return
    const handleTabWheel = (e: WheelEvent) => {
      handleHorizontalWheel(e, scrollEl)
    }
    folderTab.addEventListener('wheel', handleTabWheel, { passive: false })
    return () => folderTab.removeEventListener('wheel', handleTabWheel)
  }, [showFolderTab])

  const resizeHandle = (key: string, label: ReactNode, min: number) => {
    const labelText = typeof label === 'string' ? label : getLabelText(label) || key
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={`Resize ${labelText} column`}
        tabIndex={0}
        onPointerDown={(event) => {
          event.stopPropagation()
          const th = event.currentTarget.closest('th')
          if (!th) return
          const startWidth = Math.max(min, Math.round(th.getBoundingClientRect().width))
          dragRef.current = { key, x: event.clientX, width: startWidth, min }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current
          if (drag?.key === key) {
            const nextWidth = Math.max(
              drag.min,
              Math.round(drag.width + (event.clientX - drag.x)),
            )
            setColumnWidths((prev) =>
              prev[key] === nextWidth ? prev : { ...prev, [key]: nextWidth },
            )
          }
        }}
        onPointerUp={() => {
          dragRef.current = null
        }}
        onPointerCancel={() => {
          dragRef.current = null
        }}
        className="opine-table-resize-handle"
      />
    )
  }

  const emptyNode = empty ?? emptyState ?? (
    <div className="opine-table-empty">
      <div className="opine-table-empty-title">
        {noMatches
          ? (noMatchesLabel ?? labels?.noMatchesFound ?? 'No matches found')
          : (labels?.noData ?? 'No data')}
      </div>
      {!noMatches && (
        <div className="opine-table-empty-desc">
          {labels?.nothingToShow ?? 'Nothing to display yet.'}
        </div>
      )}
    </div>
  )

  return (
    <div
      ref={rootRef}
      data-slot="data-table"
      data-card-view={isCardView ? 'true' : undefined}
      className={cn('opine-table-root', className)}
      style={style}
    >
      <div
        ref={folderTabWrapperRef}
        className={cn(
          'opine-folder-sticky-wrap',
          showFolderTab && 'opine-folder-sticky-wrap--active',
        )}
      >
        {keepFolderTabMounted && (
          <TableFolderTab
            selectedCount={picked.length}
            expanded={allGroupsExpanded}
            onToggleExpand={() => setAllGroups(!allGroupsExpanded)}
            actions={bulkActions?.map((action) => ({
              ...action,
              onClick: () => action.onClick(picked),
            }))}
            showExpandToggle={showGroupToggle}
            noMatches={noMatches}
            noMatchesLabel={noMatchesLabel}
            labels={labels}
          />
        )}
      </div>

      <div
        ref={scrollRef}
        data-slot="data-table-scroll"
        className={cn(
          'opine-table-scroll',
          !showFolderTab && 'opine-table-scroll--no-tab',
          tableContainerClassName,
        )}
      >
        <table
          className={cn(
            'opine-table',
            isCardView && 'opine-table--fixed',
          )}
        >
          {!isCardView && (
            <thead>
              <tr {...headerRowProps}>
                {selectable && (
                  <th className="opine-table-th" style={{ width: 44, textAlign: 'center' }}>
                    <SelectionCheckbox
                      ariaLabel={labels?.selectAllRows ?? 'Select all rows'}
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleVisibleRows}
                    />
                  </th>
                )}
                {columns.map((col, colIndex) => {
                  const dir = sort?.key === col.key ? sort.dir : undefined
                  const resizedWidth = columnWidths[col.key]
                  const canReorderCol = reorderable && !isLockedColumn(col)
                  const draggedIndex = draggedColKey
                    ? columns.findIndex((c) => c.key === draggedColKey)
                    : -1
                  const dropSide =
                    canReorderCol &&
                    dropTargetKey === col.key &&
                    draggedColKey &&
                    draggedColKey !== col.key &&
                    draggedIndex !== -1
                      ? draggedIndex < colIndex
                        ? 'after'
                        : 'before'
                      : undefined

                  return (
                    <th
                      key={col.key}
                      data-col={col.key}
                      data-align={col.align}
                      data-draggable={canReorderCol ? 'true' : undefined}
                      data-dragging={draggedColKey === col.key ? 'true' : undefined}
                      data-drop-target={dropSide}
                      draggable={canReorderCol ? true : undefined}
                      aria-sort={
                        dir
                          ? dir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                      style={
                        resizedWidth != null
                          ? { width: resizedWidth, minWidth: resizedWidth }
                          : col.width != null
                            ? { width: col.width }
                            : undefined
                      }
                      onDragStart={
                        canReorderCol
                          ? (e) => {
                              if (
                                (e.target as HTMLElement | null)?.closest?.(
                                  '[role="separator"]',
                                )
                              ) {
                                e.preventDefault()
                                return
                              }
                              draggedColRef.current = col.key
                              setDraggedColKey(col.key)
                            }
                          : undefined
                      }
                      onDragOver={
                        canReorderCol
                          ? (e) => {
                              const sourceKey = draggedColRef.current ?? draggedColKey
                              if (!sourceKey || sourceKey === col.key) return
                              e.preventDefault()
                              if (dropTargetKey !== col.key) {
                                setDropTargetKey(col.key)
                              }
                            }
                          : undefined
                      }
                      onDrop={
                        canReorderCol
                          ? (e) => {
                              e.preventDefault()
                              const fromKey = draggedColRef.current ?? draggedColKey
                              draggedColRef.current = null
                              setDraggedColKey(null)
                              setDropTargetKey(null)
                              if (fromKey && fromKey !== col.key) {
                                reorderColumn(fromKey, col.key)
                              }
                            }
                          : undefined
                      }
                      onDragEnd={
                        canReorderCol
                          ? () => {
                              draggedColRef.current = null
                              setDraggedColKey(null)
                              setDropTargetKey(null)
                            }
                          : undefined
                      }
                      className="opine-table-th"
                    >
                      <span className="opine-table-head-content">
                        {col.sortable ? (
                          <button
                            type="button"
                            data-dir={dir}
                            onClick={() => toggleSort(col.key)}
                            aria-label={
                              typeof col.header === 'string'
                                ? (labels?.sortBy?.(col.header) ??
                                  `Sort by ${col.header}`)
                                : (labels?.sort ?? 'Sort')
                            }
                            className="opine-table-sort-btn"
                          >
                            <span>{col.header}</span>
                            {dir === 'asc' ? (
                              <ChevronUpIcon size={13} />
                            ) : dir === 'desc' ? (
                              <ChevronDownIcon size={13} />
                            ) : (
                              <ChevronsUpDownIcon
                                size={13}
                                className="opine-table-sort-icon-idle"
                              />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </span>
                      {resizable &&
                        resizeHandle(col.key, col.header, col.minWidth ?? 64)}
                    </th>
                  )
                })}
                {rowMenu && (
                  <th
                    className="opine-table-th"
                    style={{ width: 64, textAlign: 'center' }}
                  >
                    {rowMenuHeader}
                  </th>
                )}
              </tr>
            </thead>
          )}

          <tbody>
            {loading ? (
              Array.from({ length: loadingRows }).map((_, i) => (
                <tr key={`skeleton-${i}`} data-testid="skeleton-row">
                  {selectable && (
                    <td className={cn('opine-table-td', densityClass)}>
                      <div className="opine-table-skeleton" style={{ width: 14, height: 14 }} />
                    </td>
                  )}
                  {columns.map((col, j) => (
                    <td key={col.key} className={cn('opine-table-td', densityClass)}>
                      <div
                        className="opine-table-skeleton"
                        style={{
                          width: SKELETON_WIDTHS[(i * columns.length + j) % SKELETON_WIDTHS.length],
                        }}
                      />
                    </td>
                  ))}
                  {rowMenu && <td className={cn('opine-table-td', densityClass)} />}
                </tr>
              ))
            ) : all.length === 0 && !(groups && groups.length > 0) ? (
              <tr>
                <td colSpan={colSpan} className="opine-table-td">
                  {emptyNode}
                </td>
              </tr>
            ) : (
              sections.map((section, si) => {
                const groupKey = section.key ?? String(si)
                const hasContent =
                  section.rows.length > 0 ||
                  Boolean(section.loading) ||
                  Boolean(section.error)
                const controlled = section.open !== undefined
                const open = controlled
                  ? Boolean(section.open)
                  : hasContent && !folded[groupKey]
                const canToggle =
                  open ||
                  hasContent ||
                  (controlled && (section.count ?? 0) > 0)
                const ready = !section.loading && !section.error
                const groupRowKeys = section.rows.map(keyOf)
                const allGroupSelected =
                  groupRowKeys.length > 0 &&
                  groupRowKeys.every((k) => picked.includes(k))
                const someGroupSelected =
                  groupRowKeys.some((k) => picked.includes(k)) &&
                  !allGroupSelected

                return (
                  <Fragment key={groupKey}>
                    {groups && (
                      <tr data-group="true" data-open={open ? 'true' : undefined}>
                        <td colSpan={colSpan} className="opine-table-group-td">
                          <div className="opine-table-group-row">
                            {selectable && groupRowKeys.length > 0 && (
                              <SelectionCheckbox
                                ariaLabel={
                                  labels?.selectGroup?.(
                                    section.title ?? getLabelText(section.label),
                                  ) ?? 'Select group'
                                }
                                checked={allGroupSelected}
                                indeterminate={someGroupSelected}
                                onChange={(on) => {
                                  const next = on
                                    ? [
                                        ...picked,
                                        ...groupRowKeys.filter(
                                          (k) => !picked.includes(k),
                                        ),
                                      ]
                                    : picked.filter(
                                        (k) => !groupRowKeys.includes(k),
                                      )
                                  updateSelection(next)
                                }}
                              />
                            )}
                            <button
                              type="button"
                              aria-expanded={open}
                              disabled={!canToggle}
                              onClick={() =>
                                controlled
                                  ? section.onOpenChange?.(!open)
                                  : setFolded((f) => ({
                                      ...f,
                                      [groupKey]: open,
                                    }))
                              }
                              className="opine-table-group-btn"
                            >
                              <ChevronRightIcon
                                size={14}
                                className={cn(
                                  'opine-table-group-chevron',
                                  open && 'opine-table-group-chevron--open',
                                )}
                              />
                              <span>{section.label}</span>
                              {section.count !== null && (
                                <span className="opine-table-group-count">
                                  {section.count ?? section.rows.length}
                                </span>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}

                    {ready &&
                      section.rows.map((row) => {
                        const key = keyOf(row)
                        const isSelected = picked.includes(key)
                        const isActive = activeKey != null && activeKey === key
                        const card = isCardView ? cardContent(row) : null

                        if (isCardView && card) {
                          return (
                            <tr
                              key={key}
                              aria-hidden={!open}
                              data-click={onRowClick ? 'true' : undefined}
                              data-selected={isSelected ? 'true' : undefined}
                              data-active={isActive ? 'true' : undefined}
                              onClick={() => onRowClick?.(row)}
                              className="opine-table-tr"
                              {...rowProps?.(row)}
                            >
                              <td
                                colSpan={colSpan}
                                className={cn(
                                  'opine-table-td opine-table-card-cell',
                                  !open && 'opine-table-td--folded',
                                )}
                              >
                                <div
                                  className={cn(
                                    'opine-table-cell-collapse',
                                    !open && 'opine-table-cell-collapse--folded',
                                  )}
                                >
                                  <div className="opine-table-cell-inner">
                                    <div className="opine-table-card">
                                      {selectable && (
                                        <div onClick={(e) => e.stopPropagation()}>
                                          <SelectionCheckbox
                                            ariaLabel={
                                              labels?.selectRow?.(String(key)) ??
                                              `Select row ${String(key)}`
                                            }
                                            checked={isSelected}
                                            onChange={(on) => toggleRow(key, on)}
                                          />
                                        </div>
                                      )}
                                      <div className="opine-table-card-body">
                                        <div className="opine-table-card-top">
                                          <div className="opine-table-card-title">
                                            {card.title}
                                          </div>
                                          {rowMenu && (
                                            <div onClick={(e) => e.stopPropagation()}>
                                              <PopupMenu
                                                size="sm"
                                                triggerLabel={
                                                  labels?.rowActions ??
                                                  'Row actions'
                                                }
                                                {...rowMenu(row)}
                                              />
                                            </div>
                                          )}
                                        </div>
                                        {card.meta && (
                                          <div className="opine-table-card-meta">
                                            {card.meta}
                                          </div>
                                        )}
                                        {card.footer}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )
                        }

                        return (
                          <tr
                            key={key}
                            aria-hidden={!open}
                            data-click={onRowClick ? 'true' : undefined}
                            data-selected={isSelected ? 'true' : undefined}
                            data-active={isActive ? 'true' : undefined}
                            onClick={() => onRowClick?.(row)}
                            className="opine-table-tr"
                            {...rowProps?.(row)}
                          >
                            {selectable && (
                              <td
                                className={cn(
                                  'opine-table-td',
                                  densityClass,
                                  !open && 'opine-table-td--folded',
                                )}
                                style={{ textAlign: 'center' }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div
                                  className={cn(
                                    'opine-table-cell-collapse',
                                    !open && 'opine-table-cell-collapse--folded',
                                  )}
                                >
                                  <div className="opine-table-cell-inner">
                                    <SelectionCheckbox
                                      ariaLabel={
                                        labels?.selectRow?.(String(key)) ??
                                        `Select row ${String(key)}`
                                      }
                                      checked={isSelected}
                                      onChange={(on) => toggleRow(key, on)}
                                    />
                                  </div>
                                </div>
                              </td>
                            )}

                            {columns.map((col) => {
                              const resizedWidth = columnWidths[col.key]
                              return (
                                <td
                                  key={col.key}
                                  data-col={col.key}
                                  data-align={col.align}
                                  className={cn(
                                    'opine-table-td',
                                    densityClass,
                                    !open && 'opine-table-td--folded',
                                    col.className,
                                  )}
                                  style={
                                    resizedWidth != null
                                      ? {
                                          width: resizedWidth,
                                          minWidth: resizedWidth,
                                          maxWidth: col.flex
                                            ? resizedWidth
                                            : undefined,
                                        }
                                      : undefined
                                  }
                                >
                                  <div
                                    className={cn(
                                      'opine-table-cell-collapse',
                                      !open && 'opine-table-cell-collapse--folded',
                                    )}
                                  >
                                    <div
                                      className={cn(
                                        'opine-table-cell-inner',
                                        open && 'opine-table-cell-inner--visible',
                                      )}
                                    >
                                      {cellContent(col, row)}
                                    </div>
                                  </div>
                                </td>
                              )
                            })}

                            {rowMenu && (
                              <td
                                className={cn(
                                  'opine-table-td',
                                  densityClass,
                                  !open && 'opine-table-td--folded',
                                )}
                                style={{ textAlign: 'center' }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div
                                  className={cn(
                                    'opine-table-cell-collapse',
                                    !open && 'opine-table-cell-collapse--folded',
                                  )}
                                >
                                  <div
                                    className={cn(
                                      'opine-table-cell-inner',
                                      open && 'opine-table-cell-inner--visible',
                                    )}
                                  >
                                    <PopupMenu
                                      size="sm"
                                      triggerLabel={
                                        labels?.rowActions ?? 'Row actions'
                                      }
                                      {...rowMenu(row)}
                                    />
                                  </div>
                                </div>
                              </td>
                            )}
                          </tr>
                        )
                      })}
                  </Fragment>
                )
              })
            )}
          </tbody>
        </table>

        {pagination && (
          <div data-testid="pagination" className="opine-table-pagination">
            <span>
              {pagination.summary ??
                (labels?.pageOf
                  ? labels.pageOf(
                      pagination.currentPage,
                      pagination.totalPages,
                    )
                  : `Page ${pagination.currentPage} of ${pagination.totalPages} (${pagination.totalCount} total)`)}
            </span>
            <div className="opine-table-page-controls">
              <button
                type="button"
                className="opine-table-page-btn"
                disabled={pagination.currentPage <= 1}
                onClick={() =>
                  pagination.onPageChange(pagination.currentPage - 1)
                }
              >
                {labels?.previousPage ?? 'Prev'}
              </button>
              <button
                type="button"
                className="opine-table-page-btn"
                disabled={pagination.currentPage >= pagination.totalPages}
                onClick={() =>
                  pagination.onPageChange(pagination.currentPage + 1)
                }
              >
                {labels?.nextPage ?? 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

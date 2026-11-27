import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  EditIcon,
  FlagIcon,
  MoreHorizontalIcon,
  ShareIcon,
  ShieldCheckIcon,
  TrashIcon,
  UserCrossIcon,
} from './opine-icons'
import { cn } from './opine-cn'
import './action-menu.css'

export type ActionMenuTargetType = 'opinion' | 'comment' | 'profile'
export type ActionMenuVariant = 'glass' | 'monochrome' | 'unstyled'
export type ActionMenuAlign = 'end' | 'start' | 'center'
export type ActionMenuSide = 'bottom' | 'top'
export type ActionMenuView = 'main' | 'report' | 'submitting' | 'success'

export const DEFAULT_EDIT_WINDOW_MS = 10 * 60 * 1000

export const DEFAULT_REPORT_REASONS: string[] = [
  'Hate Speech',
  'Harassment',
  'Spam',
  'False Info',
  'Inappropriate',
  'Violence',
]

export interface ActionMenuExtraItem {
  id: string
  label: ReactNode
  icon?: ReactNode
  tone?: 'default' | 'danger'
  disabled?: boolean
  hidden?: boolean
  confirm?: boolean | string
  closeOnSelect?: boolean
  onSelect?: () => void | Promise<void>
}

export interface ActionMenuLabels {
  share?: string
  report?: string
  edit?: string
  delete?: string
  confirmDelete?: string
  block?: string
  unblock?: string
  confirmBlock?: string
  reasonTitle?: string
  submitting?: string
  reported?: string
  triggerLabel?: string
}

export interface ActionMenuIcons {
  trigger?: ReactNode
  share?: ReactNode
  report?: ReactNode
  edit?: ReactNode
  delete?: ReactNode
  block?: ReactNode
  unblock?: ReactNode
  back?: ReactNode
  reason?: ReactNode
  success?: ReactNode
}

export interface ActionMenuClassNames {
  root?: string
  trigger?: string
  backdrop?: string
  panel?: string
  list?: string
  item?: string
  itemLabel?: string
  itemIcon?: string
  reportHeader?: string
  backButton?: string
  reasonTitle?: string
  submittingState?: string
  successState?: string
}

export interface ActionMenuProps {
  /** Target entity kind displayed in action labels (`'opinion' | 'comment' | 'profile'`). */
  targetType?: ActionMenuTargetType
  /** Whether the current viewer owns the target item (controls Edit & Delete visibility). */
  isOwner?: boolean
  /** Whether the target profile user is currently blocked. */
  isBlocked?: boolean
  /** ISO timestamp or Date used with `editWindowMs` to compute `canEdit`. */
  createdAt?: string | number | Date
  /** Time window in ms during which an opinion can be edited. Defaults to 10 minutes. */
  editWindowMs?: number
  /** Explicit override for whether the Edit action is shown. */
  canEdit?: boolean
  /** Controlled open state. */
  open?: boolean
  /** Initial open state for uncontrolled mode. */
  defaultOpen?: boolean
  /** Callback fired when open state changes. */
  onOpenChange?: (open: boolean) => void
  /** Visual surface preset (`'glass'` matches the Opinion Card dark frosted popup; `'monochrome'` matches Opine UI). */
  variant?: ActionMenuVariant
  /** Horizontal alignment relative to the trigger. Defaults to `'end'`. */
  align?: ActionMenuAlign
  /** Vertical placement relative to the trigger. Defaults to `'bottom'`. */
  side?: ActionMenuSide
  /** Pixel gap between trigger and popup panel. Defaults to `8`. */
  sideOffset?: number
  /** Close when pressing `Escape`. Defaults to `true`. */
  closeOnEscape?: boolean
  /** Close when clicking/tapping outside. Defaults to `true`. */
  closeOnOutsideClick?: boolean
  /** Custom trigger element or render function receiving `{ open }`. */
  trigger?: ReactNode | ((state: { open: boolean }) => ReactNode)
  /** Props forwarded to the default trigger button. */
  triggerProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'>
  /** Toggle visibility of the Share action (defaults to `true` when `targetType === 'profile'`). */
  showShare?: boolean
  /** Toggle visibility of the Report action. Defaults to `true`. */
  showReport?: boolean
  /** Toggle visibility of the Edit action (still respects `canEdit` unless overridden). */
  showEdit?: boolean
  /** Toggle visibility of the Delete action (still respects `isOwner`). */
  showDelete?: boolean
  /** Toggle visibility of the Block action (defaults to `true` when `targetType === 'profile' && !isOwner`). */
  showBlock?: boolean
  /** Require a second click (`"Are you sure?"`) before calling `onDelete`. Defaults to `true`. */
  confirmDelete?: boolean
  /** Require a second click (`"Are you sure?"`) before calling `onBlock`. Defaults to `true`. */
  confirmBlock?: boolean
  /** List of report reasons shown in the Report submenu. */
  reportReasons?: string[]
  /** Delay in ms before auto-closing after `success` view. Set `0` to keep open. Defaults to `1400`. */
  successDurationMs?: number
  /** Extra custom action buttons rendered inside the main view. */
  extraItems?: ActionMenuExtraItem[]
  /** Position of `extraItems` relative to built-in actions. Defaults to `'before'`. */
  extraItemsPosition?: 'before' | 'after'
  /** Customize any text label inside the menu. */
  labels?: ActionMenuLabels
  /** Customize any icon inside the menu. */
  icons?: ActionMenuIcons
  /** Slot-level class overrides. */
  classNames?: ActionMenuClassNames
  /** Root wrapper class name. */
  className?: string
  /** Inline style on the root wrapper. */
  style?: CSSProperties
  /** Fired when Share is clicked. */
  onShare?: () => void | Promise<void>
  /** Fired when a report reason is selected. */
  onReport?: (reason: string) => void | Promise<void>
  /** Fired when Edit is clicked. */
  onEdit?: () => void | Promise<void>
  /** Fired when Delete is confirmed. */
  onDelete?: () => void | Promise<void>
  /** Fired when Block / Unblock is confirmed. */
  onToggleBlock?: (nextBlocked: boolean) => void | Promise<void>
}

export function ActionMenu({
  targetType = 'opinion',
  isOwner = false,
  isBlocked = false,
  createdAt,
  editWindowMs = DEFAULT_EDIT_WINDOW_MS,
  canEdit: canEditOverride,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  variant = 'glass',
  align = 'end',
  side = 'bottom',
  sideOffset = 8,
  closeOnEscape = true,
  closeOnOutsideClick = true,
  trigger,
  triggerProps,
  showShare,
  showReport = true,
  showEdit = true,
  showDelete = true,
  showBlock,
  confirmDelete = true,
  confirmBlock = true,
  reportReasons = DEFAULT_REPORT_REASONS,
  successDurationMs = 1400,
  extraItems = [],
  extraItemsPosition = 'before',
  labels,
  icons,
  classNames,
  className,
  style,
  onShare,
  onReport,
  onEdit,
  onDelete,
  onToggleBlock,
}: ActionMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen

  const [view, setView] = useState<ActionMenuView>('main')
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const successTimerRef = useRef<number | null>(null)
  const resetTimerRef = useRef<number | null>(null)
  const menuId = useId()

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next)
      }
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  const close = useCallback(() => {
    setOpen(false)
  }, [setOpen])

  useEffect(() => {
    if (!isOpen) {
      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current)
        successTimerRef.current = null
      }
      resetTimerRef.current = window.setTimeout(() => {
        setView('main')
        setConfirmingKey(null)
      }, 180)
      return () => {
        if (resetTimerRef.current) {
          window.clearTimeout(resetTimerRef.current)
          resetTimerRef.current = null
        }
      }
    }
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }
    setView('main')
    setConfirmingKey(null)
    return undefined
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !closeOnOutsideClick) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        close()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [isOpen, closeOnOutsideClick, close])

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, closeOnEscape, close])

  const isWithinEditWindow = (() => {
    if (!createdAt) return true
    const ts = createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime()
    if (Number.isNaN(ts)) return false
    return Date.now() - ts <= editWindowMs
  })()

  const canShowEdit =
    showEdit &&
    (canEditOverride !== undefined
      ? canEditOverride
      : targetType === 'opinion' && isOwner && isWithinEditWindow)

  const canShowShare = showShare ?? targetType === 'profile'
  const canShowDelete = showDelete && isOwner && targetType !== 'profile'
  const canShowBlock = showBlock ?? (targetType === 'profile' && !isOwner)

  const targetNoun = targetType === 'profile' ? 'User' : targetType
  const resolvedLabels: Required<ActionMenuLabels> = {
    share: labels?.share ?? (targetType === 'profile' ? 'Share Profile' : `Share ${targetType}`),
    report: labels?.report ?? `Report ${targetNoun}`,
    edit: labels?.edit ?? `Edit ${targetType}`,
    delete: labels?.delete ?? `Delete ${targetType}`,
    confirmDelete: labels?.confirmDelete ?? 'Are you sure?',
    block: labels?.block ?? 'Block User',
    unblock: labels?.unblock ?? 'Unblock User',
    confirmBlock: labels?.confirmBlock ?? 'Are you sure?',
    reasonTitle: labels?.reasonTitle ?? 'Reason',
    submitting: labels?.submitting ?? 'Sending...',
    reported: labels?.reported ?? 'Reported',
    triggerLabel: labels?.triggerLabel ?? 'Open action menu',
  }

  const handleShareClick = async () => {
    try {
      await onShare?.()
      close()
    } catch {
      setView('main')
    }
  }

  const handleEditClick = async () => {
    close()
    await onEdit?.()
  }

  const handleDeleteClick = async () => {
    if (confirmDelete && confirmingKey !== 'delete') {
      setConfirmingKey('delete')
      return
    }
    setView('submitting')
    try {
      await onDelete?.()
      close()
    } catch {
      setConfirmingKey(null)
      setView('main')
    }
  }

  const handleBlockClick = async () => {
    if (!isBlocked && confirmBlock && confirmingKey !== 'block') {
      setConfirmingKey('block')
      return
    }
    setView('submitting')
    try {
      await onToggleBlock?.(!isBlocked)
      close()
    } catch {
      setConfirmingKey(null)
      setView('main')
    }
  }

  const handleReportReason = async (reason: string) => {
    setView('submitting')
    try {
      await onReport?.(reason)
      setView('success')
      if (successDurationMs > 0) {
        successTimerRef.current = window.setTimeout(() => {
          close()
        }, successDurationMs)
      }
    } catch {
      setView('report')
    }
  }

  const handleExtraItemClick = async (item: ActionMenuExtraItem) => {
    if (item.disabled) return
    if (item.confirm && confirmingKey !== item.id) {
      setConfirmingKey(item.id)
      return
    }
    setConfirmingKey(null)
    await item.onSelect?.()
    if (item.closeOnSelect !== false) {
      close()
    }
  }

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const items = panelRef.current?.querySelectorAll<HTMLButtonElement>(
      'button[role="menuitem"]:not(:disabled)',
    )
    if (!items || items.length === 0) return
    event.preventDefault()
    const currentIdx = Array.from(items).indexOf(document.activeElement as HTMLButtonElement)
    const nextIdx =
      event.key === 'ArrowDown'
        ? currentIdx < items.length - 1
          ? currentIdx + 1
          : 0
        : currentIdx > 0
          ? currentIdx - 1
          : items.length - 1
    items[nextIdx]?.focus()
  }

  const renderExtraItems = () =>
    extraItems
      .filter((item) => !item.hidden)
      .map((item) => {
        const isConfirming = confirmingKey === item.id
        const label = isConfirming
          ? typeof item.confirm === 'string'
            ? item.confirm
            : resolvedLabels.confirmDelete
          : item.label
        return (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            data-tone={item.tone ?? 'default'}
            data-confirming={isConfirming ? 'true' : 'false'}
            className={cn(
              variant !== 'unstyled' && 'opine-action-menu-item',
              classNames?.item,
            )}
            onClick={(e) => {
              e.stopPropagation()
              void handleExtraItemClick(item)
            }}
          >
            <span
              className={cn(
                variant !== 'unstyled' && 'opine-action-menu-item-label',
                classNames?.itemLabel,
              )}
            >
              {label}
            </span>
            {item.icon && (
              <span
                className={cn(
                  variant !== 'unstyled' && 'opine-action-menu-item-icon',
                  classNames?.itemIcon,
                )}
                aria-hidden="true"
              >
                {item.icon}
              </span>
            )}
          </button>
        )
      })

  const isConfirmingDelete = confirmingKey === 'delete'
  const isConfirmingBlock = confirmingKey === 'block'

  const triggerNode =
    typeof trigger === 'function' ? (
      <span
        className="opine-action-menu-trigger-slot"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(!isOpen)
        }}
      >
        {trigger({ open: isOpen })}
      </span>
    ) : trigger ? (
      <span
        className="opine-action-menu-trigger-slot"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(!isOpen)
        }}
      >
        {trigger}
      </span>
    ) : (
      <button
        type="button"
        aria-label={resolvedLabels.triggerLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        {...triggerProps}
        className={cn(
          variant !== 'unstyled' && 'opine-action-menu-trigger',
          classNames?.trigger,
          triggerProps?.className,
        )}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(!isOpen)
        }}
      >
        {icons?.trigger ?? <MoreHorizontalIcon size={18} />}
      </button>
    )

  return (
    <div
      ref={rootRef}
      className={cn(
        variant !== 'unstyled' && 'opine-action-menu-root',
        classNames?.root,
        className,
      )}
      style={
        {
          '--opine-action-menu-offset': `${sideOffset}px`,
          ...style,
        } as CSSProperties
      }
    >
      {triggerNode}

      {isOpen && (
        <>
          <div
            className={cn(
              variant !== 'unstyled' && 'opine-action-menu-backdrop',
              classNames?.backdrop,
            )}
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation()
              close()
            }}
          />
          <div
            id={menuId}
            ref={panelRef}
            role="menu"
            data-variant={variant}
            data-align={align}
            data-side={side}
            onKeyDown={handlePanelKeyDown}
            className={cn(
              variant !== 'unstyled' && 'opine-action-menu-panel',
              classNames?.panel,
            )}
          >
            {view === 'main' && (
              <div
                className={cn(
                  variant !== 'unstyled' && 'opine-action-menu-list',
                  classNames?.list,
                )}
              >
                {extraItemsPosition === 'before' && renderExtraItems()}

                {canShowShare && (
                  <button
                    type="button"
                    role="menuitem"
                    data-tone="default"
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-item',
                      classNames?.item,
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleShareClick()
                    }}
                  >
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-label',
                        classNames?.itemLabel,
                      )}
                    >
                      {resolvedLabels.share}
                    </span>
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-icon',
                        classNames?.itemIcon,
                      )}
                      aria-hidden="true"
                    >
                      {icons?.share ?? <ShareIcon size={17} />}
                    </span>
                  </button>
                )}

                {showReport && (
                  <button
                    type="button"
                    role="menuitem"
                    data-tone="default"
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-item',
                      classNames?.item,
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfirmingKey(null)
                      setView('report')
                    }}
                  >
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-label',
                        classNames?.itemLabel,
                      )}
                    >
                      {resolvedLabels.report}
                    </span>
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-icon',
                        classNames?.itemIcon,
                      )}
                      aria-hidden="true"
                    >
                      {icons?.report ?? <FlagIcon size={17} />}
                    </span>
                  </button>
                )}

                {canShowEdit && (
                  <button
                    type="button"
                    role="menuitem"
                    data-tone="default"
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-item',
                      classNames?.item,
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleEditClick()
                    }}
                  >
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-label',
                        classNames?.itemLabel,
                      )}
                    >
                      {resolvedLabels.edit}
                    </span>
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-icon',
                        classNames?.itemIcon,
                      )}
                      aria-hidden="true"
                    >
                      {icons?.edit ?? <EditIcon size={17} />}
                    </span>
                  </button>
                )}

                {canShowDelete && (
                  <button
                    type="button"
                    role="menuitem"
                    data-tone="danger"
                    data-confirming={isConfirmingDelete ? 'true' : 'false'}
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-item',
                      classNames?.item,
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleDeleteClick()
                    }}
                  >
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-label',
                        classNames?.itemLabel,
                      )}
                    >
                      {isConfirmingDelete
                        ? resolvedLabels.confirmDelete
                        : resolvedLabels.delete}
                    </span>
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-icon',
                        classNames?.itemIcon,
                      )}
                      aria-hidden="true"
                    >
                      {icons?.delete ?? <TrashIcon size={17} />}
                    </span>
                  </button>
                )}

                {canShowBlock && (
                  <button
                    type="button"
                    role="menuitem"
                    data-tone={isBlocked ? 'default' : 'danger'}
                    data-confirming={isConfirmingBlock ? 'true' : 'false'}
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-item',
                      classNames?.item,
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleBlockClick()
                    }}
                  >
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-label',
                        classNames?.itemLabel,
                      )}
                    >
                      {isBlocked
                        ? resolvedLabels.unblock
                        : isConfirmingBlock
                          ? resolvedLabels.confirmBlock
                          : resolvedLabels.block}
                    </span>
                    <span
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-item-icon',
                        classNames?.itemIcon,
                      )}
                      aria-hidden="true"
                    >
                      {isBlocked
                        ? (icons?.unblock ?? <ShieldCheckIcon size={17} />)
                        : (icons?.block ?? <UserCrossIcon size={17} />)}
                    </span>
                  </button>
                )}

                {extraItemsPosition === 'after' && renderExtraItems()}
              </div>
            )}

            {view === 'report' && (
              <div
                className={cn(
                  variant !== 'unstyled' && 'opine-action-menu-report-view',
                )}
              >
                <div
                  className={cn(
                    variant !== 'unstyled' && 'opine-action-menu-report-header',
                    classNames?.reportHeader,
                  )}
                >
                  <button
                    type="button"
                    aria-label="Back"
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-back-btn',
                      classNames?.backButton,
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      setView('main')
                    }}
                  >
                    {icons?.back ?? <ChevronLeftIcon size={16} />}
                  </button>
                  <span
                    className={cn(
                      variant !== 'unstyled' && 'opine-action-menu-reason-title',
                      classNames?.reasonTitle,
                    )}
                  >
                    {resolvedLabels.reasonTitle}
                  </span>
                </div>
                <div className="opine-action-menu-reasons-list">
                  {reportReasons.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      role="menuitem"
                      className={cn(
                        variant !== 'unstyled' && 'opine-action-menu-reason-item',
                      )}
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleReportReason(reason)
                      }}
                    >
                      <span>{reason}</span>
                      <span className="opine-action-menu-reason-icon" aria-hidden="true">
                        {icons?.reason ?? <AlertCircleIcon size={14} />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {view === 'submitting' && (
              <div
                role="status"
                aria-live="polite"
                className={cn(
                  variant !== 'unstyled' && 'opine-action-menu-state',
                  classNames?.submittingState,
                )}
              >
                <span className="opine-action-menu-spinner" aria-hidden="true" />
                <span className="opine-action-menu-state-label">
                  {resolvedLabels.submitting}
                </span>
              </div>
            )}

            {view === 'success' && (
              <div
                role="status"
                aria-live="polite"
                className={cn(
                  variant !== 'unstyled' && 'opine-action-menu-state',
                  classNames?.successState,
                )}
              >
                <span className="opine-action-menu-success-badge" aria-hidden="true">
                  {icons?.success ?? <CheckIcon size={22} />}
                </span>
                <span className="opine-action-menu-success-label">
                  {resolvedLabels.reported}
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from './opine-icons'
import { cn } from './opine-cn'
import {
  resolvePopupMenuEntries,
  type PopupMenuEntry,
  type PopupMenuItemConfig,
  type PopupMenuPresetKey,
  type PopupMenuPresetsProp,
  type PopupMenuTone,
  type ResolvedPopupMenuEntry,
} from './popup-menu-presets'
import './popup-menu.css'

export type PopupMenuVariant = 'monochrome' | 'glass' | 'unstyled'
export type PopupMenuSize = 'sm' | 'md' | 'lg'
export type PopupMenuAlign = 'start' | 'end' | 'center'
export type PopupMenuSide = 'bottom' | 'top'

export interface PopupMenuClassNames {
  root?: string
  trigger?: string
  content?: string
  header?: string
  footer?: string
  list?: string
  item?: string
  itemLabel?: string
  itemIcon?: string
  itemShortcut?: string
  separator?: string
  label?: string
  backHeader?: string
  backButton?: string
}

export interface PopupMenuLabels {
  confirm?: string
  back?: string
}

export interface PopupMenuProps {
  /** Enable/configure built-in preset options (`edit`, `duplicate`, `copy`, `share`, `report`, `block`, `delete`). */
  presets?: PopupMenuPresetsProp
  /** Hide specific built-in presets without removing them from config. */
  disabledPresets?: PopupMenuPresetKey[]
  /** Fallback handler when a preset is enabled with `true` or an array key. */
  onPresetSelect?: (preset: PopupMenuPresetKey) => void | Promise<void>
  /** Custom menu items, separators, labels, or interleaved preset entries. */
  items?: PopupMenuEntry[]
  /** Place custom `items` before or after `presets`. Defaults to `'after'`. */
  itemsPosition?: 'before' | 'after'
  /** Compound JSX children (`<PopupMenu.Item>`, `<PopupMenu.Separator>`, `<PopupMenu.Label>`, or custom buttons). */
  children?: ReactNode
  /** Optional header rendered above menu items. */
  header?: ReactNode
  /** Optional footer rendered below menu items. */
  footer?: ReactNode
  /** Custom trigger element or render function receiving `{ open }`. */
  trigger?: ReactNode | ((state: { open: boolean }) => ReactNode)
  /** Custom icon inside the default trigger button. */
  triggerIcon?: ReactNode
  /** Accessible `aria-label` for the default trigger button. */
  triggerLabel?: string
  /** Props forwarded to the default trigger button. */
  triggerProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'>
  /** Controlled open state. */
  open?: boolean
  /** Initial open state for uncontrolled mode. */
  defaultOpen?: boolean
  /** Called whenever the open state changes. */
  onOpenChange?: (open: boolean) => void
  /** Visual surface preset (`'monochrome'` | `'glass'` | `'unstyled'`). Defaults to `'monochrome'`. */
  variant?: PopupMenuVariant
  /** Spacing & typography density. Defaults to `'md'`. */
  size?: PopupMenuSize
  /** Horizontal alignment relative to the trigger. Defaults to `'end'`. */
  align?: PopupMenuAlign
  /** Vertical placement relative to the trigger. Defaults to `'bottom'`. */
  side?: PopupMenuSide
  /** Pixel gap between trigger and popup panel. Defaults to `8`. */
  sideOffset?: number
  /** Close automatically when a non-confirm/non-submenu item is selected. Defaults to `true`. */
  closeOnSelect?: boolean
  /** Close when pressing `Escape`. Defaults to `true`. */
  closeOnEscape?: boolean
  /** Close when clicking/tapping outside the menu. Defaults to `true`. */
  closeOnOutsideClick?: boolean
  /** Customizable UI text (`confirm`, `back`). */
  labels?: PopupMenuLabels
  /** Optional custom wrapper/renderer for resolved items. */
  renderItem?: (
    item: PopupMenuItemConfig & { type: 'item' },
    defaultNode: ReactNode,
  ) => ReactNode
  /** Additional root wrapper class name. */
  className?: string
  /** Inline style on the root wrapper. */
  style?: CSSProperties
  /** Slot-level class overrides for full style customization. */
  classNames?: PopupMenuClassNames
}

interface SubmenuState {
  title: ReactNode
  items: PopupMenuItemConfig[]
}

interface PopupMenuContextValue {
  variant: PopupMenuVariant
  classNames?: PopupMenuClassNames
  confirmingId: string | null
  confirmLabel: string
  closeOnSelect: boolean
  close: () => void
  triggerItemAction: (item: {
    id: string
    confirm?: boolean | string
    closeOnSelect?: boolean
    disabled?: boolean
    subTitle?: ReactNode
    subItems?: PopupMenuItemConfig[]
    onSelect?: () => void | Promise<void>
  }) => Promise<void>
}

const PopupMenuContext = createContext<PopupMenuContextValue | null>(null)

function usePopupMenuContext(componentName: string): PopupMenuContextValue {
  const ctx = useContext(PopupMenuContext)
  if (!ctx) {
    throw new Error(`${componentName} must be rendered inside <PopupMenu>.`)
  }
  return ctx
}

export interface PopupMenuItemProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onSelect'> {
  /** Optional unique ID (required if using two-step `confirm`). */
  itemId?: string
  icon?: ReactNode
  shortcut?: ReactNode
  tone?: PopupMenuTone
  /** Enable two-step inline confirmation (boolean or custom confirmation text). */
  confirm?: boolean | string
  closeOnSelect?: boolean
  onSelect?: () => void | Promise<void>
}

function PopupMenuItem({
  itemId,
  icon,
  shortcut,
  tone = 'default',
  confirm,
  closeOnSelect,
  disabled,
  className,
  children,
  onSelect,
  onClick,
  ...rest
}: PopupMenuItemProps) {
  const generatedId = useId()
  const resolvedId = itemId ?? generatedId
  const ctx = usePopupMenuContext('PopupMenu.Item')
  const isConfirming = ctx.confirmingId === resolvedId
  const displayLabel = isConfirming
    ? typeof confirm === 'string'
      ? confirm
      : ctx.confirmLabel
    : children

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      data-tone={tone}
      data-confirming={isConfirming ? 'true' : 'false'}
      className={cn(
        ctx.variant !== 'unstyled' && 'opine-popup-item',
        ctx.classNames?.item,
        className,
      )}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || disabled) return
        void ctx.triggerItemAction({
          id: resolvedId,
          confirm,
          closeOnSelect,
          disabled,
          onSelect,
        })
      }}
      {...rest}
    >
      <span
        className={cn(
          ctx.variant !== 'unstyled' && 'opine-popup-item-label',
          ctx.classNames?.itemLabel,
        )}
      >
        {displayLabel}
      </span>
      <span className="opine-popup-item-trailing">
        {shortcut && !isConfirming && (
          <kbd
            className={cn(
              ctx.variant !== 'unstyled' && 'opine-popup-shortcut',
              ctx.classNames?.itemShortcut,
            )}
          >
            {shortcut}
          </kbd>
        )}
        {icon && (
          <span
            className={cn(
              ctx.variant !== 'unstyled' && 'opine-popup-item-icon',
              ctx.classNames?.itemIcon,
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </span>
    </button>
  )
}

export type PopupMenuSeparatorProps = HTMLAttributes<HTMLDivElement>

function PopupMenuSeparator({ className, ...rest }: PopupMenuSeparatorProps) {
  const ctx = usePopupMenuContext('PopupMenu.Separator')
  return (
    <div
      role="separator"
      className={cn(
        ctx.variant !== 'unstyled' && 'opine-popup-separator',
        ctx.classNames?.separator,
        className,
      )}
      {...rest}
    />
  )
}

export type PopupMenuLabelProps = HTMLAttributes<HTMLDivElement>

function PopupMenuLabel({ className, children, ...rest }: PopupMenuLabelProps) {
  const ctx = usePopupMenuContext('PopupMenu.Label')
  return (
    <div
      className={cn(
        ctx.variant !== 'unstyled' && 'opine-popup-group-label',
        ctx.classNames?.label,
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

function getEnabledMenuItems(container: HTMLElement | null): HTMLButtonElement[] {
  if (!container) return []
  return Array.from(
    container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'),
  )
}

function PopupMenuRoot({
  presets,
  disabledPresets,
  onPresetSelect,
  items,
  itemsPosition = 'after',
  children,
  header,
  footer,
  trigger,
  triggerIcon,
  triggerLabel = 'Open menu',
  triggerProps,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  variant = 'monochrome',
  size = 'md',
  align = 'end',
  side = 'bottom',
  sideOffset = 8,
  closeOnSelect = true,
  closeOnEscape = true,
  closeOnOutsideClick = true,
  labels,
  renderItem,
  className,
  style,
  classNames,
}: PopupMenuProps) {
  const isControlled = controlledOpen !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [submenu, setSubmenu] = useState<SubmenuState | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const confirmLabel = labels?.confirm ?? 'Are you sure?'
  const backLabel = labels?.back ?? 'Back'

  const setOpenState = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen)
      }
      if (!nextOpen) {
        setConfirmingId(null)
        setSubmenu(null)
      }
      onOpenChange?.(nextOpen)
    },
    [isControlled, onOpenChange],
  )

  const close = useCallback(() => {
    setOpenState(false)
  }, [setOpenState])

  useEffect(() => {
    if (!open || !closeOnOutsideClick) return

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        close()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
    }
  }, [open, closeOnOutsideClick, close])

  useEffect(() => {
    if (!open) return
    const firstItem = getEnabledMenuItems(panelRef.current)[0]
    firstItem?.focus({ preventScroll: true })
  }, [open, submenu])

  const resolvedEntries = useMemo(
    () =>
      resolvePopupMenuEntries({
        presets,
        disabledPresets,
        items,
        itemsPosition,
        hasChildren: Boolean(children),
        onPresetSelect,
      }),
    [presets, disabledPresets, items, itemsPosition, children, onPresetSelect],
  )

  const triggerItemAction = useCallback(
    async (item: {
      id: string
      confirm?: boolean | string
      closeOnSelect?: boolean
      disabled?: boolean
      subTitle?: ReactNode
      subItems?: PopupMenuItemConfig[]
      onSelect?: () => void | Promise<void>
    }) => {
      if (item.disabled) return

      if (item.subItems && item.subItems.length > 0) {
        setConfirmingId(null)
        setSubmenu({
          title: item.subTitle ?? 'Options',
          items: item.subItems,
        })
        return
      }

      if (item.confirm && confirmingId !== item.id) {
        setConfirmingId(item.id)
        return
      }

      setConfirmingId(null)
      await item.onSelect?.()

      if (item.closeOnSelect ?? closeOnSelect) {
        close()
      }
    },
    [confirmingId, closeOnSelect, close],
  )

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      if (submenu) {
        event.preventDefault()
        setSubmenu(null)
        setConfirmingId(null)
        return
      }
      if (confirmingId) {
        event.preventDefault()
        setConfirmingId(null)
        return
      }
      if (closeOnEscape) {
        event.preventDefault()
        close()
        triggerRef.current?.focus()
      }
      return
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') {
      return
    }

    const menuItems = getEnabledMenuItems(panelRef.current)
    if (menuItems.length === 0) return

    event.preventDefault()
    const currentIndex = menuItems.indexOf(document.activeElement as HTMLButtonElement)

    if (event.key === 'Home') {
      menuItems[0]?.focus()
      return
    }
    if (event.key === 'End') {
      menuItems[menuItems.length - 1]?.focus()
      return
    }

    const delta = event.key === 'ArrowDown' ? 1 : -1
    const nextIndex =
      currentIndex === -1
        ? delta > 0
          ? 0
          : menuItems.length - 1
        : (currentIndex + delta + menuItems.length) % menuItems.length
    menuItems[nextIndex]?.focus()
  }

  const renderResolvedEntry = (entry: ResolvedPopupMenuEntry) => {
    if (entry.type === 'separator') {
      return (
        <div
          key={entry.id}
          role="separator"
          className={cn(
            variant !== 'unstyled' && 'opine-popup-separator',
            classNames?.separator,
            entry.className,
          )}
        />
      )
    }

    if (entry.type === 'label') {
      return (
        <div
          key={entry.id}
          className={cn(
            variant !== 'unstyled' && 'opine-popup-group-label',
            classNames?.label,
            entry.className,
          )}
        >
          {entry.label}
        </div>
      )
    }

    const isConfirming = confirmingId === entry.id
    const hasSubmenu = Boolean(entry.subItems && entry.subItems.length > 0)
    const displayLabel = isConfirming
      ? typeof entry.confirm === 'string'
        ? entry.confirm
        : confirmLabel
      : entry.label

    const defaultNode = (
      <button
        key={entry.id}
        type="button"
        role="menuitem"
        disabled={entry.disabled}
        data-tone={entry.tone ?? 'default'}
        data-confirming={isConfirming ? 'true' : 'false'}
        className={cn(
          variant !== 'unstyled' && 'opine-popup-item',
          classNames?.item,
          entry.className,
        )}
        onClick={(event) => {
          event.stopPropagation()
          void triggerItemAction(entry)
        }}
      >
        <span
          className={cn(
            variant !== 'unstyled' && 'opine-popup-item-label',
            classNames?.itemLabel,
          )}
        >
          {displayLabel}
        </span>
        <span className="opine-popup-item-trailing">
          {entry.shortcut && !isConfirming && (
            <kbd
              className={cn(
                variant !== 'unstyled' && 'opine-popup-shortcut',
                classNames?.itemShortcut,
              )}
            >
              {entry.shortcut}
            </kbd>
          )}
          {hasSubmenu ? (
            <span
              className={cn(
                variant !== 'unstyled' && 'opine-popup-item-icon',
                classNames?.itemIcon,
              )}
              aria-hidden="true"
            >
              {entry.icon ?? <ChevronRightIcon size={16} />}
            </span>
          ) : (
            entry.icon && (
              <span
                className={cn(
                  variant !== 'unstyled' && 'opine-popup-item-icon',
                  classNames?.itemIcon,
                )}
                aria-hidden="true"
              >
                {entry.icon}
              </span>
            )
          )}
        </span>
      </button>
    )

    if (renderItem) {
      return (
        <div key={entry.id}>
          {renderItem(entry, defaultNode)}
        </div>
      )
    }

    return defaultNode
  }

  const contextValue = useMemo<PopupMenuContextValue>(
    () => ({
      variant,
      classNames,
      confirmingId,
      confirmLabel,
      closeOnSelect,
      close,
      triggerItemAction,
    }),
    [variant, classNames, confirmingId, confirmLabel, closeOnSelect, close, triggerItemAction],
  )

  const customTrigger =
    typeof trigger === 'function' ? trigger({ open }) : trigger

  const panelStyle: CSSProperties = {
    ['--opine-popup-offset' as string]: `${sideOffset}px`,
  }

  return (
    <PopupMenuContext.Provider value={contextValue}>
      <div
        ref={rootRef}
        className={cn(
          variant !== 'unstyled' && 'opine-popup-root',
          classNames?.root,
          className,
        )}
        style={style}
      >
        {customTrigger ? (
          <span
            className="opine-popup-trigger-slot"
            onClick={() => setOpenState(!open)}
          >
            {customTrigger}
          </span>
        ) : (
          <button
            ref={triggerRef}
            type="button"
            aria-label={triggerLabel}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            {...triggerProps}
            className={cn(
              variant !== 'unstyled' && 'opine-popup-trigger',
              classNames?.trigger,
              triggerProps?.className,
            )}
            onClick={() => setOpenState(!open)}
          >
            {triggerIcon ?? <MoreHorizontalIcon size={16} />}
          </button>
        )}

        {open && (
          <div
            ref={panelRef}
            id={menuId}
            role="menu"
            data-variant={variant}
            data-size={size}
            data-align={align}
            data-side={side}
            style={panelStyle}
            onKeyDown={handlePanelKeyDown}
            className={cn(
              variant !== 'unstyled' && 'opine-popup-panel',
              classNames?.content,
            )}
          >
            {submenu ? (
              <div className="opine-popup-submenu">
                <div
                  className={cn(
                    variant !== 'unstyled' && 'opine-popup-back-header',
                    classNames?.backHeader,
                  )}
                >
                  <button
                    type="button"
                    aria-label={backLabel}
                    className={cn(
                      variant !== 'unstyled' && 'opine-popup-back-btn',
                      classNames?.backButton,
                    )}
                    onClick={() => {
                      setSubmenu(null)
                      setConfirmingId(null)
                    }}
                  >
                    <ChevronLeftIcon size={15} />
                  </button>
                  <span className="opine-popup-submenu-title">{submenu.title}</span>
                </div>
                <div
                  className={cn(
                    variant !== 'unstyled' && 'opine-popup-list',
                    classNames?.list,
                  )}
                >
                  {submenu.items.map((subItem) =>
                    renderResolvedEntry({ ...subItem, type: 'item' }),
                  )}
                </div>
              </div>
            ) : (
              <>
                {header && (
                  <div
                    className={cn(
                      variant !== 'unstyled' && 'opine-popup-header',
                      classNames?.header,
                    )}
                  >
                    {header}
                  </div>
                )}
                <div
                  className={cn(
                    variant !== 'unstyled' && 'opine-popup-list',
                    classNames?.list,
                  )}
                >
                  {resolvedEntries.map((entry) => renderResolvedEntry(entry))}
                  {children}
                </div>
                {footer && (
                  <div
                    className={cn(
                      variant !== 'unstyled' && 'opine-popup-footer',
                      classNames?.footer,
                    )}
                  >
                    {footer}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </PopupMenuContext.Provider>
  )
}

export const PopupMenu = Object.assign(PopupMenuRoot, {
  Item: PopupMenuItem,
  Separator: PopupMenuSeparator,
  Label: PopupMenuLabel,
})

export { PopupMenuItem, PopupMenuSeparator, PopupMenuLabel }

export type {
  PopupMenuPresetKey,
  PopupMenuTone,
  PopupMenuItemConfig,
  PopupMenuSeparatorConfig,
  PopupMenuLabelConfig,
  PopupMenuPresetEntryConfig,
  PopupMenuEntry,
  PopupMenuPresetOverride,
  PopupMenuPresetsProp,
  PopupMenuPresetDefinition,
  ResolvedPopupMenuEntry,
} from './popup-menu-presets'

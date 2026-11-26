import type { ReactNode } from 'react'
import {
  BanIcon,
  CopyIcon,
  DuplicateIcon,
  EditIcon,
  FlagIcon,
  ShareIcon,
  TrashIcon,
} from './opine-icons'

export type PopupMenuPresetKey =
  | 'edit'
  | 'duplicate'
  | 'copy'
  | 'share'
  | 'report'
  | 'block'
  | 'delete'

export type PopupMenuTone = 'default' | 'danger'

export interface PopupMenuItemConfig {
  type?: 'item'
  id: string
  label: ReactNode
  icon?: ReactNode
  shortcut?: ReactNode
  tone?: PopupMenuTone
  disabled?: boolean
  hidden?: boolean
  confirm?: boolean | string
  closeOnSelect?: boolean
  subTitle?: ReactNode
  subItems?: PopupMenuItemConfig[]
  className?: string
  onSelect?: () => void | Promise<void>
}

export interface PopupMenuSeparatorConfig {
  type: 'separator'
  id?: string
  className?: string
}

export interface PopupMenuLabelConfig {
  type: 'label'
  id?: string
  label: ReactNode
  className?: string
}

export interface PopupMenuPresetEntryConfig
  extends Partial<Omit<PopupMenuItemConfig, 'type' | 'id'>> {
  type: 'preset'
  preset: PopupMenuPresetKey
  id?: string
  reasons?: string[]
  onSelectReason?: (reason: string) => void | Promise<void>
}

export type PopupMenuEntry =
  | PopupMenuItemConfig
  | PopupMenuSeparatorConfig
  | PopupMenuLabelConfig
  | PopupMenuPresetEntryConfig

export interface PopupMenuPresetOverride
  extends Partial<Omit<PopupMenuItemConfig, 'type' | 'id'>> {
  enabled?: boolean
  reasons?: string[]
  onSelectReason?: (reason: string) => void | Promise<void>
}

export type PopupMenuPresetsProp =
  | Partial<Record<PopupMenuPresetKey, boolean | PopupMenuPresetOverride>>
  | PopupMenuPresetKey[]

export interface PopupMenuPresetDefinition {
  id: PopupMenuPresetKey
  label: string
  tone: PopupMenuTone
  renderIcon: () => ReactNode
}

export const POPUP_MENU_PRESET_ORDER: PopupMenuPresetKey[] = [
  'edit',
  'duplicate',
  'copy',
  'share',
  'report',
  'block',
  'delete',
]

export const DEFAULT_POPUP_MENU_PRESETS: PopupMenuPresetKey[] = [
  'edit',
  'copy',
  'share',
  'delete',
]

export const POPUP_MENU_PRESETS: Record<PopupMenuPresetKey, PopupMenuPresetDefinition> = {
  edit: {
    id: 'edit',
    label: 'Edit',
    tone: 'default',
    renderIcon: () => <EditIcon size={16} />,
  },
  duplicate: {
    id: 'duplicate',
    label: 'Duplicate',
    tone: 'default',
    renderIcon: () => <DuplicateIcon size={16} />,
  },
  copy: {
    id: 'copy',
    label: 'Copy link',
    tone: 'default',
    renderIcon: () => <CopyIcon size={16} />,
  },
  share: {
    id: 'share',
    label: 'Share',
    tone: 'default',
    renderIcon: () => <ShareIcon size={16} />,
  },
  report: {
    id: 'report',
    label: 'Report',
    tone: 'default',
    renderIcon: () => <FlagIcon size={16} />,
  },
  block: {
    id: 'block',
    label: 'Block',
    tone: 'danger',
    renderIcon: () => <BanIcon size={16} />,
  },
  delete: {
    id: 'delete',
    label: 'Delete',
    tone: 'danger',
    renderIcon: () => <TrashIcon size={16} />,
  },
}

export type ResolvedPopupMenuEntry =
  | (PopupMenuItemConfig & { type: 'item' })
  | (PopupMenuSeparatorConfig & { id: string })
  | (PopupMenuLabelConfig & { id: string })

function buildPresetItem(
  presetKey: PopupMenuPresetKey,
  override?: PopupMenuPresetOverride | boolean,
  onPresetSelect?: (preset: PopupMenuPresetKey) => void | Promise<void>,
): (PopupMenuItemConfig & { type: 'item' }) | null {
  if (override === false) return null
  const config = typeof override === 'object' && override !== null ? override : {}
  if (config.enabled === false || config.hidden) return null

  const base = POPUP_MENU_PRESETS[presetKey]
  const reasonSubItems =
    config.reasons && config.reasons.length > 0 && !config.subItems
      ? config.reasons.map((reason, idx) => ({
          type: 'item' as const,
          id: `${presetKey}-reason-${idx}`,
          label: reason,
          onSelect: () => config.onSelectReason?.(reason),
        }))
      : undefined

  return {
    type: 'item',
    id: presetKey,
    label: config.label ?? base.label,
    icon: config.icon === undefined ? base.renderIcon() : config.icon,
    shortcut: config.shortcut,
    tone: config.tone ?? base.tone,
    disabled: config.disabled,
    confirm: config.confirm,
    closeOnSelect: config.closeOnSelect,
    subTitle: config.subTitle ?? (reasonSubItems ? 'Reason' : undefined),
    subItems: config.subItems ?? reasonSubItems,
    className: config.className,
    onSelect:
      config.onSelect ??
      (onPresetSelect ? () => onPresetSelect(presetKey) : undefined),
  }
}

export function resolvePopupMenuEntries(options: {
  presets?: PopupMenuPresetsProp
  disabledPresets?: PopupMenuPresetKey[]
  items?: PopupMenuEntry[]
  itemsPosition?: 'before' | 'after'
  hasChildren?: boolean
  onPresetSelect?: (preset: PopupMenuPresetKey) => void | Promise<void>
}): ResolvedPopupMenuEntry[] {
  const {
    presets,
    disabledPresets = [],
    items,
    itemsPosition = 'after',
    hasChildren = false,
    onPresetSelect,
  } = options

  const disabledSet = new Set(disabledPresets)
  const resolvedPresets: ResolvedPopupMenuEntry[] = []

  if (Array.isArray(presets)) {
    for (const key of presets) {
      if (disabledSet.has(key)) continue
      const item = buildPresetItem(key, true, onPresetSelect)
      if (item) resolvedPresets.push(item)
    }
  } else if (presets && typeof presets === 'object') {
    for (const key of POPUP_MENU_PRESET_ORDER) {
      if (disabledSet.has(key) || !(key in presets)) continue
      const item = buildPresetItem(key, presets[key], onPresetSelect)
      if (item) resolvedPresets.push(item)
    }
  } else if (items === undefined && !hasChildren) {
    for (const key of DEFAULT_POPUP_MENU_PRESETS) {
      if (disabledSet.has(key)) continue
      const item = buildPresetItem(key, true, onPresetSelect)
      if (item) resolvedPresets.push(item)
    }
  }

  const resolvedItems: ResolvedPopupMenuEntry[] = []
  if (items && items.length > 0) {
    items.forEach((entry, index) => {
      if (entry.type === 'separator') {
        resolvedItems.push({
          ...entry,
          id: entry.id ?? `separator-${index}`,
        })
        return
      }
      if (entry.type === 'label') {
        resolvedItems.push({
          ...entry,
          id: entry.id ?? `label-${index}`,
        })
        return
      }
      if (entry.type === 'preset') {
        if (disabledSet.has(entry.preset)) return
        const presetItem = buildPresetItem(entry.preset, entry, onPresetSelect)
        if (presetItem) {
          resolvedItems.push({
            ...presetItem,
            id: entry.id ?? presetItem.id,
          })
        }
        return
      }
      if (entry.hidden) return
      resolvedItems.push({
        ...entry,
        type: 'item',
      })
    })
  }

  if (resolvedItems.length === 0) return resolvedPresets
  if (resolvedPresets.length === 0) return resolvedItems

  return itemsPosition === 'before'
    ? [...resolvedItems, ...resolvedPresets]
    : [...resolvedPresets, ...resolvedItems]
}

import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './opine-cn'
import './mono-badge.css'

export type MonoBadgeVariant = 'solid' | 'outline' | 'subtle'
export type MonoBadgeSize = 'sm' | 'md'

export interface MonoBadgeClassNames {
  root?: string
  dot?: string
  icon?: string
  label?: string
}

export interface MonoBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Visual style (`'solid'` | `'outline'` | `'subtle'`). Defaults to `'outline'`. */
  variant?: MonoBadgeVariant
  /** Density (`'sm'` | `'md'`). Defaults to `'md'`. */
  size?: MonoBadgeSize
  /** Render a leading status dot (or custom dot element). */
  dot?: boolean | ReactNode
  /** Optional leading icon. */
  icon?: ReactNode
  /** Slot-level class overrides. */
  classNames?: MonoBadgeClassNames
}

export function MonoBadge({
  variant = 'outline',
  size = 'md',
  dot = false,
  icon,
  children,
  className,
  classNames,
  ...rest
}: MonoBadgeProps) {
  return (
    <span
      data-variant={variant}
      data-size={size}
      className={cn(
        'opine-mono-badge',
        `opine-mono-badge--${variant}`,
        `opine-mono-badge--${size}`,
        classNames?.root,
        className,
      )}
      {...rest}
    >
      {dot && (
        <span
          className={cn('opine-mono-badge-dot', classNames?.dot)}
          aria-hidden="true"
        >
          {typeof dot === 'boolean' ? null : dot}
        </span>
      )}
      {icon && (
        <span
          className={cn('opine-mono-badge-icon', classNames?.icon)}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <span className={cn('opine-mono-badge-label', classNames?.label)}>
        {children}
      </span>
    </span>
  )
}

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { cn } from './opine-cn'
import './pixel-button.css'

export type PixelButtonVariant = 'solid' | 'outline'
export type PixelButtonSize = 'sm' | 'md' | 'lg'

export interface PixelButtonClassNames {
  root?: string
  label?: string
  notch?: string
}

export interface PixelButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode
  /** Visual variant (`'solid'` | `'outline'`). Defaults to `'solid'`. */
  variant?: PixelButtonVariant
  /** Size (`'sm'` | `'md'` | `'lg'`). Defaults to `'md'`. */
  size?: PixelButtonSize
  /** Toggle the signature two-stepped top-right pixel cutout. Defaults to `true`. */
  notch?: boolean
  /** Optional leading icon or badge. */
  iconLeft?: ReactNode
  /** Optional trailing icon or element. */
  iconRight?: ReactNode
  /** Append an architectural `>` chevron on the trailing edge. */
  chevron?: boolean
  /** Disable interactions and expose loading state. */
  loading?: boolean
  /** Slot-level class overrides. */
  classNames?: PixelButtonClassNames
}

export const PixelButton = forwardRef<HTMLButtonElement, PixelButtonProps>(
  function PixelButton(
    {
      children,
      variant = 'solid',
      size = 'md',
      notch = true,
      iconLeft,
      iconRight,
      chevron = false,
      loading = false,
      disabled,
      type = 'button',
      className,
      classNames,
      ...buttonProps
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        data-variant={variant}
        data-size={size}
        className={cn(
          'opine-pixel-btn',
          `opine-pixel-btn--${size}`,
          variant === 'outline' && 'opine-pixel-btn--outline',
          classNames?.root,
          className,
        )}
        {...buttonProps}
      >
        <span className={cn('opine-pixel-btn-label', classNames?.label)}>
          {iconLeft && (
            <span className="opine-pixel-btn-icon" aria-hidden="true">
              {iconLeft}
            </span>
          )}
          <span>{children}</span>
          {iconRight && (
            <span className="opine-pixel-btn-icon" aria-hidden="true">
              {iconRight}
            </span>
          )}
          {chevron && (
            <span className="opine-pixel-btn-chevron" aria-hidden="true">
              &gt;
            </span>
          )}
        </span>
        {notch && (
          <span
            className={cn('opine-pixel-notch', classNames?.notch)}
            aria-hidden="true"
          />
        )}
      </button>
    )
  },
)

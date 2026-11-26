import {
  forwardRef,
  useId,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { CloseIcon } from './opine-icons'
import { cn } from './opine-cn'
import './command-input.css'

export type CommandInputSize = 'sm' | 'md' | 'lg'

export interface CommandInputClassNames {
  root?: string
  label?: string
  box?: string
  prefix?: string
  input?: string
  clearButton?: string
  shortcut?: string
  hint?: string
}

export interface CommandInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
  /** Optional uppercase label above the input box. */
  label?: ReactNode
  /** Leading prefix glyph or icon. Defaults to `'/'`. Pass `null` to omit. */
  prefix?: ReactNode
  /** Optional keyboard shortcut badge (e.g. `'⌘K'`). */
  shortcut?: ReactNode
  /** Optional trailing custom content rendered before the shortcut. */
  iconRight?: ReactNode
  /** Show a clear button when a value is present. Defaults to `false`. */
  clearable?: boolean
  /** Callback invoked when the clear button is clicked. */
  onClear?: () => void
  /** Convenience string change callback in addition to standard `onChange`. */
  onValueChange?: (value: string) => void
  /** Left-aligned footer hint text. */
  hintLeft?: ReactNode
  /** Right-aligned footer status text. */
  hintRight?: ReactNode
  /** Size density (`'sm'` | `'md'` | `'lg'`). Defaults to `'md'`. */
  size?: CommandInputSize
  /** Slot-level class overrides. */
  classNames?: CommandInputClassNames
}

export const CommandInput = forwardRef<HTMLInputElement, CommandInputProps>(
  function CommandInput(
    {
      label,
      prefix = '/',
      shortcut,
      iconRight,
      clearable = false,
      onClear,
      onValueChange,
      onChange,
      value: controlledValue,
      defaultValue = '',
      hintLeft,
      hintRight,
      size = 'md',
      id,
      className,
      classNames,
      ...inputProps
    },
    ref,
  ) {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const isControlled = controlledValue !== undefined
    const [uncontrolledValue, setUncontrolledValue] = useState(
      String(defaultValue ?? ''),
    )

    const currentValue = isControlled ? String(controlledValue) : uncontrolledValue

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value
      if (!isControlled) {
        setUncontrolledValue(nextValue)
      }
      onChange?.(event)
      onValueChange?.(nextValue)
    }

    const handleClear = () => {
      if (!isControlled) {
        setUncontrolledValue('')
      }
      onValueChange?.('')
      onClear?.()
    }

    const showClear = clearable && currentValue.length > 0 && !inputProps.disabled

    return (
      <div
        data-size={size}
        className={cn('opine-cmd-wrapper', classNames?.root, className)}
      >
        {label && (
          <label
            htmlFor={inputId}
            className={cn('opine-cmd-label', classNames?.label)}
          >
            {label}
          </label>
        )}

        <div className={cn('opine-cmd-box', classNames?.box)}>
          {prefix !== null && prefix !== undefined && (
            <span
              className={cn('opine-cmd-prefix', classNames?.prefix)}
              aria-hidden="true"
            >
              {prefix}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            value={currentValue}
            onChange={handleChange}
            className={cn('opine-cmd-input', classNames?.input)}
            {...inputProps}
          />

          {showClear && (
            <button
              type="button"
              aria-label="Clear input"
              onClick={handleClear}
              className={cn('opine-cmd-clear', classNames?.clearButton)}
            >
              <CloseIcon size={13} />
            </button>
          )}

          {iconRight && (
            <span className="opine-cmd-icon-right" aria-hidden="true">
              {iconRight}
            </span>
          )}

          {shortcut && (
            <kbd className={cn('opine-cmd-kbd', classNames?.shortcut)}>
              {shortcut}
            </kbd>
          )}
        </div>

        {(hintLeft || hintRight) && (
          <div className={cn('opine-cmd-hint', classNames?.hint)}>
            <span>{hintLeft}</span>
            <span>{hintRight}</span>
          </div>
        )}
      </div>
    )
  },
)

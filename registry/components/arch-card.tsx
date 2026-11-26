import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './opine-cn'
import './arch-card.css'

export type ArchCardVariant = 'bordered' | 'subtle' | 'elevated'

export interface ArchCardClassNames {
  root?: string
  header?: string
  body?: string
  title?: string
  description?: string
  footer?: string
}

export interface ArchCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Monospace spec label (e.g. `'SPEC // 01'`). Rendered when `header` / `<ArchCard.Header>` is not custom. */
  spec?: ReactNode
  /** Monospace right-aligned header tag (e.g. `'MONOCHROME UI'`). */
  tag?: ReactNode
  /** Card title rendered in editorial serif typography. */
  title?: ReactNode
  /** Card body copy. */
  description?: ReactNode
  /** Optional footer metadata label. */
  status?: ReactNode
  /** Optional right-aligned footer action element (e.g. `<PixelButton />` or `<PopupMenu />`). */
  action?: ReactNode
  /** Surface variant (`'bordered'` | `'subtle'` | `'elevated'`). Defaults to `'bordered'`. */
  variant?: ArchCardVariant
  /** Apply hover hairline border lift. Defaults to `false`. */
  interactive?: boolean
  /** Slot-level class overrides. */
  classNames?: ArchCardClassNames
}

export interface ArchCardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  spec?: ReactNode
  tag?: ReactNode
}

function ArchCardHeader({
  spec,
  tag,
  children,
  className,
  ...rest
}: ArchCardHeaderProps) {
  return (
    <div className={cn('opine-arch-card-header', className)} {...rest}>
      {children ?? (
        <>
          <span>{spec}</span>
          <span>{tag}</span>
        </>
      )}
    </div>
  )
}

export type ArchCardBodyProps = HTMLAttributes<HTMLDivElement>

function ArchCardBody({ className, children, ...rest }: ArchCardBodyProps) {
  return (
    <div className={cn('opine-arch-card-body-slot', className)} {...rest}>
      {children}
    </div>
  )
}

export interface ArchCardFooterProps extends HTMLAttributes<HTMLDivElement> {
  status?: ReactNode
  action?: ReactNode
}

function ArchCardFooter({
  status,
  action,
  children,
  className,
  ...rest
}: ArchCardFooterProps) {
  return (
    <div className={cn('opine-arch-card-footer', className)} {...rest}>
      {children ?? (
        <>
          <span className="opine-arch-card-tag">{status}</span>
          {action}
        </>
      )}
    </div>
  )
}

function ArchCardRoot({
  spec,
  tag,
  title,
  description,
  status,
  action,
  variant = 'bordered',
  interactive = false,
  className,
  classNames,
  children,
  ...rest
}: ArchCardProps) {
  const hasQuickHeader = spec !== undefined || tag !== undefined
  const hasQuickBody = title !== undefined || description !== undefined
  const hasQuickFooter = status !== undefined || action !== undefined

  return (
    <article
      data-variant={variant}
      data-interactive={interactive ? 'true' : 'false'}
      className={cn(
        'opine-arch-card',
        `opine-arch-card--${variant}`,
        interactive && 'opine-arch-card--interactive',
        classNames?.root,
        className,
      )}
      {...rest}
    >
      {hasQuickHeader && (
        <ArchCardHeader spec={spec} tag={tag} className={classNames?.header} />
      )}

      {hasQuickBody && (
        <div className={cn('opine-arch-card-body-slot', classNames?.body)}>
          {title && (
            <h3 className={cn('opine-arch-card-title', classNames?.title)}>
              {title}
            </h3>
          )}
          {description && (
            <p
              className={cn(
                'opine-arch-card-description',
                classNames?.description,
              )}
            >
              {description}
            </p>
          )}
        </div>
      )}

      {children}

      {hasQuickFooter && (
        <ArchCardFooter
          status={status}
          action={action}
          className={classNames?.footer}
        />
      )}
    </article>
  )
}

export const ArchCard = Object.assign(ArchCardRoot, {
  Header: ArchCardHeader,
  Body: ArchCardBody,
  Footer: ArchCardFooter,
})

export { ArchCardHeader, ArchCardBody, ArchCardFooter }

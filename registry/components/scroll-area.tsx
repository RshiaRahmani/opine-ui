import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from 'react'
import { cn } from './opine-cn'
import './scroll-area.css'

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both'
export type ScrollAreaScrollbar = 'thin' | 'none'

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  /** Which axis scrolls (`vertical`, `horizontal`, `both`). Defaults to `'vertical'`. */
  orientation?: ScrollAreaOrientation
  /** Custom thin token-styled scrollbar or hidden scrollbar. Defaults to `'thin'`. */
  scrollbar?: ScrollAreaScrollbar
  /** Optional convenience max-height constraint. */
  maxHeight?: number | string
  /** Optional convenience max-width constraint. */
  maxWidth?: number | string
  /** Dynamic top/bottom gradient fade overlays when scrollable content overflows. */
  edgeFade?: boolean
  /** Surface token color for `edgeFade` gradients (`'bg'` | `'elevated'` | `'subtle'`). Defaults to `'bg'`. */
  fadeSurface?: 'bg' | 'elevated' | 'subtle'
}

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(
  function ScrollArea(
    {
      orientation = 'vertical',
      scrollbar = 'thin',
      maxHeight,
      maxWidth,
      edgeFade = false,
      fadeSurface = 'bg',
      className,
      style,
      children,
      onScroll,
      ...props
    },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    useImperativeHandle(forwardedRef, () => innerRef.current!)

    const [showTopFade, setShowTopFade] = useState(false)
    const [showBottomFade, setShowBottomFade] = useState(false)

    const updateFades = useCallback(() => {
      if (!edgeFade) return
      const el = innerRef.current
      if (!el) return
      setShowTopFade(el.scrollTop > 0)
      setShowBottomFade(el.scrollHeight - el.scrollTop - el.clientHeight > 1)
    }, [edgeFade])

    useEffect(() => {
      if (!edgeFade) return
      updateFades()
      const observer =
        typeof ResizeObserver === 'undefined'
          ? null
          : new ResizeObserver(updateFades)
      if (innerRef.current) observer?.observe(innerRef.current)
      if (contentRef.current) observer?.observe(contentRef.current)
      return () => observer?.disconnect()
    }, [edgeFade, updateFades])

    const mergedStyle: CSSProperties = {
      ...(maxHeight !== undefined ? { maxHeight } : {}),
      ...(maxWidth !== undefined ? { maxWidth } : {}),
      ...style,
    }

    const scrollEl = (
      <div
        ref={innerRef}
        data-slot="scroll-area"
        data-orientation={orientation}
        data-scrollbar={scrollbar}
        data-fade={edgeFade ? 'true' : undefined}
        style={edgeFade ? { maxHeight: mergedStyle.maxHeight, maxWidth: mergedStyle.maxWidth } : mergedStyle}
        onScroll={(e) => {
          updateFades()
          onScroll?.(e)
        }}
        className={cn(
          'opine-scroll-area',
          `opine-scroll-area--${orientation}`,
          scrollbar === 'none' ? 'opine-scrollbar-none' : 'opine-scrollbar',
          !edgeFade && className,
        )}
        {...(!edgeFade ? props : {})}
      >
        {edgeFade ? <div ref={contentRef}>{children}</div> : children}
      </div>
    )

    if (!edgeFade) {
      return scrollEl
    }

    const fadeSurfaceVar =
      fadeSurface === 'elevated'
        ? 'var(--opine-bg-elevated)'
        : fadeSurface === 'subtle'
          ? 'var(--opine-bg-subtle)'
          : 'var(--opine-bg)'

    return (
      <div
        data-slot="scroll-fade-wrapper"
        className={cn('opine-scroll-fade-wrap', className)}
        style={
          {
            '--opine-fade-surface': fadeSurfaceVar,
            ...mergedStyle,
          } as CSSProperties
        }
        {...props}
      >
        {scrollEl}
        <div
          aria-hidden="true"
          className={cn(
            'opine-scroll-fade opine-scroll-fade--top',
            showTopFade && 'opine-scroll-fade--visible',
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            'opine-scroll-fade opine-scroll-fade--bottom',
            showBottomFade && 'opine-scroll-fade--visible',
          )}
        />
      </div>
    )
  },
)

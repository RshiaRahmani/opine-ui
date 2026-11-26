import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ArchCard, CommandInput, MonoBadge, PixelButton } from '../src'

describe('PixelButton', () => {
  it('renders solid and outline variants with optional notch and chevron', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    const { rerender } = render(
      <PixelButton variant="solid" size="lg" chevron onClick={onClick}>
        Launch
      </PixelButton>,
    )

    const btn = screen.getByRole('button', { name: /Launch/ })
    expect(btn).toHaveAttribute('data-variant', 'solid')
    expect(btn).toHaveAttribute('data-size', 'lg')
    expect(btn.querySelector('.opine-pixel-notch')).toBeInTheDocument()

    await user.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(
      <PixelButton variant="outline" notch={false} loading>
        Loading
      </PixelButton>,
    )
    const outlineBtn = screen.getByRole('button', { name: 'Loading' })
    expect(outlineBtn).toHaveClass('opine-pixel-btn--outline')
    expect(outlineBtn).toBeDisabled()
    expect(outlineBtn.querySelector('.opine-pixel-notch')).not.toBeInTheDocument()
  })
})

describe('CommandInput', () => {
  it('handles uncontrolled typing, clear button, shortcut, and hints', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const onClear = vi.fn()

    render(
      <CommandInput
        label="Command Primitive"
        placeholder="Search..."
        shortcut="⌘K"
        clearable
        hintLeft="1PX HAIRLINE"
        hintRight="READY"
        onValueChange={onValueChange}
        onClear={onClear}
      />,
    )

    const input = screen.getByLabelText('Command Primitive')
    await user.type(input, 'popup')
    expect(input).toHaveValue('popup')
    expect(onValueChange).toHaveBeenLastCalledWith('popup')
    expect(screen.getByText('⌘K')).toBeInTheDocument()
    expect(screen.getByText('1PX HAIRLINE')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear input' }))
    expect(input).toHaveValue('')
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})

describe('ArchCard', () => {
  it('supports both structured props and compound composition', () => {
    render(
      <ArchCard
        spec="SPEC // 01"
        tag="MONOCHROME"
        title="Composable Surface"
        description="Zero-radius container with 1px hairlines."
        status="READY"
        action={<PixelButton size="sm">Inspect</PixelButton>}
      />,
    )

    expect(screen.getByText('SPEC // 01')).toBeInTheDocument()
    expect(screen.getByText('MONOCHROME')).toBeInTheDocument()
    expect(screen.getByText('Composable Surface')).toBeInTheDocument()
    expect(screen.getByText('READY')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Inspect' })).toBeInTheDocument()
  })
})

describe('MonoBadge', () => {
  it('renders variants and status dot', () => {
    render(
      <MonoBadge variant="solid" dot>
        System Ready
      </MonoBadge>,
    )
    const badge = screen.getByText('System Ready').closest('.opine-mono-badge')
    expect(badge).toHaveAttribute('data-variant', 'solid')
    expect(badge?.querySelector('.opine-mono-badge-dot')).toBeInTheDocument()
  })
})

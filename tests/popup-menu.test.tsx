import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PopupMenu } from '../src'

describe('PopupMenu', () => {
  it('renders default basic options when opened without custom configuration', async () => {
    const user = userEvent.setup()
    render(<PopupMenu />)

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Copy link' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Share' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument()
  })

  it('enables only selected presets and allows customizing labels and icons', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onShare = vi.fn()

    render(
      <PopupMenu
        presets={{
          edit: {
            label: 'Rename item',
            icon: <span data-testid="custom-edit-icon">*</span>,
            onSelect: onEdit,
          },
          share: { onSelect: onShare },
          delete: false,
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('menuitem', { name: 'Rename item' })).toBeInTheDocument()
    expect(screen.getByTestId('custom-edit-icon')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Share' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Copy link' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Rename item' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('supports two-step inline delete confirmation', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()

    render(
      <PopupMenu
        presets={{
          edit: false,
          delete: {
            onSelect: onDelete,
            confirm: 'Confirm delete?',
          },
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const deleteBtn = screen.getByRole('menuitem', { name: 'Delete' })
    await user.click(deleteBtn)

    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByRole('menu')).toBeInTheDocument()
    const confirmBtn = screen.getByRole('menuitem', { name: 'Confirm delete?' })
    expect(confirmBtn).toHaveAttribute('data-confirming', 'true')

    await user.click(confirmBtn)
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('supports adding custom buttons via items prop and compound JSX children', async () => {
    const user = userEvent.setup()
    const onPin = vi.fn()
    const onFeature = vi.fn()
    const onCustomButton = vi.fn()

    render(
      <PopupMenu
        presets={['edit']}
        items={[
          {
            id: 'pin',
            label: 'Pin to top',
            shortcut: 'P',
            onSelect: onPin,
          },
        ]}
      >
        <PopupMenu.Separator />
        <PopupMenu.Label>Custom</PopupMenu.Label>
        <PopupMenu.Item onSelect={onFeature}>Feature post</PopupMenu.Item>
        <button type="button" onClick={onCustomButton}>
          Raw Custom Button
        </button>
      </PopupMenu>,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Pin to top/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Feature post' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Raw Custom Button' })).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Feature post' }))
    expect(onFeature).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(screen.getByRole('button', { name: 'Raw Custom Button' }))
    expect(onCustomButton).toHaveBeenCalledTimes(1)
  })

  it('supports report submenu drill-down and back navigation', async () => {
    const user = userEvent.setup()
    const onSelectReason = vi.fn()

    render(
      <PopupMenu
        presets={{
          report: {
            reasons: ['Spam', 'Harassment'],
            onSelectReason,
          },
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Report' }))

    expect(screen.getByRole('menuitem', { name: 'Spam' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Harassment' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('menuitem', { name: 'Report' })).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: 'Report' }))
    await user.click(screen.getByRole('menuitem', { name: 'Spam' }))
    expect(onSelectReason).toHaveBeenCalledWith('Spam')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes on Escape and outside clicks and supports arrow navigation', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <button type="button">Outside</button>
        <PopupMenu presets={['edit', 'share', 'delete']} />
      </div>,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const editItem = screen.getByRole('menuitem', { name: 'Edit' })
    const shareItem = screen.getByRole('menuitem', { name: 'Share' })

    await waitFor(() => expect(editItem).toHaveFocus())
    await user.keyboard('{ArrowDown}')
    expect(shareItem).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Outside' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('supports glass and unstyled variants with slot classNames', async () => {
    const user = userEvent.setup()
    render(
      <PopupMenu
        variant="glass"
        classNames={{ content: 'my-custom-panel', item: 'my-custom-item' }}
        presets={['edit']}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const panel = screen.getByRole('menu')
    expect(panel).toHaveAttribute('data-variant', 'glass')
    expect(panel).toHaveClass('my-custom-panel')
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveClass('my-custom-item')
  })
})

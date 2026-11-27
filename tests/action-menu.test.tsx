import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ActionMenu } from '../src'

describe('ActionMenu', () => {
  it('renders opinion owner actions within the edit window and supports two-step delete', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onDelete = vi.fn()

    render(
      <ActionMenu
        targetType="opinion"
        isOwner
        createdAt={new Date().toISOString()}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Report opinion' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Edit opinion' })).toBeInTheDocument()

    const deleteBtn = screen.getByRole('menuitem', { name: 'Delete opinion' })
    await user.click(deleteBtn)
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByRole('menuitem', { name: 'Are you sure?' })).toHaveAttribute(
      'data-confirming',
      'true',
    )

    await user.click(screen.getByRole('menuitem', { name: 'Are you sure?' }))
    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Edit opinion' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('hides Edit opinion when outside the edit window', async () => {
    const user = userEvent.setup()
    const expired = new Date(Date.now() - 20 * 60 * 1000).toISOString()

    render(
      <ActionMenu
        targetType="opinion"
        isOwner
        createdAt={expired}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    expect(screen.queryByRole('menuitem', { name: 'Edit opinion' })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete opinion' })).toBeInTheDocument()
  })

  it('navigates report submenu -> submitting -> success state', async () => {
    const user = userEvent.setup()
    let resolveReport!: () => void
    const onReport = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveReport = resolve
        }),
    )

    render(
      <ActionMenu
        targetType="opinion"
        successDurationMs={0}
        onReport={onReport}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Report opinion' }))

    expect(screen.getByText('Reason')).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: 'Spam' }))

    expect(onReport).toHaveBeenCalledWith('Spam')
    expect(screen.getByText('Sending...')).toBeInTheDocument()

    resolveReport()
    await waitFor(() => expect(screen.getByText('Reported')).toBeInTheDocument())
  })

  it('supports profile Share and two-step Block / Unblock', async () => {
    const user = userEvent.setup()
    const onShare = vi.fn()
    const onToggleBlock = vi.fn()

    const { rerender } = render(
      <ActionMenu
        targetType="profile"
        isOwner={false}
        isBlocked={false}
        onShare={onShare}
        onToggleBlock={onToggleBlock}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    expect(screen.getByRole('menuitem', { name: 'Share Profile' })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: 'Block User' }))
    expect(onToggleBlock).not.toHaveBeenCalled()
    await user.click(screen.getByRole('menuitem', { name: 'Are you sure?' }))
    await waitFor(() => expect(onToggleBlock).toHaveBeenCalledWith(true))

    rerender(
      <ActionMenu
        targetType="profile"
        isOwner={false}
        isBlocked
        onShare={onShare}
        onToggleBlock={onToggleBlock}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Unblock User' }))
    await waitFor(() => expect(onToggleBlock).toHaveBeenCalledWith(false))
  })

  it('supports extraItems, custom labels, and Escape key close', async () => {
    const user = userEvent.setup()
    const onPin = vi.fn()

    render(
      <ActionMenu
        targetType="opinion"
        variant="monochrome"
        extraItems={[
          {
            id: 'pin',
            label: 'Pin opinion',
            onSelect: onPin,
          },
        ]}
        labels={{ report: 'Flag post' }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    expect(screen.getByRole('menuitem', { name: 'Pin opinion' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Flag post' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open action menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Pin opinion' }))
    expect(onPin).toHaveBeenCalledTimes(1)
  })
})

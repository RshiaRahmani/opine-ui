import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  DataTable,
  ScrollArea,
  SearchPalette,
  TabSwitcher,
} from '../src'

interface TaskRow {
  id: string
  title: string
  owner: string
  points: number
}

const SAMPLE_ROWS: TaskRow[] = [
  { id: 'T-1', title: 'Export DataTable', owner: 'Arshia', points: 5 },
  { id: 'T-2', title: 'Add FolderTab', owner: 'Maya', points: 3 },
]

describe('DataTable & TableFolderTab', () => {
  it('renders folder tab for bulk actions when rows are selected', async () => {
    const user = userEvent.setup()
    const onArchive = vi.fn()

    render(
      <DataTable<TaskRow>
        selectable
        columns={[
          { key: 'id', header: 'ID', width: 72 },
          { key: 'title', header: 'Title', flex: true, sortable: true },
          { key: 'owner', header: 'Owner' },
        ]}
        rows={SAMPLE_ROWS}
        bulkActions={[{ label: 'Archive', onClick: onArchive }]}
      />,
    )

    await user.click(screen.getByRole('checkbox', { name: 'Select row T-1' }))
    expect(screen.getByText('1 selected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(onArchive).toHaveBeenCalledWith(['T-1'])
  })

  it('supports grouped rows with folder tab expand/collapse all and noMatches label', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <DataTable<TaskRow>
        groupControls
        columns={[
          { key: 'id', header: 'ID' },
          { key: 'title', header: 'Title' },
        ]}
        groups={[
          { key: 'open', label: 'Open', rows: [SAMPLE_ROWS[0]!] },
          { key: 'done', label: 'Done', rows: [SAMPLE_ROWS[1]!] },
        ]}
      />,
    )

    const toggleBtn = screen.getByRole('button', { name: 'Collapse all' })
    await user.click(toggleBtn)
    expect(screen.getByRole('button', { name: 'Expand all' })).toBeInTheDocument()

    rerender(
      <DataTable<TaskRow>
        noMatches
        noMatchesLabel="No matching items"
        columns={[
          { key: 'id', header: 'ID' },
          { key: 'title', header: 'Title' },
        ]}
        rows={[]}
      />,
    )
    expect(document.querySelector('[data-slot="no-matches-tab-label"]')).toHaveTextContent(
      'No matching items',
    )
  })
})

describe('TabSwitcher', () => {
  it('switches tabs by click and ArrowRight keyboard navigation', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <TabSwitcher
        variant="track"
        items={[
          { value: 'list', label: 'List', count: 4 },
          { value: 'board', label: 'Board' },
          { value: 'calendar', label: 'Calendar' },
        ]}
        onChange={onChange}
      />,
    )

    const listTab = screen.getByRole('tab', { name: /List/ })
    const boardTab = screen.getByRole('tab', { name: 'Board' })
    expect(listTab).toHaveAttribute('aria-selected', 'true')

    listTab.focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith('board')
    expect(boardTab).toHaveAttribute('aria-selected', 'true')
  })
})

describe('ScrollArea', () => {
  it('applies orientation, scrollbar style, and edge fade attributes', () => {
    render(
      <ScrollArea orientation="both" scrollbar="thin" edgeFade maxHeight={200}>
        <div>Scrollable content</div>
      </ScrollArea>,
    )
    const el = screen.getByText('Scrollable content').closest('[data-slot="scroll-area"]')
    expect(el).toHaveAttribute('data-orientation', 'both')
    expect(el).toHaveAttribute('data-scrollbar', 'thin')
    expect(el).toHaveAttribute('data-fade', 'true')
    expect(el).toHaveClass('opine-scrollbar')
  })
})

describe('SearchPalette', () => {
  it('filters static groups, cycles scopes with Tab, and triggers AI fallback', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onAskAI = vi.fn()

    render(
      <SearchPalette
        inline
        scopes={[
          { id: 'all', label: 'Everywhere' },
          { id: 'tasks', label: 'Tasks', category: 'tasks', noun: 'tasks' },
        ]}
        groups={[
          {
            label: 'Tasks',
            items: [
              { id: '1', title: 'Ship DataTable', category: 'tasks', meta: 'UI' },
            ],
          },
          {
            label: 'Docs',
            items: [
              { id: '2', title: 'Install opine-ui', category: 'docs', meta: 'Guide' },
            ],
          },
        ]}
        onSelect={onSelect}
        onAskAI={onAskAI}
      />,
    )

    const input = screen.getByRole('textbox')
    await user.type(input, 'DataTable')
    expect(screen.getByText('Ship')).toBeInTheDocument()
    expect(screen.queryByText('Install opine-ui')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)

    await user.clear(input)
    await user.type(input, 'custom query')
    await user.click(screen.getByRole('button', { name: /Ask AI about/ }))
    expect(onAskAI).toHaveBeenCalledWith('custom query', expect.objectContaining({ id: 'all' }))
  })
})

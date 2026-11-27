import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const registryDir = path.join(rootDir, 'registry')
const registryComponentsDir = path.join(registryDir, 'components')

fs.rmSync(registryDir, { recursive: true, force: true })
fs.mkdirSync(registryComponentsDir, { recursive: true })

function readSrc(relPath) {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8')
}

function writeReg(relPath, content) {
  const target = path.join(registryDir, relPath)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content)
}

function rewriteRegistrySource(source, { cssImport, isPopupPresets = false } = {}) {
  let out = source
    .replaceAll("from '../../icons'", "from './opine-icons'")
    .replaceAll("from '../../utils/cn'", "from './opine-cn'")
    .replaceAll("from '../popup-menu'", "from './popup-menu'")
    .replaceAll("from './TableFolderTab'", "from './table-folder-tab'")

  if (isPopupPresets) {
    return out
  }

  out = out.replaceAll("from './presets'", "from './popup-menu-presets'")

  if (cssImport) {
    const lines = out.split('\n')
    let lastImportIdx = -1
    let inImportBlock = false
    for (let i = 0; i < lines.length; i += 1) {
      const trimmed = lines[i].trim()
      if (trimmed.startsWith('import ')) {
        inImportBlock = !trimmed.includes(' from ') && !trimmed.endsWith("'") && !trimmed.endsWith('"')
        lastImportIdx = i
      } else if (inImportBlock) {
        lastImportIdx = i
        if (trimmed.includes(' from ') || trimmed.endsWith("'") || trimmed.endsWith('"')) {
          inImportBlock = false
        }
      } else if (lastImportIdx !== -1 && trimmed !== '' && !trimmed.startsWith('//')) {
        break
      }
    }
    const importLine = `import './${cssImport}'`
    if (lastImportIdx >= 0) {
      lines.splice(lastImportIdx + 1, 0, importLine)
    } else {
      lines.unshift(importLine)
    }
    out = lines.join('\n')
  }

  return out
}

// Shared helpers & tokens
writeReg('opine-tokens.css', readSrc('src/styles/tokens.css'))
writeReg('opine-cn.ts', readSrc('src/utils/cn.ts'))

const iconTypes = readSrc('src/icons/types.ts')
const iconImpl = readSrc('src/icons/index.tsx')
  .replace("import type { OpineIconProps } from './types'\n", '')
  .replace("export type { OpineIconProps } from './types'\n", '')

writeReg(
  'opine-icons.tsx',
  `${iconTypes.trim()}\n\n${iconImpl.trim()}\n`,
)

// Component definitions
const componentSpecs = [
  {
    name: 'action-menu',
    title: 'Action Menu',
    description:
      'Opinion Card contextual action popup with Report reason submenu, async submitting/success states, ownership-aware Edit/Delete confirmation, and Profile Share/Block actions.',
    shared: ['opine-cn.ts', 'opine-icons.tsx', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/action-menu/ActionMenu.tsx',
        dest: 'components/action-menu.tsx',
        targetName: 'action-menu.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'action-menu.css' }),
      },
      {
        src: 'src/components/action-menu/action-menu.css',
        dest: 'components/action-menu.css',
        targetName: 'action-menu.css',
      },
    ],
  },
  {
    name: 'popup-menu',
    title: 'Popup Menu',
    description:
      'Customizable contextual popup menu with toggleable built-in presets (Edit, Share, Copy, Report, Delete with inline confirm), monochrome icons, submenus, and custom buttons.',
    shared: ['opine-cn.ts', 'opine-icons.tsx', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/popup-menu/presets.tsx',
        dest: 'components/popup-menu-presets.tsx',
        targetName: 'popup-menu-presets.tsx',
        transform: (s) => rewriteRegistrySource(s, { isPopupPresets: true }),
      },
      {
        src: 'src/components/popup-menu/PopupMenu.tsx',
        dest: 'components/popup-menu.tsx',
        targetName: 'popup-menu.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'popup-menu.css' }),
      },
      {
        src: 'src/components/popup-menu/popup-menu.css',
        dest: 'components/popup-menu.css',
        targetName: 'popup-menu.css',
      },
    ],
  },
  {
    name: 'pixel-button',
    title: 'Pixel Button',
    description:
      'High-contrast monochrome button with a two-stepped pixel corner notch and stepped hover fill.',
    shared: ['opine-cn.ts', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/pixel-button/PixelButton.tsx',
        dest: 'components/pixel-button.tsx',
        targetName: 'pixel-button.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'pixel-button.css' }),
      },
      {
        src: 'src/components/pixel-button/pixel-button.css',
        dest: 'components/pixel-button.css',
        targetName: 'pixel-button.css',
      },
    ],
  },
  {
    name: 'command-input',
    title: 'Command Input',
    description:
      '1px structural search/command input with prefix glyph, clear button, shortcut badge, and status bar.',
    shared: ['opine-cn.ts', 'opine-icons.tsx', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/command-input/CommandInput.tsx',
        dest: 'components/command-input.tsx',
        targetName: 'command-input.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'command-input.css' }),
      },
      {
        src: 'src/components/command-input/command-input.css',
        dest: 'components/command-input.css',
        targetName: 'command-input.css',
      },
    ],
  },
  {
    name: 'arch-card',
    title: 'Architectural Card',
    description:
      'Zero-radius structural card container with 1px hairline seams, editorial title, and composable slots.',
    shared: ['opine-cn.ts', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/arch-card/ArchCard.tsx',
        dest: 'components/arch-card.tsx',
        targetName: 'arch-card.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'arch-card.css' }),
      },
      {
        src: 'src/components/arch-card/arch-card.css',
        dest: 'components/arch-card.css',
        targetName: 'arch-card.css',
      },
    ],
  },
  {
    name: 'mono-badge',
    title: 'Monochrome Badge',
    description:
      'Crisp monospace status pills, version badges, and live indicator tags.',
    shared: ['opine-cn.ts', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/mono-badge/MonoBadge.tsx',
        dest: 'components/mono-badge.tsx',
        targetName: 'mono-badge.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'mono-badge.css' }),
      },
      {
        src: 'src/components/mono-badge/mono-badge.css',
        dest: 'components/mono-badge.css',
        targetName: 'mono-badge.css',
      },
    ],
  },
  {
    name: 'data-table',
    title: 'Data Table',
    description:
      'Grouped/flat data table with animated folder tab (expand/collapse all, bulk actions, no-matches), sorting, column resize/reorder, selection, and card view.',
    shared: ['opine-cn.ts', 'opine-icons.tsx', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/data-table/TableFolderTab.tsx',
        dest: 'components/table-folder-tab.tsx',
        targetName: 'table-folder-tab.tsx',
        transform: (s) => rewriteRegistrySource(s),
      },
      {
        src: 'src/components/data-table/DataTable.tsx',
        dest: 'components/data-table.tsx',
        targetName: 'data-table.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'data-table.css' }),
      },
      {
        src: 'src/components/data-table/data-table.css',
        dest: 'components/data-table.css',
        targetName: 'data-table.css',
      },
      {
        src: 'src/components/popup-menu/presets.tsx',
        dest: 'components/popup-menu-presets.tsx',
        targetName: 'popup-menu-presets.tsx',
        transform: (s) => rewriteRegistrySource(s, { isPopupPresets: true }),
      },
      {
        src: 'src/components/popup-menu/PopupMenu.tsx',
        dest: 'components/popup-menu.tsx',
        targetName: 'popup-menu.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'popup-menu.css' }),
      },
      {
        src: 'src/components/popup-menu/popup-menu.css',
        dest: 'components/popup-menu.css',
        targetName: 'popup-menu.css',
      },
    ],
  },
  {
    name: 'tab-switcher',
    title: 'Tab Switcher',
    description:
      'Accessible tab & segmented switcher with underline, pill, segmented, and track variants, counts, jelly spring feedback, and scrollable drag/wheel support.',
    shared: ['opine-cn.ts', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/tab-switcher/TabSwitcher.tsx',
        dest: 'components/tab-switcher.tsx',
        targetName: 'tab-switcher.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'tab-switcher.css' }),
      },
      {
        src: 'src/components/tab-switcher/tab-switcher.css',
        dest: 'components/tab-switcher.css',
        targetName: 'tab-switcher.css',
      },
    ],
  },
  {
    name: 'scroll-area',
    title: 'Scroll Area',
    description:
      'Thin, token-styled cross-browser scrollbar container with vertical/horizontal/both orientations, hidden scrollbar mode, and optional edge fades.',
    shared: ['opine-cn.ts', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/scroll-area/ScrollArea.tsx',
        dest: 'components/scroll-area.tsx',
        targetName: 'scroll-area.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'scroll-area.css' }),
      },
      {
        src: 'src/components/scroll-area/scroll-area.css',
        dest: 'components/scroll-area.css',
        targetName: 'scroll-area.css',
      },
    ],
  },
  {
    name: 'search-palette',
    title: 'Search Palette',
    description:
      'Global command & search palette (⌘K) with scoped filtering, Tab scope cycling, query highlighting, recent searches, async search, and AI fallback row.',
    shared: ['opine-cn.ts', 'opine-icons.tsx', 'opine-tokens.css'],
    files: [
      {
        src: 'src/components/search-palette/SearchPalette.tsx',
        dest: 'components/search-palette.tsx',
        targetName: 'search-palette.tsx',
        transform: (s) => rewriteRegistrySource(s, { cssImport: 'search-palette.css' }),
      },
      {
        src: 'src/components/search-palette/search-palette.css',
        dest: 'components/search-palette.css',
        targetName: 'search-palette.css',
      },
    ],
  },
]

const manifest = {
  name: 'opine-ui',
  components: [],
}

for (const spec of componentSpecs) {
  const fileRefs = []
  for (const file of spec.files) {
    const raw = readSrc(file.src)
    const content = file.transform ? file.transform(raw) : raw
    writeReg(file.dest, content)
    fileRefs.push({
      registryPath: file.dest,
      targetName: file.targetName,
    })
  }
  manifest.components.push({
    name: spec.name,
    title: spec.title,
    description: spec.description,
    shared: spec.shared,
    files: fileRefs,
  })
}

writeReg('index.json', `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Built registry/ with ${manifest.components.length} components`)

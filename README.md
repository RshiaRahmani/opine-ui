# opine-ui

Reusable, customizable React UI components with monochrome architectural tokens, built-in SVG icons, zero runtime dependencies, and both **npm package** and **copy-paste CLI** workflows.

## Installation

### Option 1 — Install as an npm package

```bash
npm install opine-ui
```

Import the stylesheet once in your app entry (`main.tsx`, `App.tsx`, or `layout.tsx`), then import components from `opine-ui` (or subpath exports like `opine-ui/popup-menu`):

```tsx
import 'opine-ui/styles.css'
import { PopupMenu, PixelButton, CommandInput, ArchCard, MonoBadge } from 'opine-ui'
```

### Option 2 — Copy component source files via CLI

Prefer owning the source files inside your own repository? Use the built-in CLI:

```bash
npx opine-ui@latest init
npx opine-ui@latest add popup-menu pixel-button command-input arch-card mono-badge
```

Check available components or inspect local changes:

```bash
npx opine-ui@latest list
npx opine-ui@latest diff popup-menu
```

---

## Components

### `PopupMenu`

A reusable, accessible contextual menu with built-in common actions & monochrome icons (`edit`, `duplicate`, `copy`, `share`, `report`, `block`, `delete`), inline two-step confirmation, submenu drill-down, and custom buttons/items.

#### 1. Enable only specific built-in options + built-in icons

```tsx
import { PopupMenu } from 'opine-ui'

export function PostActions() {
  return (
    <PopupMenu
      presets={{
        edit: { onSelect: () => console.log('edit') },
        share: { onSelect: () => console.log('share') },
        delete: { onSelect: () => console.log('deleted'), confirm: true },
      }}
    />
  )
}
```

#### 2. Customize icons, labels, add custom buttons, or use Report submenus

```tsx
import { PopupMenu, PinIcon } from 'opine-ui'

export function CustomActionsMenu() {
  return (
    <PopupMenu
      variant="glass"
      presets={{
        edit: { label: 'Rename post', onSelect: () => {} },
        report: {
          reasons: ['Spam', 'Harassment', 'Misinformation'],
          onSelectReason: (reason) => console.log('Reported:', reason),
        },
        delete: { onSelect: () => {}, confirm: 'Confirm delete?' },
      }}
      items={[
        { type: 'separator' },
        {
          id: 'pin',
          label: 'Pin to profile',
          icon: <PinIcon size={16} />,
          shortcut: 'P',
          onSelect: () => console.log('pinned'),
        },
      ]}
    >
      <PopupMenu.Item onSelect={() => console.log('custom JSX item')}>
        Open details
      </PopupMenu.Item>
    </PopupMenu>
  )
}
```

### `PixelButton`

```tsx
<PixelButton variant="solid" size="lg" chevron>
  VIEW COMPONENTS
</PixelButton>
<PixelButton variant="outline" notch={false}>
  DOCUMENTATION
</PixelButton>
```

### `CommandInput`

```tsx
<CommandInput
  label="COMMAND PRIMITIVE"
  prefix="/"
  placeholder="Filter components..."
  shortcut="⌘K"
  clearable
  hintLeft="1PX HAIRLINE FOCUS"
  hintRight="READY"
/>
```

### `ArchCard`

```tsx
<ArchCard
  spec="SPEC // 01"
  tag="MONOCHROME UI"
  title="Composable Surface"
  description="Zero-radius structural card with exposed 1px hairline seams."
  status="ZERO RUNTIME DEPS"
  action={<PixelButton size="sm" chevron>INSPECT</PixelButton>}
/>
```

### `MonoBadge`

```tsx
<MonoBadge variant="solid">STABLE v0.1</MonoBadge>
<MonoBadge variant="outline" dot>SYSTEM READY</MonoBadge>
```

---

## Theming & Style Customization

All styles read from CSS custom properties in `opine-ui/tokens.css` (`--opine-bg`, `--opine-fg`, `--opine-border`, `--opine-border-strong`, `--opine-mono-font`, `--opine-serif-font`, etc.) and automatically follow `[data-theme="dark"]`, `.dark`, and `@media (prefers-color-scheme: dark)`.

Every component also exposes a `classNames` prop for slot-level overrides (or `variant="unstyled"` on `PopupMenu`).

---

## Publishing to npm

1. Verify everything builds, lints, typechecks, and passes tests:
   ```bash
   npm run verify
   npm pack --dry-run
   ```
2. Log in to npm once on your machine (or set `NPM_TOKEN` in GitHub Secrets for `.github/workflows/publish.yml`):
   ```bash
   npm login
   ```
3. Publish manually or push a version tag (`v0.1.0`):
   ```bash
   npm publish --access public
   ```

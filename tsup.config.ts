import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      'action-menu': 'src/components/action-menu/index.ts',
      'popup-menu': 'src/components/popup-menu/index.ts',
      'pixel-button': 'src/components/pixel-button/index.ts',
      'command-input': 'src/components/command-input/index.ts',
      'arch-card': 'src/components/arch-card/index.ts',
      'mono-badge': 'src/components/mono-badge/index.ts',
      'data-table': 'src/components/data-table/index.ts',
      'tab-switcher': 'src/components/tab-switcher/index.ts',
      'scroll-area': 'src/components/scroll-area/index.ts',
      'search-palette': 'src/components/search-palette/index.ts',
      icons: 'src/icons/index.tsx',
    },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
    splitting: true,
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    banner: {
      js: '"use client";',
    },
    outExtension({ format }) {
      return {
        js: format === 'cjs' ? '.cjs' : '.js',
      }
    },
  },
  {
    entry: {
      cli: 'src/cli/index.ts',
    },
    format: ['esm'],
    dts: false,
    sourcemap: false,
    clean: false,
    platform: 'node',
    target: 'node18',
    banner: {
      js: '#!/usr/bin/env node',
    },
    outExtension() {
      return {
        js: '.js',
      }
    },
  },
])

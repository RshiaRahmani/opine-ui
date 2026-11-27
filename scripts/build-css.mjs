import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const distStylesDir = path.join(distDir, 'styles')

fs.mkdirSync(distStylesDir, { recursive: true })

const indexCssPath = path.join(rootDir, 'src/styles/index.css')
const tokensCssPath = path.join(rootDir, 'src/styles/tokens.css')

const tokensCss = fs.readFileSync(tokensCssPath, 'utf8')
fs.writeFileSync(path.join(distDir, 'tokens.css'), tokensCss)
fs.writeFileSync(path.join(distDir, 'tokens.css.d.ts'), 'export {}\n')

const components = [
  'action-menu',
  'popup-menu',
  'pixel-button',
  'command-input',
  'arch-card',
  'mono-badge',
  'data-table',
  'tab-switcher',
  'scroll-area',
  'search-palette',
]

for (const name of components) {
  const srcCss = path.join(rootDir, `src/components/${name}/${name}.css`)
  const css = fs.readFileSync(srcCss, 'utf8')
  fs.writeFileSync(path.join(distStylesDir, `${name}.css`), css)
  fs.writeFileSync(path.join(distStylesDir, `${name}.css.d.ts`), 'export {}\n')
}

const indexCss = fs.readFileSync(indexCssPath, 'utf8')
const importRegex = /@import\s+['"]([^'"]+)['"]\s*;/g
const bundledParts = []

for (const line of indexCss.split('\n')) {
  const trimmed = line.trim()
  if (!trimmed) continue
  const match = trimmed.match(/^@import\s+['"]([^'"]+)['"]\s*;$/)
  if (match) {
    const resolved = path.resolve(path.dirname(indexCssPath), match[1])
    bundledParts.push(`/* ${path.relative(rootDir, resolved)} */\n${fs.readFileSync(resolved, 'utf8').trim()}`)
  } else if (!importRegex.test(trimmed)) {
    bundledParts.push(line)
  }
}

fs.writeFileSync(path.join(distDir, 'styles.css'), `${bundledParts.join('\n\n')}\n`)
fs.writeFileSync(path.join(distDir, 'styles.css.d.ts'), 'export {}\n')
console.log('Built dist/styles.css, dist/tokens.css, and dist/styles/*.css')

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const cliPath = path.join(repoRoot, 'dist', 'cli.js')

const tempDirs: string[] = []

function makeTempProject() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'opine-ui-cli-test-'))
  tempDirs.push(dir)
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'src', 'index.css'), 'body { margin: 0; }\n')
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('opine-ui CLI', () => {
  it('lists components, initializes project, adds components, and diffs changes', () => {
    const listOut = execFileSync(process.execPath, [cliPath, 'list'], {
      encoding: 'utf8',
    })
    expect(listOut).toContain('popup-menu')
    expect(listOut).toContain('pixel-button')

    const projectDir = makeTempProject()

    execFileSync(process.execPath, [cliPath, 'init', '--yes', '--cwd', projectDir], {
      encoding: 'utf8',
    })

    expect(fs.existsSync(path.join(projectDir, 'opine-ui.json'))).toBe(true)
    expect(
      fs.existsSync(path.join(projectDir, 'src/styles/opine-tokens.css')),
    ).toBe(true)
    const indexCss = fs.readFileSync(path.join(projectDir, 'src/index.css'), 'utf8')
    expect(indexCss).toContain("opine-tokens.css")

    execFileSync(
      process.execPath,
      [cliPath, 'add', 'popup-menu', 'pixel-button', '--cwd', projectDir],
      { encoding: 'utf8' },
    )

    const popupFile = path.join(projectDir, 'src/components/ui/popup-menu.tsx')
    expect(fs.existsSync(popupFile)).toBe(true)
    expect(
      fs.existsSync(path.join(projectDir, 'src/components/ui/popup-menu-presets.tsx')),
    ).toBe(true)
    expect(
      fs.existsSync(path.join(projectDir, 'src/components/ui/popup-menu.css')),
    ).toBe(true)
    expect(
      fs.existsSync(path.join(projectDir, 'src/components/ui/pixel-button.tsx')),
    ).toBe(true)
    expect(
      fs.existsSync(path.join(projectDir, 'src/components/ui/opine-icons.tsx')),
    ).toBe(true)

    const diffClean = execFileSync(
      process.execPath,
      [cliPath, 'diff', 'popup-menu', '--cwd', projectDir],
      { encoding: 'utf8' },
    )
    expect(diffClean).toContain('[up to date]')

    fs.appendFileSync(popupFile, '\n// local edit\n')
    const diffModified = execFileSync(
      process.execPath,
      [cliPath, 'diff', 'popup-menu', '--cwd', projectDir],
      { encoding: 'utf8' },
    )
    expect(diffModified).toContain('[modified]')
  })
})

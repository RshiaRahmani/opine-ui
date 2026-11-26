import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

interface RegistryFileRef {
  registryPath: string
  targetName: string
}

interface RegistryComponent {
  name: string
  title: string
  description: string
  shared: string[]
  files: RegistryFileRef[]
}

interface RegistryManifest {
  name: string
  components: RegistryComponent[]
}

interface OpineConfig {
  style: string
  componentsDir: string
  stylesDir: string
  css: string | null
  tokensFile: string
}

const DEFAULT_CONFIG: OpineConfig = {
  style: 'monochrome',
  componentsDir: 'src/components/ui',
  stylesDir: 'src/styles',
  css: null,
  tokensFile: 'src/styles/opine-tokens.css',
}

function getPackageRoot(): string {
  const currentFile = fileURLToPath(import.meta.url)
  return path.resolve(path.dirname(currentFile), '..')
}

function readPackageVersion(pkgRoot: string): string {
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'),
    ) as { version?: string }
    return pkg.version ?? '0.1.0'
  } catch {
    return '0.1.0'
  }
}

function loadManifest(pkgRoot: string): RegistryManifest {
  const manifestPath = path.join(pkgRoot, 'registry', 'index.json')
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Registry manifest missing at ${manifestPath}. Rebuild opine-ui first.`,
    )
  }
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as RegistryManifest
}

function detectCssEntry(cwd: string): string | null {
  const candidates = [
    'src/index.css',
    'src/globals.css',
    'src/app/globals.css',
    'app/globals.css',
    'src/styles/globals.css',
    'src/styles/index.css',
  ]
  for (const rel of candidates) {
    if (fs.existsSync(path.join(cwd, rel))) {
      return rel
    }
  }
  return null
}

function detectComponentsDir(cwd: string): string {
  if (fs.existsSync(path.join(cwd, 'src'))) {
    return 'src/components/ui'
  }
  return 'components/ui'
}

function detectStylesDir(cwd: string): string {
  if (fs.existsSync(path.join(cwd, 'src'))) {
    return 'src/styles'
  }
  return 'styles'
}

function readConfig(cwd: string): OpineConfig {
  const configPath = path.join(cwd, 'opine-ui.json')
  if (fs.existsSync(configPath)) {
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Partial<OpineConfig>
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
    }
  }
  const stylesDir = detectStylesDir(cwd)
  return {
    ...DEFAULT_CONFIG,
    componentsDir: detectComponentsDir(cwd),
    stylesDir,
    css: detectCssEntry(cwd),
    tokensFile: `${stylesDir}/opine-tokens.css`,
  }
}

function ensureTokensFile(cwd: string, pkgRoot: string, config: OpineConfig, overwrite: boolean): void {
  const tokensSource = fs.readFileSync(
    path.join(pkgRoot, 'registry', 'opine-tokens.css'),
    'utf8',
  )
  const tokensTarget = path.join(cwd, config.tokensFile)
  fs.mkdirSync(path.dirname(tokensTarget), { recursive: true })

  if (!fs.existsSync(tokensTarget) || overwrite) {
    fs.writeFileSync(tokensTarget, tokensSource)
  }

  if (config.css) {
    const cssPath = path.join(cwd, config.css)
    if (fs.existsSync(cssPath)) {
      const existingCss = fs.readFileSync(cssPath, 'utf8')
      let importPath = path
        .relative(path.dirname(cssPath), tokensTarget)
        .split(path.sep)
        .join('/')
      if (!importPath.startsWith('.')) {
        importPath = `./${importPath}`
      }
      const importStatement = `@import '${importPath}';`
      if (!existingCss.includes('opine-tokens.css')) {
        fs.writeFileSync(cssPath, `${importStatement}\n\n${existingCss}`)
      }
    }
  }
}

function parseFlags(args: string[]) {
  const positional: string[] = []
  const flags: Record<string, string | boolean> = {}

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === '--dir' || arg === '--css' || arg === '--cwd') {
      const val = args[i + 1]
      if (!val || val.startsWith('-')) {
        throw new Error(`Missing value for ${arg}`)
      }
      flags[arg.slice(2)] = val
      i += 1
      continue
    }
    if (arg.startsWith('--')) {
      flags[arg.slice(2)] = true
      continue
    }
    if (arg === '-y') {
      flags.yes = true
      continue
    }
    if (arg === '-h') {
      flags.help = true
      continue
    }
    if (arg === '-v') {
      flags.version = true
      continue
    }
    positional.push(arg)
  }

  return { positional, flags }
}

function printHelp(version: string) {
  console.log(`opine-ui v${version}

Usage:
  opine-ui init [options]          Initialize opine-ui.json and monochrome tokens
  opine-ui list                    List all available registry components
  opine-ui add <components...>     Copy reusable component source files into your project
  opine-ui diff <component>        Compare local component files with the package registry

Options:
  --all                            Add all components (for 'add')
  --dir <path>                     Override target components directory
  --css <path>                     Specify main CSS entry file (for 'init')
  --cwd <path>                     Run against a specific project directory
  --overwrite                      Overwrite existing component files
  --dry-run                        Preview file operations without writing
  -y, --yes                        Skip confirmations
  -v, --version                    Show CLI version
  -h, --help                       Show this help
`)
}

function runInit(cwd: string, pkgRoot: string, flags: Record<string, string | boolean>) {
  const componentsDir =
    typeof flags.dir === 'string' ? flags.dir : detectComponentsDir(cwd)
  const stylesDir = detectStylesDir(cwd)
  const css = typeof flags.css === 'string' ? flags.css : detectCssEntry(cwd)
  const tokensFile = `${stylesDir}/opine-tokens.css`

  const config: OpineConfig = {
    style: 'monochrome',
    componentsDir,
    stylesDir,
    css,
    tokensFile,
  }

  if (flags['dry-run']) {
    console.log('[dry-run] Would write opine-ui.json:', config)
    return
  }

  fs.writeFileSync(
    path.join(cwd, 'opine-ui.json'),
    `${JSON.stringify(config, null, 2)}\n`,
  )
  ensureTokensFile(cwd, pkgRoot, config, Boolean(flags.overwrite))

  console.log('Initialized opine-ui:')
  console.log(`  - Config: ${path.join(cwd, 'opine-ui.json')}`)
  console.log(`  - Tokens: ${path.join(cwd, config.tokensFile)}`)
  if (config.css) {
    console.log(`  - CSS entry updated: ${config.css}`)
  }
  console.log('\nNext step:')
  console.log('  npx opine-ui add popup-menu')
}

function runList(pkgRoot: string) {
  const manifest = loadManifest(pkgRoot)
  console.log('Available opine-ui components:\n')
  for (const item of manifest.components) {
    console.log(`  ${item.name.padEnd(16)} ${item.title} — ${item.description}`)
  }
}

function runAdd(
  cwd: string,
  pkgRoot: string,
  names: string[],
  flags: Record<string, string | boolean>,
) {
  const manifest = loadManifest(pkgRoot)
  const config = readConfig(cwd)
  if (typeof flags.dir === 'string') {
    config.componentsDir = flags.dir
  }

  const selectedNames = flags.all
    ? manifest.components.map((c) => c.name)
    : names

  if (selectedNames.length === 0) {
    throw new Error(
      'Specify at least one component name (e.g. `opine-ui add popup-menu`) or pass `--all`.',
    )
  }

  const componentsToInstall: RegistryComponent[] = []
  for (const name of selectedNames) {
    const found = manifest.components.find((c) => c.name === name)
    if (!found) {
      const available = manifest.components.map((c) => c.name).join(', ')
      throw new Error(`Unknown component "${name}". Available: ${available}`)
    }
    componentsToInstall.push(found)
  }

  const overwrite = Boolean(flags.overwrite)
  const dryRun = Boolean(flags['dry-run'])
  const written: string[] = []
  const skipped: string[] = []

  const sharedFiles = new Set<string>()
  for (const comp of componentsToInstall) {
    for (const shared of comp.shared) {
      sharedFiles.add(shared)
    }
  }

  if (sharedFiles.has('opine-tokens.css') && !dryRun) {
    ensureTokensFile(cwd, pkgRoot, config, false)
  }

  const targetBase = path.join(cwd, config.componentsDir)
  if (!dryRun) {
    fs.mkdirSync(targetBase, { recursive: true })
  }

  for (const shared of sharedFiles) {
    if (shared === 'opine-tokens.css') continue
    const destPath = path.join(targetBase, shared)
    const srcPath = path.join(pkgRoot, 'registry', shared)
    if (fs.existsSync(destPath) && !overwrite) {
      continue
    }
    if (dryRun) {
      console.log(`[dry-run] Would write ${path.relative(cwd, destPath)}`)
    } else {
      fs.writeFileSync(destPath, fs.readFileSync(srcPath, 'utf8'))
      written.push(path.relative(cwd, destPath))
    }
  }

  for (const comp of componentsToInstall) {
    for (const file of comp.files) {
      const destPath = path.join(targetBase, file.targetName)
      const srcPath = path.join(pkgRoot, 'registry', file.registryPath)
      if (fs.existsSync(destPath) && !overwrite) {
        skipped.push(path.relative(cwd, destPath))
        continue
      }
      if (dryRun) {
        console.log(`[dry-run] Would write ${path.relative(cwd, destPath)}`)
      } else {
        fs.writeFileSync(destPath, fs.readFileSync(srcPath, 'utf8'))
        written.push(path.relative(cwd, destPath))
      }
    }
  }

  if (!dryRun) {
    if (written.length > 0) {
      console.log(`Added ${componentsToInstall.map((c) => c.name).join(', ')}:`)
      for (const file of written) {
        console.log(`  + ${file}`)
      }
    }
    if (skipped.length > 0) {
      console.log('\nSkipped existing files (pass --overwrite to replace):')
      for (const file of skipped) {
        console.log(`  ~ ${file}`)
      }
    }
  }
}

function runDiff(cwd: string, pkgRoot: string, name: string | undefined) {
  if (!name) {
    throw new Error('Specify a component name: `opine-ui diff <component>`')
  }
  const manifest = loadManifest(pkgRoot)
  const comp = manifest.components.find((c) => c.name === name)
  if (!comp) {
    throw new Error(`Unknown component "${name}".`)
  }
  const config = readConfig(cwd)
  const targetBase = path.join(cwd, config.componentsDir)

  let hasDiff = false
  for (const file of comp.files) {
    const localPath = path.join(targetBase, file.targetName)
    const registryPath = path.join(pkgRoot, 'registry', file.registryPath)
    const registryContent = fs.readFileSync(registryPath, 'utf8')

    if (!fs.existsSync(localPath)) {
      console.log(`[missing] ${path.relative(cwd, localPath)} (run 'opine-ui add ${name}')`)
      hasDiff = true
      continue
    }

    const localContent = fs.readFileSync(localPath, 'utf8')
    if (localContent === registryContent) {
      console.log(`[up to date] ${path.relative(cwd, localPath)}`)
      continue
    }

    hasDiff = true
    console.log(`[modified] ${path.relative(cwd, localPath)}`)
    const localLines = localContent.split('\n')
    const regLines = registryContent.split('\n')
    const maxLen = Math.max(localLines.length, regLines.length)
    for (let i = 0; i < maxLen; i += 1) {
      if (localLines[i] !== regLines[i]) {
        if (localLines[i] !== undefined) console.log(`  - ${i + 1}: ${localLines[i]}`)
        if (regLines[i] !== undefined) console.log(`  + ${i + 1}: ${regLines[i]}`)
      }
    }
  }

  if (!hasDiff) {
    console.log(`All files for "${name}" match the registry.`)
  }
}

function main() {
  const pkgRoot = getPackageRoot()
  const version = readPackageVersion(pkgRoot)
  const { positional, flags } = parseFlags(process.argv.slice(2))
  const cwd = typeof flags.cwd === 'string' ? path.resolve(flags.cwd) : process.cwd()

  if (flags.version) {
    console.log(version)
    return
  }

  const command = positional[0]
  if (!command || flags.help || command === 'help') {
    printHelp(version)
    return
  }

  switch (command) {
    case 'init':
      runInit(cwd, pkgRoot, flags)
      break
    case 'list':
      runList(pkgRoot)
      break
    case 'add':
      runAdd(cwd, pkgRoot, positional.slice(1), flags)
      break
    case 'diff':
      runDiff(cwd, pkgRoot, positional[1])
      break
    default:
      throw new Error(`Unknown command "${command}". Run 'opine-ui --help' for usage.`)
  }
}

try {
  main()
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`opine-ui error: ${message}`)
  process.exit(1)
}

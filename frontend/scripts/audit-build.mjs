#!/usr/bin/env node
import { stat, readFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { basename, extname, join, relative, resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const outputServerDir = resolve(projectRoot, '.output', 'server')
const componentsDir = resolve(projectRoot, 'components')
const nuxtConfigPath = resolve(projectRoot, 'nuxt.config.ts')
const scanRoots = [
  'app.vue',
  'components',
  'layouts',
  'pages',
  'plugins',
  'composables',
  'stores',
].map(path => resolve(projectRoot, path))

const maxFilesToReport = Number(process.env.BUILD_AUDIT_TOP_FILES || 20)
const maxServerBytes = Number(process.env.BUILD_AUDIT_MAX_SERVER_MB || 0) * 1024 * 1024

function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = units.shift()
  while (value >= 1024 && units.length > 0) {
    value /= 1024
    unit = units.shift()
  }
  return `${value.toFixed(value >= 10 || unit === 'B' ? 0 : 1)} ${unit}`
}

async function walk(dir, predicate = () => true) {
  if (!existsSync(dir)) return []
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...await walk(path, predicate))
    } else if (predicate(path)) {
      files.push(path)
    }
  }

  return files
}

async function measureOutput() {
  if (!existsSync(outputServerDir)) {
    return {
      exists: false,
      totalBytes: 0,
      files: [],
    }
  }

  const files = await walk(outputServerDir)
  const measured = await Promise.all(files.map(async (file) => {
    const info = await stat(file)
    return {
      path: relative(projectRoot, file).replace(/\\/g, '/'),
      bytes: info.size,
    }
  }))

  measured.sort((left, right) => right.bytes - left.bytes)

  return {
    exists: true,
    totalBytes: measured.reduce((sum, file) => sum + file.bytes, 0),
    files: measured,
  }
}

function componentNameFromPath(file) {
  return basename(file, extname(file))
}

async function readNuxtIgnoredComponents() {
  if (!existsSync(nuxtConfigPath)) return new Set()

  const configText = await readFile(nuxtConfigPath, 'utf8')
  const ignoreBlock = configText.match(/ignore:\s*\[([\s\S]*?)\n\s*\]/)
  if (!ignoreBlock) return new Set()

  const ignored = new Set()
  const stringPattern = /['"]([^'"]+\.vue)['"]/g
  let match = stringPattern.exec(ignoreBlock[1])
  while (match) {
    ignored.add(match[1].replace(/\\/g, '/'))
    match = stringPattern.exec(ignoreBlock[1])
  }

  return ignored
}

async function findPossiblyUnusedComponents() {
  const componentFiles = await walk(componentsDir, file => extname(file) === '.vue')
  const ignoredComponents = await readNuxtIgnoredComponents()
  const sourceFiles = []

  for (const root of scanRoots) {
    if (!existsSync(root)) continue
    const rootStat = await stat(root)
    if (rootStat.isFile()) {
      sourceFiles.push(root)
    } else {
      sourceFiles.push(...await walk(root, file => ['.vue', '.ts', '.js'].includes(extname(file))))
    }
  }

  const sources = await Promise.all(sourceFiles.map(async file => ({
    file,
    text: await readFile(file, 'utf8'),
  })))

  return componentFiles
    .map(file => ({
      file: relative(projectRoot, file).replace(/\\/g, '/'),
      name: componentNameFromPath(file),
      ignoredByNuxt: ignoredComponents.has(relative(projectRoot, file).replace(/\\/g, '/')),
    }))
    .filter(component => !sources.some(source => {
      if (relative(projectRoot, source.file).replace(/\\/g, '/') === component.file) {
        return false
      }

      const tagPattern = new RegExp(`<${component.name}(\\s|>|/)`)
      const kebab = component.name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
      const kebabPattern = new RegExp(`<${kebab}(\\s|>|/)`)
      const scriptPattern = new RegExp(`\\b${component.name}\\b`)
      return tagPattern.test(source.text) || kebabPattern.test(source.text) || scriptPattern.test(source.text)
    }))
}

const output = await measureOutput()
const unusedComponents = await findPossiblyUnusedComponents()

console.log('# Build audit')
console.log('')
if (!output.exists) {
  console.error('- `.output/server` was not found. Run `pnpm build` before `pnpm audit:build` for bundle-size measurements.')
  process.exitCode = 1
} else {
  console.log(`- Nitro server output: ${formatBytes(output.totalBytes)} across ${output.files.length} files.`)
  if (maxServerBytes > 0) {
    console.log(`- Nitro server output budget: ${formatBytes(maxServerBytes)}.`)
    if (output.totalBytes > maxServerBytes) {
      console.error(`- Build audit failed: server output exceeds budget by ${formatBytes(output.totalBytes - maxServerBytes)}.`)
      process.exitCode = 1
    }
  }

  console.log(`- Largest ${Math.min(maxFilesToReport, output.files.length)} files:`)
  for (const file of output.files.slice(0, maxFilesToReport)) {
    console.log(`  - ${file.path}: ${formatBytes(file.bytes)}`)
  }
}

console.log('')
const intentionallyIgnoredComponents = unusedComponents.filter(component => component.ignoredByNuxt)
const suspiciousUnusedComponents = unusedComponents.filter(component => !component.ignoredByNuxt)

if (suspiciousUnusedComponents.length === 0) {
  console.log('- No obviously unused auto-imported Vue components found.')
} else {
  console.log('- Possibly unused auto-imported Vue components:')
  for (const component of suspiciousUnusedComponents) {
    console.log(`  - ${component.file} (${component.name})`)
  }
}

if (intentionallyIgnoredComponents.length > 0) {
  console.log('')
  console.log('- Intentionally ignored by Nuxt tree-shaking config:')
  for (const component of intentionallyIgnoredComponents) {
    console.log(`  - ${component.file} (${component.name})`)
  }
}

console.log('')
console.log('Review this output after UI changes and before installer releases. The component list is conservative; dynamic component usage may require manual confirmation.')

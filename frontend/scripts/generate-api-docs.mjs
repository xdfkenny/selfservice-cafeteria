#!/usr/bin/env node
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const apiRoot = resolve(projectRoot, 'server', 'api')
const routesRoot = resolve(projectRoot, 'server', 'routes')
const outputPath = resolve(projectRoot, 'docs', 'API.md')

const methodBySuffix = new Map([
  ['get', 'GET'],
  ['post', 'POST'],
  ['put', 'PUT'],
  ['patch', 'PATCH'],
  ['delete', 'DELETE'],
])

async function walk(dir) {
  if (!existsSync(dir)) return []
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...await walk(path))
    } else if (extname(path) === '.ts') {
      files.push(path)
    }
  }

  return files
}

function parseRoute(file, root, prefix) {
  const relativePath = relative(root, file).replace(/\\/g, '/')
  const parts = relativePath.split('/')
  const fileName = parts.pop() || ''
  const withoutExt = fileName.replace(/\.ts$/, '')
  const nameParts = withoutExt.split('.')
  const maybeMethod = nameParts.at(-1)?.toLowerCase() || ''
  const method = methodBySuffix.get(maybeMethod) || 'ANY'
  const baseName = method === 'ANY' ? withoutExt : nameParts.slice(0, -1).join('.')
  const routeParts = [...parts]

  if (baseName !== 'index') {
    routeParts.push(baseName)
  }

  const route = `/${[prefix, ...routeParts]
    .filter(Boolean)
    .join('/')}`
    .replace(/\[([^\]]+)\]/g, ':$1')
    .replace(/\/+/g, '/')

  return {
    method,
    route,
    file: relative(projectRoot, file).replace(/\\/g, '/'),
  }
}

function extractStatusMessages(source) {
  const literalMatches = [...source.matchAll(/statusMessage:\s*['"`]([^'"`]+)['"`]/g)]
  const fallbackMatches = [...source.matchAll(/statusMessage:\s*[^,\n]+?\|\|\s*['"`]([^'"`]+)['"`]/g)]
  return [...new Set([...literalMatches, ...fallbackMatches].map(match => match[1]))]
}

function extractFieldsFromType(typeSource) {
  return [...new Set([...typeSource.matchAll(/([A-Za-z0-9_]+)\??:/g)].map(match => match[1]))]
}

function extractSameFileTypeFields(source, typeName) {
  const declaration = source.match(new RegExp(`(?:interface|type)\\s+${typeName}\\s*(?:=)?\\s*{([\\s\\S]*?)\\n}`))
  return declaration ? extractFieldsFromType(declaration[1]) : []
}

async function extractImportedTypeFields(source, sourceFile, typeName) {
  const importMatches = [...source.matchAll(/import\s+type\s+{([^}]+)}\s+from\s+['"]([^'"]+)['"]/g)]
  const importMatch = importMatches.find(match => match[1]
    .split(',')
    .map(name => name.trim().split(/\s+as\s+/).at(-1))
    .includes(typeName))

  if (!importMatch || !importMatch[2].startsWith('.')) return []

  const importedPath = resolve(dirname(sourceFile), importMatch[2])
  const candidates = [importedPath, `${importedPath}.ts`, join(importedPath, 'index.ts')]
  const typeFile = candidates.find(candidate => existsSync(candidate))
  if (!typeFile) return []

  const typeSource = await readFile(typeFile, 'utf8')
  return extractSameFileTypeFields(typeSource, typeName)
}

function extractDestructuredBodyFields(source) {
  const matches = [...source.matchAll(/const\s*{([^}]+)}\s*=\s*await\s+readBody\(event\)/g)]
  return matches.flatMap(match => match[1]
    .split(',')
    .map(field => field.trim().split(/[:=]/)[0]?.trim())
    .filter(Boolean))
}

function extractBodyVariableFields(source) {
  const bodyVariableMatch = source.match(/const\s+([A-Za-z0-9_]+)\s*=\s*await\s+readBody(?:<[\s\S]+?>)?\(event\)/)
  if (!bodyVariableMatch) return []
  const variableName = bodyVariableMatch[1]
  const matches = [...source.matchAll(new RegExp(`\\b${variableName}\\.([A-Za-z0-9_]+)\\b`, 'g'))]
  return [...new Set(matches.map(match => match[1]))]
}

async function extractBodyFields(source, sourceFile) {
  const destructuredFields = extractDestructuredBodyFields(source)
  const bodyVariableFields = extractBodyVariableFields(source)
  const bodyTypeMatch = source.match(/readBody<([\s\S]+?)>\(event\)/)
  if (!bodyTypeMatch) return [...new Set([...destructuredFields, ...bodyVariableFields])]

  const bodyType = bodyTypeMatch[1].trim()
  const inlineFields = extractFieldsFromType(bodyType)
  if (inlineFields.length > 0) return [...new Set([...destructuredFields, ...inlineFields])]

  const namedType = bodyType.match(/(?:Partial<)?([A-Za-z0-9_]+)>?$/)?.[1]
  if (!namedType) return [...new Set([...destructuredFields, ...bodyVariableFields])]

  const sameFileFields = extractSameFileTypeFields(source, namedType)
  if (sameFileFields.length > 0) return [...new Set([...destructuredFields, ...sameFileFields])]

  const importedFields = await extractImportedTypeFields(source, sourceFile, namedType)
  const narrowedImportedFields = bodyVariableFields.length > 0
    ? importedFields.filter(field => bodyVariableFields.includes(field))
    : importedFields
  return [...new Set([...destructuredFields, ...narrowedImportedFields])]
}

const routeFiles = [
  ...(await walk(apiRoot)).map(file => parseRoute(file, apiRoot, 'api')),
  ...(await walk(routesRoot)).map(file => parseRoute(file, routesRoot, '')),
].sort((left, right) => `${left.route} ${left.method}`.localeCompare(`${right.route} ${right.method}`))

const lines = [
  '# API Reference',
  '',
  '> Generated by `pnpm docs:api`. Do not edit this file by hand.',
  '',
  'Generated from the current server handler tree.',
  '',
  '| Method | Route | Handler | Body Fields | Error Messages |',
  '| --- | --- | --- | --- | --- |',
]

for (const route of routeFiles) {
  const sourceFile = resolve(projectRoot, route.file)
  const source = await readFile(sourceFile, 'utf8')
  const bodyFields = await extractBodyFields(source, sourceFile)
  const errors = extractStatusMessages(source)
  lines.push(`| ${route.method} | \`${route.route}\` | \`${route.file}\` | ${bodyFields.length ? bodyFields.map(field => `\`${field}\``).join(', ') : '-'} | ${errors.length ? errors.map(error => `\`${error}\``).join('<br>') : '-'} |`)
}

lines.push('')
lines.push('## Operational Endpoints')
lines.push('')
lines.push('- `GET /health` and `GET /api/health` return kiosk process health, face worker status, P2P peer counts, last order timestamp, and receipt-printer readiness.')
lines.push('- Admin endpoints under `/api/admin/**` require the configured admin session except auth login/logout/me routes.')
lines.push('- P2P endpoints under `/api/p2p/**` require the P2P HMAC token when P2P is enabled.')
lines.push('')

await mkdir(dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${lines.join('\n')}\n`, 'utf8')
console.log(`Generated ${relative(projectRoot, outputPath).replace(/\\/g, '/')}`)

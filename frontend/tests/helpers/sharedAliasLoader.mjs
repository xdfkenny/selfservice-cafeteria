import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, isAbsolute, resolve as resolvePath } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

const repoRoot = resolvePath(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

function resolveSharedPath(specifier) {
  if (specifier === 'shared') {
    return resolvePath(repoRoot, 'shared', 'types', 'index.ts')
  }

  if (!specifier.startsWith('shared/')) {
    return null
  }

  const relativePath = specifier.slice('shared/'.length)
  const basePath = resolvePath(repoRoot, 'shared', relativePath)
  const candidates = [
    basePath,
    `${basePath}.ts`,
    resolvePath(basePath, 'index.ts'),
  ]

  return candidates.find(candidate => existsSync(candidate)) || null
}

function resolveExtensionlessTs(specifier, parentURL) {
  if (specifier.startsWith('node:') || specifier.includes('?')) {
    return null
  }

  const isLocal = specifier.startsWith('./') || specifier.startsWith('../') || isAbsolute(specifier)
  if (!isLocal || /\.[cm]?[jt]s$/.test(specifier)) {
    return null
  }

  const parentDir = parentURL ? dirname(fileURLToPath(parentURL)) : process.cwd()
  const basePath = isAbsolute(specifier) ? specifier : resolvePath(parentDir, specifier)
  const candidates = [
    `${basePath}.ts`,
    `${basePath}.mjs`,
    `${basePath}.js`,
    resolvePath(basePath, 'index.ts'),
    resolvePath(basePath, 'index.mjs'),
    resolvePath(basePath, 'index.js'),
  ]

  return candidates.find(candidate => existsSync(candidate)) || null
}

export async function resolve(specifier, context, nextResolve) {
  const sharedPath = resolveSharedPath(specifier)
  if (sharedPath) {
    return {
      shortCircuit: true,
      url: pathToFileURL(sharedPath).href,
    }
  }

  const extensionlessPath = resolveExtensionlessTs(specifier, context.parentURL)
  if (extensionlessPath) {
    return {
      shortCircuit: true,
      url: pathToFileURL(extensionlessPath).href,
    }
  }

  return nextResolve(specifier, context)
}

export async function load(url, context, nextLoad) {
  const parsed = new URL(url)
  if (parsed.protocol === 'file:' && parsed.pathname.endsWith('.ts')) {
    parsed.search = ''
    parsed.hash = ''
    const source = await readFile(fileURLToPath(parsed), 'utf-8')
    const output = ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        importsNotUsedAsValues: ts.ImportsNotUsedAsValues.Remove,
        sourceMap: false,
      },
      fileName: fileURLToPath(parsed),
    })

    return {
      format: 'module',
      shortCircuit: true,
      source: output.outputText,
    }
  }

  return nextLoad(url, context)
}

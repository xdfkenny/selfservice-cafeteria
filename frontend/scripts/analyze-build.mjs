#!/usr/bin/env node
process.env.NUXT_ANALYZE_BUNDLE = '1'
process.env.NUXT_IGNORE_LOCK ??= '1'

const { spawn } = await import('node:child_process')

const child = spawn('pnpm', ['exec', 'nuxi', 'analyze', '--no-serve'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

const exitCode = await new Promise((resolve, reject) => {
  child.on('error', reject)
  child.on('exit', code => resolve(code ?? 1))
})

process.exit(exitCode)

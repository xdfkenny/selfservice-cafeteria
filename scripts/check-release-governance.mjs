#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const repo = process.argv[2] || process.env.GITHUB_REPOSITORY
const requiredWorkflowFiles = [
  '.github/workflows/ci.yml',
  '.github/workflows/electron-builder-release.yml',
]
const requiredChecks = [
  'Frontend quality gates',
  'Installer quality gates',
]
const requiredSecrets = [
  'WIN_CSC_LINK',
  'WIN_CSC_KEY_PASSWORD',
]

function runGh(args) {
  try {
    return {
      ok: true,
      stdout: execFileSync('gh', args, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim(),
      stderr: '',
    }
  } catch (error) {
    return {
      ok: false,
      stdout: String(error.stdout || '').trim(),
      stderr: String(error.stderr || error.message || '').trim(),
      status: error.status,
    }
  }
}

function parseJson(result, fallback) {
  if (!result.ok || !result.stdout) return fallback
  try {
    return JSON.parse(result.stdout)
  } catch {
    return fallback
  }
}

function assertGhAvailable() {
  const result = runGh(['auth', 'status'])
  if (!result.ok) {
    return ['GitHub CLI is not authenticated. Run `gh auth login` with repo access before release preflight.']
  }
  return []
}

function inspectRepo() {
  if (!repo) {
    return {
      errors: ['Repository is required. Pass owner/name or set GITHUB_REPOSITORY.'],
      repoInfo: null,
    }
  }

  const result = runGh(['repo', 'view', repo, '--json', 'defaultBranchRef,isPrivate,nameWithOwner'])
  const repoInfo = parseJson(result, null)
  if (!repoInfo) {
    return {
      errors: [`Unable to inspect GitHub repository ${repo}: ${result.stderr || result.stdout}`],
      repoInfo: null,
    }
  }

  return { errors: [], repoInfo }
}

function inspectWorkflowFiles() {
  return requiredWorkflowFiles
    .filter(file => !existsSync(resolve(file)))
    .map(file => `Missing required workflow file: ${file}`)
}

function inspectSecrets(repoName) {
  const result = runGh(['api', `repos/${repoName}/actions/secrets`, '--jq', '.secrets[].name'])
  if (!result.ok) {
    return [`Unable to list GitHub Actions secrets: ${result.stderr || result.stdout}`]
  }

  const present = new Set(result.stdout.split(/\r?\n/).filter(Boolean))
  return requiredSecrets
    .filter(secret => !present.has(secret))
    .map(secret => `Missing GitHub Actions secret: ${secret}`)
}

function inspectBranchProtection(repoInfo) {
  const branch = repoInfo.defaultBranchRef?.name
  if (!branch) {
    return ['Unable to determine default branch for branch-protection check.']
  }

  const result = runGh(['api', `repos/${repoInfo.nameWithOwner}/branches/${branch}/protection`])
  if (!result.ok) {
    const detail = result.stderr || result.stdout
    return [`Default branch ${branch} is not protected or cannot be inspected: ${detail}`]
  }

  const protection = parseJson(result, {})
  const contexts = protection.required_status_checks?.contexts || []
  const missingChecks = requiredChecks.filter(check => !contexts.includes(check))
  const errors = []

  if (!protection.required_pull_request_reviews) {
    errors.push(`Default branch ${branch} does not require pull request reviews.`)
  }
  if (!protection.required_status_checks) {
    errors.push(`Default branch ${branch} does not require status checks.`)
  }
  for (const check of missingChecks) {
    errors.push(`Default branch ${branch} does not require status check: ${check}`)
  }

  return errors
}

const errors = [
  ...assertGhAvailable(),
]

const repoInspection = inspectRepo()
errors.push(...repoInspection.errors)
errors.push(...inspectWorkflowFiles())

if (repoInspection.repoInfo) {
  errors.push(...inspectSecrets(repoInspection.repoInfo.nameWithOwner))
  errors.push(...inspectBranchProtection(repoInspection.repoInfo))
}

if (errors.length > 0) {
  console.error('Release governance preflight failed:')
  for (const error of errors) {
    console.error(`- ${error}`)
  }
  process.exit(1)
}

console.log(`Release governance preflight passed for ${repoInspection.repoInfo.nameWithOwner}.`)

// AGENT 4 — h3Mocks.mjs

export function installH3Mocks() {
  globalThis.createError = (input) => {
    const error = new Error(input.statusMessage || 'Error')
    Object.assign(error, input)
    return error
  }

  globalThis.defineEventHandler = (handler) => handler
  globalThis.readBody = async (event) => event.body

  globalThis.setHeader = (event, name, value) => {
    event.headers[name] = value
  }

  globalThis.getHeader = (event, name) => {
    const headers = event.requestHeaders || {}
    return headers[name] || headers[name.toLowerCase()]
  }

  globalThis.getRequestIP = (event) => event.ip
  globalThis.getRequestURL = (event) => new URL(event.url || 'http://localhost/', 'http://localhost')
  globalThis.getQuery = (event) => Object.fromEntries(new URL(event.url || 'http://localhost/', 'http://localhost').searchParams.entries())
  globalThis.useRuntimeConfig = (event) => event.runtimeConfig || {}
  globalThis.getCookie = (event, name) => event.cookies?.[name]
  globalThis.setCookie = (event, name, value) => {
    event.cookies[name] = value
  }
  globalThis.deleteCookie = (event, name) => {
    delete event.cookies[name]
  }
  globalThis.getRequestProtocol = (event) => event.protocol || 'http'
}

export function createMockEvent(options = {}) {
  return {
    ip: options.ip || '127.0.0.1',
    url: options.url || 'http://localhost/',
    protocol: options.protocol || 'http',
    runtimeConfig: options.runtimeConfig || {},
    context: options.adminUsername
      ? { adminSession: { username: options.adminUsername } }
      : {},
    headers: {},
    requestHeaders: { ...(options.requestHeaders || {}) },
    cookies: { ...(options.cookies || {}) },
    node: {
      res: {
        write() {},
        end() {},
      },
    },
  }
}

export function getRetryAfter(event) {
  const value = event.headers['Retry-After']
  if (typeof value === 'number') {
    return value
  }

  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  return undefined
}

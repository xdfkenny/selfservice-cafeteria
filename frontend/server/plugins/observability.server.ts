import { defineNitroPlugin } from 'nitropack/runtime/plugin'
import type { H3Event } from 'h3'
import { getLogger, serializeError } from '../utils/logger'
import { validateStartupEnvironment } from '../utils/envValidation'

type ObservabilityHooks = {
  hook(name: 'request' | 'afterResponse', callback: (event: H3Event) => void): void
  hook(name: 'error', callback: (error: unknown, context: { event?: H3Event }) => void): void
}

export default defineNitroPlugin((nitroApp) => {
  const hooks = (nitroApp as { hooks: ObservabilityHooks }).hooks
  const logger = getLogger()
  const validation = validateStartupEnvironment()

  if (!validation.ok) {
    logger.fatal({
      component: 'startup',
      validation,
    }, 'startup environment validation failed')
    throw new Error(`Startup environment validation failed:\n${validation.errors.map(error => `- ${error}`).join('\n')}`)
  }

  logger.info({
    component: 'startup',
    env: validation.summary,
    warnings: validation.warnings,
  }, 'startup environment validated')

  hooks.hook('request', (event) => {
    event.context.requestStartedAt = Date.now()
  })

  hooks.hook('afterResponse', (event) => {
    const startedAt = Number(event.context.requestStartedAt || Date.now())
    logger.info({
      req: {
        method: event.node.req.method,
        url: event.node.req.url,
      },
      res: {
        statusCode: event.node.res.statusCode,
      },
      durationMs: Date.now() - startedAt,
    }, 'request completed')
  })

  hooks.hook('error', (error, { event }) => {
    logger.error({
      err: serializeError(error),
      req: event
        ? {
            method: event.node.req.method,
            url: event.node.req.url,
          }
        : undefined,
    }, 'request failed')
  })
})

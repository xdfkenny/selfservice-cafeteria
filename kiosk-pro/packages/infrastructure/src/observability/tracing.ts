import { NodeSDK } from '@opentelemetry/sdk-node';
import { JaegerExporter } from '@opentelemetry/exporter-jaeger';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { TraceIdRatioBasedSampler } from '@opentelemetry/core';
import { trace, Span, SpanStatusCode } from '@opentelemetry/api';
import { getLogger } from './logger';

export interface TracingConfig {
  version: string;
  environment: string;
  jaegerEndpoint: string;
  sampleRate?: number;
  serviceName?: string;
}

export function initializeTracing(config: TracingConfig) {
  const sdk = new NodeSDK({
    resource: new Resource({
      [SemanticResourceAttributes.SERVICE_NAME]:
        config.serviceName || 'kiosk-pro-api',
      [SemanticResourceAttributes.SERVICE_VERSION]: config.version,
      [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: config.environment,
    }),
    traceExporter: new JaegerExporter({
      endpoint: config.jaegerEndpoint,
    }),
    sampler: new TraceIdRatioBasedSampler(config.sampleRate || 0.1),
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-fs': { enabled: false },
        '@opentelemetry/instrumentation-http': {
          applyCustomAttributesOnSpan: (span, request: any) => {
            span.setAttribute('http.route', request.url || 'unknown');
            span.setAttribute(
              'kiosk.id',
              (request.headers?.['x-kiosk-id'] as string) || 'unknown',
            );
          },
        },
      }),
    ],
  });

  sdk.start();

  process.on('SIGTERM', () => {
    sdk.shutdown().then(() => {
      getLogger().info('Tracing terminated');
    });
  });

  return sdk;
}

export async function withSpan<T>(
  name: string,
  operation: (span: Span) => Promise<T>,
  attributes?: Record<string, unknown>,
): Promise<T> {
  const tracer = trace.getTracer('kiosk-pro');
  return tracer.startActiveSpan(name, async (span) => {
    if (attributes) {
      Object.entries(attributes).forEach(([k, v]) => {
        span.setAttribute(k, String(v));
      });
    }
    try {
      const result = await operation(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.recordException(error as Error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: (error as Error).message,
      });
      throw error;
    } finally {
      span.end();
    }
  });
}

export { trace };

/**
 * Error-monitoring scaffolding.
 *
 * The project logs structured errors today. When Sentry (or another provider)
 * credentials are available, install the SDK and forward here:
 *
 *   1. `npm install @sentry/nextjs`
 *   2. Create `instrumentation.ts` per the provider's Next.js guide.
 *   3. Replace the commented block below with `Sentry.captureException`.
 *
 * No DSN is hardcoded and no network call is made unless a provider is wired.
 * See docs/OBSERVABILITY.md for required environment variables.
 */
import { logger } from './logger';

export type MonitoringContext = Record<string, unknown>;

export function captureException(
  error: unknown,
  context: MonitoringContext = {},
): void {
  logger.error('unhandled_exception', {
    error,
    ...context,
  });

  // Sentry example (intentionally not enabled):
  // if (process.env.SENTRY_DSN) {
  //   Sentry.captureException(error, { extra: context });
  // }
}

export function isMonitoringConfigured(): boolean {
  return Boolean(
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,
  );
}

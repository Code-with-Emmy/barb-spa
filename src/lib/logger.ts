/**
 * Structured application logger.
 *
 * Emits one JSON object per line so log platforms can index fields. Values
 * under sensitive keys are redacted recursively and never serialized.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const SENSITIVE_KEYS = new Set([
  'password',
  'pass',
  'token',
  'access_token',
  'refresh_token',
  'authorization',
  'cookie',
  'apikey',
  'api_key',
  'anon_key',
  'service_role_key',
  'secret',
  'dsn',
]);

export type LogContext = Record<string, unknown>;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[truncated]';
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        SENSITIVE_KEYS.has(key.toLowerCase()) ? '[redacted]' : redact(item, depth + 1),
      ]),
    );
  }
  return value;
}

export function logEvent(
  level: LogLevel,
  message: string,
  context: LogContext = {},
): void {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(redact(context) as LogContext),
  };

  const line = JSON.stringify(entry);
  switch (level) {
    case 'error':
      console.error(line);
      break;
    case 'warn':
      console.warn(line);
      break;
    default:
      console.log(line);
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) =>
    logEvent('debug', message, context),
  info: (message: string, context?: LogContext) =>
    logEvent('info', message, context),
  warn: (message: string, context?: LogContext) =>
    logEvent('warn', message, context),
  error: (message: string, context?: LogContext) =>
    logEvent('error', message, context),
};

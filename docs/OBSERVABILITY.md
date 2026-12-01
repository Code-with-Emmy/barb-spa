# Observability

## Structured logging

`src/lib/logger.ts` emits one JSON object per line:

```json
{"level":"info","message":"auth.login_succeeded","timestamp":"...","role":"customer"}
```

Sensitive keys (`password`, `token`, `authorization`, `cookie`, `api_key`,
`service_role_key`, `secret`, `dsn`, etc.) are recursively replaced with
`[redacted]`. Errors are serialized as `{name, message, stack}`. Emails in auth
logs are masked (`a***@example.com`).

Use `logger.info/warn/error` from server code. Do not log request bodies,
passwords, tokens, cookies or full environment values.

## Health endpoint

`GET /api/health` returns:

```json
{
  "status": "ok",
  "timestamp": "...",
  "checks": {
    "app": "ok",
    "supabaseConfigured": false,
    "monitoringConfigured": false
  }
}
```

It performs no database query and exposes no secrets. Use it for uptime checks.
A future readiness check can add a lightweight Supabase ping behind a feature
flag.

## Error boundaries

- `src/app/error.tsx` — route-level error UI and `captureException`.
- `src/app/global-error.tsx` — root fallback.
- `src/app/not-found.tsx` — branded 404.

## Monitoring scaffold

`src/lib/monitoring.ts` logs every captured exception. Sentry (or another
provider) is **not installed or configured**. To enable it:

1. `npm install @sentry/nextjs`
2. Follow the provider's Next.js setup (`instrumentation.ts`, config files).
3. Replace the commented `captureException` forwarding in
   `src/lib/monitoring.ts`.
4. Set `SENTRY_DSN` (server) and/or `NEXT_PUBLIC_SENTRY_DSN` (browser) in the
   target environment only. Never commit a DSN.
5. Confirm events arrive without including sensitive request data.

## Missing configuration

No monitoring DSN/account was available in Phase 2. The application works
without it; exceptions are still written to structured logs.

## Recommended alerts

- `/api/health` non-200 or unreachable.
- Spike in `auth.login_failed` / `auth.signup_failed`.
- Rate-limit 429 ratio on `/api/auth/*`.
- Any `unhandled_exception` event.
- Supabase auth email bounce rate (provider dashboard).

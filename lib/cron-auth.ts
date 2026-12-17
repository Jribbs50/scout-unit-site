/**
 * Shared authentication for maintenance/cron endpoints.
 *
 * A cron caller is considered authenticated if either:
 *
 *   1. `Authorization: Bearer $CRON_SECRET` is present and matches the
 *      `CRON_SECRET` environment variable. Vercel Cron automatically
 *      injects this header when `CRON_SECRET` is defined in the project's
 *      environment, and external callers can use the same secret.
 *
 *   2. The request is a Vercel-initiated cron invocation. This is
 *      detected by the presence of the `x-vercel-cron` header while
 *      running on Vercel (`VERCEL` env var set). Vercel strips inbound
 *      `x-vercel-cron` headers from external requests, so this header
 *      cannot be forged from outside the platform.
 *
 * The second path exists so scheduled reminders keep working even if a
 * deployer forgets to set `CRON_SECRET`; setting `CRON_SECRET` is still
 * the recommended hardening.
 *
 * Returns `null` when the request is authenticated; otherwise returns a
 * `NextResponse` with the appropriate error status that the caller
 * should return immediately.
 */
import { NextRequest, NextResponse } from 'next/server'

export function assertCronAuth(
  request: NextRequest,
  label: string
): NextResponse | null {
  const secret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')

  if (secret && authHeader === `Bearer ${secret}`) {
    return null
  }

  const isOnVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV)
  const vercelCronHeader = request.headers.get('x-vercel-cron')
  if (isOnVercel && vercelCronHeader) {
    if (!secret) {
      console.warn(
        `[${label}] CRON_SECRET is not set; accepted Vercel Cron request via x-vercel-cron. Set CRON_SECRET in the Vercel project to enable Bearer auth.`
      )
    }
    return null
  }

  if (!secret && !isOnVercel) {
    console.error(
      `[${label}] Cron endpoint is unauthenticated: CRON_SECRET is not set and request is not from Vercel Cron.`
    )
  } else if (!secret) {
    console.error(
      `[${label}] Cron endpoint request rejected: CRON_SECRET is not set and request is missing x-vercel-cron header.`
    )
  }

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

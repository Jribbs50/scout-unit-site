import { NextRequest, NextResponse } from 'next/server'
import { assertCronAuth } from '@/lib/cron-auth'

/**
 * Builds the request handler for a maintenance job endpoint: cron auth, run the
 * job, return its result as JSON, and turn a thrown error into a 500 so the
 * failure is visible in the Vercel cron log rather than silently swallowed.
 *
 * Note that Vercel Cron invokes a path with a GET request, so any endpoint used
 * as a cron target has to do its work on GET — not only on POST.
 */
export function cronRouteHandler(
  label: string,
  run: () => Promise<unknown>,
  errorMessage: string
) {
  return async function handler(request: NextRequest) {
    const auth = assertCronAuth(request, label)
    if (auth) return auth

    try {
      return NextResponse.json(await run())
    } catch (error) {
      console.error(`[${label}] Error:`, error)
      return NextResponse.json({ error: errorMessage }, { status: 500 })
    }
  }
}

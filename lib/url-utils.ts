/**
 * Get the application base URL with proper protocol
 * Handles VERCEL_URL which doesn't include the scheme
 * @throws Error if no valid base URL can be determined
 */
export function getBaseUrl(request: Request): string {
  // Prefer explicit app URL if set
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL
  }

  // Handle Vercel URL (without protocol)
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }

  // Fallback to request headers (with validation)
  const hostHeader = request.headers.get('x-forwarded-host') || request.headers.get('host')
  const host = hostHeader?.split(',')[0]?.trim()

  if (!host) {
    throw new Error(
      'Cannot determine base URL: NEXT_PUBLIC_APP_URL and VERCEL_URL are not set, and host header is missing'
    )
  }

  const forwardedProto = request.headers.get('x-forwarded-proto')
  const protoCandidate = forwardedProto?.split(',')[0]?.trim()?.toLowerCase()
  const proto = protoCandidate === 'http' || protoCandidate === 'https' ? protoCandidate : 'https'

  // Validate host/protocol combination and return normalized origin
  try {
    return new URL(`${proto}://${host}`).origin
  } catch {
    throw new Error(
      'Cannot determine base URL: request headers did not contain a valid host/protocol combination'
    )
  }
}

/**
 * Base URL for server-side jobs (cron) where there is no incoming request.
 * Prefer NEXT_PUBLIC_APP_URL in production.
 */
export function getCronBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`
  }
  throw new Error(
    'Cannot determine base URL for cron: set NEXT_PUBLIC_APP_URL (recommended) or VERCEL_URL'
  )
}

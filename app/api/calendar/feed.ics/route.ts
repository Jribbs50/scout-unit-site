import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { TROOP_TIMEZONE } from '@/lib/utils'
import { getSiteSetupState } from '@/lib/site-settings'

/** Escape text per RFC 5545 §3.3.11 (TEXT). */
function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/** Fold long lines to <=75 octets per RFC 5545 §3.1, using CRLF + single leading space. */
function foldIcsLine(line: string): string {
  if (line.length <= 75) return line
  const chunks: string[] = []
  let remaining = line
  chunks.push(remaining.slice(0, 75))
  remaining = remaining.slice(75)
  while (remaining.length > 0) {
    chunks.push(' ' + remaining.slice(0, 74))
    remaining = remaining.slice(74)
  }
  return chunks.join('\r\n')
}

/** Format a Date as YYYYMMDDTHHMMSSZ (UTC). */
function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  )
}

/**
 * Format a stored Date as YYYYMMDDTHHMMSS wall-clock (no Z).
 *
 * Event datetimes in this app are stored as wall-clock Central Time under a
 * UTC label (because `new Date("2026-08-19T19:00")` on Vercel's UTC server
 * yields `2026-08-19T19:00:00Z`). The whole UI reads them back the same way
 * via `toLocaleTimeString` with no `timeZone` option, so we mirror that here
 * and let TZID=America/Chicago on the DTSTART line tag them as Central.
 */
function formatIcsWallClock(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    String(date.getUTCFullYear()) +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds())
  )
}

/** Full VTIMEZONE block for America/Chicago with post-2007 US DST rules. */
const AMERICA_CHICAGO_VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:America/Chicago',
  'X-LIC-LOCATION:America/Chicago',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0600',
  'TZOFFSETTO:-0500',
  'TZNAME:CDT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0500',
  'TZOFFSETTO:-0600',
  'TZNAME:CST',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** How much past history the feed carries, so subscribers keep their event history. */
const HISTORY_YEARS = 1
/** How far ahead the feed goes, to keep it from growing without bound. */
const FUTURE_YEARS = 1

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const token = searchParams.get('token')

    if (!token) {
      return new NextResponse('Missing token', { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { calendarToken: token },
      select: { id: true, isActive: true },
    })

    if (!user) return new NextResponse('Invalid token', { status: 401 })
    if (!user.isActive) return new NextResponse('Account inactive', { status: 403 })

    // A subscribed calendar mirrors this feed: on every refresh the client makes
    // its copy match the file exactly, so anything missing here is DELETED from
    // the subscriber's calendar. Keep a year of history so past troop events stay
    // on their calendar instead of vanishing the night each one ends, and cap the
    // future at a year so the feed stays small.
    const now = new Date()

    const windowStart = new Date(now)
    windowStart.setFullYear(windowStart.getFullYear() - HISTORY_YEARS)

    const windowEnd = new Date(now)
    windowEnd.setFullYear(windowEnd.getFullYear() + FUTURE_YEARS)

    const events = await prisma.event.findMany({
      where: { startDatetime: { gte: windowStart, lte: windowEnd } },
      orderBy: { startDatetime: 'asc' },
    })

    const nowUtc = formatIcsUtc(new Date())
    const { settings } = await getSiteSetupState()
    const calendarHost = (() => {
      try {
        return new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://localhost').host
      } catch {
        return 'localhost'
      }
    })()

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      `PRODID:-//${settings.displayName}//Calendar Feed//EN`,
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:${settings.displayName} Events`,
      `X-WR-CALDESC:${settings.displayName} event calendar`,
      `X-WR-TIMEZONE:${TROOP_TIMEZONE}`,
      'X-PUBLISHED-TTL:PT1H',
      ...(TROOP_TIMEZONE === 'America/Chicago' ? AMERICA_CHICAGO_VTIMEZONE : []),
    ]

    for (const event of events) {
      const start = new Date(event.startDatetime)
      const end = event.endDatetime
        ? new Date(event.endDatetime)
        : new Date(start.getTime() + 60 * 60 * 1000)

      const eventLines: string[] = [
        'BEGIN:VEVENT',
        `UID:${event.id}@${calendarHost}`,
        `DTSTAMP:${nowUtc}`,
        `DTSTART;TZID=${TROOP_TIMEZONE}:${formatIcsWallClock(start)}`,
        `DTEND;TZID=${TROOP_TIMEZONE}:${formatIcsWallClock(end)}`,
        `SUMMARY:${escapeIcsText(event.title)}`,
      ]
      if (event.description) {
        eventLines.push(`DESCRIPTION:${escapeIcsText(event.description)}`)
      }
      if (event.locationText) {
        eventLines.push(`LOCATION:${escapeIcsText(event.locationText)}`)
      }
      if (event.category) {
        eventLines.push(`CATEGORIES:${escapeIcsText(event.category)}`)
      }
      eventLines.push('STATUS:CONFIRMED')
      eventLines.push('END:VEVENT')
      lines.push(...eventLines)
    }

    lines.push('END:VCALENDAR')

    const ics = lines.map(foldIcsLine).join('\r\n') + '\r\n'

    return new NextResponse(ics, {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="${settings.unitNumber ? `unit-${settings.unitNumber}` : 'unit'}-calendar.ics"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Calendar feed error:', error)
    return new NextResponse('Internal server error', { status: 500 })
  }
}

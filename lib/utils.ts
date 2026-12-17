import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    ...options,
  })
}

/**
 * Format a date-only value (like date of birth) without timezone conversion.
 * Use this for dates that should display exactly as stored (YYYY-MM-DD).
 */
export function formatDateOnly(dateString: string | null): string {
  if (!dateString) return ''
  // Parse YYYY-MM-DD directly without timezone shift
  const [year, month, day] = dateString.split('T')[0].split('-')
  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text
  return text.slice(0, length).trim() + '...'
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function generateVenmoLink(username: string, amount?: number, note?: string): string {
  const params = new URLSearchParams()
  if (amount) params.set('amount', amount.toString())
  if (note) params.set('note', note)
  const query = params.toString()
  return `https://venmo.com/${username}${query ? `?${query}` : ''}`
}

// Event category labels and utilities
export const eventCategoryLabels: Record<string, string> = {
  troop_meeting: 'Troop Meeting',
  patrol_meeting: 'Patrol Meeting',
  campout: 'Campout',
  committee_meeting: 'Committee Meeting',
  plc: 'PLC',
  court_of_honor: 'Court of Honor',
  service_project: 'Service Project',
  special_event: 'Special Event',
}

export function getEventCategoryLabel(category: string): string {
  return eventCategoryLabels[category] || category
}

export function isMultiDayEvent(startDate: Date | string, endDate: Date | string | null): boolean {
  if (!endDate) return false
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate
  // Compare dates only (not times)
  return start.toDateString() !== end.toDateString()
}

export function formatDateRange(startDate: Date | string, endDate: Date | string): string {
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate

  const startStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const endStr = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return `${startStr} → ${endStr}`
}

/** Unit timezone for calendar-day boundaries. Set UNIT_TIMEZONE (default America/Chicago). */
export const TROOP_TIMEZONE = process.env.UNIT_TIMEZONE || 'America/Chicago'

type ZonedParts = { year: number; month: number; day: number; hour: number; minute: number; second: number }

export function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0')

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  }
}

/** UTC instant for a wall-clock time in the given IANA timezone. */
function zonedLocalTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): Date {
  let guess = Date.UTC(year, month - 1, day, hour, minute, second)
  for (let i = 0; i < 3; i++) {
    const parts = getZonedParts(new Date(guess), timeZone)
    const asLocalMs = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
    const desiredMs = Date.UTC(year, month - 1, day, hour, minute, second)
    guess += desiredMs - asLocalMs
  }
  return new Date(guess)
}

/** Start of the troop-local calendar day containing `date`. */
export function getTroopStartOfDay(date: Date = new Date()): Date {
  const { year, month, day } = getZonedParts(date, TROOP_TIMEZONE)
  return zonedLocalTimeToUtc(year, month, day, 0, 0, 0, TROOP_TIMEZONE)
}

/**
 * Instant when an event leaves upcoming/current lists: midnight at the start of
 * the day after the event's last day (endDatetime, or startDatetime if no end).
 */
export function getEventActiveUntil(
  startDatetime: Date | string,
  endDatetime?: Date | string | null
): Date {
  const start = typeof startDatetime === 'string' ? new Date(startDatetime) : startDatetime
  const end =
    endDatetime == null
      ? start
      : typeof endDatetime === 'string'
        ? new Date(endDatetime)
        : endDatetime
  const last = end.getTime() >= start.getTime() ? end : start
  const { year, month, day } = getZonedParts(last, TROOP_TIMEZONE)
  // Next calendar day via UTC date math, then interpret as troop-local midnight
  const nextUtc = new Date(Date.UTC(year, month - 1, day + 1))
  return zonedLocalTimeToUtc(
    nextUtc.getUTCFullYear(),
    nextUtc.getUTCMonth() + 1,
    nextUtc.getUTCDate(),
    0,
    0,
    0,
    TROOP_TIMEZONE
  )
}

/** True while the event should still appear in upcoming/current calendar & event lists. */
export function isEventCurrentlyListed(
  startDatetime: Date | string,
  endDatetime?: Date | string | null,
  now: Date = new Date()
): boolean {
  return now.getTime() < getEventActiveUntil(startDatetime, endDatetime).getTime()
}

/** True once the event's start time has passed; RSVPs and payment choices lock at this point. */
export function hasEventStarted(startDatetime: Date | string, now: Date = new Date()): boolean {
  const start = typeof startDatetime === 'string' ? new Date(startDatetime) : startDatetime
  return now.getTime() >= start.getTime()
}

export function isEventPast(
  startDatetime: Date | string,
  endDatetime?: Date | string | null,
  now: Date = new Date()
): boolean {
  return !isEventCurrentlyListed(startDatetime, endDatetime, now)
}

/**
 * Prisma filter: events that should still show as upcoming/current
 * (through midnight after the last day of the event, troop-local).
 */
export function eventCurrentlyListedWhere(now: Date = new Date()) {
  const startOfToday = getTroopStartOfDay(now)
  return {
    OR: [
      { endDatetime: { gte: startOfToday } },
      { AND: [{ endDatetime: null }, { startDatetime: { gte: startOfToday } }] },
    ],
  }
}

/** Prisma filter: events that have moved to "past" (after midnight following last day). */
export function eventPastWhere(now: Date = new Date()) {
  const startOfToday = getTroopStartOfDay(now)
  return {
    OR: [
      { endDatetime: { lt: startOfToday } },
      { AND: [{ endDatetime: null }, { startDatetime: { lt: startOfToday } }] },
    ],
  }
}

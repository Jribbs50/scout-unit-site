export type UnitTypeValue = 'TROOP' | 'PACK'

/** Public identity for one deployed troop or pack site. */
export type SiteSettingsData = {
  unitType: UnitTypeValue
  unitNumber: string
  displayName: string
  unitLabel: string
  city: string
  state: string
  tagline: string
  accentColor: string
  meetingSchedule: string
  meetingTime: string
  meetingTimeNote: string
  meetingLocation: string
  meetingAddress: string
  leaderTitle: string
  leaderName: string
  councilName: string
  councilUrl: string
  charterOrganization: string
  facebookGroupUrl: string
  setupComplete: boolean
}

export const DEFAULT_ACCENT_COLOR = '#16a34a'
export const DEFAULT_TAGLINE = 'Adventure. Leadership. Service.'

export type SiteChrome = {
  displayName: string
  unitNumber: string
  unitLabel: string
  showEagle: boolean
  tagline: string
}

export function siteChrome(settings: SiteSettingsData): SiteChrome {
  return {
    displayName: settings.displayName,
    unitNumber: settings.unitNumber,
    unitLabel: settings.unitLabel,
    showEagle: settings.unitType !== 'PACK',
    tagline: settings.tagline,
  }
}

export function unitLabelFor(unitType: UnitTypeValue): string {
  return unitType === 'PACK' ? 'Pack' : 'Troop'
}

export function displayNameFor(unitType: UnitTypeValue, unitNumber: string): string {
  const number = unitNumber.trim()
  return number ? `${unitLabelFor(unitType)} ${number}` : unitLabelFor(unitType)
}

/** Empty identity used until the setup page is saved. */
export function blankSiteSettings(): SiteSettingsData {
  return {
    unitType: 'TROOP',
    unitNumber: '',
    displayName: 'Troop',
    unitLabel: 'Troop',
    city: '',
    state: '',
    tagline: DEFAULT_TAGLINE,
    accentColor: DEFAULT_ACCENT_COLOR,
    meetingSchedule: '',
    meetingTime: '',
    meetingTimeNote: '',
    meetingLocation: '',
    meetingAddress: '',
    leaderTitle: 'Scoutmaster',
    leaderName: '',
    councilName: '',
    councilUrl: '',
    charterOrganization: '',
    facebookGroupUrl: '',
    setupComplete: false,
  }
}

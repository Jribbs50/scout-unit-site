import { cache } from 'react'
import type { SiteSettings } from '@prisma/client'
import { prisma } from '@/lib/db'
import {
  blankSiteSettings,
  displayNameFor,
  unitLabelFor,
  type SiteSettingsData,
  type UnitTypeValue,
} from '@/lib/site-defaults'

export type SiteSetupState = {
  settings: SiteSettingsData
  hasRow: boolean
  needsSetup: boolean
}

export function isSetupRequired(): boolean {
  return process.env.SETUP_REQUIRED !== 'false'
}

export function mapSiteSettingsRow(row: SiteSettings): SiteSettingsData {
  const unitType = row.unitType as UnitTypeValue
  return {
    unitType,
    unitNumber: row.unitNumber,
    displayName: displayNameFor(unitType, row.unitNumber),
    unitLabel: unitLabelFor(unitType),
    city: row.city,
    state: row.state,
    tagline: row.tagline,
    accentColor: row.accentColor,
    meetingSchedule: row.meetingSchedule,
    meetingTime: row.meetingTime,
    meetingTimeNote: row.meetingTimeNote,
    meetingLocation: row.meetingLocation,
    meetingAddress: row.meetingAddress,
    leaderTitle: row.leaderTitle,
    leaderName: row.leaderName,
    councilName: row.councilName,
    councilUrl: row.councilUrl,
    charterOrganization: row.charterOrganization,
    facebookGroupUrl: row.facebookGroupUrl,
    setupComplete: row.setupComplete,
  }
}

/**
 * Resolved public identity for this deployment.
 * Until setup is saved, the site is blank and the layout opens /setup.
 * Set SETUP_REQUIRED=false only to close the wizard on purpose.
 */
export const getSiteSetupState = cache(async (): Promise<SiteSetupState> => {
  const setupRequired = isSetupRequired()
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: 'default' } })
    if (!row) {
      return {
        settings: blankSiteSettings(),
        hasRow: false,
        needsSetup: setupRequired,
      }
    }
    const settings = mapSiteSettingsRow(row)
    return {
      settings,
      hasRow: true,
      needsSetup: setupRequired && !row.setupComplete,
    }
  } catch (error) {
    const missingTable =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2021'
    if (!missingTable) console.error('Site settings lookup failed:', error)
    return {
      settings: blankSiteSettings(),
      hasRow: false,
      needsSetup: setupRequired,
    }
  }
})

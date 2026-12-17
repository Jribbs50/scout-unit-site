import { z } from 'zod'
import {
  displayNameFor,
  unitLabelFor,
  type SiteSettingsData,
  type UnitTypeValue,
} from '@/lib/site-defaults'

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), {
    message: 'Enter a full http or https link, or leave it blank',
  })

export const siteSettingsSchema = z.object({
  unitType: z.enum(['TROOP', 'PACK']),
  unitNumber: z
    .string()
    .trim()
    .min(1, 'Enter the unit number')
    .max(10)
    .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers, or a hyphen'),
  city: z.string().trim().min(1, 'Enter a city').max(80),
  state: z
    .string()
    .trim()
    .min(2, 'Enter a state')
    .max(20),
  tagline: z.string().trim().min(1, 'Enter a tagline').max(80),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Choose a color'),
  meetingSchedule: z.string().trim().min(1, 'Enter when you meet').max(200),
  meetingTime: z.string().trim().min(1, 'Enter the meeting time').max(80),
  meetingTimeNote: z.string().trim().max(120),
  meetingLocation: z.string().trim().min(1, 'Enter the meeting place').max(120),
  meetingAddress: z.string().trim().min(1, 'Enter the meeting address').max(200),
  leaderTitle: z.string().trim().min(1, 'Enter the leader title').max(40),
  leaderName: z.string().trim().min(1, 'Enter the leader name').max(80),
  councilName: z.string().trim().max(120),
  councilUrl: optionalUrl,
  charterOrganization: z.string().trim().max(120),
  facebookGroupUrl: optionalUrl,
})

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>

export const setupAccountSchema = z
  .object({
    adminName: z.string().trim().min(1, 'Enter the admin name').max(80),
    adminEmail: z.string().trim().email('Enter a valid email').max(200),
    adminPassword: z.string().min(8, 'Use at least 8 characters').max(200),
    adminPasswordConfirm: z.string(),
  })
  .refine((value) => value.adminPassword === value.adminPasswordConfirm, {
    message: 'Passwords do not match',
    path: ['adminPasswordConfirm'],
  })

export function toSiteSettingsData(input: SiteSettingsInput, setupComplete: boolean): SiteSettingsData {
  const unitType = input.unitType as UnitTypeValue
  return {
    ...input,
    unitType,
    accentColor: input.accentColor.toLowerCase(),
    displayName: displayNameFor(unitType, input.unitNumber),
    unitLabel: unitLabelFor(unitType),
    setupComplete,
  }
}

export function settingsToInput(settings: SiteSettingsData): SiteSettingsInput {
  return {
    unitType: settings.unitType,
    unitNumber: settings.unitNumber,
    city: settings.city,
    state: settings.state,
    tagline: settings.tagline,
    accentColor: settings.accentColor,
    meetingSchedule: settings.meetingSchedule,
    meetingTime: settings.meetingTime,
    meetingTimeNote: settings.meetingTimeNote,
    meetingLocation: settings.meetingLocation,
    meetingAddress: settings.meetingAddress,
    leaderTitle: settings.leaderTitle,
    leaderName: settings.leaderName,
    councilName: settings.councilName,
    councilUrl: settings.councilUrl,
    charterOrganization: settings.charterOrganization,
    facebookGroupUrl: settings.facebookGroupUrl,
  }
}

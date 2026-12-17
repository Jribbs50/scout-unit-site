'use server'

import bcrypt from 'bcryptjs'
import { revalidatePath } from 'next/cache'
import { UserRole } from '@prisma/client'
import { prisma } from '@/lib/db'
import { requireAdminLeader } from '@/lib/rbac-v2'
import { isSetupRequired } from '@/lib/site-settings'
import { setupAccountSchema, siteSettingsSchema, type SiteSettingsInput } from '@/lib/site-form'

export type SiteActionResult = { ok: true } | { ok: false; error: string }

function firstError(error: { formErrors: string[]; fieldErrors: Record<string, string[] | undefined> }): string {
  const field = Object.values(error.fieldErrors).find((messages) => messages && messages.length > 0)
  return field?.[0] || error.formErrors[0] || 'Check the form and try again.'
}

function settingsData(input: SiteSettingsInput, setupComplete: boolean) {
  return {
    unitType: input.unitType,
    unitNumber: input.unitNumber,
    city: input.city,
    state: input.state,
    tagline: input.tagline,
    accentColor: input.accentColor.toLowerCase(),
    meetingSchedule: input.meetingSchedule,
    meetingTime: input.meetingTime,
    meetingTimeNote: input.meetingTimeNote,
    meetingLocation: input.meetingLocation,
    meetingAddress: input.meetingAddress,
    leaderTitle: input.leaderTitle,
    leaderName: input.leaderName,
    councilName: input.councilName,
    councilUrl: input.councilUrl,
    charterOrganization: input.charterOrganization,
    facebookGroupUrl: input.facebookGroupUrl,
    setupComplete,
  }
}

export async function completeSiteSetup(payload: unknown): Promise<SiteActionResult> {
  if (!isSetupRequired()) {
    return { ok: false, error: 'Setup is not open on this site.' }
  }

  const existing = await prisma.siteSettings.findUnique({ where: { id: 'default' } })
  if (existing?.setupComplete) {
    return { ok: false, error: 'This site is already set up.' }
  }

  const memberCount = await prisma.user.count()
  if (memberCount > 0) {
    return {
      ok: false,
      error: 'This database already has member accounts. Use an empty database for a new unit.',
    }
  }

  const body = payload as { settings?: unknown; account?: unknown }
  const settingsResult = siteSettingsSchema.safeParse(body.settings)
  if (!settingsResult.success) return { ok: false, error: firstError(settingsResult.error.flatten()) }
  const accountResult = setupAccountSchema.safeParse(body.account)
  if (!accountResult.success) return { ok: false, error: firstError(accountResult.error.flatten()) }

  const email = accountResult.data.adminEmail.toLowerCase()
  const passwordHash = await bcrypt.hash(accountResult.data.adminPassword, 12)

  await prisma.$transaction(async (tx) => {
    await tx.siteSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...settingsData(settingsResult.data, true) },
      update: settingsData(settingsResult.data, true),
    })
    await tx.user.create({
      data: {
        email,
        passwordHash,
        displayName: accountResult.data.adminName,
        role: UserRole.leader,
        isActive: true,
        roles: { create: { role: 'ADMIN_LEADER' } },
      },
    })
  })

  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function updateSiteSettings(payload: unknown): Promise<SiteActionResult> {
  await requireAdminLeader()
  const settingsResult = siteSettingsSchema.safeParse(payload)
  if (!settingsResult.success) return { ok: false, error: firstError(settingsResult.error.flatten()) }

  await prisma.siteSettings.upsert({
    where: { id: 'default' },
    create: { id: 'default', ...settingsData(settingsResult.data, true) },
    update: settingsData(settingsResult.data, true),
  })

  revalidatePath('/', 'layout')
  return { ok: true }
}

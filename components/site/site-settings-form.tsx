'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { completeSiteSetup, updateSiteSettings } from '@/lib/site-actions'
import type { SiteSettingsInput } from '@/lib/site-form'

type FormState = SiteSettingsInput & {
  adminName: string
  adminEmail: string
  adminPassword: string
  adminPasswordConfirm: string
}

export function SiteSettingsForm({
  mode,
  initial,
}: {
  mode: 'setup' | 'edit'
  initial: SiteSettingsInput
}) {
  const router = useRouter()
  const [values, setValues] = useState<FormState>({
    ...initial,
    adminName: '',
    adminEmail: '',
    adminPassword: '',
    adminPasswordConfirm: '',
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function onUnitTypeChange(unitType: 'TROOP' | 'PACK') {
    setValues((current) => {
      let leaderTitle = current.leaderTitle
      if (unitType === 'PACK' && current.leaderTitle === 'Scoutmaster') leaderTitle = 'Cubmaster'
      if (unitType === 'TROOP' && current.leaderTitle === 'Cubmaster') leaderTitle = 'Scoutmaster'
      return { ...current, unitType, leaderTitle }
    })
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setPending(true)
    const settings: SiteSettingsInput = {
      unitType: values.unitType,
      unitNumber: values.unitNumber,
      city: values.city,
      state: values.state,
      tagline: values.tagline,
      accentColor: values.accentColor,
      meetingSchedule: values.meetingSchedule,
      meetingTime: values.meetingTime,
      meetingTimeNote: values.meetingTimeNote,
      meetingLocation: values.meetingLocation,
      meetingAddress: values.meetingAddress,
      leaderTitle: values.leaderTitle,
      leaderName: values.leaderName,
      councilName: values.councilName,
      councilUrl: values.councilUrl,
      charterOrganization: values.charterOrganization,
      facebookGroupUrl: values.facebookGroupUrl,
    }

    const result =
      mode === 'setup'
        ? await completeSiteSetup({
            settings,
            account: {
              adminName: values.adminName,
              adminEmail: values.adminEmail,
              adminPassword: values.adminPassword,
              adminPasswordConfirm: values.adminPasswordConfirm,
            },
          })
        : await updateSiteSettings(settings)

    setPending(false)
    if (!result.ok) {
      setError(result.error)
      return
    }

    if (mode === 'setup') {
      router.push('/login')
      return
    }

    toast.success('Site settings saved')
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900">Unit</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="label">Unit type</span>
            <select
              className="input"
              value={values.unitType}
              onChange={(event) => onUnitTypeChange(event.target.value as 'TROOP' | 'PACK')}
            >
              <option value="TROOP">Troop</option>
              <option value="PACK">Pack</option>
            </select>
          </label>
          <Input
            label="Unit number"
            value={values.unitNumber}
            onChange={(event) => setField('unitNumber', event.target.value)}
            placeholder="145"
            required
          />
          <Input
            label="City"
            value={values.city}
            onChange={(event) => setField('city', event.target.value)}
            placeholder="Chicago"
            required
          />
          <Input
            label="State"
            value={values.state}
            onChange={(event) => setField('state', event.target.value)}
            placeholder="IL"
            required
          />
        </div>
        <Input
          label="Tagline"
          value={values.tagline}
          onChange={(event) => setField('tagline', event.target.value)}
          required
        />
        <div className="flex items-end gap-3">
          <label className="block">
            <span className="label">Accent color</span>
            <input
              type="color"
              value={values.accentColor}
              onChange={(event) => setField('accentColor', event.target.value)}
              className="h-11 w-16 cursor-pointer rounded-lg border border-neutral-200 bg-white p-1"
              aria-label="Accent color"
            />
          </label>
          <Input
            label="Hex"
            value={values.accentColor}
            onChange={(event) => setField('accentColor', event.target.value)}
            pattern="^#[0-9a-fA-F]{6}$"
            required
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900">Meetings</h2>
        <Input
          label="When you meet"
          value={values.meetingSchedule}
          onChange={(event) => setField('meetingSchedule', event.target.value)}
          placeholder="Tuesdays, every week"
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Time"
            value={values.meetingTime}
            onChange={(event) => setField('meetingTime', event.target.value)}
            placeholder="7:00 PM - 8:30 PM"
            required
          />
          <Input
            label="Time note"
            value={values.meetingTimeNote}
            onChange={(event) => setField('meetingTimeNote', event.target.value)}
            placeholder="Arrive a few minutes early"
          />
        </div>
        <Input
          label="Place"
          value={values.meetingLocation}
          onChange={(event) => setField('meetingLocation', event.target.value)}
          required
        />
        <Input
          label="Address"
          value={values.meetingAddress}
          onChange={(event) => setField('meetingAddress', event.target.value)}
          required
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900">Leadership</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Leader title"
            value={values.leaderTitle}
            onChange={(event) => setField('leaderTitle', event.target.value)}
            required
          />
          <Input
            label="Leader name"
            value={values.leaderName}
            onChange={(event) => setField('leaderName', event.target.value)}
            required
          />
          <Input
            label="Charter organization"
            value={values.charterOrganization}
            onChange={(event) => setField('charterOrganization', event.target.value)}
          />
          <Input
            label="Council"
            value={values.councilName}
            onChange={(event) => setField('councilName', event.target.value)}
          />
        </div>
        <Input
          label="Council website"
          value={values.councilUrl}
          onChange={(event) => setField('councilUrl', event.target.value)}
          placeholder="https://"
        />
        <Input
          label="Facebook group link (optional)"
          value={values.facebookGroupUrl}
          onChange={(event) => setField('facebookGroupUrl', event.target.value)}
          placeholder="https://"
        />
      </section>

      {mode === 'setup' && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-neutral-900">First admin</h2>
          <p className="text-sm text-neutral-600">
            This person can sign in and manage the site. The password is saved for that account and is not emailed.
          </p>
          <Input
            label="Name"
            value={values.adminName}
            onChange={(event) => setField('adminName', event.target.value)}
            required
          />
          <Input
            label="Email"
            type="email"
            value={values.adminEmail}
            onChange={(event) => setField('adminEmail', event.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Password"
              type="password"
              value={values.adminPassword}
              onChange={(event) => setField('adminPassword', event.target.value)}
              minLength={8}
              required
            />
            <Input
              label="Confirm password"
              type="password"
              value={values.adminPasswordConfirm}
              onChange={(event) => setField('adminPasswordConfirm', event.target.value)}
              minLength={8}
              required
            />
          </div>
        </section>
      )}

      <Button type="submit" variant="scout" disabled={pending}>
        {pending ? 'Saving...' : mode === 'setup' ? 'Finish setup' : 'Save settings'}
      </Button>
    </form>
  )
}

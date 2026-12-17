import { Metadata } from 'next'
import { getSession } from '@/lib/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SlackInviteRequestTile } from '@/components/resources/slack-invite-request-tile'
import { BookOpen, ExternalLink, Facebook, DollarSign } from 'lucide-react'
import { getSiteSetupState } from '@/lib/site-settings'

export const metadata: Metadata = {
  title: 'Resources',
  description: 'Scouting resources and learning materials.',
}

const sharedResources = [
  {
    title: 'Scout Handbook',
    description: 'Official BSA Scout Handbook resources',
    url: 'https://www.scouting.org/resources/guide-to-advancement/',
    icon: BookOpen,
  },
  {
    title: 'Merit Badge Requirements',
    description: 'Current requirements for all merit badges',
    url: 'https://www.scouting.org/skills/merit-badges/',
    icon: BookOpen,
  },
  {
    title: 'Scoutbook',
    description: 'Track advancement and connect with your troop',
    url: 'https://www.scoutbook.com/',
    icon: ExternalLink,
  },
]

export default async function ResourcesPage() {
  const session = await getSession()
  if (!session) return null

  const { settings } = await getSiteSetupState()
  const venmoUsername = process.env.NEXT_PUBLIC_VENMO_USERNAME || ''
  const unitResources = [
    ...(settings.facebookGroupUrl
      ? [{
          title: 'Facebook Group',
          description: 'Join our private Facebook group',
          url: settings.facebookGroupUrl,
          icon: Facebook,
        }]
      : []),
    ...(venmoUsername
      ? [{
          title: 'Venmo Payment',
          description: `Pay ${settings.unitLabel.toLowerCase()} fees via Venmo`,
          url: `https://venmo.com/${venmoUsername}`,
          icon: DollarSign,
        }]
      : []),
  ]
  const externalResources = [
    ...(settings.councilUrl
      ? [{
          title: settings.councilName || 'Council',
          description: 'Our local Scouting council',
          url: settings.councilUrl,
          icon: ExternalLink,
        }]
      : []),
    ...sharedResources,
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Resources</h1>
        <p className="text-neutral-600 mt-1">
          Scouting resources, learning materials, and helpful links
        </p>
      </div>

      {/* Troop Resources */}
      <Card>
        <CardHeader>
          <CardTitle>{settings.displayName}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {unitResources.map((resource) => (
              <a
                key={resource.title}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center p-4 bg-neutral-50 hover:bg-neutral-100 rounded-xl transition-colors text-center group"
              >
                <resource.icon className="w-8 h-8 text-scout-600 mb-2" />
                <p className="font-medium text-neutral-900 group-hover:text-scout-600">
                  {resource.title}
                </p>
                <p className="text-sm text-neutral-500 mt-1">{resource.description}</p>
              </a>
            ))}
            {process.env.SLACK_INVITE_URL && <SlackInviteRequestTile />}
          </div>
        </CardContent>
      </Card>

      {/* External Resources */}
      <Card>
        <CardHeader>
          <CardTitle>Scouting Resources</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {externalResources.map((resource) => (
              <a
                key={resource.title}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center p-4 bg-neutral-50 hover:bg-neutral-100 rounded-xl transition-colors text-center group"
              >
                <resource.icon className="w-8 h-8 text-scout-600 mb-2" />
                <p className="font-medium text-neutral-900 group-hover:text-scout-600">
                  {resource.title}
                </p>
                <p className="text-sm text-neutral-500 mt-1">{resource.description}</p>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Advancement Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Advancement Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose-troop">
            <ul className="space-y-2 text-neutral-600">
              <li>Review requirements before each rank advancement</li>
              <li>Keep your Scout Handbook up to date with signatures</li>
              <li>Work on merit badges during camping trips</li>
              <li>Ask a leader if you have questions about requirements</li>
              <li>Log service hours promptly after each project</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

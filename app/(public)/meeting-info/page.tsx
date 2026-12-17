import { Metadata } from 'next'
import Link from 'next/link'
import { getSiteSetupState } from '@/lib/site-settings'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { MapPin, Clock, Calendar, Users, ArrowRight } from 'lucide-react'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'Meeting Info',
    description: `Find out when and where ${settings.displayName} meets. Visitors are always welcome.`,
  }
}

export default async function MeetingInfoPage() {
  const { settings } = await getSiteSetupState()

  return (
    <div>
      {/* Hero */}
      <section className="section bg-gradient-to-b from-neutral-50 to-white">
        <div className="container-wide">
          <div className="max-w-3xl">
            <h1 className="text-display-md md:text-display-lg font-bold text-neutral-900 mb-4">
              Meeting Information
            </h1>
            <p className="text-xl text-neutral-600">
              Come see what {settings.displayName} is all about. Visitors and prospective members are always
              welcome at our meetings.
            </p>
          </div>
        </div>
      </section>

      {/* Meeting Details */}
      <section className="section bg-white">
        <div className="container-wide">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Main Meeting Info */}
            <Card className="lg:col-span-1">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-neutral-900 mb-6">Weekly {settings.unitLabel} Meeting</h2>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-scout-100 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-6 h-6 text-scout-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900">When</h3>
                      <p className="text-neutral-600">{settings.meetingSchedule}</p>
                      <p className="text-neutral-500 text-sm">(Except holidays)</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-scout-100 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-6 h-6 text-scout-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900">Time</h3>
                      <p className="text-neutral-600">{settings.meetingTime}</p>
                      {settings.meetingTimeNote && (
                        <p className="text-neutral-500 text-sm">{settings.meetingTimeNote}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-scout-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-6 h-6 text-scout-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900">Location</h3>
                      <p className="text-neutral-600">{settings.meetingLocation}</p>
                      <p className="text-neutral-500 text-sm">{settings.meetingAddress}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* What to Expect */}
            <Card className="lg:col-span-1">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-neutral-900 mb-6">What to Expect</h2>

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-scout-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-neutral-700">
                        <strong>Opening Ceremony</strong> - Flags, Scout Oath and Law
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-scout-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-neutral-700">
                        <strong>Patrol Time</strong> - Scouts work in small groups
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-scout-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-neutral-700">
                        <strong>Skill Training</strong> - Hands-on learning activities
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-scout-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-neutral-700">
                        <strong>Games & Activities</strong> - Fun team challenges
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-scout-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-neutral-700">
                        <strong>Announcements</strong> - Upcoming events and news
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-4 bg-scout-50 rounded-xl">
                  <p className="text-sm text-scout-800">
                    <strong>Tip for visitors:</strong> Wear comfortable clothes and be ready to
                    participate. Parents are welcome to stay and observe.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Additional Info */}
      <section className="section bg-neutral-50">
        <div className="container-wide">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold text-neutral-900 mb-2">Age Requirement</h3>
                <p className="text-neutral-600">
                  {settings.unitType === 'PACK'
                    ? 'Cub Scouts in kindergarten through fifth grade'
                    : 'Boys ages 11-17, or who have completed 5th grade'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold text-neutral-900 mb-2">What to Bring</h3>
                <p className="text-neutral-600">Scout handbook, notebook, and a positive attitude</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold text-neutral-900 mb-2">Questions?</h3>
                <p className="text-neutral-600">Contact us before your visit if you have questions</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section bg-white">
        <div className="container-narrow text-center">
          <h2 className="text-display-sm font-bold text-neutral-900 mb-4">Ready to Visit?</h2>
          <p className="text-lg text-neutral-600 mb-8">
            {settings.meetingSchedule.toLowerCase().includes('wednesday')
              ? "We'd love to meet you and your scout. Drop by any Wednesday or contact us to schedule a visit."
              : "We'd love to meet you and your scout. Come to a meeting or contact us to schedule a visit."}
          </p>
          <Link href="/join">
            <Button variant="scout" size="lg">
              Get in Touch
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}

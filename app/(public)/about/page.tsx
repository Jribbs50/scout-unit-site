import { Metadata } from 'next'
import Link from 'next/link'
import { getSiteSetupState } from '@/lib/site-settings'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowRight, Target, Compass, Shield, Star, Mountain, Users, Heart } from 'lucide-react'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'About',
    description: `Learn about ${settings.displayName} - our mission, values, and commitment to developing young leaders through Scouting.`,
  }
}

const values = [
  {
    icon: Target,
    title: 'Our Mission',
    description:
      'To prepare young people to make ethical and moral choices over their lifetimes by instilling in them the values of the Scout Oath and Law.',
  },
  {
    icon: Compass,
    title: 'Our Method',
    description:
      'Youth-led, adult-guided adventures that develop self-reliance, leadership skills, and a commitment to service.',
  },
  {
    icon: Shield,
    title: 'Our Promise',
    description:
      'A safe, welcoming environment where every scout can grow, learn, and reach their full potential.',
  },
  {
    icon: Star,
    title: 'Our Legacy',
    description:
      'Building on decades of tradition while embracing new ideas and preparing scouts for the challenges ahead.',
  },
]

export default async function AboutPage() {
  const { settings } = await getSiteSetupState()
  const unitNoun = settings.unitType === 'PACK' ? 'Cub Scout pack' : 'scout troop'

  return (
    <div>
      {/* Hero */}
      <section className="section bg-gradient-to-b from-neutral-50 to-white">
        <div className="container-wide">
          <div className="max-w-3xl">
            <h1 className="text-display-md md:text-display-lg font-bold text-neutral-900 mb-6">
              Building Character,{' '}
              <span className="text-scout-600">One Scout at a Time</span>
            </h1>
            <p className="text-xl text-neutral-600 text-balance">
              {settings.displayName} is more than a {unitNoun}. We're a community of families dedicated to
              helping young people develop into responsible, caring citizens and capable leaders.
            </p>
          </div>
        </div>
      </section>

      {/* Adventure, Leadership, Service */}
      <section className="section bg-white">
        <div className="container-wide">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-14 h-14 rounded-2xl bg-scout-100 flex items-center justify-center mx-auto mb-4">
                  <Mountain className="w-7 h-7 text-scout-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Adventure</h3>
                <p className="text-neutral-600">
                  Camping trips, hiking, and outdoor skills that build confidence and create
                  lasting memories.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-14 h-14 rounded-2xl bg-scout-100 flex items-center justify-center mx-auto mb-4">
                  <Users className="w-7 h-7 text-scout-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Leadership</h3>
                <p className="text-neutral-600">
                  Youth-led activities that develop responsibility, communication, and teamwork
                  skills.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-14 h-14 rounded-2xl bg-scout-100 flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-7 h-7 text-scout-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Service</h3>
                <p className="text-neutral-600">
                  Community service projects that make a difference and teach the value of giving
                  back.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* BSA Affiliation */}
      <section className="section bg-scout-600 text-white">
        <div className="container-wide">
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12 mb-8 text-center md:text-left max-w-4xl mx-auto">
            <Image
              src="/images/bsa-fleur-de-lis.png"
              alt="Boy Scouts of America"
              width={110}
              height={110}
              className="flex-shrink-0"
            />
            <div className="flex flex-col items-center md:items-start">
              <Image
                src="/images/bsa-prepared-for-life.png"
                alt="Prepared. For Life."
                width={180}
                height={40}
                className="mb-4 brightness-0 invert"
              />
              <p className="text-lg text-scout-100">
                {settings.displayName} is chartered through Scouting America — the nation's foremost youth
                development organization. Since 1910, Scouting has helped millions of young people
                discover their potential and become prepared for life.
              </p>
            </div>
          </div>

          {/* Troop Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-scout-500 pt-8 max-w-4xl mx-auto">
            <div className="text-center">
              <h3 className="text-sm font-semibold text-scout-200 uppercase tracking-wide mb-2">
                Charter Organization
              </h3>
              <p className="text-lg font-medium">{settings.charterOrganization || 'Our charter organization'}</p>
            </div>
            <div className="text-center">
              <h3 className="text-sm font-semibold text-scout-200 uppercase tracking-wide mb-2">
                Council
              </h3>
              {settings.councilUrl ? (
              <a
                href={settings.councilUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lg font-medium hover:text-scout-100 transition-colors inline-flex items-center gap-1"
              >
                {settings.councilName || 'Our council'}
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
              ) : (
                <p className="text-lg font-medium">{settings.councilName || 'Our council'}</p>
              )}
            </div>
            <div className="text-center">
              <h3 className="text-sm font-semibold text-scout-200 uppercase tracking-wide mb-2">
                {settings.leaderTitle}
              </h3>
              <p className="text-lg font-medium">{settings.leaderName}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Grid */}
      <section className="section bg-neutral-50">
        <div className="container-wide">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {values.map((value) => (
              <Card key={value.title}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-scout-100 flex items-center justify-center flex-shrink-0">
                      <value.icon className="w-6 h-6 text-scout-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-neutral-900 mb-2">
                        {value.title}
                      </h3>
                      <p className="text-neutral-600">{value.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Scout Oath and Law */}
      <section className="section bg-neutral-50">
        <div className="container-wide">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
            {/* Scout Oath */}
            <div>
              <h2 className="text-display-sm font-bold text-neutral-900 mb-6">The Scout Oath</h2>
              <blockquote className="text-xl text-neutral-700 border-l-4 border-scout-500 pl-6 italic">
                On my honor I will do my best to do my duty to God and my country and to obey the
                Scout Law; to help other people at all times; to keep myself physically strong,
                mentally awake, and morally straight.
              </blockquote>
            </div>

            {/* Scout Law */}
            <div>
              <h2 className="text-display-sm font-bold text-neutral-900 mb-6">The Scout Law</h2>
              <p className="text-lg text-neutral-700">A Scout is:</p>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  'Trustworthy',
                  'Loyal',
                  'Helpful',
                  'Friendly',
                  'Courteous',
                  'Kind',
                  'Obedient',
                  'Cheerful',
                  'Thrifty',
                  'Brave',
                  'Clean',
                  'Reverent',
                ].map((trait) => (
                  <div
                    key={trait}
                    className="px-4 py-2 bg-white rounded-xl text-center font-medium text-neutral-700 shadow-sm"
                  >
                    {trait}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Offer */}
      <section className="section bg-white">
        <div className="container-wide">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h2 className="text-display-sm md:text-display-md font-bold text-neutral-900 mb-4">
              What We Offer
            </h2>
            <p className="text-lg text-neutral-600">
              Our program is designed to challenge and inspire scouts at every stage of their
              journey.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-xl font-semibold text-neutral-900 mb-3">
                  Outdoor Adventures
                </h3>
                <ul className="space-y-2 text-neutral-600">
                  <li>Monthly camping trips</li>
                  <li>Summer camp</li>
                  <li>High adventure treks</li>
                  <li>Hiking and backpacking</li>
                  <li>Water activities</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <h3 className="text-xl font-semibold text-neutral-900 mb-3">Skill Building</h3>
                <ul className="space-y-2 text-neutral-600">
                  <li>Wilderness survival</li>
                  <li>First aid and safety</li>
                  <li>Navigation and orienteering</li>
                  <li>Cooking and meal planning</li>
                  <li>Merit badge classes</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <h3 className="text-xl font-semibold text-neutral-900 mb-3">
                  Leadership Development
                </h3>
                <ul className="space-y-2 text-neutral-600">
                  <li>Patrol leadership</li>
                  <li>Troop positions</li>
                  <li>Service projects</li>
                  <li>Public speaking</li>
                  <li>Team building</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section bg-scout-600 text-white">
        <div className="container-narrow text-center">
          <h2 className="text-display-sm md:text-display-md font-bold mb-4">
            Join Our Troop Family
          </h2>
          <p className="text-xl text-scout-100 mb-8">
            Whether your scout is just starting out or looking for a new troop, we'd love to meet
            you.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/join">
              <Button
                variant="secondary"
                size="lg"
                className="bg-white text-scout-700 hover:bg-scout-50 w-full sm:w-auto"
              >
                Contact Us
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/meeting-info">
              <Button
                variant="outline"
                size="lg"
                className="border-white text-white hover:bg-white hover:text-scout-700 w-full sm:w-auto"
              >
                Visit a Meeting
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

import { Metadata } from 'next'
import { JoinForm } from './join-form'
import { getSiteSetupState } from '@/lib/site-settings'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle } from 'lucide-react'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'Join Us',
    description: `Interested in joining ${settings.displayName}? Get in touch with us today.`,
  }
}

const benefits = [
  'Monthly camping trips and outdoor adventures',
  'Leadership development opportunities',
  'Community service projects',
  'Merit badge classes and advancement',
  'Summer camp and high adventure trips',
  'Lifelong friendships and memories',
]

export default async function JoinPage() {
  const { settings } = await getSiteSetupState()

  return (
    <div>
      {/* Hero */}
      <section className="section bg-gradient-to-b from-scout-50 to-white">
        <div className="container-wide">
          <div className="max-w-3xl">
            <h1 className="text-display-md md:text-display-lg font-bold text-neutral-900 mb-4">
              Join {settings.displayName}
            </h1>
            <p className="text-xl text-neutral-600">
              Ready to start your Scouting adventure? Fill out the form below and we'll be in
              touch to answer your questions and invite you to a meeting.
            </p>
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section className="section bg-white">
        <div className="container-wide">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Get in Touch</h2>
              <JoinForm unitName={settings.displayName} />
            </div>

            {/* Benefits */}
            <div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Why Join {settings.displayName}?</h2>
              <Card>
                <CardContent className="p-6">
                  <ul className="space-y-4">
                    {benefits.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-scout-600 flex-shrink-0 mt-0.5" />
                        <span className="text-neutral-700">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <div className="mt-8 p-6 bg-neutral-50 rounded-2xl">
                <h3 className="font-semibold text-neutral-900 mb-2">Who Can Join?</h3>
                <p className="text-neutral-600 mb-4">
                  Boys who are 11-17 years old, or who have completed the fifth grade and are at
                  least 10 years old, or who have earned the Arrow of Light Award and are at least
                  10 years old.
                </p>
                <h3 className="font-semibold text-neutral-900 mb-2">What Does It Cost?</h3>
                <p className="text-neutral-600">
                  Annual registration fees cover BSA insurance and program materials. Trip costs
                  vary and are announced in advance. Financial assistance is available.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

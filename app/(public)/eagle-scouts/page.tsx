import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { Card, CardContent } from '@/components/ui/card'
import { Award } from 'lucide-react'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { EagleAdminControls } from '@/components/eagle-scouts/eagle-admin-controls'
import { EagleIcon } from '@/components/icons/eagle-icon'
import { getSiteSetupState } from '@/lib/site-settings'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'Eagle Scouts',
    description: `Honoring the Eagle Scouts of ${settings.displayName} who have achieved Scouting's highest rank.`,
  }
}

async function getEagleScouts() {
  try {
    return await prisma.eagleScout.findMany({
      orderBy: { year: 'desc' },
    })
  } catch {
    return []
  }
}

export default async function EagleScoutsPage() {
  const { settings } = await getSiteSetupState()
  if (settings.unitType === 'PACK') redirect('/')

  const [eagles, session] = await Promise.all([getEagleScouts(), getSession()])

  // Check if user is a leader using RBAC v2
  let isAdmin = false
  if (session?.user?.id) {
    const roles = await getUserRoles(session.user.id)
    isAdmin = isLeader(roles)
  }

  // Group by decade
  const eaglesByDecade = eagles.reduce(
    (acc, eagle) => {
      const decade = Math.floor(eagle.year / 10) * 10
      const decadeLabel = `${decade}s`
      if (!acc[decadeLabel]) {
        acc[decadeLabel] = []
      }
      acc[decadeLabel].push(eagle)
      return acc
    },
    {} as Record<string, typeof eagles>
  )

  return (
    <div>
      {/* Hero */}
      <section className="section bg-gradient-to-b from-scout-50 to-white">
        <div className="container-wide">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-20 h-20 rounded-2xl bg-scout-100 flex items-center justify-center mx-auto mb-6">
              <Award className="w-10 h-10 text-scout-600" />
            </div>
            <h1 className="text-display-md md:text-display-lg font-bold text-neutral-900 mb-4">
              Eagle Scouts
            </h1>
            <p className="text-xl text-neutral-600">
              Celebrating the dedication, leadership, and service of {settings.displayName} scouts who have
              earned Scouting's highest rank.
            </p>
          </div>
        </div>
      </section>

      {/* About Eagle Rank */}
      <section className="section bg-white">
        <div className="container-narrow">
          <div className="bg-neutral-50 rounded-3xl p-8 text-center">
            <p className="text-lg text-neutral-700">
              The rank of Eagle Scout requires demonstrating leadership, community service, and
              mastery of Scouting skills. Only about 4% of Scouts achieve this prestigious rank,
              making it a testament to years of hard work and dedication.
            </p>
          </div>
        </div>
      </section>

      {/* Eagle Scout List */}
      <section className="section bg-neutral-50">
        <div className="container-wide">
          {eagles.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <img
                  src="/images/bsa-eagle-logo.png"
                  alt="BSA Eagle Scout"
                  className="w-24 h-24 mx-auto mb-4 opacity-30"
                />
                <h3 className="text-lg font-medium text-neutral-900 mb-2">No Eagle Scouts yet</h3>
                <p className="text-neutral-600">Check back as our scouts achieve this rank.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-16">
              {Object.entries(eaglesByDecade).map(([decade, decadeEagles]) => (
                <div key={decade}>
                  <h2 className="text-2xl font-bold text-neutral-900 mb-8 text-center">
                    {decade}
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                    {decadeEagles.map((eagle) => (
                      <div key={eagle.id} className="text-center">
                        {eagle.photoUrl ? (
                          <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden mx-auto mb-4 bg-neutral-200">
                            <img
                              src={eagle.photoUrl}
                              alt={eagle.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <img
                            src="/images/bsa-eagle-logo.png"
                            alt="BSA Eagle Scout"
                            className="w-24 h-24 md:w-28 md:h-28 mx-auto mb-4"
                          />
                        )}
                        <h3 className="font-semibold text-neutral-900">{eagle.name}</h3>
                        <p className="text-sm text-neutral-500">{eagle.year}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Admin controls for Eagle Scout photos */}
      {isAdmin && <EagleAdminControls eagles={eagles} />}
    </div>
  )
}

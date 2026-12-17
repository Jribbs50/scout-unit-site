import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, Mountain, Users, Heart, Calendar, Award } from 'lucide-react'
import { prisma } from '@/lib/db'
import { formatDate, getEventCategoryLabel, eventCurrentlyListedWhere } from '@/lib/utils'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { HeroSlideshow } from '@/components/hero/hero-slideshow'
import { HeroAdminControls } from '@/components/hero/hero-admin-controls'
import { getSiteSetupState } from '@/lib/site-settings'

async function getUpcomingEvents() {
  try {
    return await prisma.event.findMany({
      where: {
        visibility: 'public',
        ...eventCurrentlyListedWhere(),
      },
      orderBy: { startDatetime: 'asc' },
      take: 3,
    })
  } catch {
    return []
  }
}

async function getRecentNews() {
  try {
    return await prisma.newsPost.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 3,
      include: { author: { select: { displayName: true } } },
    })
  } catch {
    return []
  }
}

async function getHeroImages() {
  try {
    return await prisma.heroImage.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    })
  } catch {
    return []
  }
}

async function getAllHeroImages() {
  try {
    return await prisma.heroImage.findMany({
      orderBy: { sortOrder: 'asc' },
    })
  } catch {
    return []
  }
}

export default async function HomePage() {
  const { settings } = await getSiteSetupState()
  const [events, news, heroImages, allHeroImages, session] = await Promise.all([
    getUpcomingEvents(),
    getRecentNews(),
    getHeroImages(),
    getAllHeroImages(),
    getSession(),
  ])

  // Check if user is a leader using RBAC v2
  let isAdmin = false
  if (session?.user?.id) {
    const roles = await getUserRoles(session.user.id)
    isAdmin = isLeader(roles)
  }

  return (
    <div>
      {/* Hero Section */}
      <HeroSlideshow images={heroImages} fallbackAlt={settings.displayName}>
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="scout" className="mb-6 bg-white/90 text-scout-700">
            Serving Our Community
          </Badge>
          <h1 className="text-display-lg md:text-display-xl font-bold text-white mb-6 text-balance drop-shadow-lg">
            {heroImages.length === 0 ? settings.displayName : 'Adventure Forever!'}
          </h1>
          <p className="text-xl md:text-2xl text-white/90 mb-10 max-w-2xl mx-auto text-balance drop-shadow">
            {heroImages.length === 0
              ? settings.tagline
              : `Join ${settings.displayName} for outdoor adventures, leadership development, and opportunities to serve your community.`}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/join">
              <Button variant="scout" size="lg" className="w-full sm:w-auto">
                Join {settings.displayName}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/about">
              <Button variant="outline" size="lg" className="w-full sm:w-auto bg-white/90 hover:bg-white">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </HeroSlideshow>

      {/* Admin controls for hero images */}
      {isAdmin && <HeroAdminControls images={allHeroImages} />}

      {/* BSA Branding Strip */}
      <section className="bg-white border-b border-neutral-100 py-5">
        <div className="container-wide flex flex-wrap items-center justify-center gap-4 md:gap-8">
          <Image
            src="/images/bsa-fleur-de-lis.png"
            alt="Boy Scouts of America"
            width={44}
            height={44}
          />
          <div className="h-6 w-px bg-neutral-200 hidden sm:block" />
          <p className="text-neutral-600 text-sm font-medium">Proudly part of Scouting America</p>
          <div className="h-6 w-px bg-neutral-200 hidden md:block" />
          <Image
            src="/images/bsa-prepared-for-life.png"
            alt="Prepared. For Life."
            width={120}
            height={26}
            className="hidden md:block opacity-80"
          />
        </div>
      </section>

      {/* Recent News */}
      {news.length > 0 && (
        <section className="section bg-neutral-50">
          <div className="container-wide">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-display-sm font-bold text-neutral-900">Latest News</h2>
                <p className="text-neutral-600 mt-2">Stay updated with troop activities</p>
              </div>
              <Link href="/news" className="hidden sm:block">
                <Button variant="ghost">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {news.map((post) => (
                <Link key={post.id} href={`/news/${post.slug}`}>
                  <Card interactive className="h-full">
                    {post.heroImageUrl && (
                      <div className="aspect-video bg-neutral-100 rounded-2xl mb-4 overflow-hidden">
                        <img
                          src={post.heroImageUrl}
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardContent className={post.heroImageUrl ? 'pt-0' : ''}>
                      <Badge variant="default" className="mb-3 capitalize">
                        {post.category.replace('_', ' ')}
                      </Badge>
                      <h3 className="text-lg font-semibold text-neutral-900 mb-2">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="text-neutral-600 text-sm line-clamp-2">{post.excerpt}</p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            <Link href="/news" className="sm:hidden mt-6 block">
              <Button variant="secondary" className="w-full">
                View All News
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="section bg-white">
          <div className="container-wide">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-display-sm font-bold text-neutral-900">Upcoming Events</h2>
                <p className="text-neutral-600 mt-2">Join us for our next adventure</p>
              </div>
              <Link href="/calendar" className="hidden sm:block">
                <Button variant="ghost">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {events.map((event) => (
                <Card key={event.id} interactive>
                  <CardContent>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 text-sm text-scout-600">
                        <Calendar className="h-4 w-4" />
                        {formatDate(event.startDatetime, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                      <Badge variant={event.category as any}>
                        {getEventCategoryLabel(event.category)}
                      </Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-900">
                      {event.title}
                    </h3>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Link href="/calendar" className="sm:hidden mt-6 block">
              <Button variant="secondary" className="w-full">
                View All Events
              </Button>
            </Link>
          </div>
        </section>
      )}

      {settings.unitType !== 'PACK' && (
      <section className="section bg-gradient-to-b from-scout-600 to-scout-700 text-white">
        <div className="container-wide text-center">
          <Award className="w-16 h-16 mx-auto mb-6 text-scout-200" />
          <h2 className="text-display-sm md:text-display-md font-bold mb-4">
            The Journey to Eagle Scout
          </h2>
          <p className="text-xl text-scout-100 max-w-2xl mx-auto mb-8">
            {settings.displayName} has a proud tradition of developing Eagle Scouts. Discover the scouts who have
            achieved Scouting's highest rank.
          </p>
          <Link href="/eagle-scouts">
            <Button
              variant="secondary"
              size="lg"
              className="bg-white text-scout-700 hover:bg-scout-50"
            >
              View Our Eagles
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
      )}

      {/* Join CTA */}
      <section className="section bg-white">
        <div className="container-narrow text-center">
          <h2 className="text-display-sm md:text-display-md font-bold text-neutral-900 mb-4">
            Ready to Start Your Adventure?
          </h2>
          <p className="text-xl text-neutral-600 mb-8">
            Join {settings.displayName} and be part of something bigger. We welcome scouts of all experience
            levels.
          </p>
          <Link href="/join">
            <Button variant="scout" size="lg">
              Get Started Today
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}

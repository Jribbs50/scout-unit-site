import Link from 'next/link'
import Image from 'next/image'
import type { SiteChrome } from '@/lib/site-defaults'

const footerLinks = {
  troop: [
    { href: '/about', label: 'About Us' },
    { href: '/calendar', label: 'Calendar' },
    { href: '/news', label: 'News' },
    { href: '/eagle-scouts', label: 'Eagle Scouts' },
  ],
  resources: [
    { href: '/meeting-info', label: 'Meeting Info' },
    { href: '/join', label: 'Join Us' },
    { href: '/login', label: 'Member Login' },
  ],
}

export function Footer({ displayName, unitNumber, unitLabel, showEagle, tagline }: SiteChrome) {
  const currentYear = new Date().getFullYear()
  const troopLinks = footerLinks.troop.filter((link) => showEagle || link.href !== '/eagle-scouts')

  return (
    <footer className="bg-neutral-50 border-t border-neutral-100">
      <div className="container-wide py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2 font-semibold text-lg mb-4">
              <Image
                src="/images/bsa-fleur-de-lis.png"
                alt="BSA"
                width={32}
                height={32}
                className="flex-shrink-0"
              />
              <div
                className={`w-8 h-8 rounded-full bg-scout-600 flex items-center justify-center text-white font-bold ${
                  unitNumber.length > 2 ? 'text-[10px]' : 'text-sm'
                }`}
              >
                {unitNumber}
              </div>
              <span>{displayName}</span>
            </Link>
            <p className="text-neutral-600 text-sm max-w-md mb-4">
              {tagline} Building character and skills in young people through the Scouting program.
            </p>
            <div className="flex items-center gap-3">
              <Image
                src="/images/bsa-prepared-for-life.png"
                alt="Prepared. For Life."
                width={130}
                height={28}
                className="opacity-70"
              />
            </div>
            <p className="text-neutral-500 text-xs mt-2">A Scouting America Chartered {unitLabel}</p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold text-neutral-900 mb-4">{unitLabel}</h4>
            <ul className="space-y-3">
              {troopLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-neutral-900 mb-4">Resources</h4>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-neutral-200">
          <p className="text-sm text-neutral-500 text-center">
            &copy; {currentYear} {displayName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

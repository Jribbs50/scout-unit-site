import { Header } from '@/components/navigation/header'
import { Footer } from '@/components/navigation/footer'
import { siteChrome } from '@/lib/site-defaults'
import { getSiteSetupState } from '@/lib/site-settings'

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { settings } = await getSiteSetupState()
  const chrome = siteChrome(settings)

  return (
    <div className="min-h-screen flex flex-col">
      <Header {...chrome} />
      <main className="flex-1">{children}</main>
      <Footer {...chrome} />
    </div>
  )
}

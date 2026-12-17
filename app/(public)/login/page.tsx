import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { LoginForm } from './login-form'
import Link from 'next/link'
import { getSiteSetupState } from '@/lib/site-settings'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'Sign In',
    description: `Sign in to the ${settings.displayName} member portal.`,
  }
}

export default async function LoginPage() {
  const { settings } = await getSiteSetupState()
  const session = await getSession()

  if (session) {
    redirect('/app')
  }

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 font-semibold text-xl mb-6">
            <div
              className={`w-10 h-10 rounded-full bg-scout-600 flex items-center justify-center text-white font-bold ${
                settings.unitNumber.length > 2 ? 'text-[10px]' : 'text-sm'
              }`}
            >
              {settings.unitNumber}
            </div>
            <span>{settings.displayName}</span>
          </Link>
          <h1 className="text-2xl font-bold text-neutral-900 mb-2">Welcome back</h1>
          <p className="text-neutral-600">Sign in to access the member portal</p>
        </div>

        <div className="bg-white rounded-3xl shadow-card p-8">
          <LoginForm />
        </div>

        <p className="text-center text-sm text-neutral-500 mt-6">
          New to {settings.displayName}?{' '}
          <Link href="/join" className="text-scout-600 font-medium hover:underline">
            Get in touch
          </Link>
        </p>
      </div>
    </div>
  )
}

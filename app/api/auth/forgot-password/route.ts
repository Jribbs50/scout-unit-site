/**
 * POST /api/auth/forgot-password
 * Send password reset email
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { sendPasswordResetEmail } from '@/lib/email'
import { getBaseUrl } from '@/lib/url-utils'
import crypto from 'crypto'
import { z } from 'zod'

const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email is required'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = forgotPasswordSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Valid email is required' },
        { status: 400 }
      )
    }

    const { email } = validation.data

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { person: true },
    })

    // Don't reveal if email exists or not (security best practice)
    if (!user || !user.isActive) {
      return NextResponse.json({
        success: true,
        message: 'If that email exists, a reset link has been sent',
      })
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex')
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Hash the token before storage (security best practice)
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex')

    // Store hashed token in VerificationToken table
    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token: tokenHash,
        expires: resetTokenExpiry,
      },
    })

    // Send reset email
    const baseUrl = getBaseUrl(request)
    const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`

    const recipientName = user.person?.firstName || user.displayName || 'User'

    await sendPasswordResetEmail({
      to: user.email,
      recipientName,
      resetUrl,
    })

    return NextResponse.json({
      success: true,
      message: 'If that email exists, a reset link has been sent',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}

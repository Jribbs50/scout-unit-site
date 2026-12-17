import { NextRequest, NextResponse } from 'next/server'
import { contactSchema } from '@/lib/validations'
import { prisma } from '@/lib/db'
import { ZodError } from 'zod'
import { sendContactMessageNotification } from '@/lib/email'
import { getBaseUrl } from '@/lib/url-utils'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate the input
    const validatedData = contactSchema.parse(body)

    // Create the contact message in the database
    const message = await prisma.contactMessage.create({
      data: {
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone || null,
        scoutName: validatedData.scoutName || null,
        scoutAge: validatedData.scoutAge || null,
        message: validatedData.message,
        responded: false,
      },
    })

    // Send email notifications to admin leaders (in background)
    const baseUrl = getBaseUrl(req)
    const messagesUrl = `${baseUrl}/admin/messages`

    // Get all admin leaders
    const adminLeaders = await prisma.user.findMany({
      where: {
        isActive: true,
        roles: {
          some: {
            role: 'ADMIN_LEADER',
          },
        },
      },
      select: {
        email: true,
      },
    })

    // Send emails with rate limiting (1 second delay between each)
    adminLeaders.forEach((admin, index) => {
      setTimeout(() => {
        sendContactMessageNotification({
          to: admin.email,
          senderName: validatedData.name,
          senderEmail: validatedData.email,
          senderPhone: validatedData.phone,
          scoutName: validatedData.scoutName,
          scoutAge: validatedData.scoutAge ? Number(validatedData.scoutAge) : undefined,
          message: validatedData.message,
          messagesUrl,
        }).catch((err) => {
          console.error(`Failed to send contact notification to ${admin.email}:`, err)
        })
      }, index * 1000) // 1 second delay between each email
    })

    console.log(`Contact message received. Notifying ${adminLeaders.length} admin leaders.`)

    return NextResponse.json(
      { success: true, messageId: message.id },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof ZodError) {
      console.error('Validation error:', error.errors)
      return NextResponse.json(
        { error: 'Invalid form data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Contact form error:', error)
    return NextResponse.json(
      { error: 'Failed to submit contact form' },
      { status: 500 }
    )
  }
}

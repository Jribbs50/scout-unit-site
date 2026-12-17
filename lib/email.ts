/**
 * Email utility functions using Resend
 */

import { Resend } from 'resend'
import { getSiteSetupState } from '@/lib/site-settings'

const resend = new Resend(process.env.RESEND_API_KEY)

/**
 * Extract just the bare email address from an EMAIL_FROM env value.
 * Accepts "user@host", "user@host", or "Display <user@host>".
 */
function extractEmailAddress(fromEnv: string): string {
  const angleMatch = fromEnv.match(/<([^>]+)>/)
  if (angleMatch) return angleMatch[1].trim()
  return fromEnv.trim()
}

const FROM_ADDRESS = extractEmailAddress(process.env.EMAIL_FROM || 'onboarding@resend.dev')

async function getEmailBrand() {
  const { settings } = await getSiteSetupState()
  const name = process.env.EMAIL_FROM_NAME || settings.displayName
  return {
    name,
    tagline: settings.tagline,
    from: `${name} <${FROM_ADDRESS}>`,
  }
}

/**
 * Send invitation email with account setup link
 */
export async function sendInviteEmail({
  to,
  recipientName,
  familyName,
  inviteUrl,
  memberType,
}: {
  to: string
  recipientName: string
  familyName: string
  inviteUrl: string
  memberType: 'SCOUT' | 'ADULT'
}) {
  const brand = await getEmailBrand()
  const roleLabel = memberType === 'SCOUT' ? 'Scout' : 'Parent/Leader'

  try {
    const { data, error } = await resend.emails.send({
      from: brand.from,
      to: [to.toLowerCase()], // Ensure lowercase for Resend matching
      subject: `Welcome to ${brand.name} - Set Up Your Account`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">${brand.name}</h1>
              <p style="color: #e0e7ff; margin: 10px 0 0 0;">${brand.tagline}</p>
            </div>

            <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <h2 style="color: #1e3a8a; margin-top: 0;">Welcome, ${recipientName}!</h2>

              <p>You've been invited to join <strong>${familyName}</strong> in ${brand.name} as a <strong>${roleLabel}</strong>.</p>

              <p>To complete your registration and set up your account, please click the button below:</p>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${inviteUrl}"
                   style="display: inline-block; background: #3b82f6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  Set Up My Account
                </a>
              </div>

              <p style="font-size: 14px; color: #6b7280;">Or copy and paste this link into your browser:</p>
              <p style="font-size: 13px; color: #3b82f6; word-break: break-all; background: #f3f4f6; padding: 10px; border-radius: 4px;">
                ${inviteUrl}
              </p>

              <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280;">
                <strong>This invitation will expire in 7 days.</strong><br>
                If you have any questions, please contact your troop leadership.
              </p>
            </div>

            <div style="text-align: center; padding: 20px; font-size: 12px; color: #9ca3af;">
              <p>© ${new Date().getFullYear()} ${brand.name}. All rights reserved.</p>
            </div>
          </body>
        </html>
      `,
    })

    if (error) {
      console.error('Failed to send invite email:', error)
      return { success: false, error }
    }

    console.log('Invite email sent successfully:', data)
    return { success: true, data }
  } catch (error) {
    console.error('Error sending invite email:', error)
    return { success: false, error }
  }
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail({
  to,
  recipientName,
  resetUrl,
}: {
  to: string
  recipientName: string
  resetUrl: string
}) {
  const brand = await getEmailBrand()
  try {
    const { data, error } = await resend.emails.send({
      from: brand.from,
      to: [to.toLowerCase()], // Ensure lowercase for Resend matching
      subject: `Reset Your ${brand.name} Password`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">${brand.name}</h1>
              <p style="color: #e0e7ff; margin: 10px 0 0 0;">Password Reset Request</p>
            </div>

            <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <h2 style="color: #1e3a8a; margin-top: 0;">Hi ${recipientName},</h2>

              <p>We received a request to reset your password. Click the button below to create a new password:</p>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}"
                   style="display: inline-block; background: #3b82f6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  Reset My Password
                </a>
              </div>

              <p style="font-size: 14px; color: #6b7280;">Or copy and paste this link into your browser:</p>
              <p style="font-size: 13px; color: #3b82f6; word-break: break-all; background: #f3f4f6; padding: 10px; border-radius: 4px;">
                ${resetUrl}
              </p>

              <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280;">
                <strong>This link will expire in 1 hour.</strong><br>
                If you didn't request this password reset, you can safely ignore this email.
              </p>
            </div>

            <div style="text-align: center; padding: 20px; font-size: 12px; color: #9ca3af;">
              <p>© ${new Date().getFullYear()} ${brand.name}. All rights reserved.</p>
            </div>
          </body>
        </html>
      `,
    })

    if (error) {
      console.error('Failed to send password reset email:', error)
      return { success: false, error }
    }

    console.log('Password reset email sent successfully:', data)
    return { success: true, data }
  } catch (error) {
    console.error('Error sending password reset email:', error)
    return { success: false, error }
  }
}

/**
 * Send generic notification email
 */
export async function sendNotificationEmail({
  to,
  subject,
  heading,
  message,
  buttonText,
  buttonUrl,
}: {
  to: string
  subject: string
  heading: string
  message: string
  buttonText?: string
  buttonUrl?: string
}) {
  const brand = await getEmailBrand()
  try {
    const { data, error } = await resend.emails.send({
      from: brand.from,
      to: [to.toLowerCase()], // Ensure lowercase for Resend matching
      subject,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">${brand.name}</h1>
            </div>

            <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <h2 style="color: #1e3a8a; margin-top: 0;">${heading}</h2>

              <div style="color: #374151;">
                ${message}
              </div>

              ${
                buttonText && buttonUrl
                  ? `
              <div style="text-align: center; margin: 30px 0;">
                <a href="${buttonUrl}"
                   style="display: inline-block; background: #3b82f6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  ${buttonText}
                </a>
              </div>
              `
                  : ''
              }
            </div>

            <div style="text-align: center; padding: 20px; font-size: 12px; color: #9ca3af;">
              <p>© ${new Date().getFullYear()} ${brand.name}. All rights reserved.</p>
            </div>
          </body>
        </html>
      `,
    })

    if (error) {
      console.error('Failed to send notification email:', error)
      return { success: false, error }
    }

    console.log('Notification email sent successfully:', data)
    return { success: true, data }
  } catch (error) {
    console.error('Error sending notification email:', error)
    return { success: false, error }
  }
}

/**
 * Send event notifications to all subscribed users in a single batch request
 */
export async function sendEventNotificationBatch({
  users,
  eventTitle,
  eventDate,
  eventLocation,
  eventUrl,
  baseUrl,
}: {
  users: Array<{ email: string; calendarToken: string | null }>
  eventTitle: string
  eventDate: string
  eventLocation?: string
  eventUrl: string
  baseUrl: string
}) {
  const brand = await getEmailBrand()
  if (users.length === 0) return

  const emails = users.map((user) => {
    const calendarSubscriptionUrl = user.calendarToken
      ? `${baseUrl}/calendar/subscribe?token=${user.calendarToken}`
      : undefined

    return {
      from: brand.from,
      to: [user.email.toLowerCase()],
      subject: `${brand.name} Event: ${eventTitle}`,
      html: buildNotificationHtml({ unitName: brand.name,
        heading: 'Event Scheduled',
        message: `
          <p>An event has been scheduled for ${brand.name}:</p>
          <h3 style="color: #1e3a8a; margin: 20px 0 10px 0;">${eventTitle}</h3>
          <p style="color: #6b7280; margin: 5px 0;">
            <strong>Date:</strong> ${eventDate}${eventLocation ? `<br><strong>Location:</strong> ${eventLocation}` : ''}
          </p>
          <p style="margin-top: 20px;">Click below to view event details and RSVP.</p>
          ${calendarSubscriptionUrl ? `
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px; margin-bottom: 10px;">
              📅 <strong>Never miss an event!</strong> Subscribe to our calendar to automatically receive all ${brand.name} events in your Google Calendar, Apple Calendar, or Outlook.
            </p>
            <div style="text-align: center; margin: 15px 0;">
              <a href="${calendarSubscriptionUrl}"
                 style="display: inline-block; background: #10b981; color: white; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
                Subscribe to Calendar
              </a>
            </div>
          </div>` : ''}
        `,
        buttonText: 'View Event & RSVP',
        buttonUrl: eventUrl,
      }),
    }
  })

  // Resend batch limit is 100 per call — chunk if needed
  for (let i = 0; i < emails.length; i += 100) {
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send event notification batch:', error)
    }
  }
}

/**
 * Send event reminder emails (offset controlled per-event via Event.reminderOffsetHours) to subscribed users.
 * Returns false if any batch chunk fails (caller should not mark reminder as sent).
 */
export async function sendEventReminderBatch({
  users,
  eventTitle,
  eventDate,
  eventLocation,
  eventUrl,
  baseUrl,
}: {
  users: Array<{ email: string; calendarToken: string | null }>
  eventTitle: string
  eventDate: string
  eventLocation?: string
  eventUrl: string
  baseUrl: string
}): Promise<boolean> {
  const brand = await getEmailBrand()
  if (users.length === 0) return true

  const emails = users.map((user) => {
    const calendarSubscriptionUrl = user.calendarToken
      ? `${baseUrl}/calendar/subscribe?token=${user.calendarToken}`
      : undefined

    return {
      from: brand.from,
      to: [user.email.toLowerCase()],
      subject: `Reminder: ${brand.name} — ${eventTitle}`,
      html: buildNotificationHtml({ unitName: brand.name,
        heading: 'Event Reminder',
        message: `
          <p>This is a friendly reminder about an upcoming ${brand.name} event:</p>
          <h3 style="color: #1e3a8a; margin: 20px 0 10px 0;">${eventTitle}</h3>
          <p style="color: #6b7280; margin: 5px 0;">
            <strong>When:</strong> ${eventDate}${eventLocation ? `<br><strong>Location:</strong> ${eventLocation}` : ''}
          </p>
          <p style="margin-top: 20px;">View details and RSVP using the button below.</p>
          ${calendarSubscriptionUrl ? `
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px; margin-bottom: 10px;">
              📅 <strong>Never miss an event!</strong> Subscribe to our calendar to automatically receive all ${brand.name} events in your Google Calendar, Apple Calendar, or Outlook.
            </p>
            <div style="text-align: center; margin: 15px 0;">
              <a href="${calendarSubscriptionUrl}"
                 style="display: inline-block; background: #10b981; color: white; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
                Subscribe to Calendar
              </a>
            </div>
          </div>` : ''}
        `,
        buttonText: 'View Event & RSVP',
        buttonUrl: eventUrl,
      }),
    }
  })

  for (let i = 0; i < emails.length; i += 100) {
  const brand = await getEmailBrand()
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send event reminder batch:', error)
      return false
    }
  }
  return true
}

/**
 * Email subscribed users who have not submitted any RSVP for this event yet.
 */
export async function sendEventNonRsvpNudgeBatch({
  users,
  eventTitle,
  eventDate,
  eventLocation,
  eventUrl,
  baseUrl,
}: {
  users: Array<{ email: string; calendarToken: string | null }>
  eventTitle: string
  eventDate: string
  eventLocation?: string
  eventUrl: string
  baseUrl: string
}): Promise<boolean> {
  const brand = await getEmailBrand()
  if (users.length === 0) return true

  const emails = users.map((user) => {
    const calendarSubscriptionUrl = user.calendarToken
      ? `${baseUrl}/calendar/subscribe?token=${user.calendarToken}`
      : undefined

    return {
      from: brand.from,
      to: [user.email.toLowerCase()],
      subject: `${brand.name}: RSVP reminder — ${eventTitle}`,
      html: buildNotificationHtml({ unitName: brand.name,
        heading: 'RSVP reminder',
        message: `
          <p>We have not received your RSVP yet for this ${brand.name} event:</p>
          <h3 style="color: #1e3a8a; margin: 20px 0 10px 0;">${eventTitle}</h3>
          <p style="color: #6b7280; margin: 5px 0;">
            <strong>Date:</strong> ${eventDate}${eventLocation ? `<br><strong>Location:</strong> ${eventLocation}` : ''}
          </p>
          <p style="margin-top: 20px;">Please open the event page and submit your RSVP when you can.</p>
          ${calendarSubscriptionUrl ? `
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px; margin-bottom: 10px;">
              📅 <strong>Never miss an event!</strong> Subscribe to our calendar to automatically receive all ${brand.name} events in your Google Calendar, Apple Calendar, or Outlook.
            </p>
            <div style="text-align: center; margin: 15px 0;">
              <a href="${calendarSubscriptionUrl}"
                 style="display: inline-block; background: #10b981; color: white; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
                Subscribe to Calendar
              </a>
            </div>
          </div>` : ''}
        `,
        buttonText: 'View event & RSVP',
        buttonUrl: eventUrl,
      }),
    }
  })

  for (let i = 0; i < emails.length; i += 100) {
  const brand = await getEmailBrand()
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send non-RSVP nudge batch:', error)
      return false
    }
  }
  return true
}

/**
 * Send news notifications to all subscribed users in a single batch request
 */
export async function sendNewsNotificationBatch({
  userEmails,
  newsTitle,
  newsExcerpt,
  newsUrl,
}: {
  userEmails: string[]
  newsTitle: string
  newsExcerpt: string
  newsUrl: string
}) {
  const brand = await getEmailBrand()
  if (userEmails.length === 0) return

  const html = buildNotificationHtml({ unitName: brand.name,
    heading: 'News Article',
    message: `
      <p>A news article has been posted to the ${brand.name} website:</p>
      <h3 style="color: #1e3a8a; margin: 20px 0 10px 0;">${newsTitle}</h3>
      <p style="color: #6b7280;">${newsExcerpt}</p>
    `,
    buttonText: 'Read Article',
    buttonUrl: newsUrl,
  })

  const emails = userEmails.map((email) => ({
    from: brand.from,
    to: [email.toLowerCase()],
    subject: `${brand.name} News: ${newsTitle}`,
    html,
  }))

  for (let i = 0; i < emails.length; i += 100) {
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send news notification batch:', error)
    }
  }
}

// ---------------------------------------------------------------------------
// Helper — shared HTML wrapper
// ---------------------------------------------------------------------------

function buildNotificationHtml({
  heading,
  message,
  buttonText,
  buttonUrl,
  unitName,
}: {
  heading: string
  message: string
  buttonText?: string
  buttonUrl?: string
  unitName: string
}): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">${unitName}</h1>
        </div>
        <div style="background: #ffffff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="color: #1e3a8a; margin-top: 0;">${heading}</h2>
          <div style="color: #374151;">${message}</div>
          ${buttonText && buttonUrl ? `
          <div style="text-align: center; margin: 30px 0;">
            <a href="${buttonUrl}"
               style="display: inline-block; background: #3b82f6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
              ${buttonText}
            </a>
          </div>` : ''}
        </div>
        <div style="text-align: center; padding: 20px; font-size: 12px; color: #9ca3af;">
          <p>© ${new Date().getFullYear()} ${unitName}. All rights reserved.</p>
        </div>
      </body>
    </html>
  `
}

/**
 * Send new news article notification to subscribed users
 */
export async function sendNewsNotification({
  to,
  newsTitle,
  newsExcerpt,
  newsUrl,
}: {
  to: string
  newsTitle: string
  newsExcerpt: string
  newsUrl: string
}) {
  const brand = await getEmailBrand()
  return sendNotificationEmail({
    to,
    subject: `${brand.name} News: ${newsTitle}`,
    heading: 'News Article',
    message: `
      <p>A news article has been posted to the ${brand.name} website:</p>
      <h3 style="color: #1e3a8a; margin: 20px 0 10px 0;">${newsTitle}</h3>
      <p style="color: #6b7280;">${newsExcerpt}</p>
    `,
    buttonText: 'Read Article',
    buttonUrl: newsUrl,
  })
}

/**
 * Send new event notification to subscribed users
 */
export async function sendEventNotification({
  to,
  eventTitle,
  eventDate,
  eventLocation,
  eventUrl,
  calendarSubscriptionUrl,
}: {
  to: string
  eventTitle: string
  eventDate: string
  eventLocation?: string
  eventUrl: string
  calendarSubscriptionUrl?: string
}) {
  const brand = await getEmailBrand()
  return sendNotificationEmail({
    to,
    subject: `${brand.name} Event: ${eventTitle}`,
    heading: 'Event Scheduled',
    message: `
      <p>An event has been scheduled for ${brand.name}:</p>
      <h3 style="color: #1e3a8a; margin: 20px 0 10px 0;">${eventTitle}</h3>
      <p style="color: #6b7280; margin: 5px 0;">
        <strong>Date:</strong> ${eventDate}${eventLocation ? `<br><strong>Location:</strong> ${eventLocation}` : ''}
      </p>
      <p style="margin-top: 20px;">Click below to view event details and RSVP.</p>
      ${
        calendarSubscriptionUrl
          ? `
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 14px; margin-bottom: 10px;">
          📅 <strong>Never miss an event!</strong> Subscribe to our calendar to automatically receive all ${brand.name} events in your Google Calendar, Apple Calendar, or Outlook.
        </p>
        <div style="text-align: center; margin: 15px 0;">
          <a href="${calendarSubscriptionUrl}"
             style="display: inline-block; background: #10b981; color: white; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
            Subscribe to Calendar
          </a>
        </div>
      </div>
      `
          : ''
      }
    `,
    buttonText: 'View Event & RSVP',
    buttonUrl: eventUrl,
  })
}

/**
 * Send contact message notification to admin leaders
 */
export async function sendContactMessageNotification({
  to,
  senderName,
  senderEmail,
  senderPhone,
  scoutName,
  scoutAge,
  message,
  messagesUrl,
}: {
  to: string
  senderName: string
  senderEmail: string
  senderPhone?: string | null
  scoutName?: string | null
  scoutAge?: number | null
  message: string
  messagesUrl: string
}) {
  const brand = await getEmailBrand()
  const messagePreview = message.length > 200 ? message.substring(0, 200) + '...' : message

  return sendNotificationEmail({
    to,
    subject: `${brand.name} Contact Form: Message from ${senderName}`,
    heading: 'New Contact Message',
    message: `
      <p>A new message has been submitted through the ${brand.name} contact form:</p>

      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 5px 0;"><strong>From:</strong> ${senderName}</p>
        <p style="margin: 5px 0;"><strong>Email:</strong> <a href="mailto:${senderEmail}" style="color: #3b82f6;">${senderEmail}</a></p>
        ${senderPhone ? `<p style="margin: 5px 0;"><strong>Phone:</strong> ${senderPhone}</p>` : ''}
        ${scoutName ? `<p style="margin: 5px 0;"><strong>Scout Name:</strong> ${scoutName}</p>` : ''}
        ${scoutAge ? `<p style="margin: 5px 0;"><strong>Scout Age:</strong> ${scoutAge}</p>` : ''}
      </div>

      <div style="background: #fff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0;">
        <p style="margin: 0; color: #374151; font-style: italic;">"${messagePreview}"</p>
      </div>

      <p style="margin-top: 20px;">Click below to view the full message and respond.</p>
    `,
    buttonText: 'View Messages',
    buttonUrl: messagesUrl,
  })
}

/**
 * Escape user-supplied text before interpolating it into email HTML.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Notify every admin leader that a member has asked to join the Slack workspace.
 *
 * Slack shared invite links expire after 30 days on every plan and there is no
 * API to create or renew one, so members request an invite here and an admin
 * invites them by email from Slack instead.
 */
export async function sendSlackInviteRequestBatch({
  adminEmails,
  requesterName,
  requesterEmail,
  slackInviteUrl,
}: {
  adminEmails: string[]
  requesterName: string
  requesterEmail: string
  slackInviteUrl: string
}): Promise<boolean> {
  const brand = await getEmailBrand()
  if (adminEmails.length === 0) return true

  const safeName = escapeHtml(requesterName)
  const safeEmail = escapeHtml(requesterEmail)

  const emails = adminEmails.map((adminEmail) => ({
    from: brand.from,
    to: [adminEmail.toLowerCase()],
    replyTo: requesterEmail.toLowerCase(),
    subject: `${brand.name}: ${requesterName} requested a Slack invite`,
    html: buildNotificationHtml({ unitName: brand.name,
      heading: 'Slack Invite Request',
      message: `
        <p>A ${brand.name} member has asked to be added to the Slack workspace.</p>

        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Name:</strong> ${safeName}</p>
          <p style="margin: 5px 0;">
            <strong>Email:</strong>
            <a href="mailto:${safeEmail}" style="color: #3b82f6;">${safeEmail}</a>
          </p>
        </div>

        <p>
          Open Slack's invite page with the button below and send an invitation to
          that email address. Only one admin needs to do this &mdash; every admin
          leader received this message.
        </p>
      `,
      buttonText: 'Invite Them in Slack',
      buttonUrl: slackInviteUrl,
    }),
  }))

  for (let i = 0; i < emails.length; i += 100) {
  const brand = await getEmailBrand()
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send Slack invite request batch:', error)
      return false
    }
  }

  return true
}

/**
 * Tell a scout's parents that the scout submitted an RSVP that needs their
 * approval, in a single batch request.
 *
 * Replaces per-parent sends fired from a `setTimeout` after the response was
 * returned: on Vercel the function can freeze at that point, so those emails
 * were not guaranteed to go out.
 */
export async function sendScoutRsvpNotificationBatch({
  parents,
  scoutName,
  eventTitle,
  eventDate,
  eventCost,
  rsvpStatus,
  eventUrl,
}: {
  parents: Array<{ email: string; name: string }>
  scoutName: string
  eventTitle: string
  eventDate: string
  eventCost?: number | null
  rsvpStatus: 'going' | 'not_going'
  eventUrl: string
}): Promise<boolean> {
  const brand = await getEmailBrand()
  if (parents.length === 0) return true

  const statusColor = rsvpStatus === 'going' ? '#10b981' : '#ef4444'
  const safeScout = escapeHtml(scoutName)
  const safeTitle = escapeHtml(eventTitle)

  const emails = parents.map((parent) => ({
    from: brand.from,
    to: [parent.email.toLowerCase()],
    subject: `${brand.name}: ${scoutName} needs approval for ${eventTitle}`,
    html: buildNotificationHtml({ unitName: brand.name,
      heading: 'Scout RSVP Needs Approval',
      message: `
        <p>Hi ${escapeHtml(parent.name)},</p>

        <p><strong>${safeScout}</strong> has submitted an RSVP that needs a parent to approve or deny it.</p>

        ${buildRsvpDetailsHtml({ safeTitle, eventDate, eventCost, rsvpStatus, statusColor })}

        <p>
          Approve or deny below. We'll email you a reminder once a week until you do.
        </p>
      `,
      buttonText: 'Approve or Deny',
      buttonUrl: eventUrl,
    }),
  }))

  for (let i = 0; i < emails.length; i += 100) {
  const brand = await getEmailBrand()
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send scout RSVP notification batch:', error)
      return false
    }
  }

  return true
}

/**
 * Weekly nudge to parents who have not yet approved or denied a scout's RSVP
 * for a campout (or any other event the family has to fund).
 */
export async function sendRsvpApprovalReminderBatch({
  reminders,
}: {
  reminders: Array<{
    parentEmail: string
    parentName: string
    scoutName: string
    eventTitle: string
    eventDate: string
    eventCost?: number | null
    rsvpStatus: 'going' | 'not_going'
    eventUrl: string
  }>
}): Promise<boolean> {
  const brand = await getEmailBrand()
  if (reminders.length === 0) return true

  const emails = reminders.map((reminder) => {
    const statusColor = reminder.rsvpStatus === 'going' ? '#10b981' : '#ef4444'

    return {
      from: brand.from,
      to: [reminder.parentEmail.toLowerCase()],
      subject: `Reminder: approve ${reminder.scoutName}'s RSVP for ${reminder.eventTitle}`,
      html: buildNotificationHtml({ unitName: brand.name,
        heading: 'RSVP Still Needs Your Approval',
        message: `
          <p>Hi ${escapeHtml(reminder.parentName)},</p>

          <p>
            <strong>${escapeHtml(reminder.scoutName)}</strong> is still waiting on a
            parent to approve or deny this RSVP.
          </p>

          ${buildRsvpDetailsHtml({
            safeTitle: escapeHtml(reminder.eventTitle),
            eventDate: reminder.eventDate,
            eventCost: reminder.eventCost,
            rsvpStatus: reminder.rsvpStatus,
            statusColor,
          })}

          <p>
            Until a parent responds, ${escapeHtml(reminder.scoutName)} is not counted
            in the roster for this event. These reminders repeat once a week until
            you approve or deny.
          </p>
        `,
        buttonText: 'Approve or Deny',
        buttonUrl: reminder.eventUrl,
      }),
    }
  })

  for (let i = 0; i < emails.length; i += 100) {
  const brand = await getEmailBrand()
    const { error } = await resend.batch.send(emails.slice(i, i + 100))
    if (error) {
      console.error('Failed to send RSVP approval reminder batch:', error)
      return false
    }
  }

  return true
}

/**
 * Shared event/RSVP detail block for the parent approval emails.
 * `safeTitle` must already be HTML-escaped.
 */
function buildRsvpDetailsHtml({
  safeTitle,
  eventDate,
  eventCost,
  rsvpStatus,
  statusColor,
}: {
  safeTitle: string
  eventDate: string
  eventCost?: number | null
  rsvpStatus: 'going' | 'not_going'
  statusColor: string
}): string {
  const costRow =
    eventCost && eventCost > 0
      ? `<p style="margin: 5px 0;"><strong>Cost:</strong> $${eventCost.toFixed(2)}</p>`
      : ''

  return `
    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>Event:</strong> ${safeTitle}</p>
      <p style="margin: 5px 0;"><strong>Date:</strong> ${escapeHtml(eventDate)}</p>
      ${costRow}
      <p style="margin: 5px 0;">
        <strong>Scout's Response:</strong>
        <span style="color: ${statusColor}; font-weight: 600;">
          ${rsvpStatus === 'going' ? '&#10003; Going' : '&#10007; Not Going'}
        </span>
      </p>
    </div>
  `
}

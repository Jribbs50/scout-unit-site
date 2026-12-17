import { z } from 'zod'

const localOrRemoteImageSchema = z
  .string()
  .trim()
  .refine((value) => value.length === 0 || value.startsWith('/') || /^https?:\/\//.test(value), {
    message: 'Image must be a site path (e.g. /uploads/...) or a valid http/https URL',
  })

// Auth validations
export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  displayName: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['parent', 'scout']).default('parent'),
})

// Event validations
export const eventSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  startDatetime: z.string().min(1, 'Start date is required'),
  endDatetime: z.string().optional().nullable(),
  locationText: z.string().min(1, 'Location is required'),
  category: z.enum([
    'troop_meeting',
    'patrol_meeting',
    'campout',
    'committee_meeting',
    'plc',
    'court_of_honor',
    'service_project',
    'special_event',
  ]).default('troop_meeting'),
  rsvpRequired: z.boolean(),
  costAmount: z.number().min(0).optional().nullable(),
  description: z.string().optional().nullable(),
  packingNotes: z.string().optional().nullable(),
  visibility: z.enum(['public', 'member_only']).default('member_only'),
  sendReminderEmail: z.boolean().optional().default(true),
  reminderOffsetHours: z.number().int().min(1).max(168).optional().default(48),
})

// RSVP validation
export const rsvpSchema = z.object({
  status: z.enum(['going', 'not_going']),
  needRide: z.boolean().default(false),
  canDrive: z.boolean().default(false),
  forUserId: z.string().uuid().optional().nullable(),
})

// RSVP confirmation (parent confirming scout's RSVP)
export const confirmRsvpSchema = z.object({
  scoutUserId: z.string().uuid('Invalid scout ID'),
  status: z.enum(['going', 'not_going']),
})

// Emergency contacts
const emergencyContactFields = {
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a phone number')
    .max(25, 'Phone number is too long'),
  relationship: z
    .string()
    .trim()
    .min(1, 'Relationship is required')
    .max(50, 'Relationship is too long'),
}

/** One saved contact in a family's address book (My Family). */
export const emergencyContactSchema = z.object(emergencyContactFields)

/** The two contacts confirmed for one attendee on one campout. */
export const eventEmergencyContactSchema = z.object({
  attendeeUserId: z.string().uuid('Invalid attendee ID'),
  contact1: z.object(emergencyContactFields),
  contact2: z.object(emergencyContactFields),
})

// Permission acknowledgment
export const permissionAckSchema = z.object({
  eventId: z.string().uuid(),
  acknowledged: z.boolean().refine(val => val === true, {
    message: 'You must acknowledge the permission',
  }),
})

// Payment mark
export const paymentMarkSchema = z.object({
  eventId: z.string().uuid(),
  amount: z.number().min(0).optional().nullable(),
  paymentMethod: z.enum(['cash', 'check', 'scout_account', 'venmo']),
  note: z.string().max(500).optional().nullable(),
})

// News post validation
export const newsPostSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  category: z.enum(['campouts', 'service', 'advancement', 'coh', 'general', 'misc']),
  excerpt: z.string().max(500).optional().nullable(),
  body: z.string().min(1, 'Content is required'),
  heroImageUrl: localOrRemoteImageSchema.optional().nullable().or(z.literal('')),
})

// Document validation
export const documentSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  category: z.enum(['medical_blank', 'policy', 'gear', 'misc', 'resources', 'agendas']),
  fileUrl: z.string().url('Please enter a valid URL'),
  version: z.string().max(50).optional().nullable(),
  /** Default public (false). Only LEADER/ADMIN_LEADER may set true server-side. */
  leaderOnly: z.boolean().optional().default(false),
})

// Eagle Scout validation
export const eagleScoutSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  year: z.number().int().min(1900).max(new Date().getFullYear()),
  photoUrl: z.string().url().optional().nullable().or(z.literal('')),
})

// Contact form validation
export const contactSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
  message: z.string().min(10, 'Please provide more details'),
  scoutName: z.string().optional(),
  scoutAge: z.string().optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type EventInput = z.infer<typeof eventSchema>
export type RsvpInput = z.infer<typeof rsvpSchema>
export type NewsPostInput = z.infer<typeof newsPostSchema>
export type DocumentInput = z.infer<typeof documentSchema>
export type EagleScoutInput = z.infer<typeof eagleScoutSchema>
export type ContactInput = z.infer<typeof contactSchema>

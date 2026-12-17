# Scout unit website

> Adventure. Leadership. Service.

A blank website for one Scout troop or pack. The first visit asks for the unit name, location, meeting place, leader, colors, and the first admin's email and password. Photos, events, and news start empty.

Start with [docs/SETUP.md](docs/SETUP.md) for Neon, Vercel, Resend, Cloudflare, and Blob, then [docs/USING-THE-SITE.md](docs/USING-THE-SITE.md) for photos, events, and news.

## Key Features

✅ **Full-featured member portal** with dashboard, events, RSVP system, and document access
✅ **Email notification system** with per-user subscription preferences
✅ **Advanced RSVP workflow** with per-scout tracking, permission acknowledgments, and payment marking
✅ **Self-service family management** with permission-based editing
✅ **Eagle Scout honor wall** with admin photo management and CRUD operations
✅ **Contact form** with admin email notifications and response workflow
✅ **Password reset flow** via email with secure token-based authentication
✅ **RBAC v2** with flexible multi-role assignments per user
✅ **Audit logging** for all administrative actions
✅ **Auto-cleanup** of responded contact messages (30 days)
✅ **Privacy-focused** design following BSA youth protection guidelines

## Features

### Public Site
- **Home** - Hero section with values, upcoming events, and news
- **About** - Troop information, Scout Oath & Law
- **Calendar** - Public events (member-only events hidden)
- **News** - News feed grouped by category
- **Eagle Scouts** - Honor wall for Eagle Scouts with admin management
- **Meeting Info** - When and where meetings happen
- **Join** - Contact form for prospective members with admin email notifications
- **Login** - Member authentication with forgot password flow

### Member Portal
- **Dashboard** - Quick overview, action items, upcoming events
- **Events** - Full event list with RSVP status
- **Event Detail** - RSVP, permission acknowledgment, payment
- **My Family** - Self-service family management with email subscription preferences
- **Documents** - Downloadable forms and policies
- **Resources** - Scouting resources and links

### Admin Tools (Leaders Only)
- **Admin Dashboard** - Stats and quick actions
- **Manage Events** - Create, edit, delete events with automatic email notifications
- **Event Roster** - View RSVPs, export roster
- **Manage News** - Create and edit news posts with automatic email notifications
- **Manage Documents** - Upload document links
- **Messages** - View and respond to contact form submissions via email with auto-cleanup
- **Eagle Scout Management** - Add, update, and delete Eagle Scout records with photo management
- **Member Roster** - Privacy-safe member list with family archival and permanent deletion
- **User Management** - Reactivate archived users, RBAC v2 role assignment

### Email Notifications

The app features a comprehensive email notification system:

- **News Subscriptions** - Members receive emails when news posts are published (on by default, toggleable)
- **Event Subscriptions** - Members receive emails when events are created (on by default, toggleable)
- **Contact Form Alerts** - Admin leaders receive emails when prospective members submit contact forms
- **Password Reset** - Secure password reset emails with time-limited tokens
- **Email Responses** - Admins can respond to contact messages directly from the admin panel

Members manage their email preferences in the "My Family" tab. Rate limiting (1 email/second) ensures reliable delivery.

### Family Management

Members can manage their family information with permission-based editing:

- **Scouts** - Can edit their own email and phone number
- **Parents** - Can edit their own information and their scouts' information
- **Privacy** - Parents cannot edit other parents' information in multi-parent families
- **Subscriptions** - Each user controls their own email notification preferences
- **Archival** - Leaders can archive inactive families or permanently delete accounts

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL + Prisma ORM
- **Authentication**: NextAuth.js (Credentials) with password reset
- **Email**: Resend (transactional emails and notifications)
- **UI Components**: Custom components with Lucide icons
- **Validation**: Zod schemas
- **Password Hashing**: bcrypt

## Privacy & Safety Constraints

Per youth protection guidelines:
- ❌ No in-app messaging between adults and scouts
- ❌ No storing/uploading completed medical forms (blank forms only)
- ❌ No displaying phone/email in roster UI (names only)
- ✅ Payments handled off-platform via Venmo link/QR

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- npm or yarn

### Installation

1. **Clone and install dependencies**
   ```bash
   git clone <repo-url>
   cd scout-unit-site
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your values:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/scout_unit"
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
   NEXT_PUBLIC_VENMO_USERNAME=""
   RESEND_API_KEY="re_your_api_key_here"
   EMAIL_FROM="noreply@yourdomain.com"
   EMAIL_FROM_NAME=""
   SETUP_REQUIRED="true"
   ```

3. **Set up database**
   ```bash
   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push
   ```

   Do not expect sample members or photos. Open the site and finish the setup page.

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   ```
   http://localhost:3000
   ```

The first admin is the email and password entered on the setup page.

## Project Structure

```
scout-unit-site/
├── app/
│   ├── (public)/          # Public pages with header/footer
│   │   ├── page.tsx       # Home
│   │   ├── about/
│   │   ├── calendar/
│   │   ├── news/
│   │   ├── eagle-scouts/
│   │   ├── meeting-info/
│   │   ├── join/
│   │   ├── login/
│   │   └── reset-password/ # Password reset page
│   ├── app/               # Member portal (auth required)
│   │   ├── page.tsx       # Dashboard
│   │   ├── events/
│   │   ├── documents/
│   │   ├── resources/
│   │   ├── my-family/     # Family self-service management
│   │   └── admin/         # Leader-only routes
│   │       ├── page.tsx   # Admin dashboard
│   │       ├── events/
│   │       ├── news/
│   │       ├── documents/
│   │       ├── messages/
│   │       └── users/
│   ├── api/
│   │   ├── auth/          # NextAuth routes, forgot/reset password
│   │   ├── contact/       # Public contact form submission
│   │   ├── events/        # Event RSVP, permission, payment
│   │   ├── my-family/     # Family self-service management
│   │   └── admin/         # Admin CRUD routes (events, news, documents, messages, eagle scouts, users)
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/                # Reusable UI components
│   ├── forms/             # Form components
│   └── navigation/        # Header, footer, sidebar
├── lib/
│   ├── auth.ts            # NextAuth configuration
│   ├── db.ts              # Prisma client
│   ├── rbac.ts            # Role-based access control
│   ├── utils.ts           # Utility functions
│   └── validations.ts     # Zod schemas
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Seed data
└── public/
```

## Database Schema

### Core Models
- **User** - Members with RBAC v2 roles and email subscription preferences
- **UserRole** - Role assignments (PARENT, SCOUT, LEADER, ADMIN_LEADER, COMMITTEE, ADMIN)
- **Person** - Individual records linked to users
- **FamilyUnit** - Family groupings
- **FamilyMembership** - Links persons to families with type (ADULT/SCOUT)
- **Event** - Troop events with visibility settings
- **EventRsvp** - Per-scout RSVP responses with ride preferences and roles
- **EventPermissionAck** - Digital permission acknowledgments
- **PaymentMark** - Payment confirmation records
- **Document** - Downloadable documents/forms
- **NewsPost** - News articles by category
- **ContactMessage** - Contact form submissions with auto-deletion (30 days after response)
- **EagleScout** - Eagle Scout honor records with photo management
- **VerificationToken** - Password reset tokens with expiration
- **AuditLog** - Comprehensive audit trail for all actions

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project to Vercel
3. Add environment variables
4. Deploy

### Railway / Render

1. Create PostgreSQL database
2. Deploy Next.js app
3. Set environment variables
4. Run `npm run db:push` and `npm run db:seed`

### Self-Hosted

```bash
npm run build
npm run start
```

## RBAC v2 (Role-Based Access Control)

The app uses a flexible role system with multiple roles per user:

### Available Roles
- **PARENT** - Adult family members
- **SCOUT** - Youth members
- **LEADER** - Troop leaders (access to admin tools)
- **ADMIN_LEADER** - Leaders with full admin access
- **COMMITTEE** - Committee members
- **ADMIN** - System administrators

### Helper Functions
```typescript
import { getUserRoles, isLeader, isAdminLeader } from '@/lib/rbac'

const roles = await getUserRoles(userId)
const canAccessAdmin = isLeader(roles)
const hasFullAccess = isAdminLeader(roles)
```

### Permission Levels
- **Public pages** - No authentication required
- **Member portal** - Any authenticated user
- **Admin tools** - `LEADER`, `ADMIN_LEADER`, or `ADMIN` role
- **User management** - `ADMIN_LEADER` or `ADMIN` role only

## Development Notes

### Email Configuration

The app uses Resend for email delivery with built-in rate limiting:

1. **Rate Limit**: Resend free tier allows 2 requests/second
2. **Implementation**: 1-second delays between emails for safety margin
3. **Notification Types**:
   - News post notifications (opt-in subscriptions)
   - Event notifications (opt-in subscriptions)
   - Contact form alerts (admin leaders only)
   - Password reset emails (one-time tokens)
   - Admin email responses (manual)

4. **Subscription Management**: Users control preferences in My Family tab
5. **Testing**: Use `console.log` to verify email sending without actual delivery

### Adding New Admin Features

1. Add page in `app/app/admin/`
2. Use `requireLeader()` or `requireAdminLeader()` for auth
3. Add API route in `app/api/admin/`
4. Add link in `components/navigation/app-sidebar.tsx`
5. Add audit log entry for tracking changes

### Customization

- **Colors**: Edit `tailwind.config.ts` (scout green, primary palette)
- **Logo**: The round badge shows the unit number from setup
- **Content**: Edit page content directly in respective files

### Design Decisions

- **Simplified PDF**: Text-based roster export (upgrade to @react-pdf/renderer for formatted PDF)
- **Credentials Auth**: Simplest stable approach; can add OAuth providers later
- **File Storage**: Documents use external URLs (Google Drive, etc.) - no file uploads
- **Venmo Integration**: Link + QR only, no API integration

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Prints setup instructions. Does not add sample data |
| `npm run db:studio` | Open Prisma Studio |

## License

Private - scout unit website template

---

Built with 💚 for Scouting
# Deployment trigger
# Vercel deployment

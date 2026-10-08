# Salon & Spa Booking System

A modern Next.js salon and spa appointment booking system with Supabase backend. Built with TypeScript, Tailwind CSS, and React, featuring Viktor Oddy design aesthetics.

## Features

### For Customers
- **Multi-step Booking System**: Select barber, service, date, and time
- **Barber Selection**: View barber profiles with photos and specialties
- **Service Catalog**: Browse haircuts, spa treatments, and packages
- **Real-time Availability**: See available time slots for the next 7 days
- **Beautiful UI**: Viktor Oddy design aesthetics with smooth animations

### For Admins
- **Dashboard**: Overview of appointments, revenue, and staff
- **Barber Management**: Add, edit, and remove barbers with photo uploads
- **Service Management**: Create and manage services with pricing
- **Appointment Management**: View, update status, and manage all appointments
- **Authentication**: Secure admin login with role-based access

### For Staff
- **Staff Portal**: View assigned appointments
- **Status Updates**: Confirm or complete appointments
- **Customer Details**: Access customer contact information

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage (for images)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Date Handling**: date-fns

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Supabase account (free tier works)

## Installation

1. Clone the repository and install dependencies:
```bash
npm install
```

2. Set up Supabase:
   - Create a new project at [supabase.com](https://supabase.com)
   - Go to Project Settings > API to get your credentials
   - Copy the project URL and anon key

3. Configure environment variables:
   - Copy `.env.local.example` to `.env.local`
   - Fill in your Supabase credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

4. Set up the database:
   - Go to your Supabase project > SQL Editor
   - Run the SQL script from `supabase-schema.sql`
   - This will create all necessary tables and policies

5. Set up storage:
   - Go to Storage > Create a new bucket named "barbers"
   - Make it public
   - Enable file uploads

6. Create an admin user:
   - Sign up at `/auth/signup`
   - Go to Supabase > Authentication > Users
   - Find your user and update their role to 'admin' in the profiles table

7. Run the development server:
```bash
npm run dev
```

8. Open [http://localhost:3000](http://localhost:3000) in your browser

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Project Structure

```
salon-spa-booking/
├── src/
│   ├── app/
│   │   ├── auth/
│   │   │   ├── login/           # Login page
│   │   │   └── signup/          # Signup page
│   │   ├── admin/
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx   # Admin dashboard layout
│   │   │       ├── page.tsx     # Admin dashboard home
│   │   │       ├── barbers/     # Barber management
│   │   │       ├── services/    # Service management
│   │   │       └── appointments/# Appointment management
│   │   ├── staff/
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx   # Staff portal layout
│   │   │       └── page.tsx     # Staff appointments
│   │   ├── globals.css          # Global styles, fonts, animations
│   │   ├── layout.tsx           # Root layout
│   │   └── page.tsx             # Landing page with booking
│   ├── components/
│   │   ├── Button.tsx           # Reusable button component
│   │   ├── HeroSection.tsx      # Hero section
│   │   ├── InfiniteMarquee.tsx  # Scrolling image marquee
│   │   ├── TestimonialQuoteSection.tsx
│   │   ├── PricingSection.tsx   # Pricing cards
│   │   ├── TestimonialCarousel.tsx
│   │   ├── ProjectsSection.tsx
│   │   ├── PartnerSection.tsx
│   │   ├── Footer.tsx
│   │   ├── CopyrightBar.tsx
│   │   ├── BottomNav.tsx
│   │   └── BookingSection.tsx   # Multi-step booking form
│   ├── hooks/
│   │   └── useInViewAnimation.ts
│   └── lib/
│       ├── supabase.ts           # Supabase client
│       └── auth.ts              # Authentication helpers
├── public/
│   └── PPMondwest-Regular.woff2
├── supabase-schema.sql          # Database schema
├── .env.local.example
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## Database Schema

The application uses the following tables:

- **profiles**: User profiles with roles (admin, staff, customer)
- **barbers**: Barber profiles with photos and specialties
- **services**: Service catalog with pricing and duration
- **appointments**: Booking records with status tracking
- **barber_availability**: Barber availability schedules

## User Roles

- **Admin**: Full access to dashboard, can manage barbers, services, and appointments
- **Staff**: Can view and manage their assigned appointments
- **Customer**: Can book appointments through the public interface

## Customization

### Adding Barbers

1. Log in as admin at `/admin/dashboard`
2. Go to Barbers section
3. Click "Add Barber"
4. Upload photo, enter details, and save

### Adding Services

1. Log in as admin at `/admin/dashboard`
2. Go to Services section
3. Click "Add Service"
4. Enter service details, price, and duration

### Managing Appointments

- **Admin**: View all appointments at `/admin/dashboard/appointments`
- **Staff**: View assigned appointments at `/staff/dashboard`

### Changing Colors

The color palette is defined in Tailwind CSS classes:
- Primary dark: `#051A24`
- Secondary dark: `#0D212C`
- Light text: `#F6FCFF`, `#E0EBF0`
- Body text: `#051A24`

## Security Notes

- Never commit `.env.local` to version control
- Use Supabase Row Level Security (RLS) policies
- Service role key should only be used server-side
- Admin users should be manually assigned in the database

## Future Enhancements

- Email notifications for booking confirmations
- SMS reminders for appointments
- Payment processing integration
- Calendar integration (Google Calendar, Outlook)
- Customer booking history
- Analytics and reporting dashboard

## License

This project is open source and available for personal and commercial use.

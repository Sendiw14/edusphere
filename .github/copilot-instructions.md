# EduSphere - Predictive Campus Management System

## Project Overview
EduSphere is a production-ready predictive campus management system built with Next.js 14, TypeScript, Tailwind CSS, and Prisma ORM.

## Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js with RBAC
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod validation

## Project Structure
```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Authentication pages
│   ├── (dashboard)/       # Main dashboard routes
│   ├── admin/             # Admin panel routes
│   └── api/               # API routes
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── dashboard/        # Dashboard-specific components
│   └── analytics/        # Charts and analytics components
├── lib/                   # Utilities and configurations
│   ├── prisma.ts         # Prisma client
│   ├── auth.ts           # NextAuth configuration
│   └── utils.ts          # Helper functions
├── types/                 # TypeScript type definitions
└── hooks/                 # Custom React hooks
```

## Development Commands
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run db:push` - Push Prisma schema to database
- `npm run db:seed` - Seed database with sample data

## Roles & Permissions
- **Student**: View own attendance, grades, timetable, submit leave requests
- **Teacher**: Manage attendance, grades for assigned classes, view workload
- **Admin**: Full system access, user management, analytics, audit logs

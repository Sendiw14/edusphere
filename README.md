# EduSphere - Predictive Campus Management System

<div align="center">
  <img src="https://via.placeholder.com/200x200/3B82F6/FFFFFF?text=EduSphere" alt="EduSphere Logo" width="200"/>
  
  **A production-ready predictive campus management system built with modern web technologies**

  [![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
  [![Prisma](https://img.shields.io/badge/Prisma-5.0-2D3748?logo=prisma)](https://www.prisma.io/)
</div>

---

## 🌟 Features

### Core Features
- **🔐 Role-Based Access Control (RBAC)** - Secure authentication with Student, Teacher, and Admin roles
- **📊 Attendance Management** - Track and manage student attendance with bulk operations
- **📝 Grade Management** - Complete grading system with audit trails
- **📅 Timetable Management** - Visual scheduling for classes and teachers
- **🏫 Multi-Campus Support** - Manage multiple campuses from a single dashboard
- **📆 Multi-Semester Support** - Handle multiple academic terms efficiently

### Predictive Intelligence
- **📈 Attendance Analytics** - Trend analysis and anomaly detection
- **⚠️ Drop Risk Prediction** - Identify at-risk students early
- **📊 Grade Analytics** - Performance distribution and insights
- **👨‍🏫 Workload Optimization** - Teacher workload analysis and recommendations
- **🏥 Institution Health Metrics** - Overall campus performance indicators

### Enterprise Features
- **📋 Audit Logging** - Complete audit trail of all system activities
- **📤 Bulk Operations** - Import/export students, enrollments, and grades
- **✅ Approval Workflows** - Leave requests, grade corrections, and more
- **🔔 Notification System** - In-app and email notifications
- **📱 Responsive Design** - Works seamlessly on desktop and mobile

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/edusphere.git
   cd edusphere
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Update `.env` with your database credentials:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/edusphere"
   NEXTAUTH_SECRET="your-super-secret-key"
   NEXTAUTH_URL="http://localhost:3000"
   ```

4. **Set up the database**
   ```bash
   npm run db:push
   npm run db:seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open in browser**
   Visit [http://localhost:3000](http://localhost:3000)

---

## 📋 Test Credentials

After seeding the database, use these credentials to log in:

| Role    | Email                                    | Password   |
|---------|------------------------------------------|------------|
| Admin   | admin@edusphere.edu                      | admin123   |
| Teacher | john.smith@edusphere.edu                 | teacher123 |
| Student | alice.brown@student.edusphere.edu        | student123 |

---

## 🏗️ Tech Stack

| Category        | Technology                                              |
|-----------------|--------------------------------------------------------|
| **Framework**   | Next.js 14 (App Router)                                |
| **Language**    | TypeScript                                              |
| **Styling**     | Tailwind CSS + shadcn/ui                               |
| **Database**    | PostgreSQL + Prisma ORM                                |
| **Auth**        | NextAuth.js                                            |
| **Charts**      | Recharts                                               |
| **Forms**       | React Hook Form + Zod                                  |
| **Icons**       | Lucide React                                           |

---

## 📁 Project Structure

```
src/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Authentication pages
│   │   └── login/           # Login page
│   ├── (dashboard)/         # Main dashboard routes
│   │   └── dashboard/       # Dashboard pages
│   │       ├── analytics/   # Analytics dashboard
│   │       ├── attendance/  # Attendance management
│   │       ├── grades/      # Grade management
│   │       └── timetable/   # Timetable view
│   ├── admin/               # Admin panel
│   │   ├── audit-logs/      # Audit log viewer
│   │   ├── campuses/        # Campus management
│   │   └── users/           # User management
│   └── api/                 # API routes
│       ├── analytics/       # Analytics endpoints
│       ├── attendance/      # Attendance CRUD
│       ├── classes/         # Class management
│       ├── courses/         # Course management
│       ├── enrollments/     # Enrollment management
│       ├── grades/          # Grade CRUD
│       ├── requests/        # Request/approval system
│       └── users/           # User management
├── components/              # React components
│   ├── dashboard/           # Dashboard components
│   ├── providers.tsx        # Context providers
│   └── ui/                  # shadcn/ui components
├── lib/                     # Utilities and configs
│   ├── analytics.ts         # Analytics functions
│   ├── audit.ts             # Audit logging
│   ├── auth.ts              # NextAuth configuration
│   ├── prisma.ts            # Prisma client
│   ├── utils.ts             # Helper functions
│   └── validations.ts       # Zod schemas
└── hooks/                   # Custom React hooks

prisma/
├── schema.prisma            # Database schema
└── seed.ts                  # Database seeding
```

---

## 📊 Database Schema

### Core Models
- **User** - Base user with authentication
- **Student** - Student profile with academic info
- **Teacher** - Teacher profile with department
- **Campus** - Institution campuses
- **Semester** - Academic terms

### Academic Models
- **Course** - Course definitions
- **Class** - Class sections per semester
- **Enrollment** - Student-class relationships
- **AttendanceRecord** - Attendance tracking
- **Grade** - Student grades
- **Timetable** - Class schedules

### System Models
- **Request** - Approval workflow items
- **Notification** - User notifications
- **AuditLog** - Activity tracking

---

## 🛠️ Available Scripts

| Command             | Description                        |
|--------------------|------------------------------------|
| `npm run dev`      | Start development server           |
| `npm run build`    | Build for production               |
| `npm run start`    | Start production server            |
| `npm run lint`     | Run ESLint                         |
| `npm run db:push`  | Push Prisma schema to database     |
| `npm run db:seed`  | Seed database with sample data     |
| `npm run db:studio`| Open Prisma Studio                 |

---

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/signin` - Sign in
- `POST /api/auth/signout` - Sign out

### Users
- `GET /api/users` - List users (Admin only)
- `POST /api/users` - Create user (Admin only)
- `GET /api/users/:id` - Get user details
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Deactivate user

### Attendance
- `GET /api/attendance` - List attendance records
- `POST /api/attendance` - Mark attendance
- `POST /api/attendance/bulk` - Bulk mark attendance

### Grades
- `GET /api/grades` - List grades
- `POST /api/grades` - Create grade
- `PATCH /api/grades/:id` - Update grade
- `DELETE /api/grades/:id` - Delete grade

### Analytics
- `GET /api/analytics?type=attendance` - Attendance analytics
- `GET /api/analytics?type=grades` - Grade analytics
- `GET /api/analytics?type=risk` - At-risk students
- `GET /api/analytics?type=overview` - Institution overview

---

## 🚀 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Docker

```dockerfile
# Build
docker build -t edusphere .

# Run
docker run -p 3000:3000 edusphere
```

---

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

<div align="center">
  <p>Built with ❤️ using Next.js and Prisma</p>
</div>

# EduSphere - Setup & Deployment Guide

## Local Development Setup

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/edusphere.git
cd edusphere
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Environment Variables
```bash
# Copy the example file
cp .env.example .env

# Edit .env with your actual values
# Required:
# - DATABASE_URL: PostgreSQL connection string
# - NEXTAUTH_URL: Your application URL (http://localhost:3000 for dev)
# - NEXTAUTH_SECRET: Generate with: openssl rand -base64 33
```

### 4. Setup Database
```bash
# Run Prisma migrations
npm run db:push

# Seed database with sample data
npm run db:seed
```

### 5. Start Development Server
```bash
npm run dev
```

Visit `http://localhost:3000` in your browser.

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@edusphere.edu | admin123 |
| Teacher | teacher@edusphere.edu | teacher123 |
| Student | student@edusphere.edu | student123 |

---

## Production Deployment

### Build for Production
```bash
npm run build
npm start
```

### Environment Variables for Production
Make sure to set these in your production environment:

```bash
DATABASE_URL="postgresql://user:password@prod-host:5432/edusphere"
NEXTAUTH_URL="https://yourdomain.com"
NEXTAUTH_SECRET="your-super-secret-key-generated-securely"
```

### Security Notes
- Always change `NEXTAUTH_SECRET` in production
- Use a strong, randomly generated secret
- Keep your database credentials secure
- Enable HTTPS on production

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint checks |
| `npm run db:push` | Sync Prisma schema with database |
| `npm run db:seed` | Seed database with sample data |
| `npm run db:studio` | Open Prisma Studio GUI |

---

## Project Structure

```
edusphere/
├── src/
│   ├── app/              # Next.js App Router pages
│   ├── components/       # React components
│   ├── lib/              # Utilities and configurations
│   ├── types/            # TypeScript type definitions
│   └── middleware.ts     # Next.js middleware
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Database seed script
├── public/               # Static assets
├── .env.example          # Environment variables template
├── package.json          # Dependencies and scripts
└── tsconfig.json         # TypeScript configuration
```

---

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check DATABASE_URL format
- Ensure database user has proper permissions

### Build Errors
- Clear `.next/` folder: `rm -rf .next/`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Regenerate Prisma: `npm run db:generate`

### Port Already in Use
The application defaults to port 3000. If it's in use, Next.js will try port 3001 automatically.

---

## Technologies Used

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui
- **Database**: PostgreSQL, Prisma ORM
- **Authentication**: NextAuth.js
- **Forms**: React Hook Form, Zod validation
- **Charts**: Recharts
- **Icons**: Lucide React

---

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please create an issue on GitHub.

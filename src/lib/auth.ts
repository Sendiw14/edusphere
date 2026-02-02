import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import prisma from './prisma';
import { Role } from '@prisma/client';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role;
      firstName: string;
      lastName: string;
      avatarUrl?: string | null;
    };
  }

  interface User {
    id: string;
    email: string;
    role: Role;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: Role;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as NextAuthOptions['adapter'],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required');
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        });

        if (!user || !user.isActive) {
          throw new Error('Invalid credentials or account is disabled');
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) {
          throw new Error('Invalid credentials');
        }

        // Update last login
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        // Log the login
        await prisma.auditLog.create({
          data: {
            userId: user.id,
            action: 'LOGIN',
            entityType: 'User',
            entityId: user.id,
          },
        });

        return {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
          avatarUrl: user.avatarUrl,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.avatarUrl = user.avatarUrl;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.firstName = token.firstName;
        session.user.lastName = token.lastName;
        session.user.name = `${token.firstName} ${token.lastName}`;
        session.user.avatarUrl = token.avatarUrl;
      }
      return session;
    },
  },
};

// Helper function to get session on server
export async function getServerSession() {
  const { getServerSession: getSession } = await import('next-auth');
  return getSession(authOptions);
}

// RBAC permission checking
export type Permission =
  | 'view:dashboard'
  | 'view:own-attendance'
  | 'view:own-grades'
  | 'view:own-timetable'
  | 'submit:leave-request'
  | 'view:class-attendance'
  | 'manage:attendance'
  | 'manage:grades'
  | 'view:workload'
  | 'manage:users'
  | 'manage:courses'
  | 'manage:semesters'
  | 'manage:campuses'
  | 'view:audit-logs'
  | 'view:analytics'
  | 'manage:requests'
  | 'bulk:import'
  | 'bulk:export';

const rolePermissions: Record<Role, Permission[]> = {
  STUDENT: [
    'view:dashboard',
    'view:own-attendance',
    'view:own-grades',
    'view:own-timetable',
    'submit:leave-request',
  ],
  TEACHER: [
    'view:dashboard',
    'view:class-attendance',
    'manage:attendance',
    'manage:grades',
    'view:workload',
    'view:own-timetable',
    'manage:requests',
  ],
  ADMIN: [
    'view:dashboard',
    'manage:users',
    'manage:courses',
    'manage:semesters',
    'manage:campuses',
    'view:audit-logs',
    'view:analytics',
    'manage:requests',
    'manage:attendance',
    'manage:grades',
    'bulk:import',
    'bulk:export',
    'view:class-attendance',
    'view:workload',
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) ?? false;
}

export function getPermissions(role: Role): Permission[] {
  return rolePermissions[role] ?? [];
}

export function requirePermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Unauthorized: Missing permission ${permission}`);
  }
}

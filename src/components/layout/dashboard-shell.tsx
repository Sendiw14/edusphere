'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  BarChart3,
  FileText,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ClipboardCheck,
  Award,
  UserCog,
  Building2,
  History,
} from 'lucide-react';
import { getInitials } from '@/lib/utils';

type Role = 'STUDENT' | 'TEACHER' | 'ADMIN';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles: Role[];
}

const navItems: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
  {
    href: '/dashboard/attendance',
    label: 'Attendance',
    icon: <ClipboardCheck className="h-5 w-5" />,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
  {
    href: '/dashboard/grades',
    label: 'Grades',
    icon: <Award className="h-5 w-5" />,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
  {
    href: '/dashboard/courses',
    label: 'Courses',
    icon: <BookOpen className="h-5 w-5" />,
    roles: ['TEACHER', 'ADMIN'],
  },
  {
    href: '/dashboard/timetable',
    label: 'Timetable',
    icon: <Calendar className="h-5 w-5" />,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
  {
    href: '/dashboard/analytics',
    label: 'Analytics',
    icon: <BarChart3 className="h-5 w-5" />,
    roles: ['TEACHER', 'ADMIN'],
  },
  {
    href: '/dashboard/requests',
    label: 'Requests',
    icon: <FileText className="h-5 w-5" />,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
];

const adminNavItems: NavItem[] = [
  {
    href: '/admin',
    label: 'Admin Dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    href: '/admin/users',
    label: 'Users',
    icon: <UserCog className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    href: '/admin/classes',
    label: 'Classes',
    icon: <Users className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    href: '/admin/courses',
    label: 'Courses',
    icon: <BookOpen className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    href: '/admin/campuses',
    label: 'Campuses',
    icon: <Building2 className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    href: '/admin/audit-logs',
    label: 'Audit Logs',
    icon: <History className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
  {
    href: '/admin/settings',
    label: 'Settings',
    icon: <Settings className="h-5 w-5" />,
    roles: ['ADMIN'],
  },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const userRole = session?.user?.role as Role | undefined;

  const filteredNavItems = navItems.filter(
    (item) => userRole && item.roles.includes(userRole)
  );

  const filteredAdminItems = adminNavItems.filter(
    (item) => userRole && item.roles.includes(userRole)
  );

  const isActiveLink = (href: string) => {
    if (href === '/dashboard' || href === '/admin') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r transform transition-transform lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-4 border-b">
            <Link href="/dashboard" className="flex items-center gap-2">
              <GraduationCap className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-primary">EduSphere</span>
            </Link>
            <button
              className="lg:hidden p-2 hover:bg-gray-100 rounded-md"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Main Menu
            </p>
            {filteredNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                  isActiveLink(item.href)
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-gray-100 hover:text-foreground'
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            ))}

            {filteredAdminItems.length > 0 && (
              <>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-6 mb-2">
                  Administration
                </p>
                {filteredAdminItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActiveLink(item.href)
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-gray-100 hover:text-foreground'
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ))}
              </>
            )}
          </nav>

          {/* User info */}
          <div className="p-4 border-t">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={session?.user?.avatarUrl || ''} />
                <AvatarFallback>
                  {session?.user ? getInitials(session.user.firstName, session.user.lastName) : '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{session?.user?.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{session?.user?.role?.toLowerCase()}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top header */}
        <header className="sticky top-0 z-30 bg-white border-b h-16">
          <div className="flex items-center justify-between h-full px-4">
            <button
              className="lg:hidden p-2 hover:bg-gray-100 rounded-md"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex-1" />

            <div className="flex items-center gap-4">
              {/* Notifications */}
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center">
                  3
                </span>
              </Button>

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={session?.user?.avatarUrl || ''} />
                      <AvatarFallback>
                        {session?.user ? getInitials(session.user.firstName, session.user.lastName) : '?'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{session?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{session?.user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings">
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => signOut({ callbackUrl: '/login' })}
                    className="text-red-600 focus:text-red-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}

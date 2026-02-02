import { getServerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings, Database, Shield, Bell, Globe, Clock } from 'lucide-react';

interface SemesterType {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}

export default async function SettingsPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.user.role !== 'ADMIN') redirect('/dashboard');

  // Get system stats
  const [userCount, courseCount, classCount, campusCount, activeSemester] = await Promise.all([
    prisma.user.count(),
    prisma.course.count(),
    prisma.class.count(),
    prisma.campus.count(),
    prisma.semester.findFirst({ where: { isActive: true } }),
  ]);

  const systemInfo = {
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    database: 'PostgreSQL',
    framework: 'Next.js 14',
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Settings</h1>
          <p className="text-muted-foreground mt-1">
            Configure and manage system settings
          </p>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          <Clock className="mr-1 h-3 w-3" />
          v{systemInfo.version}
        </Badge>
      </div>

      {/* System Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courseCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Classes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{classCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Campuses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campusCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Active Semester */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Active Semester
            </CardTitle>
            <CardDescription>Current active academic semester</CardDescription>
          </CardHeader>
          <CardContent>
            {activeSemester ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{(activeSemester as SemesterType).name}</span>
                  <Badge variant="success">Active</Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  <p>
                    Start: {new Date((activeSemester as SemesterType).startDate).toLocaleDateString()}
                  </p>
                  <p>
                    End: {new Date((activeSemester as SemesterType).endDate).toLocaleDateString()}
                  </p>
                </div>
                <Button variant="outline" size="sm" className="w-full">
                  Manage Semesters
                </Button>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted-foreground">No active semester</p>
                <Button variant="outline" size="sm" className="mt-2">
                  Set Active Semester
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* System Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              System Information
            </CardTitle>
            <CardDescription>Technical details about the system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Version</span>
                <span className="font-medium">{systemInfo.version}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Environment</span>
                <Badge variant={systemInfo.environment === 'production' ? 'default' : 'secondary'}>
                  {systemInfo.environment}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Database</span>
                <span className="font-medium">{systemInfo.database}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Framework</span>
                <span className="font-medium">{systemInfo.framework}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Settings Sections */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover:border-primary/50 transition-colors cursor-pointer">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              Security Settings
            </CardTitle>
            <CardDescription>Password policies, session management</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">Configure</Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-colors cursor-pointer">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-yellow-600" />
              Notification Settings
            </CardTitle>
            <CardDescription>Email alerts, push notifications</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">Configure</Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-colors cursor-pointer">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-green-600" />
              General Settings
            </CardTitle>
            <CardDescription>Timezone, language, date format</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">Configure</Button>
          </CardContent>
        </Card>
      </div>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Settings className="h-5 w-5" />
            Danger Zone
          </CardTitle>
          <CardDescription>Irreversible and destructive actions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Reset All Attendance Records</p>
              <p className="text-sm text-muted-foreground">
                Delete all attendance data. This action cannot be undone.
              </p>
            </div>
            <Button variant="destructive" size="sm" disabled>
              Reset
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Clear Audit Logs</p>
              <p className="text-sm text-muted-foreground">
                Remove all system audit logs older than 90 days.
              </p>
            </div>
            <Button variant="destructive" size="sm" disabled>
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

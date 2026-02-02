import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Users,
  BookOpen,
  Building2,
  AlertTriangle,
  TrendingUp,
  Activity,
  FileText,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { getInstitutionHealth } from '@/lib/analytics';

// Type definitions
interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  createdAt: Date;
  user: { firstName: string; lastName: string };
}

export async function AdminDashboard() {
  // Get institution health metrics
  const health = await getInstitutionHealth();

  // Get recent activity counts
  const [
    totalUsers,
    activeStudents,
    activeTeachers,
    totalCourses,
    totalCampuses,
    recentAuditLogs,
    pendingRequests,
  ] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.student.count(),
    prisma.teacher.count(),
    prisma.course.count({ where: { isActive: true } }),
    prisma.campus.count({ where: { isActive: true } }),
    prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
      },
    }),
    prisma.request.count({ where: { status: 'PENDING' } }),
  ]);

  // Get at-risk students distribution
  const atRiskStudents = await prisma.student.groupBy({
    by: ['riskScore'],
    _count: true,
    where: {
      riskScore: { gte: 40 },
    },
  });

  const highRiskCount = await prisma.student.count({
    where: { riskScore: { gte: 70 } },
  });
  const mediumRiskCount = await prisma.student.count({
    where: { riskScore: { gte: 40, lt: 70 } },
  });

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary">{activeStudents} students</Badge>
              <Badge variant="secondary">{activeTeachers} teachers</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{health.overallAttendanceRate}%</div>
            <Progress value={health.overallAttendanceRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              Last 30 days average
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">At-Risk Students</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{health.atRiskStudents}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="destructive">{highRiskCount} high</Badge>
              <Badge variant="warning">{mediumRiskCount} medium</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Health Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{health.healthScore}/100</div>
            <Progress 
              value={health.healthScore} 
              className={`mt-2 ${
                health.healthScore >= 80 
                  ? '[&>div]:bg-green-500' 
                  : health.healthScore >= 60 
                    ? '[&>div]:bg-yellow-500' 
                    : '[&>div]:bg-red-500'
              }`} 
            />
            <p className="text-xs text-muted-foreground mt-2">
              Institution overall health
            </p>
          </CardContent>
        </Card>
      </div>

      {/* System Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCourses}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Campuses</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCampuses}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingRequests}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system audit logs</CardDescription>
          </CardHeader>
          <CardContent>
            {recentAuditLogs.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">
                No recent activity.
              </p>
            ) : (
              <div className="space-y-4">
                {recentAuditLogs.slice(0, 5).map((log: AuditLogItem) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-sm">
                        {log.user.firstName} {log.user.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {log.action} on {log.entityType}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle>System Overview</CardTitle>
            <CardDescription>Key performance indicators</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total Enrollments</span>
                <span className="font-bold">{health.activeEnrollments}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Active Classes</span>
                <span className="font-bold">{health.totalClasses}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Student/Teacher Ratio</span>
                <span className="font-bold">
                  {activeTeachers > 0 
                    ? Math.round(activeStudents / activeTeachers) 
                    : 'N/A'}:1
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Average Class Size</span>
                <span className="font-bold">
                  {health.totalClasses > 0 
                    ? Math.round(health.activeEnrollments / health.totalClasses) 
                    : 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Admin Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <Users className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">Manage Users</p>
              <p className="text-sm text-muted-foreground">
                Add, edit, or disable users
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <BookOpen className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">Manage Courses</p>
              <p className="text-sm text-muted-foreground">
                Create and configure courses
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <TrendingUp className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">View Analytics</p>
              <p className="text-sm text-muted-foreground">
                Detailed reports and insights
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <FileText className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">Bulk Import</p>
              <p className="text-sm text-muted-foreground">
                Import students and grades
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

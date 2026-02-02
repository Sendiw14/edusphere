import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Users,
  BookOpen,
  ClipboardCheck,
  Clock,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { getTeacherWorkload } from '@/lib/analytics';

interface TeacherDashboardProps {
  userId: string;
}

// Type definitions
interface ClassItem {
  id: string;
  section: string;
  capacity: number;
  course: { name: string; code: string };
  enrollments: { id: string }[];
}

interface TimetableItem {
  id: string;
  startTime: string;
  endTime: string;
  room: string | null;
  class: { course: { name: string }; enrollments: { id: string }[] };
}

interface AtRiskStudent {
  id: string;
  riskScore: number | null;
  user: { firstName: string; lastName: string };
  enrollments: { class: { course: { code: string } } }[];
}

export async function TeacherDashboard({ userId }: TeacherDashboardProps) {
  // Fetch teacher data
  const teacher = await prisma.teacher.findFirst({
    where: { userId },
    include: {
      user: true,
      classes: {
        where: { isActive: true },
        include: {
          course: true,
          enrollments: { where: { isActive: true } },
        },
      },
    },
  });

  if (!teacher) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Teacher profile not found.</p>
      </div>
    );
  }

  // Get workload analysis
  const workload = await getTeacherWorkload(teacher.id);

  // Get pending approval requests
  const pendingRequests = await prisma.request.count({
    where: {
      status: 'PENDING',
      type: { in: ['LEAVE', 'GRADE_CORRECTION'] },
    },
  });

  // Get today's classes
  const today = new Date().getDay();
  const todaysClasses = await prisma.timetable.findMany({
    where: {
      teacherId: teacher.id,
      dayOfWeek: today,
      isActive: true,
    },
    include: {
      class: {
        include: {
          course: true,
          enrollments: { where: { isActive: true } },
        },
      },
    },
    orderBy: { startTime: 'asc' },
  });

  // Get students at risk in teacher's classes
  const classIds = teacher.classes.map((c: ClassItem) => c.id);
  const atRiskStudents = await prisma.student.findMany({
    where: {
      riskScore: { gte: 70 },
      enrollments: {
        some: {
          classId: { in: classIds },
          isActive: true,
        },
      },
    },
    include: {
      user: true,
      enrollments: {
        where: { classId: { in: classIds }, isActive: true },
        include: { class: { include: { course: true } } },
      },
    },
    take: 5,
  });

  // Get recent attendance needing marking
  const unmarkedAttendance = await prisma.class.findMany({
    where: {
      id: { in: classIds },
      timetables: {
        some: {
          dayOfWeek: today,
        },
      },
    },
    include: {
      course: true,
      enrollments: { where: { isActive: true } },
    },
  });

  const totalStudents = teacher.classes.reduce(
    (sum: number, c: ClassItem) => sum + c.enrollments.length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStudents}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Across {teacher.classes.length} classes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Classes</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teacher.classes.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              This semester
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workload?.weeklyHours || 0}</div>
            <Progress 
              value={workload?.utilizationRate || 0} 
              className="mt-2" 
            />
            <p className="text-xs text-muted-foreground mt-2">
              {workload?.utilizationRate || 0}% of max workload
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingRequests}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Awaiting your review
            </p>
          </CardContent>
        </Card>
      </div>

      {/* At-Risk Students Alert */}
      {atRiskStudents.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader className="flex flex-row items-center gap-4">
            <AlertTriangle className="h-8 w-8 text-yellow-600" />
            <div>
              <CardTitle className="text-yellow-800">
                Students At Risk
              </CardTitle>
              <CardDescription className="text-yellow-700">
                {atRiskStudents.length} student(s) in your classes need attention
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {atRiskStudents.map((student: AtRiskStudent) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border"
                >
                  <div>
                    <p className="font-medium">
                      {student.user.firstName} {student.user.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {student.enrollments.map((e: { class: { course: { code: string } } }) => e.class.course.code).join(', ')}
                    </p>
                  </div>
                  <Badge variant="destructive">
                    Risk: {student.riskScore}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Today's Schedule */}
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Classes</CardTitle>
            <CardDescription>Your teaching schedule for today</CardDescription>
          </CardHeader>
          <CardContent>
            {todaysClasses.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">
                No classes scheduled for today.
              </p>
            ) : (
              <div className="space-y-4">
                {todaysClasses.map((item: TimetableItem) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{item.class.course.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.startTime} - {item.endTime} | {item.class.enrollments.length} students
                      </p>
                    </div>
                    <Badge variant="outline">{item.room || 'TBA'}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Classes */}
        <Card>
          <CardHeader>
            <CardTitle>My Classes</CardTitle>
            <CardDescription>Classes you&apos;re teaching this semester</CardDescription>
          </CardHeader>
          <CardContent>
            {teacher.classes.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">
                No classes assigned.
              </p>
            ) : (
              <div className="space-y-4">
                {teacher.classes.slice(0, 5).map((cls: ClassItem) => (
                  <div
                    key={cls.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{cls.course.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Section {cls.section} | {cls.enrollments.length}/{cls.capacity} students
                      </p>
                    </div>
                    <Badge>{cls.course.code}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks for today</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <ClipboardCheck className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">Mark Attendance</p>
              <p className="text-sm text-muted-foreground">
                {unmarkedAttendance.length} classes today
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <TrendingUp className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">Enter Grades</p>
              <p className="text-sm text-muted-foreground">
                Record assessment results
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <Users className="h-8 w-8 text-primary mb-2" />
              <p className="font-medium">View Requests</p>
              <p className="text-sm text-muted-foreground">
                {pendingRequests} pending requests
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

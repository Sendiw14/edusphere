import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ClipboardCheck,
  Award,
  Calendar,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { calculatePercentage, getRiskLevel, getRiskColor } from '@/lib/utils';

interface StudentDashboardProps {
  userId: string;
}

// Type definitions
interface TimetableItem {
  id: string;
  startTime: string;
  endTime: string;
  room: string | null;
  class: { course: { name: string } };
}

interface GradeItem {
  id: string;
  name: string;
  score: number;
  maxScore: number;
  class: { course: { name: string } };
}

interface EnrollmentItem {
  id: string;
  classId: string;
  class: { 
    section: string;
    course: { name: string; code: string; credits: number }; 
    teacher: { user: { firstName: string; lastName: string } } 
  };
}

export async function StudentDashboard({ userId }: StudentDashboardProps) {
  // Fetch student data
  const student = await prisma.student.findFirst({
    where: { userId },
    include: {
      user: true,
      enrollments: {
        where: { isActive: true },
        include: {
          class: {
            include: {
              course: true,
              teacher: { include: { user: true } },
            },
          },
        },
      },
    },
  });

  if (!student) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Student profile not found.</p>
      </div>
    );
  }

  // Get attendance stats for current month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const attendanceRecords = await prisma.attendanceRecord.findMany({
    where: {
      studentId: student.id,
      date: { gte: startOfMonth },
    },
  });

  const presentCount = attendanceRecords.filter(
    (r: { status: string }) => r.status === 'PRESENT' || r.status === 'LATE'
  ).length;
  const attendanceRate = calculatePercentage(presentCount, attendanceRecords.length);

  // Get recent grades through enrollments
  const recentGrades = await prisma.grade.findMany({
    where: { 
      enrollment: {
        studentId: student.id
      }
    },
    include: { 
      class: { include: { course: true } },
      enrollment: true
    },
    orderBy: { gradedAt: 'desc' },
    take: 5,
  });

  // Get upcoming classes (timetable)
  const today = new Date().getDay();
  const upcomingClasses = await prisma.timetable.findMany({
    where: {
      classId: { in: student.enrollments.map((e: { classId: string }) => e.classId) },
      dayOfWeek: today,
      isActive: true,
    },
    include: {
      class: { include: { course: true } },
    },
    orderBy: { startTime: 'asc' },
    take: 4,
  });

  // Get pending requests
  const pendingRequests = await prisma.request.count({
    where: {
      requestedById: userId,
      status: 'PENDING',
    },
  });

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceRate}%</div>
            <Progress value={attendanceRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {presentCount} of {attendanceRecords.length} classes this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current GPA</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {student.gpa?.toFixed(2) || 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Based on all completed courses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enrolled Courses</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{student.enrollments.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Active enrollments this semester
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingRequests}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Leave requests awaiting approval
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Alert if applicable */}
      {student.riskScore && student.riskScore >= 40 && (
        <Card className={getRiskColor(student.riskScore)}>
          <CardHeader className="flex flex-row items-center gap-4">
            <AlertTriangle className="h-8 w-8" />
            <div>
              <CardTitle>Academic Risk Alert</CardTitle>
              <CardDescription className="text-current opacity-80">
                Your current risk level is {getRiskLevel(student.riskScore)}. 
                Please connect with your academic advisor.
              </CardDescription>
            </div>
          </CardHeader>
          {student.riskFactors && (
            <CardContent>
              <p className="font-medium mb-2">Contributing factors:</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {(student.riskFactors as { factor: string; description: string }[]).map((f, i) => (
                  <li key={i}>{f.description}</li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Today's Schedule */}
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Schedule</CardTitle>
            <CardDescription>Your classes for today</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingClasses.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">
                No classes scheduled for today.
              </p>
            ) : (
              <div className="space-y-4">
                {upcomingClasses.map((item: TimetableItem) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{item.class.course.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.startTime} - {item.endTime}
                      </p>
                    </div>
                    <Badge variant="outline">{item.room || 'TBA'}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Grades */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Grades</CardTitle>
            <CardDescription>Your latest assessment results</CardDescription>
          </CardHeader>
          <CardContent>
            {recentGrades.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">
                No grades recorded yet.
              </p>
            ) : (
              <div className="space-y-4">
                {recentGrades.map((grade: GradeItem) => (
                  <div
                    key={grade.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{grade.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {grade.class.course.name}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">
                        {grade.score}/{grade.maxScore}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {Math.round((grade.score / grade.maxScore) * 100)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Enrolled Courses */}
      <Card>
        <CardHeader>
          <CardTitle>My Courses</CardTitle>
          <CardDescription>Courses you are currently enrolled in</CardDescription>
        </CardHeader>
        <CardContent>
          {student.enrollments.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">
              You are not enrolled in any courses.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {student.enrollments.map((enrollment: EnrollmentItem) => (
                <div
                  key={enrollment.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{enrollment.class.course.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {enrollment.class.course.code} - Section {enrollment.class.section}
                      </p>
                    </div>
                    <Badge>{enrollment.class.course.credits} credits</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Instructor: {enrollment.class.teacher.user.firstName}{' '}
                    {enrollment.class.teacher.user.lastName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

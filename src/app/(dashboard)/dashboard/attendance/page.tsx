import { getServerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, getAttendanceColor } from '@/lib/utils';

// Type definitions
interface AttendanceRecordType {
  id: string;
  status: string;
  date: Date;
  remarks: string | null;
  class: { course: { name: string; code: string } };
}

interface ClassType {
  id: string;
  section: string;
  course: { name: string; code: string };
  enrollments: { id: string }[];
  teacher: { user: { firstName: string; lastName: string } };
}

export default async function AttendancePage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  const { role, id: userId } = session.user;

  let attendanceRecords: Awaited<ReturnType<typeof getStudentAttendance>> = [];
  let classes: Awaited<ReturnType<typeof getTeacherClasses>> = [];

  if (role === 'STUDENT') {
    attendanceRecords = await getStudentAttendance(userId);
  } else {
    classes = await getTeacherClasses(userId, role);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Attendance</h1>
        <p className="text-muted-foreground mt-1">
          {role === 'STUDENT' 
            ? 'View your attendance records' 
            : 'Manage and view attendance for your classes'}
        </p>
      </div>

      {role === 'STUDENT' ? (
        <StudentAttendanceView records={attendanceRecords} />
      ) : (
        <TeacherAttendanceView classes={classes} />
      )}
    </div>
  );
}

async function getStudentAttendance(userId: string) {
  const student = await prisma.student.findFirst({
    where: { userId },
  });

  if (!student) return [];

  return prisma.attendanceRecord.findMany({
    where: { studentId: student.id },
    include: {
      class: { include: { course: true } },
    },
    orderBy: { date: 'desc' },
    take: 50,
  });
}

async function getTeacherClasses(userId: string, role: string) {
  if (role === 'ADMIN') {
    return prisma.class.findMany({
      where: { isActive: true },
      include: {
        course: true,
        teacher: { include: { user: true } },
        enrollments: { where: { isActive: true }, include: { student: { include: { user: true } } } },
      },
      take: 20,
    });
  }

  const teacher = await prisma.teacher.findFirst({
    where: { userId },
  });

  if (!teacher) return [];

  return prisma.class.findMany({
    where: { teacherId: teacher.id, isActive: true },
    include: {
      course: true,
      teacher: { include: { user: true } },
      enrollments: { where: { isActive: true }, include: { student: { include: { user: true } } } },
    },
  });
}

function StudentAttendanceView({ records }: { records: Awaited<ReturnType<typeof getStudentAttendance>> }) {
  if (records.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No attendance records found.</p>
        </CardContent>
      </Card>
    );
  }

  // Calculate stats
  const total = records.length;
  const present = records.filter((r: AttendanceRecordType) => r.status === 'PRESENT').length;
  const late = records.filter((r: AttendanceRecordType) => r.status === 'LATE').length;
  const absent = records.filter((r: AttendanceRecordType) => r.status === 'ABSENT').length;
  const excused = records.filter((r: AttendanceRecordType) => r.status === 'EXCUSED').length;
  const attendanceRate = Math.round(((present + late) / total) * 100);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceRate}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{present}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Late</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{late}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{absent}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Excused</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{excused}</div>
          </CardContent>
        </Card>
      </div>

      {/* Records Table */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance History</CardTitle>
          <CardDescription>Your recent attendance records</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record: AttendanceRecordType) => (
                <TableRow key={record.id}>
                  <TableCell>{formatDate(record.date)}</TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{record.class.course.name}</p>
                      <p className="text-sm text-muted-foreground">{record.class.course.code}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getAttendanceColor(record.status)}>
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{record.remarks || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function TeacherAttendanceView({ classes }: { classes: Awaited<ReturnType<typeof getTeacherClasses>> }) {
  if (classes.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No classes found.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Your Classes</CardTitle>
          <CardDescription>Select a class to mark or view attendance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls: ClassType) => (
              <div
                key={cls.id}
                className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">{cls.course.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {cls.course.code} - Section {cls.section}
                    </p>
                  </div>
                  <Badge variant="outline">{cls.enrollments.length} students</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Teacher: {cls.teacher.user.firstName} {cls.teacher.user.lastName}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

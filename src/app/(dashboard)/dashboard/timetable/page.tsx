import { getServerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getDayName, formatTime } from '@/lib/utils';

// Type definitions
interface TimetableItem {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
  class: { course: { name: string; code: string } };
  teacher: { user: { firstName: string; lastName: string } };
}

interface TimetableByDay {
  [key: number]: TimetableItem[];
}

export default async function TimetablePage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  const { role, id: userId } = session.user;

  let timetable;

  if (role === 'STUDENT') {
    const student = await prisma.student.findFirst({
      where: { userId },
      include: {
        enrollments: {
          where: { isActive: true },
          select: { classId: true },
        },
      },
    });

    if (!student) {
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">Timetable</h1>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Student profile not found.</p>
            </CardContent>
          </Card>
        </div>
      );
    }

    const classIds = student.enrollments.map((e: { classId: string }) => e.classId);
    timetable = await prisma.timetable.findMany({
      where: {
        classId: { in: classIds },
        isActive: true,
      },
      include: {
        class: { include: { course: true } },
        teacher: { include: { user: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  } else if (role === 'TEACHER') {
    const teacher = await prisma.teacher.findFirst({
      where: { userId },
    });

    if (!teacher) {
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">Timetable</h1>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Teacher profile not found.</p>
            </CardContent>
          </Card>
        </div>
      );
    }

    timetable = await prisma.timetable.findMany({
      where: {
        teacherId: teacher.id,
        isActive: true,
      },
      include: {
        class: { include: { course: true, enrollments: { where: { isActive: true } } } },
        teacher: { include: { user: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  } else {
    // Admin sees all
    timetable = await prisma.timetable.findMany({
      where: { isActive: true },
      include: {
        class: { include: { course: true } },
        teacher: { include: { user: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      take: 100,
    });
  }

  // Group by day
  const timetableByDay = timetable.reduce((acc: TimetableByDay, item: TimetableItem) => {
    const day = item.dayOfWeek;
    if (!acc[day]) acc[day] = [];
    acc[day].push(item);
    return acc;
  }, {} as TimetableByDay);

  const days = [1, 2, 3, 4, 5]; // Monday to Friday

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Timetable</h1>
        <p className="text-muted-foreground mt-1">
          Your weekly class schedule
        </p>
      </div>

      {timetable.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No timetable entries found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {days.map((day) => (
            <Card key={day}>
              <CardHeader>
                <CardTitle>{getDayName(day)}</CardTitle>
              </CardHeader>
              <CardContent>
                {!timetableByDay[day] || timetableByDay[day].length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    No classes scheduled
                  </p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {timetableByDay[day].map((item: TimetableItem) => (
                      <div
                        key={item.id}
                        className="p-4 border rounded-lg bg-muted/50"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">{item.class.course.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.class.course.code}
                            </p>
                          </div>
                          <Badge variant="outline">{item.room || 'TBA'}</Badge>
                        </div>
                        <div className="mt-3 text-sm">
                          <p className="font-medium">
                            {formatTime(item.startTime)} - {formatTime(item.endTime)}
                          </p>
                          <p className="text-muted-foreground">
                            {item.teacher.user.firstName} {item.teacher.user.lastName}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

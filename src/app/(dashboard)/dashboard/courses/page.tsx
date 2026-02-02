import { getServerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, BookOpen, Users } from 'lucide-react';

// Type definitions
interface CourseType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  credits: number;
  department: string | null;
  isActive: boolean;
  classes: ClassType[];
}

interface ClassType {
  id: string;
  section: string;
  teacher: { user: { firstName: string; lastName: string } };
  enrollments: { id: string }[];
}

export default async function CoursesPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  const { role, id: userId } = session.user;

  // Only teachers and admins can access this page
  if (role === 'STUDENT') {
    redirect('/dashboard');
  }

  let courses;
  if (role === 'ADMIN') {
    // Admins see all courses
    courses = await prisma.course.findMany({
      where: { isActive: true },
      include: {
        classes: {
          where: { isActive: true },
          include: {
            teacher: { include: { user: true } },
            enrollments: { where: { isActive: true } },
          },
        },
      },
      orderBy: { code: 'asc' },
    });
  } else {
    // Teachers see courses they teach
    const teacher = await prisma.teacher.findFirst({
      where: { userId },
    });

    if (!teacher) {
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">Courses</h1>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Teacher profile not found.</p>
            </CardContent>
          </Card>
        </div>
      );
    }

    const teacherClasses = await prisma.class.findMany({
      where: { teacherId: teacher.id, isActive: true },
      include: {
        course: true,
        teacher: { include: { user: true } },
        enrollments: { where: { isActive: true } },
      },
    });

    // Group by course
    const courseMap = new Map<string, CourseType>();
    for (const cls of teacherClasses) {
      const courseId = cls.course.id;
      if (!courseMap.has(courseId)) {
        courseMap.set(courseId, {
          ...cls.course,
          classes: [],
        });
      }
      courseMap.get(courseId)!.classes.push({
        id: cls.id,
        section: cls.section,
        teacher: cls.teacher,
        enrollments: cls.enrollments,
      });
    }
    courses = Array.from(courseMap.values());
  }

  const stats = {
    totalCourses: courses.length,
    totalClasses: courses.reduce((sum: number, c: CourseType) => sum + c.classes.length, 0),
    totalStudents: courses.reduce(
      (sum: number, c: CourseType) =>
        sum + c.classes.reduce((s: number, cls: ClassType) => s + cls.enrollments.length, 0),
      0
    ),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Courses</h1>
          <p className="text-muted-foreground mt-1">
            {role === 'ADMIN' ? 'Manage all courses' : 'Your assigned courses'}
          </p>
        </div>
        {role === 'ADMIN' && (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Course
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCourses}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClasses}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStudents}</div>
          </CardContent>
        </Card>
      </div>

      {/* Courses List */}
      {courses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">No courses found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course: CourseType) => (
            <Card key={course.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{course.name}</CardTitle>
                    <CardDescription>{course.code}</CardDescription>
                  </div>
                  <Badge variant="outline">{course.credits} Credits</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BookOpen className="h-4 w-4" />
                    <span>{course.department}</span>
                  </div>
                  
                  {course.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {course.description}
                    </p>
                  )}

                  <div className="border-t pt-4">
                    <h4 className="text-sm font-medium mb-2">Classes</h4>
                    {course.classes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No active classes</p>
                    ) : (
                      <div className="space-y-2">
                        {course.classes.map((cls: ClassType) => (
                          <div
                            key={cls.id}
                            className="flex items-center justify-between text-sm bg-muted/50 rounded-md px-3 py-2"
                          >
                            <div>
                              <span className="font-medium">Section {cls.section}</span>
                              <span className="text-muted-foreground ml-2">
                                - {cls.teacher.user.firstName} {cls.teacher.user.lastName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Users className="h-3 w-3" />
                              <span>{cls.enrollments.length}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

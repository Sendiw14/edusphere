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
import { formatDate, getGradeColor } from '@/lib/utils';

// Type definitions
interface EnrollmentType {
  id: string;
  grades: GradeType[];
  class: { id: string; section: string; course: { name: string; code: string } };
}

interface GradeType {
  id: string;
  name: string;
  type: string;
  score: number;
  maxScore: number;
  weight: number;
  gradedAt: Date;
  classId: string;
  class: { id: string; section: string; course: { name: string; code: string } };
}

interface ClassGradeData {
  class: { id: string; section: string; course: { name: string; code: string } };
  grades: GradeType[];
}

export default async function GradesPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  const { role, id: userId } = session.user;

  if (role === 'STUDENT') {
    return <StudentGradesView userId={userId} />;
  }

  return <TeacherGradesView userId={userId} role={role} />;
}

async function StudentGradesView({ userId }: { userId: string }) {
  const student = await prisma.student.findFirst({
    where: { userId },
  });

  if (!student) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Grades</h1>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Student profile not found.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: student.id },
    include: {
      grades: {
        include: {
          class: { include: { course: true } },
        },
        orderBy: { gradedAt: 'desc' },
      },
      class: { include: { course: true } },
    },
  });

  const grades = enrollments.flatMap((e: EnrollmentType) => e.grades);

  // Group grades by class
  const gradesByClass = grades.reduce((acc: Record<string, ClassGradeData>, grade: GradeType) => {
    const key = grade.classId;
    if (!acc[key]) {
      acc[key] = {
        class: grade.class,
        grades: [],
      };
    }
    acc[key].grades.push(grade);
    return acc;
  }, {} as Record<string, ClassGradeData>);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Grades</h1>
        <p className="text-muted-foreground mt-1">
          View your grades and academic performance
        </p>
      </div>

      {/* Overall GPA Card */}
      <Card>
        <CardHeader>
          <CardTitle>Current GPA</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold">{student.gpa?.toFixed(2) || 'N/A'}</div>
          <p className="text-muted-foreground mt-2">
            Based on all completed courses
          </p>
        </CardContent>
      </Card>

      {/* Grades by Class */}
      {Object.entries(gradesByClass).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No grades recorded yet.</p>
          </CardContent>
        </Card>
      ) : (
        (Object.entries(gradesByClass) as [string, ClassGradeData][]).map(([classId, data]) => {
          const totalWeight = data.grades.reduce((sum: number, g: GradeType) => sum + g.weight, 0);
          const weightedSum = data.grades.reduce(
            (sum: number, g: GradeType) => sum + (g.score / g.maxScore) * 100 * g.weight,
            0
          );
          const classAverage = totalWeight > 0 ? weightedSum / totalWeight : 0;

          return (
            <Card key={classId}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{data.class.course.name}</CardTitle>
                    <CardDescription>{data.class.course.code} - Section {data.class.section}</CardDescription>
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-bold ${getGradeColor(classAverage)}`}>
                      {classAverage.toFixed(1)}%
                    </p>
                    <p className="text-sm text-muted-foreground">Class Average</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Assessment</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Percentage</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.grades.map((grade: GradeType) => {
                      const percentage = (grade.score / grade.maxScore) * 100;
                      return (
                        <TableRow key={grade.id}>
                          <TableCell className="font-medium">{grade.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{grade.type}</Badge>
                          </TableCell>
                          <TableCell>
                            {grade.score}/{grade.maxScore}
                          </TableCell>
                          <TableCell className={getGradeColor(percentage)}>
                            {percentage.toFixed(1)}%
                          </TableCell>
                          <TableCell>{formatDate(grade.gradedAt)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

// Type for teacher view
interface TeacherClassType {
  id: string;
  section: string;
  course: { name: string; code: string };
  enrollments: { id: string }[];
}

async function TeacherGradesView({ userId, role }: { userId: string; role: string }) {
  let classes;
  
  if (role === 'ADMIN') {
    classes = await prisma.class.findMany({
      where: { isActive: true },
      include: {
        course: true,
        teacher: { include: { user: true } },
        enrollments: { where: { isActive: true } },
      },
      take: 20,
    });
  } else {
    const teacher = await prisma.teacher.findFirst({
      where: { userId },
    });

    if (!teacher) {
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">Grades</h1>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Teacher profile not found.</p>
            </CardContent>
          </Card>
        </div>
      );
    }

    classes = await prisma.class.findMany({
      where: { teacherId: teacher.id, isActive: true },
      include: {
        course: true,
        teacher: { include: { user: true } },
        enrollments: { where: { isActive: true } },
      },
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Grade Management</h1>
        <p className="text-muted-foreground mt-1">
          Enter and manage grades for your classes
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Classes</CardTitle>
          <CardDescription>Select a class to manage grades</CardDescription>
        </CardHeader>
        <CardContent>
          {classes.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">
              No classes found.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {classes.map((cls: TeacherClassType) => (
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
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

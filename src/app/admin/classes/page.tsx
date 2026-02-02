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
interface ClassType {
  id: string;
  section: string;
  room: string | null;
  capacity: number;
  isActive: boolean;
  course: { code: string; name: string };
  teacher: { user: { firstName: string; lastName: string } };
  semester: { name: string };
  enrollments: { id: string }[];
}

export default async function ClassesPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.user.role !== 'ADMIN') redirect('/dashboard');

  const classes = await prisma.class.findMany({
    include: {
      course: true,
      teacher: { include: { user: true } },
      semester: true,
      enrollments: { where: { isActive: true }, select: { id: true } },
    },
    orderBy: [{ semester: { startDate: 'desc' } }, { course: { code: 'asc' } }],
    take: 100,
  });

  const stats = {
    total: classes.length,
    active: classes.filter((c: ClassType) => c.isActive).length,
    totalEnrollments: classes.reduce((sum: number, c: ClassType) => sum + c.enrollments.length, 0),
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Class Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage all classes across semesters
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Class
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Classes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Enrollments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.totalEnrollments}</div>
          </CardContent>
        </Card>
      </div>

      {/* Classes Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Classes</CardTitle>
          <CardDescription>A list of all classes in the system</CardDescription>
        </CardHeader>
        <CardContent>
          {classes.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-muted-foreground">No classes found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Enrollments</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes.map((cls: ClassType) => (
                  <TableRow key={cls.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{cls.course.code}</p>
                        <p className="text-sm text-muted-foreground">{cls.course.name}</p>
                      </div>
                    </TableCell>
                    <TableCell>{cls.section}</TableCell>
                    <TableCell>
                      {cls.teacher.user.firstName} {cls.teacher.user.lastName}
                    </TableCell>
                    <TableCell>{cls.semester.name}</TableCell>
                    <TableCell>{cls.room || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>{cls.enrollments.length}</span>
                        <span className="text-muted-foreground">/ {cls.capacity}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={cls.isActive ? 'success' : 'secondary'}>
                        {cls.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { getServerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Building2, MapPin, Plus } from 'lucide-react';

// Type definitions
interface CampusType {
  id: string;
  name: string;
  code: string;
  address: string | null;
  isActive: boolean;
  students: { id: string }[];
  teachers: { id: string }[];
  classes: { id: string }[];
}

interface SemesterType {
  id: string;
  name: string;
  code: string;
  startDate: Date;
  endDate: Date;
  isCurrent: boolean;
  isActive: boolean;
}

export default async function CampusesPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.user.role !== 'ADMIN') redirect('/dashboard');

  const campuses = await prisma.campus.findMany({
    include: {
      students: { where: { userId: { not: undefined } }, select: { id: true } },
      teachers: { select: { id: true } },
      classes: { where: { isActive: true }, select: { id: true } },
    },
    orderBy: { name: 'asc' },
  });

  const semesters = await prisma.semester.findMany({
    orderBy: { startDate: 'desc' },
  });

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Campuses & Semesters</h1>
          <p className="text-muted-foreground mt-1">
            Manage your institution&apos;s campuses and academic terms
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Campus
        </Button>
      </div>

      {/* Campuses */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Campuses</h2>
        {campuses.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No campuses configured yet.</p>
              <Button className="mt-4" variant="outline">
                Add Your First Campus
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {campuses.map((campus: CampusType) => (
              <Card key={campus.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>{campus.name}</CardTitle>
                      <CardDescription>{campus.code}</CardDescription>
                    </div>
                    <Badge variant={campus.isActive ? 'success' : 'secondary'}>
                      {campus.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {campus.address && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        {campus.address}
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
                      <div className="text-center">
                        <p className="text-2xl font-bold">{campus.students.length}</p>
                        <p className="text-xs text-muted-foreground">Students</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold">{campus.teachers.length}</p>
                        <p className="text-xs text-muted-foreground">Teachers</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold">{campus.classes.length}</p>
                        <p className="text-xs text-muted-foreground">Classes</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Semesters */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Semesters</h2>
          <Button variant="outline" size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Semester
          </Button>
        </div>
        {semesters.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No semesters configured yet.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3">
                {semesters.map((semester: SemesterType) => (
                  <div
                    key={semester.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{semester.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(semester.startDate).toLocaleDateString()} -{' '}
                        {new Date(semester.endDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {semester.isCurrent && (
                        <Badge variant="success">Current</Badge>
                      )}
                      <Badge variant={semester.isActive ? 'outline' : 'secondary'}>
                        {semester.isActive ? 'Active' : 'Archived'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

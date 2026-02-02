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
import { formatDate } from '@/lib/utils';
import { Plus, FileText, Check, X } from 'lucide-react';

// Type definitions
interface RequestType {
  id: string;
  type: string;
  status: string;
  title: string;
  description: string | null;
  reason: string | null;
  createdAt: Date;
  requestedBy: { firstName: string; lastName: string; email: string };
  approvedBy: { firstName: string; lastName: string } | null;
}

function getStatusBadgeVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'APPROVED':
      return 'default';
    case 'REJECTED':
      return 'destructive';
    case 'PENDING':
      return 'secondary';
    default:
      return 'outline';
  }
}

function getTypeBadgeColor(type: string): string {
  switch (type) {
    case 'LEAVE':
      return 'bg-blue-100 text-blue-800';
    case 'GRADE_CORRECTION':
      return 'bg-purple-100 text-purple-800';
    case 'TIMETABLE_CHANGE':
      return 'bg-orange-100 text-orange-800';
    case 'ENROLLMENT_CHANGE':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export default async function RequestsPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  const { role, id: userId } = session.user;

  // Build query based on role
  let requests;
  if (role === 'STUDENT') {
    // Students see only their own requests
    requests = await prisma.request.findMany({
      where: { requestedById: userId },
      include: {
        requestedBy: {
          select: { firstName: true, lastName: true, email: true },
        },
        approvedBy: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  } else if (role === 'TEACHER') {
    // Teachers see pending requests and their own
    requests = await prisma.request.findMany({
      where: {
        OR: [
          { requestedById: userId },
          { status: 'PENDING', type: { in: ['LEAVE', 'GRADE_CORRECTION'] } },
        ],
      },
      include: {
        requestedBy: {
          select: { firstName: true, lastName: true, email: true },
        },
        approvedBy: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  } else {
    // Admins see all
    requests = await prisma.request.findMany({
      include: {
        requestedBy: {
          select: { firstName: true, lastName: true, email: true },
        },
        approvedBy: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  const stats = {
    total: requests.length,
    pending: requests.filter((r: RequestType) => r.status === 'PENDING').length,
    approved: requests.filter((r: RequestType) => r.status === 'APPROVED').length,
    rejected: requests.filter((r: RequestType) => r.status === 'REJECTED').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Requests</h1>
          <p className="text-muted-foreground mt-1">
            {role === 'STUDENT' 
              ? 'View and submit requests' 
              : 'Manage and review requests'}
          </p>
        </div>
        {role === 'STUDENT' && (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Request
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
          </CardContent>
        </Card>
      </div>

      {/* Requests Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Requests</CardTitle>
          <CardDescription>
            {role === 'STUDENT' ? 'Your request history' : 'Review and manage requests'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-muted-foreground">No requests found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  {role !== 'STUDENT' && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request: RequestType) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">{request.title}</TableCell>
                    <TableCell>
                      <Badge className={getTypeBadgeColor(request.type)} variant="outline">
                        {request.type.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {request.requestedBy.firstName} {request.requestedBy.lastName}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(request.status)}>
                        {request.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(request.createdAt)}</TableCell>
                    {role !== 'STUDENT' && (
                      <TableCell>
                        {request.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="h-8">
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline" className="h-8 text-destructive">
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    )}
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

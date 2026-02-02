import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { z } from 'zod';

const bulkAttendanceSchema = z.object({
  classId: z.string().uuid(),
  date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  records: z.array(
    z.object({
      studentId: z.string().uuid(),
      status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
      notes: z.string().optional(),
    })
  ),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!['ADMIN', 'TEACHER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const result = bulkAttendanceSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { classId, date, records } = result.data;
    const attendanceDate = new Date(date);

    // Verify class exists
    const classExists = await prisma.class.findUnique({
      where: { id: classId },
    });

    if (!classExists) {
      return NextResponse.json({ error: 'Class not found' }, { status: 404 });
    }

    // Process bulk upsert
    const results = await Promise.all(
      records.map(async (record: { studentId: string; status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'; notes?: string }) => {
        const existing = await prisma.attendanceRecord.findFirst({
          where: {
            studentId: record.studentId,
            classId,
            date: attendanceDate,
          },
        });

        if (existing) {
          return prisma.attendanceRecord.update({
            where: { id: existing.id },
            data: {
              status: record.status,
              remarks: record.notes,
            },
          });
        }

        return prisma.attendanceRecord.create({
          data: {
            studentId: record.studentId,
            classId,
            date: attendanceDate,
            status: record.status,
            remarks: record.notes,
          },
        });
      })
    );

    await createAuditLog({
      userId: session.user.id,
      action: 'CREATE',
      entityType: 'AttendanceRecord',
      entityId: classId,
      description: `Bulk attendance recorded for ${records.length} students in class ${classId}`,
    });

    return NextResponse.json({
      message: 'Bulk attendance recorded successfully',
      count: results.length,
    });
  } catch (error) {
    console.error('POST /api/attendance/bulk error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { attendanceSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    const studentId = searchParams.get('studentId');
    const date = searchParams.get('date');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const where: Record<string, unknown> = {};
    if (classId) where.classId = classId;
    if (studentId) where.studentId = studentId;
    if (date) where.date = new Date(date);
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    // Students can only see their own attendance
    if (session.user.role === 'STUDENT') {
      const student = await prisma.student.findFirst({
        where: { userId: session.user.id },
      });
      if (student) {
        where.studentId = student.id;
      }
    }

    const attendance = await prisma.attendanceRecord.findMany({
      where,
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        class: {
          include: {
            course: true,
          },
        },
      },
      orderBy: { date: 'desc' },
      take: 500,
    });

    return NextResponse.json(attendance);
  } catch (error) {
    console.error('GET /api/attendance error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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
    const result = attendanceSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { studentId, classId, date, status, notes } = result.data;

    // Check if attendance already exists for this student/class/date
    const existing = await prisma.attendanceRecord.findFirst({
      where: {
        studentId,
        classId,
        date: new Date(date),
      },
    });

    if (existing) {
      // Update existing record
      const updated = await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { status, remarks: notes },
      });

      await createAuditLog({
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'AttendanceRecord',
        entityId: updated.id,
        description: `Updated attendance for student ${studentId} to ${status}`,
      });

      return NextResponse.json(updated);
    }

    // Create new record
    const attendance = await prisma.attendanceRecord.create({
      data: {
        studentId,
        classId,
        date: new Date(date),
        status,
        remarks: notes,
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'CREATE',
      entityType: 'AttendanceRecord',
      entityId: attendance.id,
      description: `Recorded ${status} attendance for student ${studentId}`,
    });

    return NextResponse.json(attendance, { status: 201 });
  } catch (error) {
    console.error('POST /api/attendance error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

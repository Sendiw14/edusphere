import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { gradeSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    const enrollmentId = searchParams.get('enrollmentId');
    const studentId = searchParams.get('studentId');
    const semesterId = searchParams.get('semesterId');

    const where: Record<string, unknown> = {};
    if (classId) where.classId = classId;
    if (enrollmentId) where.enrollmentId = enrollmentId;

    // Students can only see their own grades
    if (session.user.role === 'STUDENT') {
      const student = await prisma.student.findFirst({
        where: { userId: session.user.id },
      });
      if (student) {
        const enrollments = await prisma.enrollment.findMany({
          where: { studentId: student.id },
          select: { id: true },
        });
        where.enrollmentId = { in: enrollments.map((e: { id: string }) => e.id) };
      }
    }

    // Build query for student filter
    if (studentId && session.user.role !== 'STUDENT') {
      const enrollments = await prisma.enrollment.findMany({
        where: { studentId },
        select: { id: true },
      });
      where.enrollmentId = { in: enrollments.map((e: { id: string }) => e.id) };
    }

    const grades = await prisma.grade.findMany({
      where,
      include: {
        enrollment: {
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
                semester: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(grades);
  } catch (error) {
    console.error('GET /api/grades error:', error);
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
    const result = gradeSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { enrollmentId, classId, type, name, score, maxScore, weight, notes } =
      result.data;

    // Verify enrollment exists and class matches
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: enrollmentId },
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Enrollment not found' },
        { status: 404 }
      );
    }

    if (enrollment.classId !== classId) {
      return NextResponse.json(
        { error: 'Class ID does not match enrollment' },
        { status: 400 }
      );
    }

    const grade = await prisma.grade.create({
      data: {
        enrollmentId,
        classId,
        type,
        name,
        score,
        maxScore,
        weight,
        notes,
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'CREATE',
      entityType: 'Grade',
      entityId: grade.id,
      description: `Created ${type} grade "${name}" for enrollment ${enrollmentId}`,
    });

    return NextResponse.json(grade, { status: 201 });
  } catch (error) {
    console.error('POST /api/grades error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

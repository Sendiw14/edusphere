import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createEnrollmentSchema, bulkEnrollmentSchema } from '@/lib/validations';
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
    const semesterId = searchParams.get('semesterId');

    const where: Record<string, unknown> = {};
    if (classId) where.classId = classId;
    if (studentId) where.studentId = studentId;
    if (semesterId) where.semesterId = semesterId;

    // Students can only see their own enrollments
    if (session.user.role === 'STUDENT') {
      const student = await prisma.student.findFirst({
        where: { userId: session.user.id },
      });
      if (student) {
        where.studentId = student.id;
      }
    }

    const enrollments = await prisma.enrollment.findMany({
      where,
      include: {
        student: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
          },
        },
        class: {
          include: {
            course: true,
            teacher: {
              include: {
                user: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        },
        semester: true,
        grades: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(enrollments);
  } catch (error) {
    console.error('GET /api/enrollments error:', error);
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

    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Check if it's a bulk enrollment
    if (body.studentIds && Array.isArray(body.studentIds)) {
      const result = bulkEnrollmentSchema.safeParse(body);

      if (!result.success) {
        return NextResponse.json(
          { error: 'Validation failed', details: result.error.flatten() },
          { status: 400 }
        );
      }

      const { classId, semesterId, studentIds } = result.data;

      // Verify class and semester exist
      const [classExists, semesterExists] = await Promise.all([
        prisma.class.findUnique({ where: { id: classId } }),
        prisma.semester.findUnique({ where: { id: semesterId } }),
      ]);

      if (!classExists || !semesterExists) {
        return NextResponse.json(
          { error: 'Class or semester not found' },
          { status: 404 }
        );
      }

      // Create enrollments for all students
      const enrollments = await Promise.all(
        studentIds.map((studentId: string) =>
          prisma.enrollment.upsert({
            where: {
              studentId_classId_semesterId: {
                studentId,
                classId,
                semesterId,
              },
            },
            update: { status: 'ENROLLED' },
            create: {
              studentId,
              classId,
              semesterId,
              status: 'ENROLLED',
            },
          })
        )
      );

      await createAuditLog({
        userId: session.user.id,
        action: 'CREATE',
        entityType: 'Enrollment',
        entityId: classId,
        description: `Bulk enrolled ${studentIds.length} students in class ${classId}`,
      });

      return NextResponse.json({
        message: 'Bulk enrollment successful',
        count: enrollments.length,
      }, { status: 201 });
    }

    // Single enrollment
    const result = createEnrollmentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { studentId, classId, semesterId } = result.data;

    const enrollment = await prisma.enrollment.create({
      data: {
        studentId,
        classId,
        semesterId,
        status: 'ENROLLED',
      },
      include: {
        student: {
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
        },
        class: {
          include: { course: true },
        },
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'CREATE',
      entityType: 'Enrollment',
      entityId: enrollment.id,
      description: `Enrolled student in ${enrollment.class.course.code}`,
    });

    return NextResponse.json(enrollment, { status: 201 });
  } catch (error) {
    console.error('POST /api/enrollments error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

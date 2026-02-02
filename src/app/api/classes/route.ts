import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createClassSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const semesterId = searchParams.get('semesterId');
    const teacherId = searchParams.get('teacherId');
    const campusId = searchParams.get('campusId');

    const where: Record<string, unknown> = {};
    if (courseId) where.courseId = courseId;
    if (semesterId) where.semesterId = semesterId;
    if (teacherId) where.teacherId = teacherId;
    if (campusId) where.campusId = campusId;

    const classes = await prisma.class.findMany({
      where,
      include: {
        course: true,
        teacher: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
          },
        },
        semester: true,
        campus: true,
        enrollments: {
          select: { id: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(classes);
  } catch (error) {
    console.error('GET /api/classes error:', error);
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
    const result = createClassSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { courseId, semesterId, teacherId, campusId, section, room, capacity, schedule } =
      result.data;

    const newClass = await prisma.class.create({
      data: {
        courseId,
        semesterId,
        teacherId,
        campusId,
        section,
        room,
        capacity,
        schedule,
      },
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
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'CREATE',
      entityType: 'Class',
      entityId: newClass.id,
      description: `Created class ${newClass.course.code} - Section ${newClass.section}`,
    });

    return NextResponse.json(newClass, { status: 201 });
  } catch (error) {
    console.error('POST /api/classes error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

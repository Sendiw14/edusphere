import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createCourseSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const campusId = searchParams.get('campusId');
    const department = searchParams.get('department');

    const where: Record<string, unknown> = {};
    if (campusId) where.campusId = campusId;
    if (department) where.department = department;

    const courses = await prisma.course.findMany({
      where,
      include: {
        campus: true,
        classes: {
          where: { isActive: true },
          include: {
            teacher: {
              include: {
                user: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
            semester: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(courses);
  } catch (error) {
    console.error('GET /api/courses error:', error);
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
    const result = createCourseSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { code, name, description, credits, department, campusId } = result.data;

    // Check if course code already exists
    const existing = await prisma.course.findFirst({
      where: { code, campusId },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Course code already exists in this campus' },
        { status: 409 }
      );
    }

    const course = await prisma.course.create({
      data: {
        code,
        name,
        description,
        credits,
        department,
        campusId,
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'CREATE',
      entityType: 'Course',
      entityId: course.id,
      description: `Created course ${course.code}: ${course.name}`,
    });

    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    console.error('POST /api/courses error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

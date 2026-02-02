import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const grade = await prisma.grade.findUnique({
      where: { id: params.id },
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
              },
            },
          },
        },
      },
    });

    if (!grade) {
      return NextResponse.json({ error: 'Grade not found' }, { status: 404 });
    }

    // Check access for students
    if (session.user.role === 'STUDENT') {
      const student = await prisma.student.findFirst({
        where: { userId: session.user.id },
      });
      if (!student || grade.enrollment.studentId !== student.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    return NextResponse.json(grade);
  } catch (error) {
    console.error('GET /api/grades/[id] error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!['ADMIN', 'TEACHER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { score, maxScore, weight, notes } = body;

    const existingGrade = await prisma.grade.findUnique({
      where: { id: params.id },
    });

    if (!existingGrade) {
      return NextResponse.json({ error: 'Grade not found' }, { status: 404 });
    }

    const grade = await prisma.grade.update({
      where: { id: params.id },
      data: {
        ...(score !== undefined && { score }),
        ...(maxScore !== undefined && { maxScore }),
        ...(weight !== undefined && { weight }),
        ...(notes !== undefined && { notes }),
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'UPDATE',
      entityType: 'Grade',
      entityId: grade.id,
      description: `Updated grade ${grade.name}`,
      oldValue: JSON.stringify({
        score: existingGrade.score,
        maxScore: existingGrade.maxScore,
      }),
      newValue: JSON.stringify({ score: grade.score, maxScore: grade.maxScore }),
    });

    return NextResponse.json(grade);
  } catch (error) {
    console.error('PATCH /api/grades/[id] error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const grade = await prisma.grade.findUnique({
      where: { id: params.id },
    });

    if (!grade) {
      return NextResponse.json({ error: 'Grade not found' }, { status: 404 });
    }

    await prisma.grade.delete({
      where: { id: params.id },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'DELETE',
      entityType: 'Grade',
      entityId: params.id,
      description: `Deleted grade ${grade.name}`,
    });

    return NextResponse.json({ message: 'Grade deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/grades/[id] error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { processRequestSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can process requests
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const result = processRequestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      );
    }

    const { status, reason } = result.data;

    const existingRequest = await prisma.request.findUnique({
      where: { id: params.id },
      include: {
        requestedBy: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });

    if (!existingRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (existingRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Request has already been processed' },
        { status: 400 }
      );
    }

    const updatedRequest = await prisma.request.update({
      where: { id: params.id },
      data: {
        status,
        approvedById: session.user.id,
        resolvedAt: new Date(),
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: 'UPDATE',
      entityType: 'Request',
      entityId: params.id,
      description: `${status} request ${existingRequest.title}`,
      reason,
    });

    // Notify the requester
    await prisma.notification.create({
      data: {
        userId: existingRequest.requestedById,
        type: 'APPROVAL_RESULT',
        title: `Request ${status.toLowerCase()}`,
        message: `Your ${existingRequest.type.toLowerCase().replace('_', ' ')} request "${existingRequest.title}" has been ${status.toLowerCase()}`,
        data: {
          requestId: existingRequest.id,
          reason,
        },
      },
    });

    return NextResponse.json(updatedRequest);
  } catch (error) {
    console.error('PATCH /api/requests/[id] error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

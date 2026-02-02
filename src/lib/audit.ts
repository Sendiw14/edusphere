import prisma from './prisma';

export interface AuditLogInput {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
  oldValue?: string;
  newValue?: string;
  description?: string;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAuditLog(input: AuditLogInput) {
  return prisma.auditLog.create({
    data: {
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      description: input.description,
      oldData: input.oldData ?? (input.oldValue ? JSON.parse(input.oldValue) : undefined),
      newData: input.newData ?? (input.newValue ? JSON.parse(input.newValue) : undefined),
      reason: input.reason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}

export async function logCreate(
  userId: string,
  entityType: string,
  entityId: string,
  data: Record<string, unknown>,
  reason?: string
) {
  return createAuditLog({
    userId,
    action: 'CREATE',
    entityType,
    entityId,
    newData: data,
    reason,
  });
}

export async function logUpdate(
  userId: string,
  entityType: string,
  entityId: string,
  oldData: Record<string, unknown>,
  newData: Record<string, unknown>,
  reason?: string
) {
  return createAuditLog({
    userId,
    action: 'UPDATE',
    entityType,
    entityId,
    oldData,
    newData,
    reason,
  });
}

export async function logDelete(
  userId: string,
  entityType: string,
  entityId: string,
  oldData: Record<string, unknown>,
  reason?: string
) {
  return createAuditLog({
    userId,
    action: 'DELETE',
    entityType,
    entityId,
    oldData,
    reason,
  });
}

// Fetch audit logs with filtering
export async function getAuditLogs(options: {
  userId?: string;
  entityType?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) {
  const where: Record<string, unknown> = {};
  
  if (options.userId) where.userId = options.userId;
  if (options.entityType) where.entityType = options.entityType;
  if (options.action) where.action = options.action;
  if (options.startDate || options.endDate) {
    where.createdAt = {};
    if (options.startDate) (where.createdAt as Record<string, Date>).gte = options.startDate;
    if (options.endDate) (where.createdAt as Record<string, Date>).lte = options.endDate;
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: options.limit ?? 50,
      skip: options.offset ?? 0,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total };
}

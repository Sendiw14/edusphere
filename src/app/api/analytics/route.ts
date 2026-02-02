import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { calculateRate, getGradeDistribution } from '@/lib/analytics';

// Local type definitions
interface AttendanceRecordType {
  status: string;
  date: Date;
}

interface GradeType {
  score: number;
  maxScore: number;
}

interface StudentWithRelations {
  id: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  attendanceRecords: AttendanceRecordType[];
  enrollments: {
    grades: GradeType[];
  }[];
}

interface RiskStudent {
  id: string;
  name: string;
  email: string;
  attendanceRate: number;
  averageGrade: number | null;
  riskLevel: string;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const classId = searchParams.get('classId');
    const campusId = searchParams.get('campusId');

    switch (type) {
      case 'attendance': {
        const attendanceRecords = await prisma.attendanceRecord.findMany({
          where: {
            ...(classId && { classId }),
          },
          include: {
            student: true,
            class: true,
          },
        });

        const presentCount = attendanceRecords.filter(
          (r: AttendanceRecordType) => r.status === 'PRESENT' || r.status === 'LATE'
        ).length;
        const totalCount = attendanceRecords.length;
        const overallRate = calculateRate(presentCount, totalCount);

        const byDate: Record<string, { present: number; total: number }> = {};
        attendanceRecords.forEach((record: AttendanceRecordType) => {
          const dateKey = record.date.toISOString().split('T')[0];
          if (!byDate[dateKey]) {
            byDate[dateKey] = { present: 0, total: 0 };
          }
          byDate[dateKey].total++;
          if (record.status === 'PRESENT' || record.status === 'LATE') {
            byDate[dateKey].present++;
          }
        });

        const trends = Object.entries(byDate)
          .map(([date, counts]) => ({
            date,
            rate: calculateRate(counts.present, counts.total),
          }))
          .sort((a, b) => a.date.localeCompare(b.date));

        return NextResponse.json({
          overallRate,
          totalRecords: totalCount,
          presentCount,
          absentCount: totalCount - presentCount,
          trends,
        });
      }

      case 'grades': {
        const grades = await prisma.grade.findMany({
          where: {
            ...(classId && { classId }),
          },
        });

        const distribution = getGradeDistribution(grades);

        const average =
          grades.length > 0
            ? grades.reduce((sum: number, g: GradeType) => sum + (g.score / g.maxScore) * 100, 0) /
              grades.length
            : 0;

        return NextResponse.json({
          average: Math.round(average * 10) / 10,
          totalGrades: grades.length,
          distribution,
        });
      }

      case 'risk': {
        const students = await prisma.student.findMany({
          where: {
            ...(campusId && { campusId }),
          },
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
            attendanceRecords: {
              take: 30,
              orderBy: { date: 'desc' },
            },
            enrollments: {
              include: {
                grades: true,
              },
            },
          },
        });

        const atRiskStudents: RiskStudent[] = (students as StudentWithRelations[])
          .map((student) => {
            const attendanceRecords = student.attendanceRecords;
            const presentCount = attendanceRecords.filter(
              (r: AttendanceRecordType) => r.status === 'PRESENT' || r.status === 'LATE'
            ).length;
            const attendanceRate = calculateRate(presentCount, attendanceRecords.length);

            const allGrades = student.enrollments.flatMap((e) => e.grades);
            const avgGrade =
              allGrades.length > 0
                ? allGrades.reduce(
                    (sum: number, g: GradeType) => sum + (g.score / g.maxScore) * 100,
                    0
                  ) / allGrades.length
                : null;

            let riskLevel = 'LOW';
            if (attendanceRate < 70 || (avgGrade !== null && avgGrade < 60)) {
              riskLevel = 'HIGH';
            } else if (attendanceRate < 85 || (avgGrade !== null && avgGrade < 75)) {
              riskLevel = 'MEDIUM';
            }

            return {
              id: student.id,
              name: `${student.user.firstName} ${student.user.lastName}`,
              email: student.user.email,
              attendanceRate,
              averageGrade: avgGrade ? Math.round(avgGrade * 10) / 10 : null,
              riskLevel,
            };
          })
          .filter((s: RiskStudent) => s.riskLevel !== 'LOW')
          .sort((a: RiskStudent, b: RiskStudent) => {
            const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
            return (
              order[a.riskLevel as keyof typeof order] -
              order[b.riskLevel as keyof typeof order]
            );
          });

        return NextResponse.json({
          atRiskCount: atRiskStudents.length,
          highRisk: atRiskStudents.filter((s: RiskStudent) => s.riskLevel === 'HIGH').length,
          mediumRisk: atRiskStudents.filter((s: RiskStudent) => s.riskLevel === 'MEDIUM').length,
          students: atRiskStudents.slice(0, 20),
        });
      }

      case 'overview': {
        const [
          totalStudents,
          activeStudents,
          totalTeachers,
          totalClasses,
          totalEnrollments,
          recentAttendance,
          recentGrades,
        ] = await Promise.all([
          prisma.student.count(),
          prisma.student.count({
            where: { user: { isActive: true } },
          }),
          prisma.teacher.count(),
          prisma.class.count({ where: { isActive: true } }),
          prisma.enrollment.count({
            where: { status: 'ENROLLED' },
          }),
          prisma.attendanceRecord.findMany({
            where: {
              date: {
                gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              },
            },
          }),
          prisma.grade.findMany({
            where: {
              createdAt: {
                gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
              },
            },
          }),
        ]);

        const attendanceRate =
          recentAttendance.length > 0
            ? calculateRate(
                recentAttendance.filter(
                  (r: AttendanceRecordType) => r.status === 'PRESENT' || r.status === 'LATE'
                ).length,
                recentAttendance.length
              )
            : 0;

        const averageGrade =
          recentGrades.length > 0
            ? recentGrades.reduce(
                (sum: number, g: GradeType) => sum + (g.score / g.maxScore) * 100,
                0
              ) / recentGrades.length
            : 0;

        return NextResponse.json({
          totalStudents,
          activeStudents,
          totalTeachers,
          totalClasses,
          totalEnrollments,
          weeklyAttendanceRate: Math.round(attendanceRate * 10) / 10,
          monthlyAverageGrade: Math.round(averageGrade * 10) / 10,
        });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid analytics type' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('GET /api/analytics error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

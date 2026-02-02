import prisma from './prisma';

// Type definitions for complex queries
interface AttendanceRecordType {
  status: string;
}

interface GradeType {
  score: number;
  maxScore: number;
}

interface ClassWithEnrollmentsType {
  id: string;
  enrollments: { id: string }[];
  course: { name: string; code: string };
  section: string;
  capacity: number;
}

// Simple rate calculation helper
export function calculateRate(present: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((present / total) * 100);
}

// Calculate attendance rate for a student
export async function calculateAttendanceRate(
  studentId: string,
  classId?: string,
  startDate?: Date,
  endDate?: Date
): Promise<number> {
  const where: Record<string, unknown> = { studentId };
  if (classId) where.classId = classId;
  if (startDate || endDate) {
    where.date = {};
    if (startDate) (where.date as Record<string, Date>).gte = startDate;
    if (endDate) (where.date as Record<string, Date>).lte = endDate;
  }

  const records = await prisma.attendanceRecord.findMany({ where });
  if (records.length === 0) return 100;

  const present = records.filter(
    (r: { status: string }) => r.status === 'PRESENT' || r.status === 'LATE'
  ).length;

  return Math.round((present / records.length) * 100);
}

// Detect attendance anomalies
export async function detectAttendanceAnomalies(studentId: string) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentRecords = await prisma.attendanceRecord.findMany({
    where: {
      studentId,
      date: { gte: thirtyDaysAgo },
    },
    orderBy: { date: 'desc' },
  });

  const anomalies: {
    type: string;
    severity: 'low' | 'medium' | 'high';
    details: Record<string, unknown>;
  }[] = [];

  // Check for consecutive absences (3+ days)
  let consecutiveAbsences = 0;
  for (const record of recentRecords) {
    if (record.status === 'ABSENT') {
      consecutiveAbsences++;
    } else {
      if (consecutiveAbsences >= 3) {
        anomalies.push({
          type: 'consecutive_absence',
          severity: consecutiveAbsences >= 5 ? 'high' : 'medium',
          details: { count: consecutiveAbsences },
        });
      }
      consecutiveAbsences = 0;
    }
  }

  // Check for sudden attendance drop (comparing last 2 weeks)
  const lastWeek = recentRecords.slice(0, 7);
  const previousWeek = recentRecords.slice(7, 14);

  if (lastWeek.length > 0 && previousWeek.length > 0) {
    const lastWeekRate =
      (lastWeek.filter((r: AttendanceRecordType) => r.status === 'PRESENT' || r.status === 'LATE').length /
        lastWeek.length) *
      100;
    const previousWeekRate =
      (previousWeek.filter((r: AttendanceRecordType) => r.status === 'PRESENT' || r.status === 'LATE')
        .length /
        previousWeek.length) *
      100;

    if (previousWeekRate - lastWeekRate >= 30) {
      anomalies.push({
        type: 'sudden_drop',
        severity: previousWeekRate - lastWeekRate >= 50 ? 'high' : 'medium',
        details: {
          lastWeekRate: Math.round(lastWeekRate),
          previousWeekRate: Math.round(previousWeekRate),
          drop: Math.round(previousWeekRate - lastWeekRate),
        },
      });
    }
  }

  // Check for unusual late patterns
  const lateCount = recentRecords.filter((r: AttendanceRecordType) => r.status === 'LATE').length;
  if (lateCount >= 5 && recentRecords.length >= 10) {
    const lateRate = (lateCount / recentRecords.length) * 100;
    if (lateRate >= 30) {
      anomalies.push({
        type: 'frequent_tardiness',
        severity: lateRate >= 50 ? 'high' : 'low',
        details: { lateCount, lateRate: Math.round(lateRate) },
      });
    }
  }

  return anomalies;
}

// Calculate drop risk score
export async function calculateDropRiskScore(studentId: string): Promise<{
  score: number;
  factors: { factor: string; impact: number; description: string }[];
}> {
  const factors: { factor: string; impact: number; description: string }[] = [];
  let totalScore = 0;

  // Factor 1: Attendance Rate (up to 40 points)
  const attendanceRate = await calculateAttendanceRate(studentId);
  if (attendanceRate < 60) {
    const impact = 40;
    factors.push({
      factor: 'attendance',
      impact,
      description: `Very low attendance rate (${attendanceRate}%)`,
    });
    totalScore += impact;
  } else if (attendanceRate < 75) {
    const impact = 25;
    factors.push({
      factor: 'attendance',
      impact,
      description: `Low attendance rate (${attendanceRate}%)`,
    });
    totalScore += impact;
  } else if (attendanceRate < 85) {
    const impact = 10;
    factors.push({
      factor: 'attendance',
      impact,
      description: `Below average attendance (${attendanceRate}%)`,
    });
    totalScore += impact;
  }

  // Factor 2: Grade Performance (up to 35 points)
  const grades = await prisma.grade.findMany({
    where: { 
      enrollment: {
        studentId
      }
    },
    orderBy: { gradedAt: 'desc' },
    take: 10,
  });

  if (grades.length > 0) {
    const avgGrade =
      grades.reduce((sum: number, g: GradeType) => sum + (g.score / g.maxScore) * 100, 0) /
      grades.length;

    if (avgGrade < 50) {
      const impact = 35;
      factors.push({
        factor: 'grades',
        impact,
        description: `Very low grade average (${Math.round(avgGrade)}%)`,
      });
      totalScore += impact;
    } else if (avgGrade < 60) {
      const impact = 25;
      factors.push({
        factor: 'grades',
        impact,
        description: `Low grade average (${Math.round(avgGrade)}%)`,
      });
      totalScore += impact;
    } else if (avgGrade < 70) {
      const impact = 15;
      factors.push({
        factor: 'grades',
        impact,
        description: `Below average grades (${Math.round(avgGrade)}%)`,
      });
      totalScore += impact;
    }

    // Check for declining trend
    if (grades.length >= 4) {
      const recentAvg =
        grades.slice(0, 2).reduce((s: number, g: GradeType) => s + (g.score / g.maxScore) * 100, 0) / 2;
      const olderAvg =
        grades.slice(2, 4).reduce((s: number, g: GradeType) => s + (g.score / g.maxScore) * 100, 0) / 2;

      if (olderAvg - recentAvg >= 15) {
        const impact = 15;
        factors.push({
          factor: 'grade_trend',
          impact,
          description: 'Declining grade trend detected',
        });
        totalScore += impact;
      }
    }
  }

  // Factor 3: Attendance Anomalies (up to 25 points)
  const anomalies = await detectAttendanceAnomalies(studentId);
  const highSeverityAnomalies = anomalies.filter((a) => a.severity === 'high');
  const mediumSeverityAnomalies = anomalies.filter((a) => a.severity === 'medium');

  if (highSeverityAnomalies.length > 0) {
    const impact = Math.min(25, highSeverityAnomalies.length * 15);
    factors.push({
      factor: 'anomalies',
      impact,
      description: `${highSeverityAnomalies.length} high-severity attendance anomaly detected`,
    });
    totalScore += impact;
  } else if (mediumSeverityAnomalies.length > 0) {
    const impact = Math.min(15, mediumSeverityAnomalies.length * 8);
    factors.push({
      factor: 'anomalies',
      impact,
      description: `${mediumSeverityAnomalies.length} attendance anomaly detected`,
    });
    totalScore += impact;
  }

  return {
    score: Math.min(100, totalScore),
    factors,
  };
}

// Update risk scores for all students
export async function updateAllRiskScores() {
  const students = await prisma.student.findMany({
    select: { id: true },
  });

  for (const student of students) {
    const { score, factors } = await calculateDropRiskScore(student.id);
    await prisma.student.update({
      where: { id: student.id },
      data: {
        riskScore: score,
        riskFactors: factors,
      },
    });
  }

  return students.length;
}

// Get cohort analytics
export async function getCohortAnalytics(classId: string) {
  const grades = await prisma.grade.findMany({
    where: { classId },
    include: { enrollment: { include: { student: true } } },
  });

  if (grades.length === 0) {
    return {
      distribution: [],
      average: 0,
      median: 0,
      standardDeviation: 0,
      passRate: 0,
    };
  }

  // Group by student and calculate final grades
  const studentGrades = new Map<string, number[]>();
  for (const grade of grades) {
    const studentId = grade.enrollment.studentId;
    const current = studentGrades.get(studentId) || [];
    current.push((grade.score / grade.maxScore) * 100);
    studentGrades.set(studentId, current);
  }

  const finalGrades = Array.from(studentGrades.values()).map(
    (grades) => grades.reduce((a, b) => a + b, 0) / grades.length
  );

  // Calculate statistics
  const sorted = [...finalGrades].sort((a, b) => a - b);
  const average = finalGrades.reduce((a, b) => a + b, 0) / finalGrades.length;
  const median =
    sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];

  const squaredDiffs = finalGrades.map((g) => Math.pow(g - average, 2));
  const standardDeviation = Math.sqrt(
    squaredDiffs.reduce((a, b) => a + b, 0) / finalGrades.length
  );

  const passRate = (finalGrades.filter((g) => g >= 60).length / finalGrades.length) * 100;

  // Distribution buckets
  const distribution = [
    { range: '0-50', count: finalGrades.filter((g) => g < 50).length },
    { range: '50-60', count: finalGrades.filter((g) => g >= 50 && g < 60).length },
    { range: '60-70', count: finalGrades.filter((g) => g >= 60 && g < 70).length },
    { range: '70-80', count: finalGrades.filter((g) => g >= 70 && g < 80).length },
    { range: '80-90', count: finalGrades.filter((g) => g >= 80 && g < 90).length },
    { range: '90-100', count: finalGrades.filter((g) => g >= 90).length },
  ];

  return {
    distribution,
    average: Math.round(average * 10) / 10,
    median: Math.round(median * 10) / 10,
    standardDeviation: Math.round(standardDeviation * 10) / 10,
    passRate: Math.round(passRate),
  };
}

// Teacher workload analysis
export async function getTeacherWorkload(teacherId: string) {
  const teacher = await prisma.teacher.findUnique({
    where: { id: teacherId },
    include: {
      classes: {
        where: { isActive: true },
        include: {
          course: true,
          enrollments: { where: { isActive: true } },
          timetables: { where: { isActive: true } },
        },
      },
      timetables: { where: { isActive: true } },
    },
  });

  if (!teacher) return null;

  // Calculate weekly hours from timetables
  let weeklyHours = 0;
  for (const timetable of teacher.timetables) {
    const [startH, startM] = timetable.startTime.split(':').map(Number);
    const [endH, endM] = timetable.endTime.split(':').map(Number);
    const duration = (endH * 60 + endM - startH * 60 - startM) / 60;
    weeklyHours += duration;
  }

  const totalStudents = teacher.classes.reduce(
    (sum: number, c: ClassWithEnrollmentsType) => sum + c.enrollments.length,
    0
  );

  return {
    totalClasses: teacher.classes.length,
    totalStudents,
    weeklyHours: Math.round(weeklyHours * 10) / 10,
    maxWorkload: teacher.maxWorkload,
    utilizationRate: Math.round((weeklyHours / teacher.maxWorkload) * 100),
    classes: teacher.classes.map((c: ClassWithEnrollmentsType) => ({
      id: c.id,
      courseName: c.course.name,
      courseCode: c.course.code,
      section: c.section,
      studentCount: c.enrollments.length,
      capacity: c.capacity,
    })),
  };
}

// Institution health metrics
export async function getInstitutionHealth(campusId?: string) {
  const where = campusId ? { campusId } : {};

  const [
    totalStudents,
    totalTeachers,
    activeEnrollments,
    totalClasses,
    recentAttendance,
    atRiskStudents,
    pendingRequests,
  ] = await Promise.all([
    prisma.student.count({ where }),
    prisma.teacher.count({ where }),
    prisma.enrollment.count({ where: { ...where, isActive: true } }),
    prisma.class.count({ where: { ...where, isActive: true } }),
    prisma.attendanceRecord.findMany({
      where: {
        date: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    }),
    prisma.student.count({
      where: { ...where, riskScore: { gte: 70 } },
    }),
    prisma.request.count({ where: { status: 'PENDING' } }),
  ]);

  // Calculate overall attendance rate
  const presentCount = recentAttendance.filter(
    (r: AttendanceRecordType) => r.status === 'PRESENT' || r.status === 'LATE'
  ).length;
  const overallAttendanceRate =
    recentAttendance.length > 0
      ? Math.round((presentCount / recentAttendance.length) * 100)
      : 100;

  return {
    totalStudents,
    totalTeachers,
    activeEnrollments,
    totalClasses,
    overallAttendanceRate,
    atRiskStudents,
    pendingRequests,
    healthScore: calculateHealthScore({
      attendanceRate: overallAttendanceRate,
      atRiskPercentage: totalStudents > 0 ? (atRiskStudents / totalStudents) * 100 : 0,
    }),
  };
}

function calculateHealthScore(metrics: {
  attendanceRate: number;
  atRiskPercentage: number;
}): number {
  let score = 100;

  // Deduct for low attendance
  if (metrics.attendanceRate < 90) {
    score -= (90 - metrics.attendanceRate) * 0.5;
  }

  // Deduct for at-risk students
  score -= metrics.atRiskPercentage * 0.5;

  return Math.max(0, Math.round(score));
}

// Get grade distribution from grade records
export function getGradeDistribution(
  grades: { score: number; maxScore: number }[]
): { grade: string; count: number; percentage: number }[] {
  const distribution = {
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    F: 0,
  };

  for (const grade of grades) {
    const percentage = (grade.score / grade.maxScore) * 100;
    if (percentage >= 90) {
      distribution.A++;
    } else if (percentage >= 80) {
      distribution.B++;
    } else if (percentage >= 70) {
      distribution.C++;
    } else if (percentage >= 60) {
      distribution.D++;
    } else {
      distribution.F++;
    }
  }

  const total = grades.length || 1;
  return Object.entries(distribution).map(([letter, count]) => ({
    grade: letter,
    count,
    percentage: Math.round((count / total) * 100),
  }));
}

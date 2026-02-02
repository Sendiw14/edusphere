// Re-export types from Prisma for convenience
export type {
  User,
  Student,
  Teacher,
  Campus,
  Semester,
  Course,
  Class,
  Enrollment,
  AttendanceRecord,
  Grade,
  Timetable,
  Request,
  Notification,
  AuditLog,
  Role,
  AttendanceStatus,
  EnrollmentStatus,
  RequestType,
  RequestStatus,
} from '@prisma/client';

// Dashboard types
export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  attendanceRate: number;
  averageGrade: number;
}

export interface AttendanceTrend {
  date: string;
  rate: number;
}

export interface GradeDistribution {
  grade: string;
  count: number;
}

export interface AtRiskStudent {
  id: string;
  name: string;
  email: string;
  attendanceRate: number;
  averageGrade: number | null;
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

// Form types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface UserFormData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  campusId?: string;
}

export interface AttendanceFormData {
  studentId: string;
  classId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  notes?: string;
}

export interface GradeFormData {
  enrollmentId: string;
  classId: string;
  type: string;
  name: string;
  score: number;
  maxScore: number;
  weight?: number;
  notes?: string;
}

// API Response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

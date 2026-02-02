import { z } from 'zod';

// User schemas
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN']),
});

export const userSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN']),
  campusId: z.string().uuid().optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  avatarUrl: z.string().url().optional().nullable(),
  isActive: z.boolean().optional(),
});

// Student schemas
export const createStudentSchema = z.object({
  userId: z.string().cuid(),
  campusId: z.string().cuid(),
  major: z.string().optional(),
  enrollmentDate: z.string().datetime().optional(),
});

// Teacher schemas
export const createTeacherSchema = z.object({
  userId: z.string().cuid(),
  campusId: z.string().cuid(),
  department: z.string().optional(),
  specialization: z.string().optional(),
  maxWorkload: z.number().min(1).max(40).optional(),
});

// Course schemas
export const createCourseSchema = z.object({
  code: z.string().min(2, 'Course code is required'),
  name: z.string().min(1, 'Course name is required'),
  description: z.string().optional(),
  credits: z.number().min(1).max(12).default(3),
  department: z.string().optional(),
  campusId: z.string().cuid(),
});

// Class schemas
export const createClassSchema = z.object({
  courseId: z.string().cuid(),
  semesterId: z.string().cuid(),
  teacherId: z.string().cuid(),
  campusId: z.string().cuid(),
  section: z.string().min(1),
  room: z.string().optional(),
  capacity: z.number().min(1).max(500).default(30),
  schedule: z.string().optional(),
});

// Enrollment schemas
export const createEnrollmentSchema = z.object({
  studentId: z.string().cuid(),
  classId: z.string().cuid(),
  semesterId: z.string().cuid(),
});

export const bulkEnrollmentSchema = z.object({
  classId: z.string().cuid(),
  semesterId: z.string().cuid(),
  studentIds: z.array(z.string().cuid()).min(1),
});

// Attendance schemas
export const markAttendanceSchema = z.object({
  studentId: z.string().uuid(),
  classId: z.string().uuid(),
  date: z.string(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  remarks: z.string().optional(),
});

export const attendanceSchema = z.object({
  studentId: z.string().uuid(),
  classId: z.string().uuid(),
  date: z.string(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  notes: z.string().optional(),
});

export const bulkAttendanceSchema = z.object({
  classId: z.string().cuid(),
  date: z.string(),
  records: z.array(z.object({
    studentId: z.string().cuid(),
    status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
    remarks: z.string().optional(),
  })),
});

// Grade schemas
export const createGradeSchema = z.object({
  studentId: z.string().uuid(),
  classId: z.string().uuid(),
  type: z.string().min(1),
  name: z.string().min(1),
  score: z.number().min(0),
  maxScore: z.number().min(1).default(100),
  weight: z.number().min(0).max(1).default(1),
  remarks: z.string().optional(),
});

export const gradeSchema = z.object({
  enrollmentId: z.string().uuid(),
  classId: z.string().uuid(),
  type: z.string().min(1),
  name: z.string().min(1),
  score: z.number().min(0),
  maxScore: z.number().min(1).default(100),
  weight: z.number().min(0).max(1).default(1),
  notes: z.string().optional(),
});

export const bulkGradeSchema = z.object({
  classId: z.string().cuid(),
  type: z.string().min(1),
  name: z.string().min(1),
  maxScore: z.number().min(1).default(100),
  weight: z.number().min(0).max(1).default(1),
  grades: z.array(z.object({
    studentId: z.string().cuid(),
    score: z.number().min(0),
    remarks: z.string().optional(),
  })),
});

// Timetable schemas
export const createTimetableSchema = z.object({
  classId: z.string().cuid(),
  teacherId: z.string().cuid(),
  semesterId: z.string().cuid(),
  dayOfWeek: z.number().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)'),
  room: z.string().optional(),
});

// Request schemas
export const createRequestSchema = z.object({
  type: z.enum(['LEAVE', 'GRADE_CORRECTION', 'TIMETABLE_CHANGE', 'ENROLLMENT_CHANGE']),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  data: z.record(z.unknown()).optional(),
});

export const processRequestSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().optional(),
});

// Campus schemas
export const createCampusSchema = z.object({
  name: z.string().min(1, 'Campus name is required'),
  code: z.string().min(2, 'Campus code is required'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  timezone: z.string().default('UTC'),
});

// Semester schemas
export const createSemesterSchema = z.object({
  name: z.string().min(1, 'Semester name is required'),
  code: z.string().min(2, 'Semester code is required'),
  campusId: z.string().cuid(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  isActive: z.boolean().default(false),
});

// Export types
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
export type CreateGradeInput = z.infer<typeof createGradeSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type CreateCampusInput = z.infer<typeof createCampusSchema>;
export type CreateSemesterInput = z.infer<typeof createSemesterSchema>;

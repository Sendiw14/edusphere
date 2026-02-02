import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create Campus
  const mainCampus = await prisma.campus.upsert({
    where: { code: 'MAIN' },
    update: {},
    create: {
      name: 'Main Campus',
      code: 'MAIN',
      address: '123 University Avenue',
      city: 'Education City',
      country: 'United States',
      timezone: 'America/New_York',
      isActive: true,
    },
  });

  console.log('✅ Created campus:', mainCampus.name);

  // Create Semester
  const currentYear = new Date().getFullYear();
  const semester = await prisma.semester.upsert({
    where: {
      code_campusId: {
        code: `FALL${currentYear}`,
        campusId: mainCampus.id,
      },
    },
    update: {},
    create: {
      name: `Fall ${currentYear}`,
      code: `FALL${currentYear}`,
      campusId: mainCampus.id,
      startDate: new Date(`${currentYear}-09-01`),
      endDate: new Date(`${currentYear}-12-20`),
      isCurrent: true,
      isActive: true,
    },
  });

  console.log('✅ Created semester:', semester.name);

  // Create Admin User
  const adminPassword = await bcrypt.hash('admin123', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@edusphere.edu' },
    update: {},
    create: {
      email: 'admin@edusphere.edu',
      password: adminPassword,
      firstName: 'System',
      lastName: 'Administrator',
      role: 'ADMIN',
      campusId: mainCampus.id,
      isActive: true,
    },
  });

  console.log('✅ Created admin user:', adminUser.email);

  // Create Demo Teacher User
  const teacherPassword = await bcrypt.hash('teacher123', 12);
  const demoTeacherUser = await prisma.user.upsert({
    where: { email: 'teacher@edusphere.edu' },
    update: {},
    create: {
      email: 'teacher@edusphere.edu',
      password: teacherPassword,
      firstName: 'Demo',
      lastName: 'Teacher',
      role: 'TEACHER',
      campusId: mainCampus.id,
      isActive: true,
    },
  });

  console.log('✅ Created demo teacher user:', demoTeacherUser.email);

  // Create Teachers
  const teachers = [];

  const teacherData = [
    { firstName: 'John', lastName: 'Smith', email: 'john.smith@edusphere.edu', department: 'Computer Science' },
    { firstName: 'Sarah', lastName: 'Johnson', email: 'sarah.johnson@edusphere.edu', department: 'Mathematics' },
    { firstName: 'Michael', lastName: 'Williams', email: 'michael.williams@edusphere.edu', department: 'Physics' },
  ];

  // Create demo teacher record
  const demoTeacher = await prisma.teacher.upsert({
    where: { userId: demoTeacherUser.id },
    update: {},
    create: {
      userId: demoTeacherUser.id,
      campusId: mainCampus.id,
      employeeId: 'TCH-DEMO-001',
      department: 'General',
      specialization: 'Education',
      maxWorkload: 20,
    },
  });
  teachers.push(demoTeacher);

  for (const t of teacherData) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        email: t.email,
        password: teacherPassword,
        firstName: t.firstName,
        lastName: t.lastName,
        role: 'TEACHER',
        campusId: mainCampus.id,
        isActive: true,
      },
    });

    const teacher = await prisma.teacher.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        campusId: mainCampus.id,
        employeeId: `TCH${Date.now()}${Math.random().toString(36).substr(2, 4)}`,
        department: t.department,
        specialization: t.department,
        maxWorkload: 20,
      },
    });

    teachers.push(teacher);
  }

  console.log('✅ Created teachers:', teachers.length);

  // Create Demo Student User
  const studentPassword = await bcrypt.hash('student123', 12);
  const demoStudentUser = await prisma.user.upsert({
    where: { email: 'student@edusphere.edu' },
    update: {},
    create: {
      email: 'student@edusphere.edu',
      password: studentPassword,
      firstName: 'Demo',
      lastName: 'Student',
      role: 'STUDENT',
      campusId: mainCampus.id,
      isActive: true,
    },
  });

  console.log('✅ Created demo student user:', demoStudentUser.email);

  // Create Students
  const students = [];

  // Create demo student record
  const demoStudent = await prisma.student.upsert({
    where: { userId: demoStudentUser.id },
    update: {},
    create: {
      userId: demoStudentUser.id,
      campusId: mainCampus.id,
      studentId: 'STU-DEMO-001',
      major: 'General Studies',
      enrollmentDate: new Date(`${currentYear}-09-01`),
    },
  });
  students.push(demoStudent);

  const studentData = [
    { firstName: 'Alice', lastName: 'Brown', email: 'alice.brown@student.edusphere.edu', major: 'Computer Science' },
    { firstName: 'Bob', lastName: 'Davis', email: 'bob.davis@student.edusphere.edu', major: 'Mathematics' },
    { firstName: 'Carol', lastName: 'Miller', email: 'carol.miller@student.edusphere.edu', major: 'Physics' },
    { firstName: 'David', lastName: 'Wilson', email: 'david.wilson@student.edusphere.edu', major: 'Computer Science' },
    { firstName: 'Eva', lastName: 'Garcia', email: 'eva.garcia@student.edusphere.edu', major: 'Mathematics' },
    { firstName: 'Frank', lastName: 'Martinez', email: 'frank.martinez@student.edusphere.edu', major: 'Physics' },
    { firstName: 'Grace', lastName: 'Anderson', email: 'grace.anderson@student.edusphere.edu', major: 'Computer Science' },
    { firstName: 'Henry', lastName: 'Taylor', email: 'henry.taylor@student.edusphere.edu', major: 'Mathematics' },
  ];

  for (const s of studentData) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        email: s.email,
        password: studentPassword,
        firstName: s.firstName,
        lastName: s.lastName,
        role: 'STUDENT',
        campusId: mainCampus.id,
        isActive: true,
      },
    });

    const student = await prisma.student.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        campusId: mainCampus.id,
        studentId: `STU${Date.now()}${Math.random().toString(36).substr(2, 4)}`,
        major: s.major,
        enrollmentDate: new Date(`${currentYear}-09-01`),
      },
    });

    students.push(student);
  }

  console.log('✅ Created students:', students.length);

  // Create Courses
  const courseData = [
    { code: 'CS101', name: 'Introduction to Programming', credits: 3, department: 'Computer Science' },
    { code: 'CS201', name: 'Data Structures', credits: 4, department: 'Computer Science' },
    { code: 'MATH101', name: 'Calculus I', credits: 4, department: 'Mathematics' },
    { code: 'MATH201', name: 'Linear Algebra', credits: 3, department: 'Mathematics' },
    { code: 'PHYS101', name: 'Physics I', credits: 4, department: 'Physics' },
  ];

  const courses = [];
  for (const c of courseData) {
    const course = await prisma.course.upsert({
      where: {
        code_campusId: {
          code: c.code,
          campusId: mainCampus.id,
        },
      },
      update: {},
      create: {
        code: c.code,
        name: c.name,
        description: `${c.name} - A comprehensive course covering fundamental concepts.`,
        credits: c.credits,
        department: c.department,
        campusId: mainCampus.id,
        isActive: true,
      },
    });
    courses.push(course);
  }

  console.log('✅ Created courses:', courses.length);

  // Create Classes
  const classes = [];
  for (let i = 0; i < courses.length; i++) {
    const course = courses[i];
    const teacher = teachers[i % teachers.length];

    const classData = await prisma.class.create({
      data: {
        courseId: course.id,
        semesterId: semester.id,
        teacherId: teacher.id,
        campusId: mainCampus.id,
        section: 'A',
        room: `Room ${101 + i}`,
        capacity: 30,
        schedule: 'MWF 10:00-11:30',
        isActive: true,
      },
    });
    classes.push(classData);
  }

  console.log('✅ Created classes:', classes.length);

  // Create Enrollments
  let enrollmentCount = 0;
  for (const student of students) {
    // Enroll each student in 3-4 random classes
    const shuffledClasses = [...classes].sort(() => Math.random() - 0.5);
    const numClasses = 3 + Math.floor(Math.random() * 2);

    for (let i = 0; i < numClasses && i < shuffledClasses.length; i++) {
      const cls = shuffledClasses[i];

      await prisma.enrollment.create({
        data: {
          studentId: student.id,
          classId: cls.id,
          semesterId: semester.id,
          status: 'ENROLLED',
          enrolledAt: new Date(),
        },
      });
      enrollmentCount++;
    }
  }

  console.log('✅ Created enrollments:', enrollmentCount);

  // Create Timetable Entries
  const daySchedules = [
    { day: 1, start: '09:00', end: '10:30' }, // Monday
    { day: 3, start: '09:00', end: '10:30' }, // Wednesday
    { day: 5, start: '09:00', end: '10:30' }, // Friday
  ];

  let timetableCount = 0;
  for (let i = 0; i < classes.length; i++) {
    const cls = classes[i];
    const teacher = teachers[i % teachers.length];

    for (const schedule of daySchedules) {
      await prisma.timetable.create({
        data: {
          classId: cls.id,
          teacherId: teacher.id,
          semesterId: semester.id,
          dayOfWeek: schedule.day,
          startTime: schedule.start,
          endTime: schedule.end,
          room: cls.room || `Room ${101 + i}`,
        },
      });
      timetableCount++;
    }
  }

  console.log('✅ Created timetable entries:', timetableCount);

  // Create Sample Attendance Records
  const enrollments = await prisma.enrollment.findMany({
    include: { student: true, class: true },
  });

  let attendanceCount = 0;
  const today = new Date();
  const statuses = ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'LATE', 'ABSENT', 'EXCUSED'];

  for (const enrollment of enrollments) {
    // Create attendance for the last 10 class days
    for (let day = 0; day < 10; day++) {
      const date = new Date(today);
      date.setDate(date.getDate() - (day * 2 + 1)); // Every other day

      const status = statuses[Math.floor(Math.random() * statuses.length)] as 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

      await prisma.attendanceRecord.create({
        data: {
          studentId: enrollment.studentId,
          classId: enrollment.classId,
          date,
          status,
        },
      });
      attendanceCount++;
    }
  }

  console.log('✅ Created attendance records:', attendanceCount);

  // Create Sample Grades
  const gradeTypes = ['Quiz', 'Midterm', 'Assignment', 'Final'];
  let gradeCount = 0;

  for (const enrollment of enrollments) {
    for (const type of gradeTypes) {
      const maxScore = type === 'Quiz' ? 20 : type === 'Midterm' ? 100 : type === 'Assignment' ? 50 : 100;
      const score = Math.floor(Math.random() * (maxScore * 0.4)) + maxScore * 0.6; // 60-100% range

      await prisma.grade.create({
        data: {
          enrollmentId: enrollment.id,
          classId: enrollment.classId,
          type,
          name: `${type} 1`,
          score,
          maxScore,
          weight: type === 'Final' ? 0.4 : type === 'Midterm' ? 0.3 : 0.15,
        },
      });
      gradeCount++;
    }
  }

  console.log('✅ Created grades:', gradeCount);

  // Create Sample Audit Logs
  await prisma.auditLog.create({
    data: {
      userId: adminUser.id,
      action: 'CREATE',
      entityType: 'System',
      entityId: mainCampus.id,
      description: 'System initialized with seed data',
    },
  });

  console.log('✅ Created audit log entry');

  console.log('\n🎉 Database seeding completed successfully!\n');
  console.log('📋 Demo Credentials:');
  console.log('-------------------');
  console.log('Admin:   admin@edusphere.edu / admin123');
  console.log('Teacher: teacher@edusphere.edu / teacher123');
  console.log('Student: student@edusphere.edu / student123');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });

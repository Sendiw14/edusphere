import { getServerSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { StudentDashboard } from '@/components/dashboard/student-dashboard';
import { TeacherDashboard } from '@/components/dashboard/teacher-dashboard';
import { AdminDashboard } from '@/components/dashboard/admin-dashboard';

export default async function DashboardPage() {
  const session = await getServerSession();

  if (!session) {
    redirect('/login');
  }

  const { role } = session.user;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome back, {session.user.firstName}!</h1>
        <p className="text-muted-foreground mt-1">
          Here&apos;s an overview of your {role.toLowerCase()} dashboard.
        </p>
      </div>

      {role === 'STUDENT' && <StudentDashboard userId={session.user.id} />}
      {role === 'TEACHER' && <TeacherDashboard userId={session.user.id} />}
      {role === 'ADMIN' && <AdminDashboard />}
    </div>
  );
}

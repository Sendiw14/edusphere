import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { 
  GraduationCap, 
  BarChart3, 
  Users, 
  Calendar,
  Shield,
  TrendingUp,
  Bell,
  FileText
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-primary">EduSphere</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="#features" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
              Features
            </Link>
            <Link href="#analytics" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
              Analytics
            </Link>
            <Link href="#roles" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
              For Schools
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/login">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
            <TrendingUp className="h-4 w-4" />
            Predictive Campus Intelligence
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Transform Your Campus with{' '}
            <span className="text-primary">Data-Driven Insights</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            EduSphere is a comprehensive campus management system that uses predictive analytics 
            to improve student outcomes, optimize teacher workloads, and streamline operations.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login">
              <Button size="lg" className="text-lg px-8 py-6">
                Start Free Trial
              </Button>
            </Link>
            <Link href="#features">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
          {[
            { label: 'Students Tracked', value: '50K+' },
            { label: 'Institutions', value: '200+' },
            { label: 'Drop Rate Reduction', value: '35%' },
            { label: 'Time Saved Weekly', value: '10hrs' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-primary">{stat.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Everything You Need to Manage Your Campus
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From attendance tracking to predictive analytics, EduSphere provides a complete 
            solution for modern educational institutions.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {[
            {
              icon: Users,
              title: 'Student Management',
              description: 'Track enrollment, attendance, grades, and student progress all in one place.',
            },
            {
              icon: BarChart3,
              title: 'Predictive Analytics',
              description: 'Identify at-risk students early with AI-powered drop risk prediction.',
            },
            {
              icon: Calendar,
              title: 'Timetable Management',
              description: 'Create and manage class schedules with conflict detection.',
            },
            {
              icon: Shield,
              title: 'Role-Based Access',
              description: 'Secure access control for students, teachers, and administrators.',
            },
            {
              icon: Bell,
              title: 'Smart Notifications',
              description: 'Automated alerts for attendance issues, grade updates, and approvals.',
            },
            {
              icon: FileText,
              title: 'Audit Trails',
              description: 'Complete audit logs for compliance and accountability.',
            },
          ].map((feature) => (
            <div key={feature.title} className="bg-white p-6 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
              <feature.icon className="h-10 w-10 text-primary mb-4" />
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Analytics Section */}
      <section id="analytics" className="bg-gray-50 py-20">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                Predictive Intelligence That Drives Results
              </h2>
              <div className="space-y-6">
                {[
                  {
                    title: 'Attendance Anomaly Detection',
                    description: 'Automatically detect unusual attendance patterns and sudden drops before they become problems.',
                  },
                  {
                    title: 'Drop Risk Prediction',
                    description: 'AI-powered analysis of attendance trends, grades, and engagement to identify students at risk.',
                  },
                  {
                    title: 'Grade Distribution Analytics',
                    description: 'Understand cohort performance with detailed statistical analysis and trend visualization.',
                  },
                  {
                    title: 'Teacher Workload Optimization',
                    description: 'Balance workloads across your teaching staff with intelligent scheduling insights.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <TrendingUp className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{item.title}</h3>
                      <p className="text-muted-foreground text-sm">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-lg border">
              <div className="aspect-video bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <BarChart3 className="h-16 w-16 text-primary mx-auto mb-4" />
                  <p className="text-muted-foreground">Analytics Dashboard Preview</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section id="roles" className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Built for Every Role
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Tailored experiences for students, teachers, and administrators.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {[
            {
              role: 'Students',
              features: [
                'View attendance records',
                'Track grades and progress',
                'Access class timetables',
                'Submit leave requests',
                'Receive notifications',
              ],
              color: 'bg-blue-500',
            },
            {
              role: 'Teachers',
              features: [
                'Mark attendance',
                'Enter and manage grades',
                'View class rosters',
                'Monitor workload',
                'Approve requests',
              ],
              color: 'bg-green-500',
            },
            {
              role: 'Administrators',
              features: [
                'Full system access',
                'User management',
                'View audit logs',
                'Analytics dashboards',
                'Bulk import/export',
              ],
              color: 'bg-purple-500',
            },
          ].map((item) => (
            <div key={item.role} className="bg-white p-6 rounded-xl border shadow-sm">
              <div className={`w-12 h-12 ${item.color} rounded-lg flex items-center justify-center mb-4`}>
                <Users className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-4">{item.role}</h3>
              <ul className="space-y-2">
                {item.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Transform Your Campus?
          </h2>
          <p className="text-lg text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
            Join hundreds of institutions using EduSphere to improve student outcomes 
            and streamline operations.
          </p>
          <Link href="/login">
            <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
              Get Started Today
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-6 w-6" />
              <span className="text-xl font-bold">EduSphere</span>
            </div>
            <p className="text-gray-400 text-sm">
              © 2026 EduSphere. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

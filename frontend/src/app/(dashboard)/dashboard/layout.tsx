'use client';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';

const DASHBOARD_ROLES = ['Admin', 'Sales', 'Sanction', 'Disbursement', 'Collection'];

const NAV_ITEMS = [
  { label: 'Sales', href: '/dashboard/sales', roles: ['Admin', 'Sales'] },
  { label: 'Sanction', href: '/dashboard/sanction', roles: ['Admin', 'Sanction'] },
  { label: 'Disbursement', href: '/dashboard/disbursement', roles: ['Admin', 'Disbursement'] },
  { label: 'Collection', href: '/dashboard/collection', roles: ['Admin', 'Collection'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && !DASHBOARD_ROLES.includes(user.role)) router.push('/apply');
  }, [user, loading, router]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  const visibleNav = NAV_ITEMS.filter((n) => n.roles.includes(user?.role || ''));

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="font-bold text-xl text-blue-600">LMS Dashboard</span>
          <nav className="flex gap-1">
            {visibleNav.map((n) => (
              <Link key={n.href} href={n.href} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${pathname === n.href ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{user?.name} <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full ml-1">{user?.role}</span></span>
          <button onClick={() => { logout(); router.push('/login'); }} className="text-sm text-red-600 hover:underline">Logout</button>
        </div>
      </header>
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">{children}</main>
    </div>
  );
}

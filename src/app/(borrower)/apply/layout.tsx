'use client';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (!loading && user && user.role !== 'Borrower') router.push('/dashboard');
  }, [user, loading, router]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="font-bold text-xl text-blue-600">LMS</div>
        <div className="flex items-center gap-4">
          <Link href="/status" className="text-sm text-gray-600 hover:text-blue-600">My Loans</Link>
          <span className="text-sm text-gray-600">{user?.name}</span>
          <button onClick={() => { logout(); router.push('/login'); }} className="text-sm text-red-600 hover:underline">Logout</button>
        </div>
      </header>
      <main className="max-w-2xl mx-auto py-10 px-4">{children}</main>
    </div>
  );
}

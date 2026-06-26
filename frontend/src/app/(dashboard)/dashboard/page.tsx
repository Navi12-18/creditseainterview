'use client';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const ROLE_REDIRECT: Record<string, string> = {
  Admin: '/dashboard/sales',
  Sales: '/dashboard/sales',
  Sanction: '/dashboard/sanction',
  Disbursement: '/dashboard/disbursement',
  Collection: '/dashboard/collection',
};

export default function DashboardIndex() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      const dest = ROLE_REDIRECT[user.role] || '/dashboard/sales';
      router.replace(dest);
    }
  }, [user, loading, router]);

  return <div className="flex items-center justify-center py-20 text-gray-500">Redirecting...</div>;
}

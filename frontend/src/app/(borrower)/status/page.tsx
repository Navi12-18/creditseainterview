'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const STATUS_STEPS = ['APPLIED', 'SANCTIONED', 'DISBURSED', 'CLOSED'];

function StatusBadge({ status }: { status: string }) {
  const cls: Record<string, string> = {
    APPLIED: 'badge-applied',
    SANCTIONED: 'badge-sanctioned',
    DISBURSED: 'badge-disbursed',
    CLOSED: 'badge-closed',
    REJECTED: 'badge-rejected',
  };
  return <span className={cls[status] || 'badge-applied'}>{status}</span>;
}

export default function StatusPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
    if (!authLoading && user && user.role !== 'Borrower') router.push('/dashboard');
  }, [user, authLoading, router]);

  useEffect(() => {
    api.get('/api/borrower/loans').then(({ data }) => { setLoans(data.loans); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading || authLoading) return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="font-bold text-xl text-blue-600">LMS</div>
        <div className="flex items-center gap-4">
          <Link href="/apply" className="text-sm text-gray-600 hover:text-blue-600">Apply</Link>
          <span className="text-sm text-gray-600">{user?.name}</span>
          <button onClick={() => { logout(); router.push('/login'); }} className="text-sm text-red-600 hover:underline">Logout</button>
        </div>
      </header>
      <main className="max-w-2xl mx-auto py-10 px-4">
        <h1 className="text-2xl font-bold mb-6">My Loan Applications</h1>
        {loans.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-500 mb-4">No loan applications yet.</p>
            <Link href="/apply" className="btn-primary">Apply for a Loan</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {loans.map((loan) => (
              <div key={loan._id} className="card">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-semibold text-lg">₹{loan.amount.toLocaleString('en-IN')}</p>
                    <p className="text-sm text-gray-500">{loan.tenure} days tenure</p>
                  </div>
                  <StatusBadge status={loan.status} />
                </div>
                {loan.status !== 'REJECTED' && (
                  <div className="flex items-center justify-between mb-4">
                    {STATUS_STEPS.map((s, i) => (
                      <div key={s} className="flex items-center">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                          STATUS_STEPS.indexOf(loan.status) >= i ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-400'
                        }`}>{i + 1}</div>
                        {i < STATUS_STEPS.length - 1 && <div className={`h-0.5 w-8 ${STATUS_STEPS.indexOf(loan.status) > i ? 'bg-blue-600' : 'bg-gray-200'}`} />}
                      </div>
                    ))}
                  </div>
                )}
                {loan.status === 'REJECTED' && (
                  <div className="p-3 bg-red-50 rounded-lg text-sm text-red-700 mb-4">
                    <strong>Rejected:</strong> {loan.rejectionReason}
                  </div>
                )}
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><p className="text-gray-500">Simple Interest</p><p className="font-medium">₹{loan.simpleInterest?.toFixed(2)}</p></div>
                  <div><p className="text-gray-500">Total Repayment</p><p className="font-medium">₹{loan.totalRepayment?.toFixed(2)}</p></div>
                  <div><p className="text-gray-500">Total Paid</p><p className="font-medium text-green-600">₹{loan.totalPaid?.toFixed(2)}</p></div>
                </div>
                <p className="text-xs text-gray-400 mt-3">Applied: {new Date(loan.createdAt).toLocaleDateString('en-IN')}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

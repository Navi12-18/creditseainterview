'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

export default function DisbursementPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchLoans = () => {
    api.get('/api/dashboard/disbursement').then(({ data }) => setLoans(data.loans)).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user && !['Admin', 'Disbursement'].includes(user.role)) { router.push('/dashboard'); return; }
    fetchLoans();
  }, [user, router]);

  const handleDisburse = async (id: string) => {
    if (!confirm('Mark this loan as disbursed?')) return;
    setProcessing(id);
    try {
      await api.put(`/api/dashboard/disbursement/${id}`);
      fetchLoans();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Disbursement</h1>
      <p className="text-gray-500 text-sm mb-6">Release funds for sanctioned loans</p>

      {loading ? <div className="text-gray-400 py-12 text-center">Loading...</div> : loans.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">No sanctioned loans pending disbursement</div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => (
            <div key={loan.id} className="card flex items-start justify-between">
              <div>
                <p className="font-semibold">{loan.borrower?.name}</p>
                <p className="text-sm text-gray-500 mb-3">{loan.borrower?.email}</p>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><p className="text-gray-500">Amount</p><p className="font-medium">₹{loan.amount?.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-gray-500">Tenure</p><p className="font-medium">{loan.tenure} days</p></div>
                  <div><p className="text-gray-500">Total Repayment</p><p className="font-medium">₹{loan.totalRepayment?.toFixed(2)}</p></div>
                </div>
                <p className="text-xs text-gray-400 mt-2">Sanctioned: {new Date(loan.updatedAt).toLocaleDateString('en-IN')}</p>
              </div>
              <button
                onClick={() => handleDisburse(loan.id)}
                disabled={processing === loan.id}
                className="btn-primary shrink-0 ml-4"
              >
                {processing === loan.id ? 'Processing...' : 'Disburse Funds'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

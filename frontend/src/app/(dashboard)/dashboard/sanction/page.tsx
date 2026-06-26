'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

export default function SanctionPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [processing, setProcessing] = useState(false);

  const fetchLoans = () => {
    api.get('/api/dashboard/sanction').then(({ data }) => setLoans(data.loans)).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user && !['Admin', 'Sanction'].includes(user.role)) { router.push('/dashboard'); return; }
    fetchLoans();
  }, [user, router]);

  const handleApprove = async (id: string) => {
    setProcessing(true);
    try {
      await api.put(`/api/dashboard/sanction/${id}`, { action: 'approve' });
      fetchLoans();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!actionId || !rejectionReason.trim()) return;
    setProcessing(true);
    try {
      await api.put(`/api/dashboard/sanction/${actionId}`, { action: 'reject', rejectionReason });
      setShowRejectModal(false);
      setRejectionReason('');
      setActionId(null);
      fetchLoans();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Sanction — Review Applications</h1>
      <p className="text-gray-500 text-sm mb-6">Approve or reject loan applications</p>

      {loading ? <div className="text-gray-400 py-12 text-center">Loading...</div> : loans.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">No pending applications</div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => (
            <div key={loan.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-lg">{loan.borrowerProfile?.fullName || loan.borrower?.name}</p>
                  <p className="text-sm text-gray-500">{loan.borrower?.email}</p>
                  <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div><p className="text-gray-500">Amount</p><p className="font-medium">₹{loan.amount?.toLocaleString('en-IN')}</p></div>
                    <div><p className="text-gray-500">Tenure</p><p className="font-medium">{loan.tenure} days</p></div>
                    <div><p className="text-gray-500">Total Repayment</p><p className="font-medium">₹{loan.totalRepayment?.toFixed(2)}</p></div>
                    <div><p className="text-gray-500">Employment</p><p className="font-medium">{loan.borrowerProfile?.employmentMode || '—'}</p></div>
                    <div><p className="text-gray-500">Monthly Salary</p><p className="font-medium">{loan.borrowerProfile ? `₹${loan.borrowerProfile.monthlySalary?.toLocaleString('en-IN')}` : '—'}</p></div>
                    <div><p className="text-gray-500">PAN</p><p className="font-medium">{loan.borrowerProfile?.pan || '—'}</p></div>
                    <div><p className="text-gray-500">Applied</p><p className="font-medium">{new Date(loan.createdAt).toLocaleDateString('en-IN')}</p></div>
                  </div>
                </div>
                <div className="flex gap-2 ml-4 shrink-0">
                  <button onClick={() => handleApprove(loan.id)} disabled={processing} className="btn-success text-sm px-3 py-1.5">Approve</button>
                  <button onClick={() => { setActionId(loan.id); setShowRejectModal(true); }} disabled={processing} className="btn-danger text-sm px-3 py-1.5">Reject</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Rejection Reason</h3>
            <textarea className="input h-24 resize-none" placeholder="Enter reason for rejection..." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
            <div className="flex gap-2 mt-4">
              <button onClick={handleReject} disabled={!rejectionReason.trim() || processing} className="btn-danger flex-1">Confirm Reject</button>
              <button onClick={() => { setShowRejectModal(false); setRejectionReason(''); }} className="btn-secondary flex-1">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

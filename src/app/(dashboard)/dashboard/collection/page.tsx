'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

export default function CollectionPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState({ utrNumber: '', amount: '', paymentDate: new Date().toISOString().split('T')[0] });
  const [paymentError, setPaymentError] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchLoans = () => {
    api.get('/api/dashboard/collection').then(({ data }) => setLoans(data.loans)).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user && !['Admin', 'Collection'].includes(user.role)) { router.push('/dashboard'); return; }
    fetchLoans();
  }, [user, router]);

  const handlePayment = async (loanId: string) => {
    setPaymentError('');
    setProcessing(true);
    try {
      await api.post(`/api/dashboard/collection/${loanId}/payment`, {
        utrNumber: paymentForm.utrNumber,
        amount: Number(paymentForm.amount),
        paymentDate: paymentForm.paymentDate,
      });
      setPaymentForm({ utrNumber: '', amount: '', paymentDate: new Date().toISOString().split('T')[0] });
      setExpandedId(null);
      fetchLoans();
    } catch (err: any) {
      setPaymentError(err.response?.data?.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Collection</h1>
      <p className="text-gray-500 text-sm mb-6">Record repayments for active loans</p>

      {loading ? <div className="text-gray-400 py-12 text-center">Loading...</div> : loans.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">No active loans</div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const outstanding = loan.totalRepayment - loan.totalPaid;
            const progress = (loan.totalPaid / loan.totalRepayment) * 100;
            const isClosed = loan.status === 'CLOSED';
            const isExpanded = expandedId === loan.id;

            return (
              <div key={loan.id} className="card">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold">{loan.borrower?.name}</p>
                    <p className="text-sm text-gray-500">{loan.borrower?.email}</p>
                  </div>
                  <span className={isClosed ? 'badge-closed' : 'badge-disbursed'}>{loan.status}</span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4">
                  <div><p className="text-gray-500">Loan Amount</p><p className="font-medium">₹{loan.amount?.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-gray-500">Total Repayment</p><p className="font-medium">₹{loan.totalRepayment?.toFixed(2)}</p></div>
                  <div><p className="text-gray-500">Total Paid</p><p className="font-medium text-green-600">₹{loan.totalPaid?.toFixed(2)}</p></div>
                  <div><p className="text-gray-500">Outstanding</p><p className={`font-medium ${outstanding > 0 ? 'text-red-600' : 'text-green-600'}`}>₹{outstanding.toFixed(2)}</p></div>
                </div>

                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Repayment Progress</span><span>{progress.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${Math.min(progress, 100)}%` }} />
                  </div>
                </div>

                {loan.payments?.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">Payment History</p>
                    <div className="space-y-1">
                      {loan.payments.map((p: any) => (
                        <div key={p.id} className="flex justify-between text-xs bg-gray-50 px-3 py-1.5 rounded-lg">
                          <span className="text-gray-600">UTR: {p.utrNumber}</span>
                          <span className="font-medium">₹{p.amount?.toFixed(2)}</span>
                          <span className="text-gray-400">{new Date(p.paymentDate).toLocaleDateString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!isClosed && (
                  <>
                    {!isExpanded ? (
                      <button onClick={() => { setExpandedId(loan.id); setPaymentError(''); }} className="btn-primary text-sm">
                        + Record Payment
                      </button>
                    ) : (
                      <div className="border-t border-gray-100 pt-4">
                        <p className="font-medium text-sm mb-3">Record Payment</p>
                        {paymentError && <div className="mb-3 p-2 bg-red-50 text-red-700 rounded-lg text-sm">{paymentError}</div>}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                          <div>
                            <label className="label text-xs">UTR Number</label>
                            <input className="input text-sm" placeholder="Unique UTR" value={paymentForm.utrNumber} onChange={(e) => setPaymentForm({ ...paymentForm, utrNumber: e.target.value })} />
                          </div>
                          <div>
                            <label className="label text-xs">Amount (₹) — max ₹{outstanding.toFixed(2)}</label>
                            <input className="input text-sm" type="number" min={1} max={outstanding} placeholder="Amount" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
                          </div>
                          <div>
                            <label className="label text-xs">Payment Date</label>
                            <input className="input text-sm" type="date" value={paymentForm.paymentDate} onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })} />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handlePayment(loan.id)} disabled={processing || !paymentForm.utrNumber || !paymentForm.amount} className="btn-success text-sm">
                            {processing ? 'Recording...' : 'Submit Payment'}
                          </button>
                          <button onClick={() => { setExpandedId(null); setPaymentError(''); }} className="btn-secondary text-sm">Cancel</button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

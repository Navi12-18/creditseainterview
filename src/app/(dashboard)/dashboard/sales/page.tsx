'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

export default function SalesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const { data } = await api.get('/api/dashboard/sales');
      setLeads(data.leads);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user && !['Admin', 'Sales'].includes(user.role)) { router.push('/dashboard'); return; }
    fetchLeads();
  }, [user, router, fetchLeads]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">Sales — Lead Tracking</h1>
          <p className="text-gray-500 text-sm">
            Registered borrowers who haven&apos;t submitted a loan application yet
            {!loading && <span className="ml-2 font-medium text-gray-700">({leads.length} leads)</span>}
          </p>
        </div>
        <button
          onClick={() => fetchLeads(true)}
          disabled={refreshing}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          <span className={refreshing ? 'animate-spin' : ''}>↻</span>
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400 py-12 text-center">Loading...</div>
      ) : leads.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">No pending leads</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Employment</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Monthly Salary</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">BRE Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{lead.borrowerProfile?.fullName || lead.name}</td>
                  <td className="px-4 py-3 text-gray-600">{lead.email}</td>
                  <td className="px-4 py-3">{lead.borrowerProfile?.employmentMode || '—'}</td>
                  <td className="px-4 py-3">{lead.borrowerProfile ? `₹${lead.borrowerProfile.monthlySalary.toLocaleString('en-IN')}` : '—'}</td>
                  <td className="px-4 py-3">
                    {lead.borrowerProfile ? (
                      lead.borrowerProfile.breApproved
                        ? <span className="badge-closed">Eligible</span>
                        : <span className="badge-rejected">Ineligible</span>
                    ) : <span className="text-gray-400 text-xs">Not started</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(lead.createdAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

const STEPS = ['Personal Details', 'Salary Slip', 'Loan Config'];

export default function ApplyPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [hasProfile, setHasProfile] = useState(false);
  const [hasActiveLoan, setHasActiveLoan] = useState(false);
  const [loading, setLoading] = useState(true);
  const [salarySlipUrl, setSalarySlipUrl] = useState('');

  useEffect(() => {
    async function check() {
      try {
        const { data } = await api.get('/api/borrower/loans');
        const profile = data.profile;
        const loans = data.loans;
        const active = loans.some((l: any) => ['APPLIED', 'SANCTIONED', 'DISBURSED'].includes(l.status));
        setHasActiveLoan(active);
        if (profile?.breApproved) setCurrentStep(1);
        if (active) setCurrentStep(2);
        setHasProfile(!!profile);
      } catch {
        // no profile yet
      } finally {
        setLoading(false);
      }
    }
    check();
  }, []);

  if (loading) return <div className="text-center py-20 text-gray-500">Loading...</div>;

  if (hasActiveLoan) {
    return (
      <div className="card text-center">
        <div className="text-5xl mb-4">🎉</div>
        <h2 className="text-xl font-semibold mb-2">Application Submitted!</h2>
        <p className="text-gray-600 mb-6">Your loan application is being processed.</p>
        <button onClick={() => router.push('/status')} className="btn-primary">View Status</button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Loan Application</h1>
        <div className="flex items-center justify-between relative">
          <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 -z-10" />
          {STEPS.map((step, i) => (
            <div key={step} className="flex flex-col items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold z-10 ${
                i < currentStep ? 'bg-blue-600 text-white' : i === currentStep ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-gray-200 text-gray-500'
              }`}>
                {i < currentStep ? '✓' : i + 1}
              </div>
              <span className={`text-xs font-medium ${i <= currentStep ? 'text-blue-600' : 'text-gray-400'}`}>{step}</span>
            </div>
          ))}
        </div>
      </div>

      {currentStep === 0 && <PersonalDetailsStep onComplete={() => setCurrentStep(1)} />}
      {currentStep === 1 && <SalarySlipStep onComplete={(url) => { setSalarySlipUrl(url); setCurrentStep(2); }} />}
      {currentStep === 2 && <LoanConfigStep salarySlipUrl={salarySlipUrl} />}
    </div>
  );
}

function PersonalDetailsStep({ onComplete }: { onComplete: () => void }) {
  const [form, setForm] = useState({ fullName: '', pan: '', dob: '', monthlySalary: '', employmentMode: 'Salaried' });
  const [error, setError] = useState<string | string[]>('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/api/borrower/personal-details', { ...form, monthlySalary: Number(form.monthlySalary) });
      onComplete();
    } catch (err: any) {
      const reasons = err.response?.data?.reasons;
      if (reasons?.length) setError(reasons);
      else setError(err.response?.data?.message || 'Failed to save details');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2 className="text-lg font-semibold mb-4">Personal Details & Eligibility</h2>
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {Array.isArray(error) ? (
            <ul className="list-disc list-inside space-y-1">{error.map((r, i) => <li key={i}>{r}</li>)}</ul>
          ) : error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Full Name</label>
          <input className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required placeholder="As per PAN" />
        </div>
        <div>
          <label className="label">PAN Number</label>
          <input className="input uppercase" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} required placeholder="ABCDE1234F" maxLength={10} />
        </div>
        <div>
          <label className="label">Date of Birth</label>
          <input className="input" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} required max={new Date().toISOString().split('T')[0]} />
        </div>
        <div>
          <label className="label">Monthly Salary (₹)</label>
          <input className="input" type="number" value={form.monthlySalary} onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })} required min={0} placeholder="e.g. 50000" />
        </div>
        <div>
          <label className="label">Employment Mode</label>
          <select className="input" value={form.employmentMode} onChange={(e) => setForm({ ...form, employmentMode: e.target.value })}>
            <option value="Salaried">Salaried</option>
            <option value="Self-Employed">Self-Employed</option>
            <option value="Unemployed">Unemployed</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Checking eligibility...' : 'Check Eligibility & Continue'}
        </button>
      </form>
    </div>
  );
}

function SalarySlipStep({ onComplete }: { onComplete: (url: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setError('Please select a file'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('File size must be under 5 MB'); return; }
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('salarySlip', file);
      const { data } = await api.post('/api/borrower/upload-salary-slip', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      onComplete(data.fileUrl);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2 className="text-lg font-semibold mb-4">Upload Salary Slip</h2>
      <p className="text-sm text-gray-500 mb-4">Accepted formats: PDF, JPG, PNG — max 5 MB</p>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
      <form onSubmit={handleUpload} className="space-y-4">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" id="salary-slip" />
          <label htmlFor="salary-slip" className="cursor-pointer">
            <div className="text-4xl mb-2">📄</div>
            {file ? <p className="text-sm font-medium text-blue-600">{file.name}</p> : <p className="text-sm text-gray-500">Click to select file</p>}
          </label>
        </div>
        <button type="submit" disabled={loading || !file} className="btn-primary w-full">
          {loading ? 'Uploading...' : 'Upload & Continue'}
        </button>
      </form>
    </div>
  );
}

function LoanConfigStep({ salarySlipUrl }: { salarySlipUrl: string }) {
  const [amount, setAmount] = useState(150000);
  const [tenure, setTenure] = useState(180);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const SI = (amount * 12 * tenure) / (365 * 100);
  const total = amount + SI;

  const handleApply = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/api/borrower/apply', { amount, tenure, salarySlipUrl });
      setSuccess(true);
      setTimeout(() => router.push('/status'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  if (success) return (
    <div className="card text-center">
      <div className="text-5xl mb-4">🎉</div>
      <h2 className="text-xl font-semibold">Application Submitted!</h2>
      <p className="text-gray-600 mt-2">Redirecting to your loan status...</p>
    </div>
  );

  return (
    <div className="card">
      <h2 className="text-lg font-semibold mb-6">Loan Configuration</h2>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
      <div className="space-y-6">
        <div>
          <div className="flex justify-between mb-2">
            <label className="label mb-0">Loan Amount</label>
            <span className="font-semibold text-blue-600">₹{amount.toLocaleString('en-IN')}</span>
          </div>
          <input type="range" min={50000} max={500000} step={5000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full accent-blue-600" />
          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>₹50,000</span><span>₹5,00,000</span></div>
        </div>
        <div>
          <div className="flex justify-between mb-2">
            <label className="label mb-0">Tenure</label>
            <span className="font-semibold text-blue-600">{tenure} days</span>
          </div>
          <input type="range" min={30} max={365} step={5} value={tenure} onChange={(e) => setTenure(Number(e.target.value))} className="w-full accent-blue-600" />
          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>30 days</span><span>365 days</span></div>
        </div>

        <div className="bg-blue-50 rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm"><span className="text-gray-600">Principal</span><span className="font-medium">₹{amount.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-600">Interest Rate</span><span className="font-medium">12% p.a.</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-600">Tenure</span><span className="font-medium">{tenure} days</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-600">Simple Interest</span><span className="font-medium">₹{SI.toFixed(2)}</span></div>
          <div className="border-t border-blue-200 pt-2 flex justify-between font-semibold"><span>Total Repayment</span><span className="text-blue-600">₹{total.toFixed(2)}</span></div>
        </div>

        <button onClick={handleApply} disabled={loading} className="btn-primary w-full text-base py-3">
          {loading ? 'Submitting...' : 'Apply for Loan'}
        </button>
      </div>
    </div>
  );
}

import { Banknote, Camera, History, Plus, Search, Trash2, Upload, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { schoolApi } from '../api/schoolApi';
import type { SchoolState, Worker, WorkerRole } from '../types/school';
import { formatCurrency, formatRelativeDate, readFileAsDataUrl } from '../utils/bellAudio';

interface WorkersSectionProps {
  state: SchoolState;
  onStateChange: (next: SchoolState) => void;
  openAddTrigger?: boolean;
  onCloseAddTrigger?: () => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function WorkersSection({
  state,
  onStateChange,
  openAddTrigger,
  onCloseAddTrigger,
}: WorkersSectionProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | WorkerRole>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [payTarget, setPayTarget] = useState<Worker | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Worker | null>(null);
  const [photoTarget, setPhotoTarget] = useState<Worker | null>(null);

  // Add teacher/worker form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<WorkerRole>('Teacher');
  const [subjectOrDept, setSubjectOrDept] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [initialPaid, setInitialPaid] = useState('');

  // Pay worker form state
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('Salary installment');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAddOpen = showAddModal || Boolean(openAddTrigger);
  const closeAdd = () => {
    setShowAddModal(false);
    onCloseAddTrigger?.();
    setError(null);
  };

  const currency = state.settings.currency;

  const filteredWorkers = useMemo(() => {
    return state.workers.filter((w) => {
      const matchesRole = roleFilter === 'All' || w.role === roleFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.subjectOrDept.toLowerCase().includes(q) ||
        w.phone.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [state.workers, search, roleFilter]);

  const totals = useMemo(() => {
    return state.workers.reduce(
      (acc, w) => {
        acc.salary += w.monthlySalary;
        acc.paid += w.amountPaid;
        acc.balance += w.billBalance;
        return acc;
      },
      { salary: 0, paid: 0, balance: 0 }
    );
  }, [state.workers]);

  const previewBalance = useMemo(() => {
    const s = Number(monthlySalary || 0);
    const p = Number(initialPaid || 0);
    if (!Number.isFinite(s) || !Number.isFinite(p)) return 0;
    return s - p;
  }, [monthlySalary, initialPaid]);

  async function handleSelectNewWorkerPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const read = await readFileAsDataUrl(file);
      setPhotoUrl(read.dataUrl);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read worker picture.');
    }
  }

  async function handleUpdateWorkerPhoto(worker: Worker, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitting(true);
    setError(null);
    try {
      const read = await readFileAsDataUrl(file);
      const next = await schoolApi.updateWorker(worker.id, { photoUrl: read.dataUrl });
      onStateChange(next);
      const updated = next.workers.find((w) => w.id === worker.id) ?? null;
      setPhotoTarget(updated);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update worker picture.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddWorker(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const next = await schoolApi.addWorker({
        name,
        role,
        subjectOrDept,
        phone,
        photoUrl: photoUrl || undefined,
        monthlySalary: Number(monthlySalary),
        initialPaid: Number(initialPaid || 0),
      });
      onStateChange(next);
      setName('');
      setRole('Teacher');
      setSubjectOrDept('');
      setPhone('');
      setPhotoUrl('');
      setMonthlySalary('');
      setInitialPaid('');
      closeAdd();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add worker.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayWorker(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    setError(null);
    setSubmitting(true);
    try {
      const next = await schoolApi.payWorker(payTarget.id, {
        amount: Number(payAmount),
        note: payNote,
      });
      onStateChange(next);
      setPayTarget(null);
      setPayAmount('');
      setPayNote('Salary installment');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process salary payment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteWorker(worker: Worker) {
    try {
      const next = await schoolApi.deleteWorker(worker.id);
      onStateChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove worker.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Teachers &amp; Staff Payroll Balance
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Add teachers and school workers with photos, record payments, and subtract amounts paid straight from monthly salary.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          Add Teacher / Worker
        </button>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-blue-700">Total Monthly Salary Obligation</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(totals.salary, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {state.workers.length} school workers</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-emerald-700">Total Paid So Far</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(totals.paid, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Subtracted straight from salaries</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-amber-700">Remaining Teacher Bill Balance</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {formatCurrency(totals.balance, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Pending salary balance owed</p>
        </div>
      </div>

      {/* Filter & Search Bar + PC Table / Android Cards */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {(['All', 'Teacher', 'Admin Staff', 'Security', 'Support Staff'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  roleFilter === tab
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teacher, subject, or phone..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {filteredWorkers.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">No teachers or workers match your filter</p>
            <p className="mt-1 text-xs text-slate-500">
              Add a teacher or adjust your search query to view salary balances.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Teacher
            </button>
          </div>
        ) : (
          <>
            {/* Android / Mobile Touch Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredWorkers.map((w) => {
                const settled = w.billBalance <= 0;
                return (
                  <div key={w.id} className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {w.photoUrl ? (
                          <img
                            src={w.photoUrl}
                            alt={w.name}
                            referrerPolicy="no-referrer"
                            className="h-12 w-12 rounded-xl border border-slate-200 object-cover shrink-0"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 font-display text-sm font-bold text-blue-700 shrink-0">
                            {getInitials(w.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{w.name}</p>
                          <p className="truncate text-xs text-slate-500">
                            {w.role} · {w.subjectOrDept}
                          </p>
                          <p className="font-mono text-xs text-slate-500 tabular-nums">
                            {w.phone || 'No phone on file'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          settled ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {settled ? 'Paid' : 'Due'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div>
                        <span className="text-slate-500">Salary</span>
                        <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(w.monthlySalary, currency)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Paid</span>
                        <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
                          {formatCurrency(w.amountPaid, currency)}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Balance</span>
                        <p className="mt-0.5 font-mono font-semibold text-amber-700 tabular-nums">
                          {formatCurrency(w.billBalance, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPayTarget(w);
                          setPayAmount(w.billBalance > 0 ? String(w.billBalance) : '');
                          setError(null);
                        }}
                        className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Banknote className="h-4 w-4" />
                        Pay Salary
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoTarget(w)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                      >
                        <Camera className="h-4 w-4" />
                        Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(w)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <History className="h-4 w-4" />
                        Log
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* PC Data Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-4 py-3">Worker &amp; Photo</th>
                    <th className="px-4 py-3">Role &amp; Subject</th>
                    <th className="px-4 py-3 text-right">Monthly Salary</th>
                    <th className="px-4 py-3 text-right">Amount Paid</th>
                    <th className="px-4 py-3 text-right">Bill Balance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredWorkers.map((w) => {
                    const settled = w.billBalance <= 0;
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {w.photoUrl ? (
                              <img
                                src={w.photoUrl}
                                alt={w.name}
                                referrerPolicy="no-referrer"
                                className="h-10 w-10 rounded-xl border border-slate-200 object-cover shrink-0"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 font-display text-xs font-bold text-blue-700 shrink-0">
                                {getInitials(w.name)}
                              </div>
                            )}
                            <div>
                              <div className="font-semibold text-slate-900">{w.name}</div>
                              <div className="font-mono text-xs text-slate-500 tabular-nums">
                                {w.phone || 'No phone on file'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-slate-900">{w.subjectOrDept}</div>
                          <div className="text-xs text-slate-500">{w.role}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                          {formatCurrency(w.monthlySalary, currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                          {formatCurrency(w.amountPaid, currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(w.billBalance, currency)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span className={settled ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                            {settled ? 'Fully Paid' : 'Balance Due'}
                          </span>
                          <div className="text-slate-400">{formatRelativeDate(w.lastPaidAt)}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setPayTarget(w);
                                setPayAmount(w.billBalance > 0 ? String(w.billBalance) : '');
                                setError(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
                            >
                              <Banknote className="h-3.5 w-3.5" />
                              Pay Salary
                            </button>
                            <button
                              type="button"
                              onClick={() => setPhotoTarget(w)}
                              className="inline-flex items-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 transition-colors whitespace-nowrap"
                              title="Upload or change worker picture"
                            >
                              <Camera className="h-3.5 w-3.5" />
                              Photo
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryTarget(w)}
                              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors whitespace-nowrap"
                              title="Payment history"
                            >
                              <History className="h-3.5 w-3.5" />
                              History
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWorker(w)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors"
                              aria-label={`Remove ${w.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add Teacher / Worker Modal (Bottom-sheet on Android, centered on PC) */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Add Teacher or School Worker</h3>
                <p className="text-xs text-slate-500">
                  Upload worker photo and set salary. Any amount paid now is subtracted straight from salary.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAdd}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddWorker} className="space-y-4 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              {/* Worker Picture Picker */}
              <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Worker preview"
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-xl border border-slate-200 object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400 shrink-0">
                    <Camera className="h-5 w-5" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-900">Worker / Teacher Picture</p>
                  <p className="text-xs text-slate-500">Upload a clear portrait photo for staff records.</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700">
                      <Upload className="h-3.5 w-3.5" />
                      {photoUrl ? 'Change Picture' : 'Upload Picture'}
                      <input type="file" accept="image/*" onChange={handleSelectNewWorkerPhoto} className="sr-only" />
                    </label>
                    {photoUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoUrl('')}
                        className="min-h-[40px] rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Samuel Boateng"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as WorkerRole)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Teacher">Teacher</option>
                    <option value="Admin Staff">Admin Staff</option>
                    <option value="Security">Security</option>
                    <option value="Support Staff">Support Staff</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Subject or Department</label>
                  <input
                    type="text"
                    required
                    value={subjectOrDept}
                    onChange={(e) => setSubjectOrDept(e.target.value)}
                    placeholder="e.g. Mathematics"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 024 000 1234"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Monthly Salary ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(e.target.value)}
                    placeholder="3000"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    How Much Paid Now ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={initialPaid}
                    onChange={(e) => setInitialPaid(e.target.value)}
                    placeholder="0"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                <span className="text-xs font-semibold text-blue-900">
                  Calculated Teacher Bill Balance (Salary − Paid)
                </span>
                <span className="font-mono text-base font-semibold text-blue-900 tabular-nums">
                  {formatCurrency(previewBalance, currency)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeAdd}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Worker Photo Modal */}
      {photoTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Worker Picture — {photoTarget.name}</h3>
                <p className="text-xs text-slate-500">{photoTarget.role} · {photoTarget.subjectOrDept}</p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoTarget(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-6 text-center">
              {photoTarget.photoUrl ? (
                <img
                  src={photoTarget.photoUrl}
                  alt={photoTarget.name}
                  referrerPolicy="no-referrer"
                  className="mx-auto h-36 w-36 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 font-display text-2xl font-bold text-slate-400">
                  {getInitials(photoTarget.name)}
                </div>
              )}
              <div className="flex items-center justify-center gap-2">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700">
                  <Upload className="h-3.5 w-3.5" />
                  {submitting ? 'Uploading...' : 'Upload New Picture'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={submitting}
                    onChange={(e) => handleUpdateWorkerPhoto(photoTarget, e)}
                    className="sr-only"
                  />
                </label>
                {photoTarget.photoUrl && (
                  <button
                    type="button"
                    onClick={async () => {
                      const next = await schoolApi.updateWorker(photoTarget.id, { photoUrl: '' });
                      onStateChange(next);
                      setPhotoTarget(next.workers.find((w) => w.id === photoTarget.id) ?? null);
                    }}
                    className="min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pay Salary Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Pay {payTarget.name}</h3>
                <p className="text-xs text-slate-500">
                  Subtracted straight from current salary balance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePayWorker} className="space-y-4 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  <span className="text-slate-500">Monthly Salary</span>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(payTarget.monthlySalary, currency)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Current Bill Balance</span>
                  <p className="mt-0.5 font-mono font-semibold text-amber-700 tabular-nums">
                    {formatCurrency(payTarget.billBalance, currency)}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Amount to Pay ({currency})
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Payment Note</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="e.g. Week 3 salary disbursement"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs">
                <span className="font-semibold text-emerald-900">New Balance After Payment</span>
                <span className="font-mono text-sm font-semibold text-emerald-900 tabular-nums">
                  {formatCurrency(payTarget.billBalance - Number(payAmount || 0), currency)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Paying...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Salary Ledger — {historyTarget.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Salary {formatCurrency(historyTarget.monthlySalary, currency)} · Balance{' '}
                  {formatCurrency(historyTarget.billBalance, currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-auto p-6">
              {historyTarget.paymentHistory.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No payments recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {historyTarget.paymentHistory.map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{p.note}</p>
                        <p className="text-xs text-slate-500">
                          {formatRelativeDate(p.date)} · Authorized by {p.paidBy}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                        − {formatCurrency(p.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

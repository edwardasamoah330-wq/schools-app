import { CheckCircle2, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { schoolApi } from '../api/schoolApi';
import type { HeadmasterNotification, MomoPayment, SchoolState } from '../types/school';
import { formatCurrency, formatRelativeDate } from '../utils/bellAudio';

interface MomoPaymentSectionProps {
  state: SchoolState;
  preselectedStudentId?: string | null;
  onStateChange: (next: SchoolState) => void;
  onPaymentSuccess: (notif: HeadmasterNotification) => void;
}

export function MomoPaymentSection({
  state,
  preselectedStudentId,
  onStateChange,
  onPaymentSuccess,
}: MomoPaymentSectionProps) {
  const [studentId, setStudentId] = useState(
    preselectedStudentId || state.students[0]?.id || ''
  );
  const [headmasterMomoNumber, setHeadmasterMomoNumber] = useState(
    state.settings.headmasterMomoNumber
  );
  const [network, setNetwork] = useState<'MTN MoMo' | 'Telecel Cash' | 'AT Money'>(
    state.settings.momoNetwork
  );
  const [parentName, setParentName] = useState('');
  const [parentMomoNumber, setParentMomoNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<MomoPayment | null>(null);

  const currency = state.settings.currency;
  const selectedStudent = state.students.find((s) => s.id === studentId);

  useEffect(() => {
    if (preselectedStudentId) {
      setStudentId(preselectedStudentId);
    }
  }, [preselectedStudentId]);

  useEffect(() => {
    if (selectedStudent) {
      setParentName(selectedStudent.parentName);
      setParentMomoNumber(selectedStudent.parentPhone);
      if (selectedStudent.feeBalance > 0) {
        setAmount(String(selectedStudent.feeBalance));
      }
    }
  }, [selectedStudent?.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setReceipt(null);
    setSubmitting(true);
    try {
      const res = await schoolApi.payMomoFees({
        studentId,
        parentName,
        parentMomoNumber,
        headmasterMomoNumber,
        network,
        amount: Number(amount),
      });
      onStateChange(res.state);
      setReceipt(res.payment);
      onPaymentSuccess(res.notification);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MoMo payment failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Parent MoMo School Fee Payment
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Enter the Headmaster MoMo number to pay school fees. The Headmaster receives an instant notification in the app when payment completes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Payment Checkout Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">Pay to Headmaster MoMo</h3>
                <p className="text-xs text-slate-500">
                  Official School Line:{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {state.settings.headmasterMomoNumber}
                  </span>{' '}
                  · {state.settings.momoNetwork}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            {receipt && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  MoMo Payment Successful — Headmaster Notified
                </div>
                <p className="mt-1.5 leading-relaxed">
                  Reference <span className="font-mono font-semibold">{receipt.reference}</span>: Paid{' '}
                  <span className="font-mono font-semibold">{formatCurrency(receipt.amount, currency)}</span> for{' '}
                  <strong>{receipt.studentName}</strong> to Headmaster MoMo{' '}
                  <span className="font-mono">{receipt.headmasterMomoNumber}</span>.
                </p>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Headmaster MoMo Number (Receiver)
              </label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={headmasterMomoNumber}
                  onChange={(e) => setHeadmasterMomoNumber(e.target.value)}
                  placeholder="Enter Headmaster MoMo number"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setHeadmasterMomoNumber(state.settings.headmasterMomoNumber)}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                >
                  Use Official Line
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Student</label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                >
                  {state.students.length === 0 ? (
                    <option value="">No students enrolled yet</option>
                  ) : (
                    state.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.gradeClass}) — Bal: {formatCurrency(s.feeBalance, currency)}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">MoMo Network</label>
                <select
                  value={network}
                  onChange={(e) =>
                    setNetwork(e.target.value as 'MTN MoMo' | 'Telecel Cash' | 'AT Money')
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                >
                  <option value="MTN MoMo">MTN MoMo</option>
                  <option value="Telecel Cash">Telecel Cash</option>
                  <option value="AT Money">AT Money</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Parent Name</label>
                <input
                  type="text"
                  required
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Parent full name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Parent MoMo Number
                </label>
                <input
                  type="tel"
                  required
                  value={parentMomoNumber}
                  onChange={(e) => setParentMomoNumber(e.target.value)}
                  placeholder="e.g. 024 612 3309"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                School Fees Amount ({currency})
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-base font-semibold focus:border-amber-600 focus:outline-none"
              />
              {selectedStudent && (
                <p className="mt-1 text-xs text-slate-500">
                  Current student fee balance:{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {formatCurrency(selectedStudent.feeBalance, currency)}
                  </span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || state.students.length === 0}
              className="w-full rounded-lg bg-amber-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-amber-700 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Processing MoMo Transfer...' : 'Send MoMo School Fees & Notify Headmaster'}
            </button>
          </form>
        </div>

        {/* Recent MoMo Fee Receipts */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h3 className="text-base font-semibold text-slate-900">Recent MoMo Fee Receipts</h3>
            <span className="text-xs text-slate-500">{state.momoPayments.length} payment(s)</span>
          </div>

          {state.momoPayments.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No MoMo fee payments recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {state.momoPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {p.parentName} <span className="font-normal text-slate-500">paid for</span>{' '}
                      {p.studentName}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      {p.reference} · {p.network} · From {p.parentMomoNumber} ·{' '}
                      {formatRelativeDate(p.paidAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                      + {formatCurrency(p.amount, currency)}
                    </p>
                    <p className="text-xs text-slate-400">{p.gradeClass}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

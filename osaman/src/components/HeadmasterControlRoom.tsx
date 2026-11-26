import {
  Bell,
  Camera,
  CheckCheck,
  Eye,
  FileText,
  Pencil,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { schoolApi } from '../api/schoolApi';
import type { HeadmasterDocument, SchoolState, Worker } from '../types/school';
import { formatCurrency, formatRelativeDate, readFileAsDataUrl } from '../utils/bellAudio';
import { DocumentPreviewModal } from './DocumentPreviewModal';

interface HeadmasterControlRoomProps {
  state: SchoolState;
  onStateChange: (next: SchoolState) => void;
}

type RoomPanel = 'notifications' | 'salaries' | 'messaging' | 'documents' | 'settings';

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function HeadmasterControlRoom({ state, onStateChange }: HeadmasterControlRoomProps) {
  const [panel, setPanel] = useState<RoomPanel>('notifications');
  const [previewDoc, setPreviewDoc] = useState<HeadmasterDocument | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Salary editor local map
  const [salaryEdits, setSalaryEdits] = useState<Record<string, string>>({});
  const [savingSalaryId, setSavingSalaryId] = useState<string | null>(null);

  // Settings & Headmaster profile form
  const [schoolName, setSchoolName] = useState(state.settings.schoolName);
  const [headmasterName, setHeadmasterName] = useState(state.settings.headmasterName);
  const [headmasterPhotoUrl, setHeadmasterPhotoUrl] = useState(
    state.settings.headmasterPhotoUrl || ''
  );
  const [headmasterPhone, setHeadmasterPhone] = useState(state.settings.headmasterPhone);
  const [headmasterMomoNumber, setHeadmasterMomoNumber] = useState(
    state.settings.headmasterMomoNumber
  );
  const [momoNetwork, setMomoNetwork] = useState(state.settings.momoNetwork);
  const [firstBreak, setFirstBreak] = useState(state.settings.schedule.firstBreak);
  const [secondBreak, setSecondBreak] = useState(state.settings.schedule.secondBreak);
  const [closeTime, setCloseTime] = useState(state.settings.schedule.closeTime);

  // Automated messaging form
  const [recipientGroup, setRecipientGroup] = useState<
    'All Parents' | 'All Workers' | 'Specific Parent' | 'Specific Worker'
  >('All Parents');
  const [targetId, setTargetId] = useState('');
  const [channel, setChannel] = useState<'SMS' | 'WhatsApp' | 'App Alert'>('SMS');
  const [msgSubject, setMsgSubject] = useState('School Fees & Daily Schedule Update');
  const [msgBody, setMsgBody] = useState('');

  // Headmaster document upload
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<HeadmasterDocument['category']>('Circular');
  const [docNotes, setDocNotes] = useState('');

  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const currency = state.settings.currency;
  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const activeHeadmasterPhoto =
    state.settings.headmasterPhotoUrl || '/src/assets/images/headmaster_avatar_1795701500610.jpg';

  useEffect(() => {
    const initial: Record<string, string> = {};
    state.workers.forEach((w) => {
      initial[w.id] = String(w.monthlySalary);
    });
    setSalaryEdits(initial);
  }, [state.workers]);

  useEffect(() => {
    setHeadmasterName(state.settings.headmasterName);
    setHeadmasterPhotoUrl(state.settings.headmasterPhotoUrl || '');
    setSchoolName(state.settings.schoolName);
    setHeadmasterPhone(state.settings.headmasterPhone);
    setHeadmasterMomoNumber(state.settings.headmasterMomoNumber);
    setMomoNetwork(state.settings.momoNetwork);
    setFirstBreak(state.settings.schedule.firstBreak);
    setSecondBreak(state.settings.schedule.secondBreak);
    setCloseTime(state.settings.schedule.closeTime);
  }, [state.settings]);

  function flashSuccess(msg: string) {
    setError(null);
    setStatusFeedback(msg);
    setTimeout(() => setStatusFeedback(null), 4000);
  }

  async function handleSaveWorkerSalary(worker: Worker) {
    const nextVal = Number(salaryEdits[worker.id]);
    if (!Number.isFinite(nextVal) || nextVal < 0) {
      setError('Enter a valid salary amount.');
      return;
    }
    setSavingSalaryId(worker.id);
    setError(null);
    try {
      const next = await schoolApi.updateWorker(worker.id, { monthlySalary: nextVal });
      onStateChange(next);
      flashSuccess(
        `Updated ${worker.name}'s salary to ${formatCurrency(nextVal, currency)}. Bill balance recalculated.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update salary.');
    } finally {
      setSavingSalaryId(null);
    }
  }

  async function handleUploadWorkerPhoto(worker: Worker, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const read = await readFileAsDataUrl(file);
      const next = await schoolApi.updateWorker(worker.id, { photoUrl: read.dataUrl });
      onStateChange(next);
      flashSuccess(`Updated picture for ${worker.name}.`);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update worker picture.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectHeadmasterPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const read = await readFileAsDataUrl(file);
      setHeadmasterPhotoUrl(read.dataUrl);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read Headmaster picture.');
    }
  }

  async function handleSaveProfileModal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next = await schoolApi.updateSettings({
        headmasterName,
        headmasterPhotoUrl,
        headmasterPhone,
      });
      onStateChange(next);
      setShowProfileModal(false);
      flashSuccess('Headmaster name and picture updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update Headmaster profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next = await schoolApi.updateSettings({
        schoolName,
        headmasterName,
        headmasterPhotoUrl,
        headmasterPhone,
        headmasterMomoNumber,
        momoNetwork,
        schedule: {
          ...state.settings.schedule,
          firstBreak,
          secondBreak,
          closeTime,
        },
      });
      onStateChange(next);
      flashSuccess('Headmaster profile, MoMo receiver number, and bell times saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendAutoMessage(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next = await schoolApi.sendAutoMessage({
        recipientGroup,
        targetId:
          recipientGroup === 'Specific Parent' || recipientGroup === 'Specific Worker'
            ? targetId
            : undefined,
        channel,
        subject: msgSubject,
        body: msgBody,
      });
      onStateChange(next);
      setMsgBody('');
      flashSuccess(`Automated ${channel} broadcast delivered to ${recipientGroup}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send automated message.');
    } finally {
      setBusy(false);
    }
  }

  function applyMessageTemplate(type: 'fees' | 'teaching' | 'bells') {
    if (type === 'fees') {
      setRecipientGroup('All Parents');
      setMsgSubject('School Fees Payment via Headmaster MoMo');
      setMsgBody(
        `Dear Parent, kindly settle outstanding school fees via ${state.settings.momoNetwork} to Headmaster number ${state.settings.headmasterMomoNumber}. Our school app notifies the Headmaster immediately once you pay.`
      );
    } else if (type === 'teaching') {
      const summary = state.lessons
        .slice(0, 3)
        .map((l) => `${l.classGrade}: ${l.subject} (${l.topic})`)
        .join('; ');
      setRecipientGroup('All Parents');
      setMsgSubject("Today's Teaching Plan");
      setMsgBody(
        `Today at ${state.settings.schoolName}, classes are covering: ${summary || 'scheduled core subjects'}. First break is 9:30 AM, second break is 12:00 PM, closing is 2:30 PM.`
      );
    } else {
      setRecipientGroup('All Workers');
      setMsgSubject('Staff Bell & Payroll Reminder');
      setMsgBody(
        `Reminder to all teachers and staff: First break is 09:30, Second break is 12:00, and Closing time is 14:30. Salary updates are managed in the Headmaster Control Room.`
      );
    }
  }

  async function handleUploadHeadmasterDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const read = await readFileAsDataUrl(file);
      const next = await schoolApi.addHeadmasterDoc({
        title: docTitle.trim() || file.name,
        category: docCategory,
        notes: docNotes,
        ...read,
      });
      onStateChange(next);
      setDocTitle('');
      setDocNotes('');
      e.target.value = '';
      flashSuccess('Document stored in Headmaster Vault.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload Headmaster document.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateQuickNoteDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!docTitle.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const next = await schoolApi.addHeadmasterDoc({
        title: docTitle.trim(),
        category: docCategory,
        notes: docNotes,
        fileName: `${docTitle.trim().toLowerCase().replace(/\s+/g, '_')}.txt`,
        mimeType: 'text/plain',
        sizeBytes: docNotes.length,
        dataUrl: `data:text/plain;charset=utf-8,${encodeURIComponent(
          `${docTitle.trim()}\nCategory: ${docCategory}\nAuthor: ${state.settings.headmasterName}\n\n${docNotes}`
        )}`,
      });
      onStateChange(next);
      setDocTitle('');
      setDocNotes('');
      flashSuccess('Headmaster memo saved to Documents.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save memo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Headmaster Header Profile */}
      <div className="flex flex-col gap-5 rounded-xl border border-indigo-200/80 bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-18 w-18 overflow-hidden rounded-xl border border-indigo-200 bg-indigo-50 shrink-0">
            <img
              src={activeHeadmasterPhoto}
              alt={state.settings.headmasterName}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              <span>Headmaster Control Room</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-600">{state.settings.schoolName}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                {state.settings.headmasterName}
              </h2>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-violet-700 transition-colors whitespace-nowrap"
              >
                <Pencil className="h-3 w-3" />
                Edit Name &amp; Picture
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Official MoMo Receiver:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {state.settings.headmasterMomoNumber}
              </span>{' '}
              ({state.settings.momoNetwork}) · Controls {state.workers.length} workers &amp;{' '}
              {state.students.length} students
            </p>
          </div>
        </div>

        {/* Control Room Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              {
                id: 'notifications',
                label: unreadCount > 0 ? `MoMo Alerts (${unreadCount})` : 'MoMo Alerts',
              },
              { id: 'salaries', label: 'Workers & Salaries' },
              { id: 'messaging', label: 'Auto Messaging' },
              { id: 'documents', label: 'Headmaster Docs' },
              { id: 'settings', label: 'Profile, MoMo & Bells' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPanel(t.id)}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                panel === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {statusFeedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {statusFeedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* PANEL 1: MoMo Payment Notifications */}
      {panel === 'notifications' && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Headmaster MoMo Fee Notifications
                </h3>
                <p className="text-xs text-slate-500">
                  Instant alerts whenever a parent sends school fees to {state.settings.headmasterMomoNumber}.
                </p>
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={async () => {
                  const next = await schoolApi.markAllNotificationsRead();
                  onStateChange(next);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark All Read
              </button>
            )}
          </div>

          {state.notifications.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No notifications yet. When parents pay fees via MoMo, alerts appear here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {state.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between ${
                    !n.read ? 'bg-amber-50/50' : 'bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{n.title}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500">{formatRelativeDate(n.createdAt)}</span>
                      {!n.read && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-700">Unread</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{n.message}</p>
                    {n.reference && (
                      <p className="font-mono text-xs text-slate-500">Ref: {n.reference}</p>
                    )}
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={async () => {
                        const next = await schoolApi.markNotificationRead(n.id);
                        onStateChange(next);
                      }}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap shrink-0"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PANEL 2: Edit Every Worker's Salary & Picture */}
      {panel === 'salaries' && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              Master Worker Pictures &amp; Salary Control
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload any worker&apos;s picture or edit their monthly salary directly. Remaining bill balances update immediately.
            </p>
          </div>
          {/* Android / Mobile Touch Cards for Workers & Salaries */}
          <div className="divide-y divide-slate-100 md:hidden">
            {state.workers.map((w) => (
              <div key={w.id} className="space-y-3 p-4">
                <div className="flex items-center gap-3">
                  {w.photoUrl ? (
                    <img
                      src={w.photoUrl}
                      alt={w.name}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded-xl border border-slate-200 object-cover shrink-0"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 font-display text-sm font-bold text-indigo-700 shrink-0">
                      {getInitials(w.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{w.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {w.role} · {w.subjectOrDept}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-500">Paid So Far</span>
                    <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatCurrency(w.amountPaid, currency)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Bill Balance</span>
                    <p className="mt-0.5 font-mono font-semibold text-amber-700 tabular-nums">
                      {formatCurrency(w.billBalance, currency)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-slate-700">
                    Monthly Salary ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={salaryEdits[w.id] ?? String(w.monthlySalary)}
                    onChange={(e) =>
                      setSalaryEdits((prev) => ({ ...prev, [w.id]: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100">
                      <Camera className="h-4 w-4" />
                      {w.photoUrl ? 'Change Photo' : 'Add Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={busy}
                        onChange={(e) => handleUploadWorkerPhoto(w, e)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={savingSalaryId === w.id}
                      onClick={() => handleSaveWorkerSalary(w)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" />
                      {savingSalaryId === w.id ? 'Saving...' : 'Save Salary'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* PC Data Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Worker &amp; Photo</th>
                  <th className="px-4 py-3">Role / Subject</th>
                  <th className="px-4 py-3 text-right">Paid So Far</th>
                  <th className="px-4 py-3 text-right">Bill Balance</th>
                  <th className="px-4 py-3">Edit Monthly Salary ({currency})</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.workers.map((w) => (
                  <tr key={w.id}>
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
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 font-display text-xs font-bold text-indigo-700 shrink-0">
                            {getInitials(w.name)}
                          </div>
                        )}
                        <span className="font-semibold text-slate-900">{w.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {w.role} · {w.subjectOrDept}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                      {formatCurrency(w.amountPaid, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(w.billBalance, currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={salaryEdits[w.id] ?? String(w.monthlySalary)}
                        onChange={(e) =>
                          setSalaryEdits((prev) => ({ ...prev, [w.id]: e.target.value }))
                        }
                        className="w-36 rounded-xl border border-slate-200 px-3 py-1.5 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 whitespace-nowrap">
                          <Camera className="h-3.5 w-3.5" />
                          {w.photoUrl ? 'Change Photo' : 'Add Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={busy}
                            onChange={(e) => handleUploadWorkerPhoto(w, e)}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={savingSalaryId === w.id}
                          onClick={() => handleSaveWorkerSalary(w)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingSalaryId === w.id ? 'Saving...' : 'Save Salary'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PANEL 3: Automated Messaging to Parents & Workers */}
      {panel === 'messaging' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <h3 className="text-base font-semibold text-slate-900">
              Automated Dispatch to Parents &amp; Workers
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Send automatic notices to all parents, all workers, or an individual contact.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyMessageTemplate('fees')}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                Template: MoMo Fee Reminder
              </button>
              <button
                type="button"
                onClick={() => applyMessageTemplate('teaching')}
                className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
              >
                Template: Today&apos;s Teaching
              </button>
              <button
                type="button"
                onClick={() => applyMessageTemplate('bells')}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                Template: Staff Bell Times
              </button>
            </div>

            <form onSubmit={handleSendAutoMessage} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Recipient Group
                  </label>
                  <select
                    value={recipientGroup}
                    onChange={(e) => {
                      const val = e.target.value as typeof recipientGroup;
                      setRecipientGroup(val);
                      if (val === 'Specific Parent') setTargetId(state.students[0]?.id || '');
                      if (val === 'Specific Worker') setTargetId(state.workers[0]?.id || '');
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="All Parents">All Parents ({state.students.length})</option>
                    <option value="All Workers">All Workers ({state.workers.length})</option>
                    <option value="Specific Parent">Specific Parent</option>
                    <option value="Specific Worker">Specific Worker</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as typeof channel)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="SMS">SMS Gateway</option>
                    <option value="WhatsApp">WhatsApp Broadcast</option>
                    <option value="App Alert">In-App Alert</option>
                  </select>
                </div>
              </div>

              {recipientGroup === 'Specific Parent' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Select Parent / Student
                  </label>
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    {state.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.parentName} ({s.parentPhone}) — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {recipientGroup === 'Specific Worker' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Select Worker / Teacher
                  </label>
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    {state.workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.phone || w.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Subject</label>
                <input
                  type="text"
                  required
                  value={msgSubject}
                  onChange={(e) => setMsgSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Message</label>
                <textarea
                  rows={4}
                  required
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write automatic notice to send to parents or workers..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {busy ? 'Sending...' : 'Send Automated Message'}
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">Automated Message Log</h3>
              <span className="text-xs text-slate-500">{state.messages.length} sent</span>
            </div>
            <div className="divide-y divide-slate-100">
              {state.messages.map((m) => (
                <div key={m.id} className="space-y-1.5 px-6 py-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-indigo-700">
                      {m.recipientGroup} ({m.recipientCount}) · {m.channel}
                    </span>
                    <span className="text-slate-500">{formatRelativeDate(m.sentAt)}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{m.subject}</p>
                  <p className="text-xs leading-relaxed text-slate-600">{m.body}</p>
                  <p className="text-xs text-slate-400">Recipients: {m.recipientSummary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PANEL 4: Headmaster Official Documents */}
      {panel === 'documents' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <h3 className="text-base font-semibold text-slate-900">
              Add Headmaster Document or Circular
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Store official policies, inspection reports, staff memos, or upload files to the Headmaster archive.
            </p>

            <form onSubmit={handleCreateQuickNoteDoc} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Document Title</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. Term 2 Staff Conduct Circular"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value as HeadmasterDocument['category'])}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                >
                  <option value="Circular">Circular</option>
                  <option value="Policy">Policy</option>
                  <option value="Staff Memo">Staff Memo</option>
                  <option value="Financial">Financial</option>
                  <option value="Inspection">Inspection</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Memo Text / Notes
                </label>
                <textarea
                  rows={3}
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  placeholder="Enter official Headmaster notes or attach a file below..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>Upload File (PDF, Image, Text)</span>
                  <input
                    type="file"
                    onChange={handleUploadHeadmasterDoc}
                    disabled={busy}
                    className="sr-only"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy || !docTitle.trim()}
                  className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Save Memo to Headmaster Vault
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">Headmaster Documents Vault</h3>
              <span className="text-xs text-slate-500">{state.headmasterDocs.length} document(s)</span>
            </div>

            {state.headmasterDocs.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">No Headmaster documents saved yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {state.headmasterDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{doc.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {doc.category} · {doc.fileName} · {formatRelativeDate(doc.uploadedAt)}
                      </p>
                      {doc.notes && (
                        <p className="mt-1 line-clamp-1 text-xs text-slate-600">{doc.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = await schoolApi.deleteHeadmasterDoc(doc.id);
                          onStateChange(next);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                        aria-label={`Delete ${doc.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PANEL 5: Headmaster Profile, Picture, MoMo & Bell Settings */}
      {panel === 'settings' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <Smartphone className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Headmaster Name, Picture, MoMo Number &amp; Bell Schedule
              </h3>
              <p className="text-xs text-slate-500">
                Edit the Headmaster&apos;s name and picture, set the official MoMo number parents pay to, and configure break and closing bells.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-5">
            {/* Headmaster Picture Upload Strip */}
            <div className="flex flex-col gap-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 sm:flex-row sm:items-center">
              <img
                src={headmasterPhotoUrl || '/src/assets/images/headmaster_avatar_1795701500610.jpg'}
                alt={headmasterName}
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-xl border border-indigo-200 object-cover shrink-0"
              />
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-900">Headmaster Picture</p>
                <p className="text-xs text-slate-600">
                  Upload a custom portrait photo for the Headmaster Control Room and Overview header.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Headmaster Picture
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSelectHeadmasterPhoto}
                      className="sr-only"
                    />
                  </label>
                  {headmasterPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setHeadmasterPhotoUrl('')}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Reset Default Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">School Name</label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Headmaster Name</label>
                <input
                  type="text"
                  required
                  value={headmasterName}
                  onChange={(e) => setHeadmasterName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Headmaster Phone</label>
                <input
                  type="tel"
                  required
                  value={headmasterPhone}
                  onChange={(e) => setHeadmasterPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Headmaster MoMo Number (Fee Receiver)
                </label>
                <input
                  type="tel"
                  required
                  value={headmasterMomoNumber}
                  onChange={(e) => setHeadmasterMomoNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">MoMo Network</label>
                <select
                  value={momoNetwork}
                  onChange={(e) =>
                    setMomoNetwork(e.target.value as 'MTN MoMo' | 'Telecel Cash' | 'AT Money')
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                >
                  <option value="MTN MoMo">MTN MoMo</option>
                  <option value="Telecel Cash">Telecel Cash</option>
                  <option value="AT Money">AT Money</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">1st Break</label>
                  <input
                    type="time"
                    value={firstBreak}
                    onChange={(e) => setFirstBreak(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">2nd Break</label>
                  <input
                    type="time"
                    value={secondBreak}
                    onChange={(e) => setSecondBreak(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Close Time</label>
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {busy ? 'Saving...' : 'Save Control Room Settings'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Edit Headmaster Name & Picture Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Edit Headmaster Name &amp; Picture</h3>
                <p className="text-xs text-slate-500">Update the Headmaster profile displayed across the school app.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfileModal} className="space-y-4 p-6">
              <div className="flex flex-col items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                <img
                  src={headmasterPhotoUrl || '/src/assets/images/headmaster_avatar_1795701500610.jpg'}
                  alt={headmasterName}
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 rounded-xl border border-indigo-200 object-cover"
                />
                <div className="flex flex-wrap justify-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700">
                    <Camera className="h-3.5 w-3.5" />
                    Choose Headmaster Picture
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSelectHeadmasterPhoto}
                      className="sr-only"
                    />
                  </label>
                  {headmasterPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setHeadmasterPhotoUrl('')}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Reset Default
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Headmaster Name</label>
                <input
                  type="text"
                  required
                  value={headmasterName}
                  onChange={(e) => setHeadmasterName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Headmaster Phone</label>
                <input
                  type="tel"
                  required
                  value={headmasterPhone}
                  onChange={(e) => setHeadmasterPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Headmaster Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DocumentPreviewModal
        doc={
          previewDoc
            ? {
                title: previewDoc.title,
                fileName: previewDoc.fileName,
                mimeType: previewDoc.mimeType,
                dataUrl: previewDoc.dataUrl,
                subtitle: previewDoc.category,
              }
            : null
        }
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}

import { Camera, Eye, FileText, FolderOpen, Phone, Plus, Search, Trash2, Upload, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { schoolApi } from '../api/schoolApi';
import type { ParentDocument, SchoolState, Student } from '../types/school';
import { formatCurrency, formatRelativeDate, readFileAsDataUrl } from '../utils/bellAudio';
import { DocumentPreviewModal } from './DocumentPreviewModal';

interface StudentsSectionProps {
  state: SchoolState;
  onStateChange: (next: SchoolState) => void;
  openAddTrigger?: boolean;
  onCloseAddTrigger?: () => void;
  onGoToMomoPay: (studentId: string) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function StudentsSection({
  state,
  onStateChange,
  openAddTrigger,
  onCloseAddTrigger,
  onGoToMomoPay,
}: StudentsSectionProps) {
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [docsStudent, setDocsStudent] = useState<Student | null>(null);
  const [passportStudent, setPassportStudent] = useState<Student | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ParentDocument | null>(null);

  // Add student state
  const [name, setName] = useState('');
  const [gradeClass, setGradeClass] = useState('Basic 6A');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [passportPhotoUrl, setPassportPhotoUrl] = useState('');
  const [totalFees, setTotalFees] = useState('1500');
  const [feesPaid, setFeesPaid] = useState('0');
  const [stagedDocs, setStagedDocs] = useState<Omit<ParentDocument, 'id' | 'uploadedAt'>[]>([]);
  const [docType, setDocType] = useState<ParentDocument['docType']>('Parent ID');
  const [docTitle, setDocTitle] = useState('');

  // Upload additional doc inside docs modal
  const [extraDocTitle, setExtraDocTitle] = useState('');
  const [extraDocType, setExtraDocType] = useState<ParentDocument['docType']>('Parent ID');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currency = state.settings.currency;
  const isAddOpen = showAddModal || Boolean(openAddTrigger);

  const closeAdd = () => {
    setShowAddModal(false);
    onCloseAddTrigger?.();
    setError(null);
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.gradeClass.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        s.parentPhone.toLowerCase().includes(q)
    );
  }, [state.students, search]);

  const activeDocsStudent = useMemo(() => {
    if (!docsStudent) return null;
    return state.students.find((s) => s.id === docsStudent.id) ?? null;
  }, [docsStudent, state.students]);

  const activePassportStudent = useMemo(() => {
    if (!passportStudent) return null;
    return state.students.find((s) => s.id === passportStudent.id) ?? null;
  }, [passportStudent, state.students]);

  async function handleSelectNewPassport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const read = await readFileAsDataUrl(file);
      setPassportPhotoUrl(read.dataUrl);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read passport picture.');
    }
  }

  async function handleUpdateStudentPassport(student: Student, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitting(true);
    setError(null);
    try {
      const read = await readFileAsDataUrl(file);
      const next = await schoolApi.updateStudent(student.id, { passportPhotoUrl: read.dataUrl });
      onStateChange(next);
      setPassportStudent(next.students.find((s) => s.id === student.id) ?? null);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update passport picture.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const read = await readFileAsDataUrl(file);
      setStagedDocs((prev) => [
        ...prev,
        {
          title: docTitle.trim() || file.name,
          docType,
          ...read,
        },
      ]);
      setDocTitle('');
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach file.');
    }
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const next = await schoolApi.addStudent({
        name,
        gradeClass,
        parentName,
        parentPhone,
        passportPhotoUrl: passportPhotoUrl || undefined,
        totalFees: Number(totalFees || 0),
        feesPaid: Number(feesPaid || 0),
        documents: stagedDocs,
      });
      onStateChange(next);
      setName('');
      setGradeClass('Basic 6A');
      setParentName('');
      setParentPhone('');
      setPassportPhotoUrl('');
      setTotalFees('1500');
      setFeesPaid('0');
      setStagedDocs([]);
      closeAdd();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add student.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadExtraDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeDocsStudent) return;
    setSubmitting(true);
    setError(null);
    try {
      const read = await readFileAsDataUrl(file);
      const next = await schoolApi.addStudentDocument(activeDocsStudent.id, {
        title: extraDocTitle.trim() || file.name,
        docType: extraDocType,
        ...read,
      });
      onStateChange(next);
      setExtraDocTitle('');
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload parent document.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteDoc(studentId: string, docId: string) {
    try {
      const next = await schoolApi.deleteStudentDocument(studentId, docId);
      onStateChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  }

  async function handleDeleteStudent(studentId: string) {
    try {
      const next = await schoolApi.deleteStudent(studentId);
      onStateChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove student.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Students, Passport Photos &amp; Parent Documents
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enroll students, collect student passport pictures, parent phone numbers, verified parent documents, and track fee balances.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs font-medium text-slate-500">
            {filteredStudents.length} student record(s) · {state.students.filter((s) => Boolean(s.passportPhotoUrl)).length} passport photo(s) · {state.students.reduce((sum, s) => sum + s.documents.length, 0)} parent document(s)
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, class, or parent phone..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">No student records found</p>
            <p className="mt-1 text-xs text-slate-500">
              Click Add Student to collect passport pictures, parent phone numbers, and parent documents.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Student
            </button>
          </div>
        ) : (
          <>
            {/* Android / Mobile Touch Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredStudents.map((s) => (
                <div key={s.id} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {s.passportPhotoUrl ? (
                        <img
                          src={s.passportPhotoUrl}
                          alt={`${s.name} passport`}
                          referrerPolicy="no-referrer"
                          className="h-14 w-11 rounded-lg border border-emerald-200 object-cover shrink-0"
                        />
                      ) : (
                        <div className="flex h-14 w-11 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 font-display text-xs font-bold text-emerald-700 shrink-0">
                          {getInitials(s.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.gradeClass}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {s.parentName} · <span className="font-mono">{s.parentPhone}</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] text-slate-500">Fee Balance</p>
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          s.feeBalance <= 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {formatCurrency(s.feeBalance, currency)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPassportStudent(s)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                    >
                      <Camera className="h-4 w-4" />
                      Passport
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDocsStudent(s);
                        setError(null);
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      <FolderOpen className="h-4 w-4" />
                      Docs ({s.documents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => onGoToMomoPay(s.id)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-amber-600 px-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Pay MoMo
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* PC Data Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-4 py-3">Student &amp; Passport</th>
                    <th className="px-4 py-3">Parent &amp; Phone Number</th>
                    <th className="px-4 py-3">Parent Documents</th>
                    <th className="px-4 py-3 text-right">Fees Paid</th>
                    <th className="px-4 py-3 text-right">Fee Balance</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {s.passportPhotoUrl ? (
                            <img
                              src={s.passportPhotoUrl}
                              alt={`${s.name} passport`}
                              referrerPolicy="no-referrer"
                              className="h-11 w-9 rounded-md border border-emerald-200 object-cover shrink-0"
                            />
                          ) : (
                            <div className="flex h-11 w-9 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 font-display text-xs font-bold text-emerald-700 shrink-0">
                              {getInitials(s.name)}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900">{s.name}</div>
                            <div className="text-xs text-slate-500">{s.gradeClass}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-slate-900">{s.parentName}</div>
                        <div className="mt-0.5 flex items-center gap-1 font-mono text-xs text-slate-600 tabular-nums">
                          <Phone className="h-3 w-3 text-emerald-600" />
                          {s.parentPhone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDocsStudent(s);
                            setError(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 transition-colors whitespace-nowrap"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          {s.documents.length} Document{s.documents.length === 1 ? '' : 's'}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                        {formatCurrency(s.feesPaid, currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        <span className={s.feeBalance <= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                          {formatCurrency(s.feeBalance, currency)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setPassportStudent(s)}
                            className="inline-flex items-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 transition-colors whitespace-nowrap"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            Passport
                          </button>
                          <button
                            type="button"
                            onClick={() => onGoToMomoPay(s.id)}
                            className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition-colors whitespace-nowrap"
                          >
                            Pay MoMo
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(s.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors"
                            aria-label={`Remove ${s.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add Student Modal (Bottom-sheet on Android, centered on PC) */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Add Student, Passport Picture &amp; Parent Documents
                </h3>
                <p className="text-xs text-slate-500">
                  Collect the student passport picture, parent phone number, and official parent documents.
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

            <form onSubmit={handleAddStudent} className="space-y-4 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              {/* Student Passport Picture Upload */}
              <div className="flex items-center gap-4 rounded-xl border border-violet-200 bg-violet-50/50 p-4">
                {passportPhotoUrl ? (
                  <img
                    src={passportPhotoUrl}
                    alt="Student passport preview"
                    referrerPolicy="no-referrer"
                    className="h-20 w-16 rounded-lg border border-violet-200 object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-20 w-16 flex-col items-center justify-center rounded-lg border border-dashed border-violet-300 bg-white text-violet-400 shrink-0">
                    <Camera className="h-5 w-5" />
                    <span className="mt-1 text-[10px] font-medium">Passport</span>
                  </div>
                )}
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-900">Student Passport Picture</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Upload the student&apos;s official passport-size photograph.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700">
                      <Upload className="h-3.5 w-3.5" />
                      {passportPhotoUrl ? 'Change Passport Photo' : 'Upload Passport Picture'}
                      <input type="file" accept="image/*" onChange={handleSelectNewPassport} className="sr-only" />
                    </label>
                    {passportPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setPassportPhotoUrl('')}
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Student Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nana Yaw Mensah"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Class / Grade</label>
                  <input
                    type="text"
                    required
                    value={gradeClass}
                    onChange={(e) => setGradeClass(e.target.value)}
                    placeholder="e.g. Basic 6A"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Parent / Guardian Name</label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g. Mrs. Comfort Mensah"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Parent Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="e.g. 024 778 9012"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Total School Fees ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={totalFees}
                    onChange={(e) => setTotalFees(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Initial Fees Paid ({currency})</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={feesPaid}
                    onChange={(e) => setFeesPaid(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Collect Parent Documents */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4">
                <p className="text-xs font-semibold text-slate-900">Collect Parent Documents</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Attach parent ID cards, birth certificates, or signed admission forms.
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as ParentDocument['docType'])}
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                  >
                    <option value="Parent ID">Parent ID Card</option>
                    <option value="Birth Certificate">Birth Certificate</option>
                    <option value="Admission Form">Admission Form</option>
                    <option value="Medical Record">Medical Record</option>
                    <option value="Other">Other Document</option>
                  </select>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document label (optional)"
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <label className="mt-3 flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>Select Parent Document File to Attach</span>
                  <input type="file" onChange={handleStageFile} className="sr-only" />
                </label>

                {stagedDocs.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {stagedDocs.map((d, idx) => (
                      <div
                        key={`${d.fileName}_${idx}`}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <div className="truncate pr-2">
                          <span className="font-medium text-slate-900">{d.title}</span>
                          <span className="text-slate-500"> · {d.docType}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStagedDocs((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Saving Student...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Student Passport Photo Modal */}
      {activePassportStudent && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Passport Picture — {activePassportStudent.name}
                </h3>
                <p className="text-xs text-slate-500">{activePassportStudent.gradeClass}</p>
              </div>
              <button
                type="button"
                onClick={() => setPassportStudent(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-6 text-center">
              {activePassportStudent.passportPhotoUrl ? (
                <img
                  src={activePassportStudent.passportPhotoUrl}
                  alt={`${activePassportStudent.name} passport`}
                  referrerPolicy="no-referrer"
                  className="mx-auto h-44 w-36 rounded-xl border border-violet-200 object-cover"
                />
              ) : (
                <div className="mx-auto flex h-44 w-36 flex-col items-center justify-center rounded-xl border border-dashed border-violet-300 bg-violet-50/40 text-violet-500">
                  <Camera className="h-7 w-7" />
                  <span className="mt-1 text-xs font-medium">No Passport Photo</span>
                </div>
              )}

              <div className="flex items-center justify-center gap-2">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700">
                  <Upload className="h-3.5 w-3.5" />
                  {submitting ? 'Uploading...' : 'Upload Passport Picture'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={submitting}
                    onChange={(e) => handleUpdateStudentPassport(activePassportStudent, e)}
                    className="sr-only"
                  />
                </label>
                {activePassportStudent.passportPhotoUrl && (
                  <button
                    type="button"
                    onClick={async () => {
                      const next = await schoolApi.updateStudent(activePassportStudent.id, {
                        passportPhotoUrl: '',
                      });
                      onStateChange(next);
                      setPassportStudent(
                        next.students.find((s) => s.id === activePassportStudent.id) ?? null
                      );
                    }}
                    className="min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Parent Documents Folder Modal */}
      {activeDocsStudent && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Parent Documents — {activeDocsStudent.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Parent: {activeDocsStudent.parentName} · Phone: {activeDocsStudent.parentPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDocsStudent(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4">
                <p className="text-xs font-semibold text-slate-900">Upload New Parent Document</p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={extraDocType}
                    onChange={(e) => setExtraDocType(e.target.value as ParentDocument['docType'])}
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                  >
                    <option value="Parent ID">Parent ID Card</option>
                    <option value="Birth Certificate">Birth Certificate</option>
                    <option value="Admission Form">Admission Form</option>
                    <option value="Medical Record">Medical Record</option>
                    <option value="Other">Other Document</option>
                  </select>
                  <input
                    type="text"
                    value={extraDocTitle}
                    onChange={(e) => setExtraDocTitle(e.target.value)}
                    placeholder="Document title (e.g. Father Ghana Card)"
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <label className="mt-2.5 flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700">
                  <Upload className="h-4 w-4" />
                  <span>{submitting ? 'Uploading...' : 'Choose File to Upload'}</span>
                  <input type="file" onChange={handleUploadExtraDoc} disabled={submitting} className="sr-only" />
                </label>
              </div>

              {activeDocsStudent.documents.length === 0 ? (
                <div className="py-8 text-center">
                  <FileText className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm text-slate-600">No parent documents uploaded yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {activeDocsStudent.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{doc.title}</p>
                        <p className="text-xs text-slate-500">
                          {doc.docType} · {doc.fileName} · {formatRelativeDate(doc.uploadedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(activeDocsStudent.id, doc.id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                          aria-label="Delete document"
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
                subtitle: previewDoc.docType,
              }
            : null
        }
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}

import { ArrowRight, Bell, BookOpen, ShieldCheck, Smartphone, UserPlus, Users, Wallet } from 'lucide-react';
import type { SchoolState } from '../types/school';
import { formatCurrency, formatRelativeDate } from '../utils/bellAudio';
import { PWAInstallButton } from './PWAInstallButton';
import { SchoolBellBanner } from './SchoolBellBanner';

interface OverviewSectionProps {
  state: SchoolState;
  onOpenAddTeacher: () => void;
  onOpenAddStudent: () => void;
  onOpenHeadmaster: () => void;
  onOpenMomoPay: () => void;
  onOpenTeaching: () => void;
}

export function OverviewSection({
  state,
  onOpenAddTeacher,
  onOpenAddStudent,
  onOpenHeadmaster,
  onOpenMomoPay,
  onOpenTeaching,
}: OverviewSectionProps) {
  const currency = state.settings.currency;
  const totalTeacherBalance = state.workers.reduce((sum, w) => sum + w.billBalance, 0);
  const totalFeesCollected = state.students.reduce((sum, s) => sum + s.feesPaid, 0);
  const totalFeesPending = state.students.reduce((sum, s) => sum + s.feeBalance, 0);
  const unreadAlerts = state.notifications.filter((n) => !n.read).length;
  const headmasterPhoto =
    state.settings.headmasterPhotoUrl || '/src/assets/images/headmaster_avatar_1795701500610.jpg';

  return (
    <div className="space-y-6">
      {/* Executive School Banner */}
      <section className="rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="hidden h-20 w-20 overflow-hidden rounded-2xl border border-indigo-100 bg-indigo-50/40 sm:block shrink-0">
              <img
                src="/src/assets/images/school_crest_emblem_1795701500244.jpg"
                alt={`${state.settings.schoolName} crest`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                <img
                  src={headmasterPhoto}
                  alt={state.settings.headmasterName}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full border border-indigo-200 object-cover"
                />
                <span className="font-semibold text-indigo-700">{state.settings.schoolName}</span>
                <span aria-hidden="true">·</span>
                <span>Headmaster {state.settings.headmasterName}</span>
                <span aria-hidden="true">·</span>
                <span>
                  MoMo{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {state.settings.headmasterMomoNumber}
                  </span>
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 [text-wrap:balance] sm:text-3xl">
                {state.settings.schoolName} Control Center
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Manage teacher salary balances, collect student passport photos and parent documents, track today&apos;s lessons against break bells, and receive instant MoMo fee alerts on PC and Android.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap lg:justify-end shrink-0">
            <button
              type="button"
              onClick={onOpenAddTeacher}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              Add Teacher
            </button>
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors whitespace-nowrap"
            >
              <Users className="h-4 w-4" />
              Add Student
            </button>
            <button
              type="button"
              onClick={onOpenMomoPay}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-amber-700 transition-colors whitespace-nowrap"
            >
              <Smartphone className="h-4 w-4" />
              Pay MoMo Fees
            </button>
            <button
              type="button"
              onClick={onOpenHeadmaster}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4" />
              Headmaster Room{unreadAlerts > 0 ? ` (${unreadAlerts})` : ''}
            </button>
            <div className="col-span-2 sm:col-span-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column PC / 2-Column Android KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-blue-700">Workers &amp; Teachers</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
              <UserPlus className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums sm:text-2xl">
            {state.workers.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Balance:{' '}
            <span className="font-mono font-semibold text-amber-700 tabular-nums">
              {formatCurrency(totalTeacherBalance, currency)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-emerald-700">Enrolled Students</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums sm:text-2xl">
            {state.students.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Parent docs:{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {state.students.reduce((sum, s) => sum + s.documents.length, 0)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-amber-700">MoMo Fees Paid</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-emerald-700 tabular-nums sm:text-2xl">
            {formatCurrency(totalFeesCollected, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Owed:{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(totalFeesPending, currency)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-indigo-700">Headmaster Alerts</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
              <Bell className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums sm:text-2xl">
            {unreadAlerts}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {unreadAlerts > 0 ? 'Unread MoMo alerts' : 'All alerts read'}
          </p>
        </div>
      </div>

      {/* Live Bell & Time-Over Schedule */}
      <SchoolBellBanner schedule={state.settings.schedule} />

      {/* Bottom 2-Column Split: Teaching Today & Latest Headmaster MoMo Receipts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-600" />
              <h2 className="text-base font-semibold text-slate-900">What We Are Teaching Today</h2>
            </div>
            <button
              type="button"
              onClick={onOpenTeaching}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 transition-colors"
            >
              Manage Lessons
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {state.lessons.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No lessons scheduled yet.</p>
            ) : (
              state.lessons.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {l.subject} <span className="font-normal text-slate-500">({l.classGrade})</span>
                    </p>
                    <p className="truncate text-xs text-slate-600">
                      {l.topic} · {l.teacherName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-medium text-slate-800 tabular-nums">
                      {l.periodTime}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        l.status === 'Completed'
                          ? 'text-emerald-700'
                          : l.status === 'In Progress'
                            ? 'text-amber-700'
                            : 'text-indigo-600'
                      }`}
                    >
                      {l.status}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-slate-900">Latest MoMo Notifications</h2>
            <button
              type="button"
              onClick={onOpenHeadmaster}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            >
              Control Room
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {state.notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="px-5 py-3.5 sm:px-6">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{n.title}</span>
                  <span className="text-slate-400">{formatRelativeDate(n.createdAt)}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

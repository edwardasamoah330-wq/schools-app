/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  Bell,
  BookOpen,
  Check,
  GraduationCap,
  Home,
  Pencil,
  Smartphone,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { schoolApi } from './api/schoolApi';
import { HeadmasterControlRoom } from './components/HeadmasterControlRoom';
import { MomoPaymentSection } from './components/MomoPaymentSection';
import { OverviewSection } from './components/OverviewSection';
import { StudentsSection } from './components/StudentsSection';
import { TeachingTodaySection } from './components/TeachingTodaySection';
import { WorkersSection } from './components/WorkersSection';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type { HeadmasterNotification, SchoolState } from './types/school';

type AppTab = 'overview' | 'teachers' | 'students' | 'teaching' | 'momo' | 'headmaster';

export default function App() {
  const [state, setState] = useState<SchoolState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('overview');

  const [openAddTeacher, setOpenAddTeacher] = useState(false);
  const [openAddStudent, setOpenAddStudent] = useState(false);
  const [preselectedMomoStudent, setPreselectedMomoStudent] = useState<string | null>(null);
  const [liveAlert, setLiveAlert] = useState<HeadmasterNotification | null>(null);

  // Surface-top school name editor
  const [editingSchoolName, setEditingSchoolName] = useState(false);
  const [schoolNameDraft, setSchoolNameDraft] = useState('');
  const [savingSchoolName, setSavingSchoolName] = useState(false);

  const isOnline = useOnlineStatus();

  useEffect(() => {
    let mounted = true;
    schoolApi
      .getState()
      .then((data) => {
        if (mounted) {
          setState(data);
          setSchoolNameDraft(data.settings.schoolName);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load school workspace.');
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (state?.settings.schoolName) {
      document.title = `${state.settings.schoolName} — School Operations & Headmaster Control Room`;
    }
  }, [state?.settings.schoolName]);

  async function handleSaveSurfaceSchoolName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = schoolNameDraft.trim();
    if (!trimmed) return;
    setSavingSchoolName(true);
    try {
      const next = await schoolApi.updateSettings({ schoolName: trimmed });
      setState(next);
      setEditingSchoolName(false);
    } finally {
      setSavingSchoolName(false);
    }
  }

  const unreadCount = state ? state.notifications.filter((n) => !n.read).length : 0;
  const currentSchoolName = state?.settings.schoolName || 'Ghana Schools';

  return (
    <div className="min-h-screen bg-[#f3f6fc] text-slate-900">
      {/* 3-Zone Top Bar Contract (PC + Android Sticky Top Bar) */}
      <header className="sticky top-0 z-30 border-b border-indigo-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="truncate text-left font-display text-lg font-bold tracking-tight text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0"
          >
            {currentSchoolName}
          </button>

          {/* Zone 2: 5 single-line PC navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'teachers', label: 'Teachers' },
                { id: 'students', label: 'Students' },
                { id: 'teaching', label: 'Teaching Today' },
                { id: 'momo', label: 'MoMo Pay' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`border-b-2 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-indigo-600 font-semibold text-indigo-700'
                    : 'border-transparent text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary CTA button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('headmaster')}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'headmaster'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              Headmaster Room{unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          </div>
        </div>
      </header>

      {/* Instant Headmaster MoMo Payment Alert Toast */}
      {liveAlert && (
        <div className="mx-auto max-w-[1320px] px-4 pt-4 sm:px-6">
          <div
            role="status"
            className="flex flex-col gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <Bell className="h-4 w-4 text-emerald-700 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-900">
                  Headmaster Notification: {liveAlert.title}
                </p>
                <p className="text-xs text-emerald-800">{liveAlert.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('headmaster');
                  setLiveAlert(null);
                }}
                className="min-h-[40px] rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                View in Control Room
              </button>
              <button
                type="button"
                onClick={() => setLiveAlert(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main PC & Android Workspace */}
      <main className="mx-auto max-w-[1320px] px-4 pt-5 pb-24 sm:px-6 md:py-7">
        {/* Editable School Name Strip at the Top of the Surface */}
        {state && !loading && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-indigo-200/80 bg-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            {editingSchoolName ? (
              <form
                onSubmit={handleSaveSurfaceSchoolName}
                className="flex w-full flex-col gap-2 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  required
                  autoFocus
                  value={schoolNameDraft}
                  onChange={(e) => setSchoolNameDraft(e.target.value)}
                  placeholder="Enter school name..."
                  aria-label="School Name"
                  className="min-h-[44px] flex-1 rounded-xl border border-indigo-300 bg-slate-50 px-3.5 py-2 font-display text-base font-semibold text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    disabled={savingSchoolName}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    {savingSchoolName ? 'Saving...' : 'Save Name'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSchoolName(false);
                      setSchoolNameDraft(state.settings.schoolName);
                    }}
                    className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                    {currentSchoolName}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs font-medium text-slate-500">
                    PC &amp; Android School Portal
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSchoolNameDraft(currentSchoolName);
                    setEditingSchoolName(true);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit School Name
                </button>
              </>
            )}
          </div>
        )}

        {loading && (
          <div className="space-y-4">
            <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            </div>
          </div>
        )}

        {loadError && !loading && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            <p className="font-semibold">Unable to load school records</p>
            <p className="mt-1">{loadError}</p>
          </div>
        )}

        {state && !loading && (
          <>
            {activeTab === 'overview' && (
              <OverviewSection
                state={state}
                onOpenAddTeacher={() => {
                  setActiveTab('teachers');
                  setOpenAddTeacher(true);
                }}
                onOpenAddStudent={() => {
                  setActiveTab('students');
                  setOpenAddStudent(true);
                }}
                onOpenHeadmaster={() => setActiveTab('headmaster')}
                onOpenMomoPay={() => setActiveTab('momo')}
                onOpenTeaching={() => setActiveTab('teaching')}
              />
            )}

            {activeTab === 'teachers' && (
              <WorkersSection
                state={state}
                onStateChange={setState}
                openAddTrigger={openAddTeacher}
                onCloseAddTrigger={() => setOpenAddTeacher(false)}
              />
            )}

            {activeTab === 'students' && (
              <StudentsSection
                state={state}
                onStateChange={setState}
                openAddTrigger={openAddStudent}
                onCloseAddTrigger={() => setOpenAddStudent(false)}
                onGoToMomoPay={(studentId) => {
                  setPreselectedMomoStudent(studentId);
                  setActiveTab('momo');
                }}
              />
            )}

            {activeTab === 'teaching' && (
              <TeachingTodaySection state={state} onStateChange={setState} />
            )}

            {activeTab === 'momo' && (
              <MomoPaymentSection
                state={state}
                preselectedStudentId={preselectedMomoStudent}
                onStateChange={setState}
                onPaymentSuccess={(notif) => setLiveAlert(notif)}
              />
            )}

            {activeTab === 'headmaster' && (
              <HeadmasterControlRoom state={state} onStateChange={setState} />
            )}
          </>
        )}
      </main>

      {/* Android Fixed Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Mobile thumb navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-indigo-100 bg-white/95 backdrop-blur-md md:hidden"
      >
        {(
          [
            { id: 'overview', label: 'Home', Icon: Home },
            { id: 'teachers', label: 'Teachers', Icon: Users },
            { id: 'students', label: 'Students', Icon: GraduationCap },
            { id: 'teaching', label: 'Lessons', Icon: BookOpen },
            { id: 'momo', label: 'MoMo', Icon: Smartphone },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className={`text-[11px] tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg md:bottom-4"
        >
          <WifiOff className="h-3.5 w-3.5" />
          Offline Mode — Cached app shell active
        </div>
      )}
    </div>
  );
}

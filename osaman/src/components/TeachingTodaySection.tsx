import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { schoolApi } from '../api/schoolApi';
import type { SchoolState, TodayLesson } from '../types/school';
import { SchoolBellBanner } from './SchoolBellBanner';

interface TeachingTodaySectionProps {
  state: SchoolState;
  onStateChange: (next: SchoolState) => void;
}

export function TeachingTodaySection({ state, onStateChange }: TeachingTodaySectionProps) {
  const [periodTime, setPeriodTime] = useState('08:00 - 09:30');
  const [classGrade, setClassGrade] = useState('Basic 6A');
  const [subject, setSubject] = useState('');
  const [teacherName, setTeacherName] = useState(
    state.workers.find((w) => w.role === 'Teacher')?.name || ''
  );
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const next = await schoolApi.addLesson({
        periodTime,
        classGrade,
        subject,
        teacherName,
        topic,
      });
      onStateChange(next);
      setSubject('');
      setTopic('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add today lesson.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(lesson: TodayLesson, status: TodayLesson['status']) {
    try {
      const next = await schoolApi.updateLesson(lesson.id, { status });
      onStateChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update lesson status.');
    }
  }

  async function handleDeleteLesson(id: string) {
    try {
      const next = await schoolApi.deleteLesson(id);
      onStateChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove lesson.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          What We Are Teaching Today &amp; Bell Schedule
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Daily lesson plan across classes paired with automatic time-over bells at 9:30 AM, 12:00 PM, and 2:30 PM.
        </p>
      </div>

      <SchoolBellBanner schedule={state.settings.schedule} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's Lessons List */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-600" />
              <h3 className="text-base font-semibold text-slate-900">Today&apos;s Lesson Plan</h3>
            </div>
            <span className="text-xs text-slate-500">
              {state.lessons.length} scheduled lesson{state.lessons.length === 1 ? '' : 's'}
            </span>
          </div>

          {state.lessons.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No lessons added for today yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Use the form on the right to publish what teachers are covering today.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {state.lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                        {lesson.periodTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">{lesson.classGrade}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lesson.teacherName}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {lesson.subject}: <span className="font-normal text-slate-700">{lesson.topic}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={lesson.status}
                      onChange={(e) =>
                        handleStatusChange(lesson, e.target.value as TodayLesson['status'])
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none ${
                        lesson.status === 'Completed'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : lesson.status === 'In Progress'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      <option value="Upcoming">Upcoming</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(lesson.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors"
                      aria-label={`Remove ${lesson.subject}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Lesson Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4">
          <h3 className="text-base font-semibold text-slate-900">Add Today&apos;s Teaching Topic</h3>
          <p className="mt-1 text-xs text-slate-500">
            Inform teachers and parents what is being taught in each period today.
          </p>

          <form onSubmit={handleAddLesson} className="mt-4 space-y-3.5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Period Slot</label>
              <select
                value={periodTime}
                onChange={(e) => setPeriodTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-sky-600 focus:outline-none"
              >
                <option value="08:00 - 09:30">08:00 - 09:30 (Before First Break)</option>
                <option value="09:50 - 12:00">09:50 - 12:00 (Before Second Break)</option>
                <option value="12:40 - 14:30">12:40 - 14:30 (Before Close Time)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Class / Grade</label>
              <input
                type="text"
                required
                value={classGrade}
                onChange={(e) => setClassGrade(e.target.value)}
                placeholder="e.g. Basic 6A"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Integrated Science"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Assigned Teacher</label>
              <input
                type="text"
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="Teacher name"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Topic to Teach Today</label>
              <textarea
                rows={3}
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Photosynthesis and plant nutrition"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-sky-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Publish Lesson'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

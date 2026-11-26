import { Bell, Clock, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BellSchedule } from '../types/school';
import { formatTime12h, playSchoolBellChime } from '../utils/bellAudio';

interface SchoolBellBannerProps {
  schedule: BellSchedule;
}

type SimMode = 'live' | '09:30' | '12:00' | '14:30';

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SchoolBellBanner({ schedule }: SchoolBellBannerProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [simMode, setSimMode] = useState<SimMode>('live');
  const [bellNotice, setBellNotice] = useState<string | null>(null);
  const lastTriggeredBell = useRef<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentSecondsOfDay = useMemo(() => {
    if (simMode === '09:30') return parseMinutes(schedule.firstBreak) * 60;
    if (simMode === '12:00') return parseMinutes(schedule.secondBreak) * 60;
    if (simMode === '14:30') return parseMinutes(schedule.closeTime) * 60;
    return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  }, [now, simMode, schedule]);

  const milestones = useMemo(
    () => [
      {
        key: 'firstBreak',
        label: 'First Break',
        time: schedule.firstBreak,
        seconds: parseMinutes(schedule.firstBreak) * 60,
        detail: 'Morning session time over — 20 min break',
      },
      {
        key: 'secondBreak',
        label: 'Second Break',
        time: schedule.secondBreak,
        seconds: parseMinutes(schedule.secondBreak) * 60,
        detail: 'Midday session time over — Lunch break',
      },
      {
        key: 'closeTime',
        label: 'Close Time',
        time: schedule.closeTime,
        seconds: parseMinutes(schedule.closeTime) * 60,
        detail: 'School day time over — Dismissal',
      },
    ],
    [schedule]
  );

  const activeBell = useMemo(() => {
    return milestones.find(
      (m) => currentSecondsOfDay >= m.seconds && currentSecondsOfDay < m.seconds + 60
    );
  }, [milestones, currentSecondsOfDay]);

  const nextMilestone = useMemo(() => {
    return milestones.find((m) => m.seconds > currentSecondsOfDay) ?? null;
  }, [milestones, currentSecondsOfDay]);

  useEffect(() => {
    if (activeBell && lastTriggeredBell.current !== `${simMode}_${activeBell.key}`) {
      lastTriggeredBell.current = `${simMode}_${activeBell.key}`;
      playSchoolBellChime();
      setBellNotice(`TIME OVER: ${activeBell.label} (${formatTime12h(activeBell.time)}) — ${activeBell.detail}`);
    } else if (!activeBell) {
      setBellNotice(null);
    }
  }, [activeBell, simMode]);

  const displayClock = useMemo(() => {
    if (simMode === '09:30') return '09:30:00 AM';
    if (simMode === '12:00') return '12:00:00 PM';
    if (simMode === '14:30') return '02:30:00 PM';
    return now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [now, simMode]);

  const countdownLabel = useMemo(() => {
    if (activeBell) return '00:00:00';
    if (!nextMilestone) return 'Closed';
    return formatCountdown(nextMilestone.seconds - currentSecondsOfDay);
  }, [activeBell, nextMilestone, currentSecondsOfDay]);

  return (
    <section
      aria-label="School Bell and Time Over Schedule"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            <span>Daily Bell &amp; Time-Over Control</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-600">
              School Hours {formatTime12h(schedule.schoolStart)} – {formatTime12h(schedule.closeTime)}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-4">
            <span className="font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {displayClock}
            </span>
            <span className="text-sm text-slate-600">
              {activeBell ? (
                <strong className="font-semibold text-amber-700">
                  Time Over — {activeBell.label} Now
                </strong>
              ) : nextMilestone ? (
                <>
                  Next bell: <strong className="font-semibold text-indigo-700">{nextMilestone.label}</strong> at{' '}
                  <span className="font-mono tabular-nums">{formatTime12h(nextMilestone.time)}</span>{' '}
                  (in <span className="font-mono font-semibold text-slate-900 tabular-nums">{countdownLabel}</span>)
                </>
              ) : (
                <strong className="font-semibold text-slate-700">
                  School closed for today ({formatTime12h(schedule.closeTime)})
                </strong>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1" role="group" aria-label="Bell Time Preview">
            {(
              [
                { id: 'live', label: 'Live' },
                { id: '09:30', label: '9:30 Break' },
                { id: '12:00', label: '12:00 Break' },
                { id: '14:30', label: '2:30 Close' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSimMode(opt.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  simMode === opt.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              playSchoolBellChime();
              setBellNotice('Manual school bell sounded across campus.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Ring School Bell
          </button>
        </div>
      </div>

      {bellNotice && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <div className="flex items-center gap-2.5 font-medium">
            <Bell className="h-4 w-4 text-amber-700 shrink-0" />
            <span>{bellNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setBellNotice(null)}
            className="rounded-md bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
        {milestones.map((m) => {
          const passed = currentSecondsOfDay >= m.seconds + 60;
          const isNow = activeBell?.key === m.key;
          return (
            <div
              key={m.key}
              className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                isNow
                  ? 'border-amber-400 bg-amber-50'
                  : passed
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-indigo-100 bg-indigo-50/30'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{m.label}</p>
                <p className={`text-xs font-medium ${
                  isNow ? 'text-amber-700' : passed ? 'text-emerald-700' : 'text-indigo-700'
                }`}>
                  {isNow ? 'Time Over Now' : passed ? 'Completed Today' : 'Scheduled Bell'}
                </p>
              </div>
              <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {formatTime12h(m.time)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

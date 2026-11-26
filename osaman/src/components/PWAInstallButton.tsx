import { CheckCircle2, Download, MonitorSmartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-4 w-4" />
        App Installed
      </span>
    );
  }

  async function handleClick() {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        Tap to Install
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <MonitorSmartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="pwa-install-title" className="text-lg font-semibold text-slate-900">
                    Install to PC or Android
                  </h3>
                  <p className="text-xs text-slate-500">
                    Run Ghana Schools as a standalone desktop or Android app
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <p>
                  1. Tap the <strong>Share</strong> icon in the Safari toolbar.
                </p>
                <p>
                  2. Scroll down and select <strong>Add to Home Screen</strong>.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <p>
                  <strong>On PC (Chrome / Edge):</strong> Open the app in its own browser tab and click the <strong>Install App</strong> icon in the address bar (or Menu → <strong>Install Ghana Schools</strong>).
                </p>
                <p>
                  <strong>On Android (Chrome):</strong> Tap the <strong>⋮</strong> browser menu and tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    await install();
                    setShowGuide(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Install Now
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

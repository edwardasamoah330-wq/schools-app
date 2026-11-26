import { Download, FileText, X } from 'lucide-react';

interface PreviewDoc {
  title: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  subtitle?: string;
}

interface DocumentPreviewModalProps {
  doc: PreviewDoc | null;
  onClose: () => void;
}

export function DocumentPreviewModal({ doc, onClose }: DocumentPreviewModalProps) {
  if (!doc) return null;

  const isImage = doc.mimeType.startsWith('image/');
  const isPdf = doc.mimeType === 'application/pdf';
  const isText = doc.mimeType.startsWith('text/');

  let decodedText = '';
  if (isText && doc.dataUrl.includes(',')) {
    const [, raw] = doc.dataUrl.split(',');
    try {
      if (doc.dataUrl.includes(';base64,')) {
        decodedText = atob(raw);
      } else {
        decodedText = decodeURIComponent(raw);
      }
    } catch {
      decodedText = 'Unable to decode text preview. Use the Download button to view the file.';
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-preview-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="min-w-0 pr-4">
            <h3 id="doc-preview-title" className="truncate text-lg font-semibold text-slate-900">
              {doc.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {doc.fileName}
              {doc.subtitle ? ` · ${doc.subtitle}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={doc.dataUrl}
              download={doc.fileName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors"
              aria-label="Close document preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[70vh] overflow-auto p-6">
          {isImage && (
            <img
              src={doc.dataUrl}
              alt={doc.title}
              referrerPolicy="no-referrer"
              className="mx-auto max-h-[58vh] rounded-lg border border-slate-200 object-contain"
            />
          )}
          {isPdf && (
            <iframe
              src={doc.dataUrl}
              title={doc.title}
              className="h-[58vh] w-full rounded-lg border border-slate-200"
            />
          )}
          {isText && (
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
              {decodedText}
            </pre>
          )}
          {!isImage && !isPdf && !isText && (
            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-12 text-center">
              <FileText className="h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-900">{doc.fileName}</p>
              <p className="mt-1 text-xs text-slate-500">
                Preview is not available for this file format. Use Download above to open it.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

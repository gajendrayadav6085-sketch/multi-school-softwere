import React, { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Download, Printer, X } from 'lucide-react';

type PreviewListener = (activeId: string | null) => void;

const listeners = new Set<PreviewListener>();
let activePreviewId: string | null = null;
let lastMountedPortalId: string | null = null;

function setActivePreview(id: string | null) {
  activePreviewId = id;
  listeners.forEach((fn) => fn(id));
}

function collectSameOriginStyles(): string {
  const parts: string[] = [];
  if (typeof document === 'undefined') return '';
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        parts.push(rule.cssText);
      }
    } catch {
      // Cross-origin stylesheet; skip silently
    }
  }
  return parts.join('\n');
}

function downloadPrintableHtml(container: HTMLElement | null) {
  if (!container || typeof document === 'undefined') return;
  const contentClone = container.cloneNode(true) as HTMLElement;
  // Remove the interactive preview toolbar from the exported file
  contentClone.querySelectorAll('.print-preview-toolbar').forEach((el) => el.remove());

  const styles = collectSameOriginStyles();
  const title = document.title || 'Print Document';
  const docHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>
  <style>
    ${styles}
    @page { size: A4 portrait; margin: 10mm; }
    body { background: #f1f5f9; color: #0f172a; margin: 0; padding: 16px; font-family: system-ui, -apple-system, sans-serif; }
    .print-sheet { background: #ffffff !important; color: #0f172a !important; max-width: 210mm; margin: 0 auto 16px auto; }
    .dl-print-bar { max-width: 210mm; margin: 0 auto 12px auto; display: flex; justify-content: flex-end; gap: 8px; }
    .dl-print-btn { background: #1d4ed8; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; }
    @media print {
      body { background: #fff !important; padding: 0 !important; }
      .dl-print-bar { display: none !important; }
      .print-sheet { border: none !important; box-shadow: none !important; margin: 0 !important; max-width: none !important; break-after: page; page-break-after: always; }
      .print-sheet:last-child { break-after: auto; page-break-after: auto; }
    }
  </style>
</head>
<body>
  <div class="dl-print-bar">
    <button class="dl-print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  ${contentClone.innerHTML}
</body>
</html>`;

  const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(title || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-print.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Renders print-only sheets directly under <body> synchronously (no useEffect
 * delay) so window.print() works on the very first click with user activation
 * preserved. If the host iframe blocks window.print() silently, it opens a
 * crisp in-app A4 Print Preview overlay with Print + Download Printable File.
 */
export function PrintPortal({ children }: { children: React.ReactNode }) {
  const portalIdRef = useRef<string>(`pp_${Math.random().toString(36).slice(2, 10)}`);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [isPreview, setIsPreview] = useState(
    () => activePreviewId === portalIdRef.current
  );

  // Track the most recently mounted portal synchronously
  lastMountedPortalId = portalIdRef.current;

  useEffect(() => {
    const id = portalIdRef.current;
    const onChange: PreviewListener = (nextId) => {
      setIsPreview(nextId === id);
    };
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
      if (activePreviewId === id) {
        activePreviewId = null;
      }
      if (lastMountedPortalId === id) {
        lastMountedPortalId = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isPreview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePreview(null);
        document.body.classList.remove('print-portal-active');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPreview]);

  if (typeof document === 'undefined') return null;

  const closePreview = () => {
    setActivePreview(null);
    document.body.classList.remove('print-portal-active');
  };

  const handlePrintAgain = () => {
    document.body.classList.add('print-portal-active');
    try {
      window.print();
    } catch {
      // ignore; user can still download or use Ctrl+P
    }
  };

  return createPortal(
    <div
      className={`print-portal-root ${isPreview ? 'print-portal-preview' : ''}`}
      data-portal-id={portalIdRef.current}
    >
      {isPreview && (
        <div className="print-preview-toolbar no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white px-4 py-3 shadow-lg">
          <div className="text-xs sm:text-sm">
            <p className="font-semibold">Print Preview (A4)</p>
            <p className="text-[11px] text-slate-300">
              Press Ctrl+P / Print, or download printable sheet to save as PDF.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintAgain}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Ctrl+P
            </button>
            <button
              type="button"
              onClick={() => downloadPrintableHtml(contentRef.current)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Printable
            </button>
            <button
              type="button"
              onClick={closePreview}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold cursor-pointer"
            >
              <X className="w-4 h-4" />
              Close
            </button>
          </div>
        </div>
      )}
      <div
        ref={contentRef}
        className={isPreview ? 'p-4 sm:p-6 space-y-6 max-w-[230mm] mx-auto' : undefined}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/**
 * Synchronously commits the React state update that renders into <PrintPortal>,
 * marks <body> with .print-portal-active so @media print isolates only the print
 * sheet, and invokes window.print() inside the original user click gesture.
 * If the host iframe blocks window.print() silently (no beforeprint event),
 * opens the in-app A4 Print Preview automatically within 250ms.
 */
export function triggerPrintWithCommit(
  commit: () => void,
  onFallback?: (msg: string) => void
) {
  setActivePreview(null);

  try {
    flushSync(() => {
      commit();
    });

    if (typeof document !== 'undefined') {
      document.body.classList.add('print-portal-active');
    }

    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    const cleanup = () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('print-portal-active');
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeprint', onBeforePrint);
        window.removeEventListener('afterprint', cleanup);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeprint', onBeforePrint, { once: true });
      window.addEventListener('afterprint', cleanup, { once: true });
    }

    const portalId = lastMountedPortalId;

    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      if (portalId) {
        setActivePreview(portalId);
      } else {
        cleanup();
        onFallback?.('Print is not supported in this browser window.');
      }
      return;
    }

    window.print();

    // If inside a sandboxed preview iframe that silently blocks window.print(),
    // beforeprint never fires — immediately show the interactive A4 Print Preview.
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        if (!beforePrintFired && portalId) {
          setActivePreview(portalId);
        }
      }, 250);
    }
  } catch {
    if (lastMountedPortalId) {
      setActivePreview(lastMountedPortalId);
    } else {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('print-portal-active');
      }
      onFallback?.('Unable to open print dialog. Please use Ctrl+P / Share → Print.');
    }
  }
}

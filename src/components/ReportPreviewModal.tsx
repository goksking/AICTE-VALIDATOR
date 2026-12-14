import React, { useRef } from 'react';
import { X, Download, Printer, FileCheck2 } from 'lucide-react';

interface ReportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportHtml: string;
  filename: string;
  onDownload: () => void;
}

export const ReportPreviewModal: React.FC<ReportPreviewModalProps> = ({
  isOpen,
  onClose,
  reportHtml,
  filename,
  onDownload,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  if (!isOpen) return null;

  const handlePrintIframe = () => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    } else {
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-3 sm:p-6 no-print">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-orange-400" />
            <div>
              <h2 className="text-sm font-bold leading-tight">
                AICTE Official Scrutiny &amp; Validation Report Preview
              </h2>
              <p className="text-[11px] text-slate-400 font-mono">{filename}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintIframe}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-orange-400" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onDownload}
              className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report (.html)</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close report preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-200 overflow-hidden">
          <iframe
            ref={iframeRef}
            title="AICTE Validation Report Preview"
            srcDoc={reportHtml}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

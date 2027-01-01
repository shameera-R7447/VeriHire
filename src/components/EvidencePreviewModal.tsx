import { useEffect, useState } from 'react';
import { Download, FileText, Loader2, X } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import type { EvidenceFile } from '../types';

export function EvidencePreviewModal({
  reportId,
  file,
  onClose,
}: {
  reportId: string;
  file: EvidenceFile | null;
  onClose: () => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) {
      setBlobUrl(null);
      return;
    }

    let cancelled = false;
    let activeObjectUrl: string | null = null;

    setLoading(true);
    setError('');
    setBlobUrl(null);

    api
      .get(`/reports/${reportId}/evidence/${file.id}`, {
        responseType: 'blob',
      })
      .then((res) => {
        if (cancelled) return;
        activeObjectUrl = URL.createObjectURL(res.data as Blob);
        setBlobUrl(activeObjectUrl);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err, 'Unable to load this evidence file.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
      }
    };
  }, [reportId, file]);

  if (!file) return null;

  const isImage = file.mime_type.startsWith('image/');

  const handleDownload = () => {
    if (!blobUrl) return;
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = file.original_name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060f1c]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Evidence preview: ${file.original_name}`}
    >
      <div className="bg-white rounded-lg border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">
              {file.original_name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {file.mime_type} · {(file.size_bytes / 1024).toFixed(1)} KB
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {blobUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-teal-700 border border-teal-200 rounded-md hover:bg-teal-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 bg-slate-50 flex items-center justify-center min-h-[280px]">
          {loading && (
            <div className="flex items-center gap-2 text-slate-600 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
              Loading protected evidence file...
            </div>
          )}

          {!loading && error && (
            <p className="text-sm text-red-700 text-center max-w-md">{error}</p>
          )}

          {!loading && !error && blobUrl && isImage && (
            <img
              src={blobUrl}
              alt={file.original_name}
              className="max-w-full max-h-[65vh] object-contain rounded border border-slate-200 bg-white"
            />
          )}

          {!loading && !error && blobUrl && !isImage && (
            <div className="text-center py-8 max-w-md">
              <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-900 mb-1">
                PDF Document Ready
              </p>
              <p className="text-sm text-slate-600 mb-5">
                For security, PDF evidence files are downloaded safely rather than executed inline.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B192C] rounded-md hover:bg-[#132946] transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Download PDF
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

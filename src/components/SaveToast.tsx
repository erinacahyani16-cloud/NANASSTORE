import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';

export interface SaveToastState {
  status: 'saving' | 'saved' | 'error';
  message: string;
}

interface SaveToastProps {
  toast: SaveToastState | null;
  onDismiss: () => void;
}

export const SaveToast: React.FC<SaveToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isSaving = toast.status === 'saving';
  const isError = toast.status === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 pointer-events-auto"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-[0_12px_30px_-8px_rgba(53,38,48,0.18)] text-xs sm:text-sm font-semibold transition-all ${
          isError
            ? 'bg-[#F8DDE8] border-[#ECA9C4] text-[#7A284A]'
            : isSaving
              ? 'bg-white border-[#EFE1E7] text-[#755F6D]'
              : 'bg-white border-[#B9DCFA] text-[#1C5480]'
        }`}
      >
        {isSaving ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#7A284A] shrink-0" />
        ) : isError ? (
          <AlertCircle className="w-4 h-4 text-[#7A284A] shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#1C5480] shrink-0" />
        )}
        <span>{toast.message}</span>
        {!isSaving && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup notifikasi"
            className="ml-1 p-0.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

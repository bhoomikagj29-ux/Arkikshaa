import React from 'react';
import { Loader2, LogOut, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/arviksha';

interface LogoutConfirmModalProps {
  open: boolean;
  language: Language;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({
  open,
  language,
  loading = false,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;
  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
    >
      <div className="max-w-md w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5 text-red-700" />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="p-1.5 rounded-lg hover:bg-[#F1F5EE] text-[#4A5D50] cursor-pointer disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3
            id="logout-confirm-title"
            className="font-display text-lg font-bold text-[#14281D]"
          >
            {t.logoutConfirmTitle}
          </h3>
          <p className="text-sm text-[#4A5D50] mt-1 leading-relaxed">{t.logoutConfirmDesc}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-[#14281D] text-sm font-semibold hover:bg-[#F1F5EE] cursor-pointer disabled:opacity-50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.yesLogout}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Fingerprint, Lock, ScanFace, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BiometricPasskeyRecord, BiometricSupportInfo } from '../utils/webauthn';

interface BiometricAuthCardProps {
  mode: 'login' | 'unlock';
  support: BiometricSupportInfo;
  enrolledPasskeys: BiometricPasskeyRecord[];
  busy: boolean;
  error: string;
  onAuthenticate: (credentialIds?: string[]) => Promise<void>;
  onSetupPasskey?: (driverName: string) => Promise<void>;
  onRemovePasskey?: (credentialId: string) => Promise<void>;
}

export const BiometricAuthCard: React.FC<BiometricAuthCardProps> = ({
  mode,
  support,
  enrolledPasskeys,
  busy,
  error,
  onAuthenticate,
  onSetupPasskey,
  onRemovePasskey,
}) => {
  const { t } = useLanguage();
  const [driverLabel, setDriverLabel] = useState('');
  const [confirmClearId, setConfirmClearId] = useState<string | null>(null);

  const primaryPasskey = enrolledPasskeys[0] ?? null;
  const hasEnrolled = Boolean(primaryPasskey);
  const canUsePlatformBiometric = support.supported && support.platformAvailable;

  return (
    <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/70 p-3.5 sm:p-4 space-y-3 shadow-sm">
      <div className="flex items-start gap-2.5">
        <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm shrink-0 flex items-center gap-1">
          <ScanFace className="w-4 h-4" />
          <Fingerprint className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900">
              {mode === 'unlock' ? t.biometricLockedTitle : t.biometricHeading}
            </h2>
            {hasEnrolled && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded-md">
                <ShieldCheck className="w-3 h-3" />
                {t.biometricEnrolledLabel}
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5 leading-relaxed">
            {hasEnrolled
              ? mode === 'unlock'
                ? t.biometricLockedSubtitle
                : t.biometricReadyDesc
              : t.biometricSetupDesc}
          </p>
        </div>
      </div>

      {hasEnrolled && primaryPasskey && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 truncate">{primaryPasskey.displayName}</p>
              {primaryPasskey.email && (
                <p className="text-[11px] text-slate-500 truncate">{primaryPasskey.email}</p>
              )}
            </div>
          </div>
          {onRemovePasskey && (
            confirmClearId === primaryPasskey.id ? (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setConfirmClearId(null);
                    void onRemovePasskey(primaryPasskey.id);
                  }}
                  className="px-2 py-1 text-[10px] font-bold text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer"
                >
                  {t.confirmDeleteBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearId(null)}
                  className="px-2 py-1 text-[10px] font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 cursor-pointer"
                >
                  {t.btnCancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmClearId(primaryPasskey.id)}
                title={t.biometricRemovePasskeyBtn}
                aria-label={t.biometricRemovePasskeyBtn}
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>
      )}

      {error && (
        <div className="p-2.5 text-[11px] sm:text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg leading-relaxed">
          {error}
        </div>
      )}

      {!support.supported && (
        <div className="flex items-start gap-2 p-2.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
          <Smartphone className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{t.biometricNotSupported}</span>
        </div>
      )}

      {support.supported && !support.platformAvailable && !hasEnrolled && (
        <div className="flex items-start gap-2 p-2.5 text-[11px] text-slate-700 bg-slate-100 border border-slate-200 rounded-lg">
          <Smartphone className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
          <span>{t.biometricNotSupported}</span>
        </div>
      )}

      {hasEnrolled ? (
        <button
          type="button"
          disabled={busy || !support.supported}
          onClick={() => void onAuthenticate(enrolledPasskeys.map((item) => item.id))}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-gradient-to-b from-emerald-600 to-teal-700 border-b-3 border-teal-900 rounded-xl shadow-sm hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer"
        >
          <Fingerprint className="w-4 h-4 shrink-0" />
          <span>
            {busy
              ? t.biometricVerifyingBtn
              : mode === 'unlock'
                ? t.biometricUnlockBtn
                : t.biometricSignInBtn}
          </span>
        </button>
      ) : (
        onSetupPasskey && (
          <div className="space-y-2">
            <input
              type="text"
              value={driverLabel}
              onChange={(e) => setDriverLabel(e.target.value)}
              maxLength={60}
              disabled={busy || !canUsePlatformBiometric}
              placeholder={t.biometricDriverNamePlaceholder}
              className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 disabled:bg-slate-100 disabled:text-slate-400"
            />
            <button
              type="button"
              disabled={busy || !canUsePlatformBiometric}
              onClick={() => void onSetupPasskey(driverLabel.trim() || 'Fleet Driver')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 border-b-2 border-b-emerald-500 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <ScanFace className="w-4 h-4 shrink-0" />
              <span>{busy ? t.biometricRegisteringBtn : t.biometricSetupBtn}</span>
            </button>
          </div>
        )
      )}
    </div>
  );
};

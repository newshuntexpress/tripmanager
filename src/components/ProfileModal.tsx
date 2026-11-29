import React, { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { DriverProfile, VALIDATION_BOUNDS } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface ProfileModalProps {
  isOpen: boolean;
  profile: DriverProfile;
  onClose: () => void;
  onSave: (profile: DriverProfile) => Promise<void>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSave,
}) => {
  const { t } = useLanguage();
  const [driverName, setDriverName] = useState(profile.driverName);
  const [fleetTitle, setFleetTitle] = useState(profile.fleetTitle ?? 'Saudi Fleet Logistics');
  const [truckPlate, setTruckPlate] = useState(profile.truckPlate);
  const [transportCompany, setTransportCompany] = useState(profile.transportCompany);
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDriverName(profile.driverName);
    setFleetTitle(profile.fleetTitle ?? 'Saudi Fleet Logistics');
    setTruckPlate(profile.truckPlate);
    setTransportCompany(profile.transportCompany);
    setPhone(profile.phone);
    setError('');
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = driverName.trim().slice(0, VALIDATION_BOUNDS.driverNameMaxLength);
    if (!cleanName) {
      setError('Driver name is required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        uid: profile.uid,
        driverName: cleanName,
        truckPlate: truckPlate.trim().slice(0, VALIDATION_BOUNDS.truckPlateMaxLength),
        transportCompany: transportCompany.trim().slice(0, VALIDATION_BOUNDS.transportCompanyMaxLength),
        phone: phone.trim().slice(0, VALIDATION_BOUNDS.phoneMaxLength),
        fleetTitle: fleetTitle.trim().slice(0, VALIDATION_BOUNDS.fleetTitleMaxLength),
        bannerImageUrl: profile.bannerImageUrl || '',
        avatarImageUrl: profile.avatarImageUrl || '',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save driver profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200">
          <h2 id="profile-modal-title" className="text-sm sm:text-base font-semibold text-slate-900 truncate">
            {t.profileModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="driverName" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.driverNameLabel}
            </label>
            <input
              id="driverName"
              type="text"
              required
              maxLength={VALIDATION_BOUNDS.driverNameMaxLength}
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              placeholder="e.g. Tariq Al-Harbi"
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <div>
            <label htmlFor="truckPlate" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.truckPlateLabel}
            </label>
            <input
              id="truckPlate"
              type="text"
              maxLength={VALIDATION_BOUNDS.truckPlateMaxLength}
              value={truckPlate}
              onChange={(e) => setTruckPlate(e.target.value)}
              placeholder="e.g. KSA 4821 ABC"
              className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <div>
            <label htmlFor="transportCompany" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.transportCompanyLabel}
            </label>
            <input
              id="transportCompany"
              type="text"
              maxLength={VALIDATION_BOUNDS.transportCompanyMaxLength}
              value={transportCompany}
              onChange={(e) => setTransportCompany(e.target.value)}
              placeholder="e.g. Al-Majdouie Transport Dept."
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <div>
            <label htmlFor="driverPhone" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.mobileNumberLabel}
            </label>
            <input
              id="driverPhone"
              type="tel"
              maxLength={VALIDATION_BOUNDS.phoneMaxLength}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+966 5X XXX XXXX"
              className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t.btnCancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? t.btnSaving : t.saveProfileBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

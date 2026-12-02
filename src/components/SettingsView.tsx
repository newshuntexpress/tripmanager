import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Camera,
  Cloud,
  CloudOff,
  Fingerprint,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  RotateCcw,
  Save,
  ScanFace,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DriverProfile, VALIDATION_BOUNDS } from '../types';
import { compressProfileImage, prepareScrollingTruckImage } from '../utils/imageProcessor';
import { BiometricPasskeyRecord, BiometricSupportInfo } from '../utils/webauthn';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  profile: DriverProfile;
  user: User | null;
  defaultBannerSrc: string;
  defaultScrollingTruckSrc: string;
  defaultAvatarSrc: string;
  authLoading: boolean;
  authError: string;
  biometricSupport: BiometricSupportInfo;
  enrolledPasskeys: BiometricPasskeyRecord[];
  biometricLockOnOpen: boolean;
  biometricBusy: boolean;
  biometricError: string;
  onRegisterBiometric: () => Promise<void>;
  onRemoveBiometric: (credentialId: string) => Promise<void>;
  onToggleBiometricLockOnOpen: (enabled: boolean) => void;
  onLockAppNow: () => void;
  onSaveProfile: (nextProfile: DriverProfile) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSwitchAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
  isAdmin?: boolean;
  onOpenAdminPanel?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  user,
  defaultBannerSrc,
  defaultScrollingTruckSrc,
  defaultAvatarSrc,
  authLoading,
  authError,
  biometricSupport,
  enrolledPasskeys,
  biometricLockOnOpen,
  biometricBusy,
  biometricError,
  onRegisterBiometric,
  onRemoveBiometric,
  onToggleBiometricLockOnOpen,
  onLockAppNow,
  onSaveProfile,
  onSignInGoogle,
  onSwitchAccount,
  onSignOut,
  isAdmin = false,
  onOpenAdminPanel,
}) => {
  const { t } = useLanguage();
  const [fleetTitle, setFleetTitle] = useState(profile.fleetTitle ?? 'Saudi Fleet Logistics');
  const [bannerImageUrl, setBannerImageUrl] = useState(profile.bannerImageUrl || '');
  const [avatarImageUrl, setAvatarImageUrl] = useState(profile.avatarImageUrl || '');
  const [scrollingTruckImageUrl, setScrollingTruckImageUrl] = useState(
    profile.scrollingTruckImageUrl || ''
  );
  const [driverName, setDriverName] = useState(profile.driverName);
  const [truckPlate, setTruckPlate] = useState(profile.truckPlate);
  const [transportCompany, setTransportCompany] = useState(profile.transportCompany);
  const [phone, setPhone] = useState(profile.phone);

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingScrollingTruck, setUploadingScrollingTruck] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const scrollingTruckInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setFleetTitle(profile.fleetTitle ?? 'Saudi Fleet Logistics');
      setBannerImageUrl(profile.bannerImageUrl || '');
      setAvatarImageUrl(profile.avatarImageUrl || '');
      setScrollingTruckImageUrl(profile.scrollingTruckImageUrl || '');
      setDriverName(profile.driverName);
      setTruckPlate(profile.truckPlate);
      setTransportCompany(profile.transportCompany);
      setPhone(profile.phone);
    }
  }, [profile, isEditing]);

  const handleStartEdit = () => {
    setError('');
    setNotice('');
    setConfirmDeleteAll(false);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setFleetTitle(profile.fleetTitle ?? 'Saudi Fleet Logistics');
    setBannerImageUrl(profile.bannerImageUrl || '');
    setAvatarImageUrl(profile.avatarImageUrl || '');
    setScrollingTruckImageUrl(profile.scrollingTruckImageUrl || '');
    setDriverName(profile.driverName);
    setTruckPlate(profile.truckPlate);
    setTransportCompany(profile.transportCompany);
    setPhone(profile.phone);
    setError('');
    setNotice('');
    setConfirmDeleteAll(false);
    setIsEditing(false);
  };

  const handleDeleteAllSettings = async () => {
    setDeletingAll(true);
    setError('');
    setNotice('');
    const defaultDriverName = (
      user?.displayName ||
      user?.email?.split('@')[0] ||
      'New Driver'
    ).slice(0, VALIDATION_BOUNDS.driverNameMaxLength);

    try {
      await onSaveProfile({
        uid: profile.uid,
        driverName: defaultDriverName,
        truckPlate: '',
        transportCompany: '',
        phone: '',
        fleetTitle: '',
        bannerImageUrl: '',
        avatarImageUrl: '',
        scrollingTruckImageUrl: '',
      });
      setFleetTitle('');
      setBannerImageUrl('');
      setAvatarImageUrl('');
      setScrollingTruckImageUrl('');
      setDriverName(defaultDriverName);
      setTruckPlate('');
      setTransportCompany('');
      setPhone('');
      setConfirmDeleteAll(false);
      setIsEditing(false);
      setNotice(t.settingsDeletedNotice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete saved settings.');
    } finally {
      setDeletingAll(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditing) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    setError('');
    setNotice('');
    try {
      const compressed = await compressProfileImage(
        file,
        900,
        450,
        VALIDATION_BOUNDS.bannerImageMaxLength
      );
      setBannerImageUrl(compressed);
      setNotice(t.readySaveNotice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload banner image.');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const handleDeleteBanner = () => {
    if (!isEditing) return;
    setError('');
    setBannerImageUrl('');
    setNotice(t.readySaveNotice);
  };

  const handleScrollingTruckUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditing) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingScrollingTruck(true);
    setError('');
    setNotice('');
    try {
      const prepared = await prepareScrollingTruckImage(
        file,
        VALIDATION_BOUNDS.scrollingTruckImageMaxLength
      );
      setScrollingTruckImageUrl(prepared);
      setNotice(t.readySaveNotice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload scrolling truck image.');
    } finally {
      setUploadingScrollingTruck(false);
      e.target.value = '';
    }
  };

  const handleDeleteScrollingTruck = () => {
    if (!isEditing) return;
    setError('');
    setScrollingTruckImageUrl('');
    setNotice(t.readySaveNotice);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditing) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError('');
    setNotice('');
    try {
      const compressed = await compressProfileImage(
        file,
        360,
        360,
        VALIDATION_BOUNDS.avatarImageMaxLength
      );
      setAvatarImageUrl(compressed);
      setNotice(t.readySaveNotice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload driver photo.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleDeleteAvatar = () => {
    if (!isEditing) return;
    setError('');
    setAvatarImageUrl('');
    setNotice(t.readySaveNotice);
  };

  const handleDeleteFleetTitle = () => {
    if (!isEditing) return;
    setError('');
    setFleetTitle('');
    setNotice(t.readySaveNotice);
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing) return;
    const cleanDriver = driverName.trim().slice(0, VALIDATION_BOUNDS.driverNameMaxLength);
    if (!cleanDriver) {
      setError('Driver name cannot be empty.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');
    try {
      await onSaveProfile({
        uid: profile.uid,
        driverName: cleanDriver,
        truckPlate: truckPlate.trim().slice(0, VALIDATION_BOUNDS.truckPlateMaxLength),
        transportCompany: transportCompany.trim().slice(0, VALIDATION_BOUNDS.transportCompanyMaxLength),
        phone: phone.trim().slice(0, VALIDATION_BOUNDS.phoneMaxLength),
        fleetTitle: fleetTitle.trim().slice(0, VALIDATION_BOUNDS.fleetTitleMaxLength),
        bannerImageUrl,
        avatarImageUrl,
        scrollingTruckImageUrl,
      });
      setIsEditing(false);
      setConfirmDeleteAll(false);
      setNotice(t.settingsSavedLockedNotice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const activeBannerSrc = bannerImageUrl || defaultBannerSrc;
  const activeAvatarSrc = avatarImageUrl || user?.photoURL || defaultAvatarSrc;

  const lockedInputClass = !isEditing
    ? 'bg-slate-100/90 text-slate-700 border-slate-200 cursor-not-allowed'
    : 'bg-white text-slate-900 border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700';

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{t.settingsHeading}</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">{t.settingsSubheading}</p>
      </div>

      {error && (
        <div className="p-3 sm:p-3.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 sm:p-3.5 text-xs sm:text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
          {notice}
        </div>
      )}

      {isAdmin && onOpenAdminPanel && (
        <section className="bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 text-white border border-amber-400/50 border-b-4 border-b-amber-500 rounded-2xl p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.28)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Master Admin Control Panel
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                Full control over all drivers, trips, diesel records, footer pages, and live site settings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAdminPanel}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-amber-300 to-amber-500 border-b-2 border-amber-800 rounded-xl shadow-sm hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer shrink-0"
          >
            <Shield className="w-4 h-4 shrink-0" />
            Open Admin Panel
          </button>
        </section>
      )}

      {/* Language Selector Section */}
      <section className="bg-white border border-slate-200 border-b-4 border-b-teal-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-teal-50/70 via-white to-emerald-50/60 border-b border-slate-200 flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-teal-700 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.languageLabel}</h2>
            <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{t.languageDesc}</p>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <LanguageSwitcher variant="settings-grid" />
        </div>
      </section>

      <form onSubmit={handleSaveAll} className="space-y-4 sm:space-y-6">
        {/* Settings Lock & Edit/Delete Control Bar */}
        <section
          className={`rounded-2xl border border-b-4 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.12)] p-4 sm:p-5 transition-colors ${
            isEditing
              ? 'bg-amber-50/70 border-amber-200 border-b-amber-500'
              : 'bg-emerald-50/60 border-emerald-200 border-b-emerald-600'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`p-2 rounded-xl border shrink-0 ${
                  isEditing
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}
              >
                {isEditing ? <Pencil className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    {isEditing ? t.settingsEditingTitle : t.settingsLockedTitle}
                  </h2>
                  {!isEditing && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded-md">
                      <Lock className="w-3 h-3" />
                      {t.lockedBadge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                  {isEditing ? t.settingsEditingDesc : t.settingsLockedDesc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isEditing ? (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-b from-sky-500 to-blue-700 border-b-2 border-blue-900 rounded-xl shadow-sm hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {t.btnEditSettings}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 border-b-2 rounded-xl hover:bg-slate-50 active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    {t.btnCancel}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-2 border-emerald-900 rounded-xl shadow-sm hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? t.btnSaving : t.saveSettingsBtn}
                  </button>
                </>
              )}

              {confirmDeleteAll ? (
                <div className="flex flex-wrap items-center gap-1.5 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-red-800">
                    {t.confirmDeleteSettingsQuestion}
                  </span>
                  <button
                    type="button"
                    disabled={deletingAll}
                    onClick={() => void handleDeleteAllSettings()}
                    className="px-2.5 py-1 text-[11px] font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                  >
                    {deletingAll ? t.deletingBtn : t.confirmDeleteBtn}
                  </button>
                  <button
                    type="button"
                    disabled={deletingAll}
                    onClick={() => setConfirmDeleteAll(false)}
                    className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    {t.btnCancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAll(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-700 bg-red-50 border border-red-200 border-b-2 border-b-red-400 rounded-xl hover:bg-red-100 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.btnDeleteSettings}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Section 1: Fleet Banner Photo & Name */}
        <section className="bg-white border border-slate-200 border-b-4 border-b-emerald-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.sectionBannerTitle}</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{t.sectionBannerDesc}</p>
            </div>
            {!isEditing && (
              <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
                <Lock className="w-3 h-3" />
                {t.lockedBadge}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div
                className={`md:col-span-5 relative h-36 rounded-lg overflow-hidden border border-slate-200 ${
                  bannerImageUrl
                    ? 'bg-slate-900'
                    : 'bg-gradient-to-b from-sky-700 via-sky-100 to-slate-700'
                }`}
              >
                <img
                  src={activeBannerSrc}
                  alt={fleetTitle || 'Truck banner preview'}
                  referrerPolicy="no-referrer"
                  className={
                    bannerImageUrl
                      ? 'w-full h-full object-cover'
                      : 'w-full h-full object-contain px-3 pt-2 pb-6 drop-shadow-[0_6px_10px_rgba(15,23,42,0.45)]'
                  }
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
                {fleetTitle && (
                  <span className="absolute bottom-3 left-3 text-xs font-medium text-white tracking-wide">
                    {fleetTitle}
                  </span>
                )}
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={!isEditing || uploadingBanner}
                    onClick={() => bannerInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingBanner ? t.uploadingText : t.uploadOwnImage}
                  </button>
                  {bannerImageUrl && (
                    <button
                      type="button"
                      disabled={!isEditing}
                      onClick={handleDeleteBanner}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.deleteImage}
                    </button>
                  )}
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/*"
                    disabled={!isEditing}
                    onChange={handleBannerUpload}
                    className="hidden"
                  />
                </div>

                <div>
                  <label htmlFor="settingsFleetTitle" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fleetBannerNameLabel}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="settingsFleetTitle"
                      type="text"
                      disabled={!isEditing}
                      maxLength={VALIDATION_BOUNDS.fleetTitleMaxLength}
                      value={fleetTitle}
                      onChange={(e) => setFleetTitle(e.target.value)}
                      placeholder="Enter banner name (or leave blank)"
                      className={`flex-1 px-3 py-2 text-sm border rounded-lg transition-colors ${lockedInputClass}`}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isEditing}
                        onClick={() => {
                          setFleetTitle('Saudi Fleet Logistics');
                          setNotice(t.readySaveNotice);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t.btnReset}
                      </button>
                      <button
                        type="button"
                        disabled={!isEditing}
                        onClick={handleDeleteFleetTitle}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t.btnDeleteName}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Animated 3D Flatbed Semi-Truck (Header Road Scrolling Image / GIF) */}
        <section className="bg-white border border-slate-200 border-b-4 border-b-amber-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.sectionScrollingTruckTitle}</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{t.sectionScrollingTruckDesc}</p>
            </div>
            {!isEditing && (
              <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
                <Lock className="w-3 h-3" />
                {t.lockedBadge}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div className="relative h-20 rounded-xl overflow-hidden bg-gradient-to-b from-slate-950 via-sky-950 to-slate-900 border border-slate-700 shadow-inner flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[32px] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 border-t border-slate-400/40"
              >
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] animate-road-dashes opacity-85" />
              </div>

              <div className="relative z-10 flex items-center justify-center">
                <img
                  src={scrollingTruckImageUrl || defaultScrollingTruckSrc}
                  alt={
                    scrollingTruckImageUrl
                      ? 'Uploaded scrolling flatbed semi-truck'
                      : 'Default scrolling semi-truck'
                  }
                  referrerPolicy="no-referrer"
                  className="h-14 w-auto max-w-[240px] object-contain animate-truck-bounce drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!isEditing || uploadingScrollingTruck}
                onClick={() => scrollingTruckInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-b from-amber-500 to-orange-600 border-b-2 border-orange-800 rounded-xl shadow-sm hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploadingScrollingTruck ? t.uploadingText : t.uploadScrollingTruckBtn}
              </button>
              {scrollingTruckImageUrl && (
                <button
                  type="button"
                  disabled={!isEditing}
                  onClick={handleDeleteScrollingTruck}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 border-b-2 rounded-xl hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.resetDefault3dTruckBtn}
                </button>
              )}
              <input
                ref={scrollingTruckInputRef}
                type="file"
                accept="image/*"
                disabled={!isEditing}
                onChange={handleScrollingTruckUpload}
                className="hidden"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Driver Photo & Details */}
        <section className="bg-white border border-slate-200 border-b-4 border-b-sky-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-sky-50/70 via-white to-indigo-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.sectionDriverTitle}</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{t.sectionDriverDesc}</p>
            </div>
            {!isEditing && (
              <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
                <Lock className="w-3 h-3" />
                {t.lockedBadge}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={activeAvatarSrc}
                alt={driverName || 'Driver avatar'}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!isEditing || uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {uploadingAvatar ? t.uploadingText : t.uploadDriverPhoto}
                </button>
                {avatarImageUrl && (
                  <button
                    type="button"
                    disabled={!isEditing}
                    onClick={handleDeleteAvatar}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t.deletePhoto}
                  </button>
                )}
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  disabled={!isEditing}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settingsDriverName" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.driverNameLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="settingsDriverName"
                    type="text"
                    required
                    disabled={!isEditing}
                    maxLength={VALIDATION_BOUNDS.driverNameMaxLength}
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="e.g. Tariq Al-Harbi"
                    className={`flex-1 px-3 py-2 text-sm border rounded-lg transition-colors ${lockedInputClass}`}
                  />
                  <button
                    type="button"
                    title="Clear name"
                    disabled={!isEditing}
                    onClick={() => setDriverName('')}
                    className="px-2.5 py-2 text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="settingsTruckPlate" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.truckPlateLabel}
                </label>
                <input
                  id="settingsTruckPlate"
                  type="text"
                  disabled={!isEditing}
                  maxLength={VALIDATION_BOUNDS.truckPlateMaxLength}
                  value={truckPlate}
                  onChange={(e) => setTruckPlate(e.target.value)}
                  placeholder="e.g. KSA 4821 ABC"
                  className={`w-full px-3 py-2 text-sm font-mono border rounded-lg transition-colors ${lockedInputClass}`}
                />
              </div>

              <div>
                <label htmlFor="settingsCompany" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.transportCompanyLabel}
                </label>
                <input
                  id="settingsCompany"
                  type="text"
                  disabled={!isEditing}
                  maxLength={VALIDATION_BOUNDS.transportCompanyMaxLength}
                  value={transportCompany}
                  onChange={(e) => setTransportCompany(e.target.value)}
                  placeholder="e.g. Al-Majdouie Transport Dept."
                  className={`w-full px-3 py-2 text-sm border rounded-lg transition-colors ${lockedInputClass}`}
                />
              </div>

              <div>
                <label htmlFor="settingsPhone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.mobileNumberLabel}
                </label>
                <input
                  id="settingsPhone"
                  type="tel"
                  disabled={!isEditing}
                  maxLength={VALIDATION_BOUNDS.phoneMaxLength}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+966 5X XXX XXXX"
                  className={`w-full px-3 py-2 text-sm font-mono border rounded-lg transition-colors ${lockedInputClass}`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              {!isEditing ? (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-b from-sky-500 to-blue-700 border-b-4 border-b-blue-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Pencil className="w-4 h-4 shrink-0" />
                  {t.btnEditSettings}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 border-b-4 border-b-slate-400 rounded-xl hover:bg-slate-50 active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4 shrink-0" />
                    {t.btnCancel}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-4 border-b-emerald-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    <Save className="w-4 h-4 shrink-0" />
                    {saving ? t.btnSaving : t.saveSettingsBtn}
                  </button>
                </>
              )}

              {confirmDeleteAll ? (
                <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  <span className="text-xs font-semibold text-red-800">
                    {t.confirmDeleteSettingsQuestion}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingAll}
                      onClick={() => void handleDeleteAllSettings()}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                    >
                      {deletingAll ? t.deletingBtn : t.confirmDeleteBtn}
                    </button>
                    <button
                      type="button"
                      disabled={deletingAll}
                      onClick={() => setConfirmDeleteAll(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      {t.btnCancel}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAll(true)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-red-700 bg-red-50 border border-red-200 border-b-4 border-b-red-400 rounded-xl shadow-sm hover:bg-red-100 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  {t.btnDeleteSettings}
                </button>
              )}
            </div>
          </div>
        </section>
      </form>

      {/* Section 4: Biometric Security (FaceID / Fingerprint WebAuthn) */}
      <section className="bg-white border border-slate-200 border-b-4 border-b-emerald-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-emerald-50/80 via-white to-teal-50/70 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0 flex items-center gap-1">
              <ScanFace className="w-4 h-4" />
              <Fingerprint className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.biometricSectionTitle}</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{t.biometricSectionDesc}</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border shrink-0 ${
              enrolledPasskeys.length > 0
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {enrolledPasskeys.length > 0 ? t.biometricEnrolledLabel : t.biometricNotEnrolledLabel}
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {biometricError && (
            <div className="p-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
              {biometricError}
            </div>
          )}

          {!biometricSupport.supported && (
            <div className="p-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl">
              {t.biometricNotSupported}
            </div>
          )}

          {enrolledPasskeys.length > 0 && (
            <div className="space-y-2">
              {enrolledPasskeys.map((passkey) => (
                <div
                  key={passkey.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Fingerprint className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {passkey.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {passkey.email ? `${passkey.email} · ` : ''}
                        {t.biometricLastUsedLabel}: {new Date(passkey.lastUsedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={biometricBusy}
                    onClick={() => void onRemoveBiometric(passkey.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t.biometricRemovePasskeyBtn}
                  </button>
                </div>
              ))}
            </div>
          )}

          {enrolledPasskeys.length > 0 && (
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 cursor-pointer">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  {t.biometricRequireOnOpenLabel}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">{t.biometricRequireOnOpenDesc}</p>
              </div>
              <input
                type="checkbox"
                checked={biometricLockOnOpen}
                onChange={(e) => onToggleBiometricLockOnOpen(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 shrink-0 cursor-pointer"
              />
            </label>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={biometricBusy || !biometricSupport.supported || !biometricSupport.platformAvailable}
              onClick={() => void onRegisterBiometric()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-b from-emerald-600 to-teal-700 border-b-2 border-teal-900 rounded-xl shadow-sm hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <ScanFace className="w-4 h-4 shrink-0" />
              {biometricBusy ? t.biometricRegisteringBtn : t.biometricAddPasskeyBtn}
            </button>

            {enrolledPasskeys.length > 0 && (
              <button
                type="button"
                onClick={onLockAppNow}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 border border-slate-300 border-b-2 rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                {t.biometricLockBtn}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Section 5: Install Mobile App (Android & iPhone PWA) */}
      <PWAInstallButton variant="card" />

      {/* Section 5: Cloud Backup & Google Account */}
      <section className="bg-white border border-slate-200 border-b-4 border-b-indigo-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/60 border-b border-slate-200">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.sectionCloudTitle}</h2>
          <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{t.sectionCloudDesc}</p>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              {user ? (
                <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <CloudOff className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span className="text-sm font-bold text-slate-900">
                {user ? t.cloudSynced : t.cloudLocal}
              </span>
            </div>
            <p className="text-xs text-slate-600 truncate">
              {user ? user.email : t.signInForCloud}
            </p>
            {authError && (
              <p className="text-xs text-rose-700 font-medium">{authError}</p>
            )}
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSwitchAccount()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 border-b-2 border-b-sky-400 rounded-xl hover:bg-sky-100 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? t.connecting : t.switchGoogleAccountBtn}
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 border-b-2 border-b-rose-400 rounded-xl hover:bg-rose-100 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.signOutBtn}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSignInGoogle()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-b from-sky-500 to-indigo-700 border-b-2 border-indigo-900 rounded-xl shadow-sm hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? t.connecting : t.signInWithGoogle}
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 border-b-2 rounded-xl hover:bg-slate-50 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.exitLocalSessionBtn}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

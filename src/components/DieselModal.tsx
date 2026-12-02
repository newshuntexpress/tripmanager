import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Fuel,
  Loader2,
  Plus,
  Save,
  Unlock,
  X,
} from 'lucide-react';
import {
  DieselFormValues,
  DieselPaymentMethod,
  DieselRecord,
  DieselStatus,
  TripRecord,
  VALIDATION_BOUNDS,
  formatSAR,
  getTodayDateString,
} from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface DieselModalProps {
  isOpen: boolean;
  editingEntry: DieselRecord | null;
  trips: TripRecord[];
  onClose: () => void;
  onSave: (values: DieselFormValues, existing: DieselRecord | null) => Promise<void>;
  onReopenEntry?: (entry: DieselRecord) => Promise<void>;
}

export const DieselModal: React.FC<DieselModalProps> = ({
  isOpen,
  editingEntry,
  trips,
  onClose,
  onSave,
  onReopenEntry,
}) => {
  const { t } = useLanguage();

  const [date, setDate] = useState(getTodayDateString());
  const [stationOrRoute, setStationOrRoute] = useState('');
  const [deliveryNo, setDeliveryNo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<DieselPaymentMethod>('company_pump');
  const [totalAmount, setTotalAmount] = useState('');
  const [receivedAmount, setReceivedAmount] = useState('0');
  const [totalLiters, setTotalLiters] = useState('');
  const [receivedLiters, setReceivedLiters] = useState('');
  const [odometerKm, setOdometerKm] = useState('');
  const [status, setStatus] = useState<DieselStatus>('pending');
  const [notes, setNotes] = useState('');

  // Quick partial-receive helper when editing a pending entry
  const [quickAddAmount, setQuickAddAmount] = useState('');
  const [quickAddLiters, setQuickAddLiters] = useState('');

  const [saving, setSaving] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [formError, setFormError] = useState('');

  const isLockedSettled = Boolean(editingEntry && editingEntry.status === 'settled');

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setDate(editingEntry.date);
      setStationOrRoute(editingEntry.stationOrRoute);
      setDeliveryNo(editingEntry.deliveryNo || '');
      setPaymentMethod(editingEntry.paymentMethod);
      setTotalAmount(String(editingEntry.totalAmount));
      setReceivedAmount(String(editingEntry.receivedAmount));
      setTotalLiters(editingEntry.totalLiters > 0 ? String(editingEntry.totalLiters) : '');
      setReceivedLiters(editingEntry.receivedLiters > 0 ? String(editingEntry.receivedLiters) : '');
      setOdometerKm(editingEntry.odometerKm > 0 ? String(editingEntry.odometerKm) : '');
      setStatus(editingEntry.status);
      setNotes(editingEntry.notes || '');
    } else {
      setDate(getTodayDateString());
      setStationOrRoute('');
      setDeliveryNo('');
      setPaymentMethod('company_pump');
      setTotalAmount('');
      setReceivedAmount('0');
      setTotalLiters('');
      setReceivedLiters('');
      setOdometerKm('');
      setStatus('pending');
      setNotes('');
    }
    setQuickAddAmount('');
    setQuickAddLiters('');
    setFormError('');
  }, [isOpen, editingEntry]);

  if (!isOpen) return null;

  const numTotal = Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Math.max(0, Number(totalAmount) || 0));
  const numReceived = Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Math.max(0, Number(receivedAmount) || 0));
  const numRemaining = Math.max(0, Number((numTotal - numReceived).toFixed(2)));

  const numTotalLiters = Math.min(VALIDATION_BOUNDS.maxLiters, Math.max(0, Number(totalLiters) || 0));
  const numReceivedLiters = Math.min(VALIDATION_BOUNDS.maxLiters, Math.max(0, Number(receivedLiters) || 0));
  const numRemainingLiters = Math.max(0, Number((numTotalLiters - numReceivedLiters).toFixed(2)));

  const handleTotalChange = (val: string) => {
    setTotalAmount(val);
    const tNum = Math.max(0, Number(val) || 0);
    const rNum = Math.max(0, Number(receivedAmount) || 0);
    if (tNum > 0 && rNum >= tNum) {
      setStatus('settled');
    } else {
      setStatus('pending');
    }
  };

  const handleReceivedChange = (val: string) => {
    setReceivedAmount(val);
    const tNum = Math.max(0, Number(totalAmount) || 0);
    const rNum = Math.max(0, Number(val) || 0);
    if (tNum > 0 && rNum >= tNum) {
      setStatus('settled');
    } else {
      setStatus('pending');
    }
  };

  const handleStatusToggle = (nextStatus: DieselStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'settled') {
      if (numTotal > 0) setReceivedAmount(String(numTotal));
      if (numTotalLiters > 0) setReceivedLiters(String(numTotalLiters));
    }
  };

  const handleApplyQuickReceive = () => {
    const addAmt = Math.max(0, Number(quickAddAmount) || 0);
    const addLit = Math.max(0, Number(quickAddLiters) || 0);
    if (addAmt <= 0 && addLit <= 0) return;

    const nextRecv = Number((numReceived + addAmt).toFixed(2));
    setReceivedAmount(String(nextRecv));
    if (addLit > 0) {
      setReceivedLiters(String(Number((numReceivedLiters + addLit).toFixed(2))));
    }
    if (numTotal > 0 && nextRecv >= numTotal) {
      setStatus('settled');
    }
    setQuickAddAmount('');
    setQuickAddLiters('');
  };

  const handleReopen = async () => {
    if (!editingEntry || !onReopenEntry) return;
    setReopening(true);
    try {
      await onReopenEntry(editingEntry);
      setStatus('pending');
    } finally {
      setReopening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanStation = stationOrRoute.trim().slice(0, VALIDATION_BOUNDS.stationMaxLength);
    if (!cleanStation) {
      setFormError('Please enter a fuel station, pump, or route name.');
      return;
    }
    if (!VALIDATION_BOUNDS.datePattern.test(date)) {
      setFormError('Please select a valid date.');
      return;
    }

    const cleanDelivery = deliveryNo.trim().slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength);
    const cleanNotes = notes.trim().slice(0, VALIDATION_BOUNDS.notesMaxLength);
    const cleanOdometer = Math.min(VALIDATION_BOUNDS.maxOdometerKm, Math.max(0, Number(odometerKm) || 0));

    const finalReceived = status === 'settled' && numTotal > 0 && numReceived < numTotal
      ? numTotal
      : numReceived;
    const finalReceivedLiters = status === 'settled' && numTotalLiters > 0 && numReceivedLiters < numTotalLiters
      ? numTotalLiters
      : numReceivedLiters;

    setSaving(true);
    try {
      await onSave(
        {
          date,
          stationOrRoute: cleanStation,
          deliveryNo: cleanDelivery,
          paymentMethod,
          totalAmount: Number(numTotal.toFixed(2)),
          receivedAmount: Number(finalReceived.toFixed(2)),
          totalLiters: Number(numTotalLiters.toFixed(2)),
          receivedLiters: Number(finalReceivedLiters.toFixed(2)),
          odometerKm: Number(cleanOdometer.toFixed(0)),
          status,
          notes: cleanNotes,
        },
        editingEntry
      );
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save diesel entry.');
    } finally {
      setSaving(false);
    }
  };

  const paymentMethods: { id: DieselPaymentMethod; label: string }[] = [
    { id: 'company_pump', label: t.dieselMethodCompanyPump },
    { id: 'cash', label: t.dieselMethodCash },
    { id: 'card', label: t.dieselMethodCard },
    { id: 'pocket', label: t.dieselMethodPocket },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingEntry ? t.editDieselTitle : t.newDieselTitle}
    >
      <div className="bg-white w-full sm:max-w-xl sm:rounded-2xl rounded-t-3xl border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Fuel className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold truncate">
                {editingEntry ? t.editDieselTitle : t.newDieselTitle}
              </h2>
              <p className="text-[11px] text-amber-200/90 truncate">{t.dieselModalSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.btnCancel}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 space-y-4">
          {isLockedSettled && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs font-medium text-emerald-900">{t.dieselLockedNotice}</p>
              {onReopenEntry && (
                <button
                  type="button"
                  disabled={reopening}
                  onClick={() => void handleReopen()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200 shrink-0 cursor-pointer"
                >
                  {reopening ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlock className="w-3.5 h-3.5" />}
                  <span>{t.dieselReopenBtn}</span>
                </button>
              )}
            </div>
          )}

          {formError && (
            <div className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
              {formError}
            </div>
          )}

          {/* Quick Receive Helper when editing an open Pending entry */}
          {editingEntry && !isLockedSettled && (
            <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-950">{t.dieselAddPartialLabel}</span>
                <span className="text-xs font-mono font-bold text-amber-800">
                  {t.dieselFieldRemainingAmount}: SAR {formatSAR(numRemaining)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={t.dieselQuickAddAmount}
                  value={quickAddAmount}
                  onChange={(e) => setQuickAddAmount(e.target.value)}
                  className="px-3 py-2 text-xs font-mono bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder={t.dieselQuickAddLiters}
                  value={quickAddLiters}
                  onChange={(e) => setQuickAddLiters(e.target.value)}
                  className="px-3 py-2 text-xs font-mono bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
                <button
                  type="button"
                  onClick={handleApplyQuickReceive}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.dieselApplyReceiveBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Date & Delivery Ref */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.dieselFieldDate}
              </label>
              <input
                type="date"
                required
                disabled={isLockedSettled}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.dieselFieldDeliveryNo}
              </label>
              <input
                type="text"
                list="diesel-trip-ref-list"
                disabled={isLockedSettled}
                maxLength={VALIDATION_BOUNDS.deliveryNoMaxLength}
                value={deliveryNo}
                onChange={(e) => setDeliveryNo(e.target.value)}
                placeholder={t.dieselFieldDeliveryPlaceholder}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-600"
              />
              <datalist id="diesel-trip-ref-list">
                {trips.slice(0, 25).map((tr) => (
                  <option key={tr.id} value={tr.deliveryNo}>
                    {tr.tripFrom} → {tr.tripTo} ({tr.date})
                  </option>
                ))}
              </datalist>
            </div>
          </div>

          {/* Pump / Station / Route */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.dieselFieldStation}
            </label>
            <input
              type="text"
              required
              disabled={isLockedSettled}
              maxLength={VALIDATION_BOUNDS.stationMaxLength}
              value={stationOrRoute}
              onChange={(e) => setStationOrRoute(e.target.value)}
              placeholder={t.dieselFieldStationPlaceholder}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-600"
            />
          </div>

          {/* Payment / Issue Method */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.dieselFieldMethod}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              {paymentMethods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={isLockedSettled}
                  onClick={() => setPaymentMethod(m.id)}
                  className={`px-2 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer truncate disabled:opacity-70 ${
                    paymentMethod === m.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Core Money Hisab: Total Payable, Diesel Received (Mila), Remaining (Baaki) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.dieselFieldTotalAmount}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={VALIDATION_BOUNDS.maxCurrencyAmount}
                required
                disabled={isLockedSettled}
                value={totalAmount}
                onChange={(e) => handleTotalChange(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono font-bold bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-800 mb-1">
                {t.dieselFieldReceivedAmount}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={VALIDATION_BOUNDS.maxCurrencyAmount}
                disabled={isLockedSettled}
                value={receivedAmount}
                onChange={(e) => handleReceivedChange(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono font-bold text-emerald-800 bg-emerald-50/50 border border-emerald-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
              />
            </div>
          </div>

          {/* Live Remaining Banner + Status Toggle */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                {t.dieselFieldRemainingAmount}
              </span>
              <span
                className={`text-xl font-bold font-mono tabular-nums ${
                  numRemaining > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                SAR {formatSAR(numRemaining)}
              </span>
              {(numTotalLiters > 0 || numReceivedLiters > 0) && (
                <span className="text-[11px] font-mono text-sky-700 block mt-0.5">
                  {numRemainingLiters.toFixed(1)} {t.dieselLitersShort} {t.dieselStatusPending}
                </span>
              )}
            </div>

            <div className="inline-flex items-center p-1 bg-slate-200/80 rounded-xl shrink-0">
              <button
                type="button"
                disabled={isLockedSettled}
                onClick={() => handleStatusToggle('pending')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  status === 'pending'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {t.dieselStatusPending}
              </button>
              <button
                type="button"
                disabled={isLockedSettled}
                onClick={() => handleStatusToggle('settled')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 ${
                  status === 'settled'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.dieselStatusSettled}</span>
              </button>
            </div>
          </div>

          {/* Optional Liters & Odometer Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.dieselFieldTotalLiters}
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max={VALIDATION_BOUNDS.maxLiters}
                disabled={isLockedSettled}
                value={totalLiters}
                onChange={(e) => setTotalLiters(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.dieselFieldReceivedLiters}
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max={VALIDATION_BOUNDS.maxLiters}
                disabled={isLockedSettled}
                value={receivedLiters}
                onChange={(e) => setReceivedLiters(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.dieselFieldOdometer}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max={VALIDATION_BOUNDS.maxOdometerKm}
                disabled={isLockedSettled}
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                placeholder="Km"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/25"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.dieselFieldNotes}
            </label>
            <textarea
              rows={2}
              maxLength={VALIDATION_BOUNDS.notesMaxLength}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.dieselFieldNotesPlaceholder}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-600/25 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              {t.btnCancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-amber-500 to-amber-700 border-b-3 border-amber-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? t.btnSaving : editingEntry ? t.dieselUpdateBtn : t.dieselSaveBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

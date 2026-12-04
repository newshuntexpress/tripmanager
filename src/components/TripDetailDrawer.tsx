import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  CheckCircle2,
  Edit3,
  Trash2,
  FileImage,
  ArrowRight,
  AlertCircle,
  Loader2,
  Check,
  Fuel,
  Plus,
} from 'lucide-react';
import { DieselPaymentMethod, DieselRecord, TripRecord, formatSAR } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { isPdfDataUrl } from '../utils/pdfRenderer';
import { AttachmentPreview } from './AttachmentPreview';

interface TripDetailDrawerProps {
  trip: TripRecord | null;
  scanDataUrl: string | null;
  loadingScan: boolean;
  linkedDiesel?: DieselRecord | null;
  onClose: () => void;
  onEdit: (trip: TripRecord) => void;
  onDelete: (tripId: string) => Promise<void>;
  onRecordPayment: (trip: TripRecord, newAmountReceived: number, markPaid: boolean) => Promise<void>;
  onToggleHandover?: (trip: TripRecord, handedOver: boolean) => Promise<void>;
  onQuickReceiveDiesel?: (entry: DieselRecord, addAmount: number, addLiters: number) => Promise<void>;
  onMarkFullDieselSettled?: (entry: DieselRecord) => Promise<void>;
  onReopenDiesel?: (entry: DieselRecord) => Promise<void>;
  onAddDieselForTrip?: (trip: TripRecord) => void;
  onEditDiesel?: (entry: DieselRecord) => void;
}

export const TripDetailDrawer: React.FC<TripDetailDrawerProps> = ({
  trip,
  scanDataUrl,
  loadingScan,
  linkedDiesel,
  onClose,
  onEdit,
  onDelete,
  onRecordPayment,
  onToggleHandover,
  onQuickReceiveDiesel,
  onMarkFullDieselSettled,
  onReopenDiesel,
  onAddDieselForTrip,
  onEditDiesel,
}) => {
  const { t } = useLanguage();
  const [paymentInput, setPaymentInput] = useState('');
  const [updatingPayment, setUpdatingPayment] = useState(false);
  const [dieselAddInput, setDieselAddInput] = useState('');
  const [updatingDiesel, setUpdatingDiesel] = useState(false);
  const [updatingHandover, setUpdatingHandover] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (trip) {
      setPaymentInput(String(trip.amountReceived));
      setDieselAddInput('');
      setConfirmDelete(false);
    }
  }, [trip]);

  if (!trip) return null;

  const dieselMethodText = (m: DieselPaymentMethod) => {
    switch (m) {
      case 'company_pump':
        return t.dieselMethodCompanyPump;
      case 'cash':
        return t.dieselMethodCash;
      case 'card':
        return t.dieselMethodCard;
      case 'pocket':
        return t.dieselMethodPocket;
    }
  };

  const isPdf = isPdfDataUrl(scanDataUrl);

  const handleDownloadScan = () => {
    if (!scanDataUrl) return;
    const a = document.createElement('a');
    a.href = scanDataUrl;
    a.download = `scan-delivery-${trip.deliveryNo}-${trip.date}.${isPdf ? 'pdf' : 'jpg'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleApplyPayment = async (markFullPaid: boolean) => {
    setUpdatingPayment(true);
    try {
      const nextReceived = markFullPaid
        ? trip.tripAmount
        : Math.max(0, Number(paymentInput) || 0);
      await onRecordPayment(trip, nextReceived, markFullPaid || nextReceived >= trip.tripAmount);
    } finally {
      setUpdatingPayment(false);
    }
  };

  const handleReopenUnpaid = async () => {
    setUpdatingPayment(true);
    try {
      await onRecordPayment(trip, trip.amountReceived, false);
    } finally {
      setUpdatingPayment(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await onDelete(trip.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-500 font-mono truncate">
              #{trip.deliveryNo} · {trip.tripScope === 'international' ? t.scopeInternational : t.scopeLocal} · {t.colDate}: {trip.date}
              {trip.offLoadingDate ? ` · ${t.colOffLoadingDate}: ${trip.offLoadingDate}` : ''}
            </p>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 flex items-center gap-1.5 sm:gap-2 mt-0.5 flex-wrap">
              <span className="break-words">{trip.tripFrom}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0 rtl:rotate-180" />
              <span className="break-words">{trip.tripTo}</span>
            </h2>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <span
              data-testid="trip-detail-status-badge"
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-md border text-[11px] sm:text-xs font-bold uppercase tracking-wide ${
                trip.paymentStatus === 'paid'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              {trip.paymentStatus === 'paid' ? (
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600 shrink-0" />
              )}
              <span>{trip.paymentStatus === 'paid' ? t.statusPaid : t.statusUnpaid}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trip inspector"
              className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 flex-1">
          {/* Payment Summary Grid */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs text-slate-500 block truncate">{t.tripAmountLabel}</span>
              <span className="text-sm sm:text-base font-semibold font-mono tabular-nums text-slate-900 block truncate">
                SAR {formatSAR(trip.tripAmount)}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs text-slate-500 block truncate">{t.amountReceived}</span>
              <span className="text-sm sm:text-base font-semibold font-mono tabular-nums text-emerald-700 block truncate">
                SAR {formatSAR(trip.amountReceived)}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs text-slate-500 block truncate">{t.remainingDept}</span>
              <span
                className={`text-sm sm:text-base font-semibold font-mono tabular-nums block truncate ${
                  trip.remainingAmount > 0 ? 'text-amber-700' : 'text-slate-500'
                }`}
              >
                SAR {formatSAR(trip.remainingAmount)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block mb-1">{t.settlementStatusLabel}</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${
                  trip.paymentStatus === 'paid'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {trip.paymentStatus === 'paid' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                )}
                <span>
                  {trip.paymentStatus === 'paid' ? t.paidSettled : t.unpaidDue}
                </span>
              </span>
            </div>
          </div>

          {/* Dates & Delivery Note Handover to Transport Dept */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 bg-white border border-slate-200 rounded-lg">
            <div className="min-w-0">
              <span className="text-[11px] text-slate-500 block">{t.colDate}</span>
              <span className="text-xs sm:text-sm font-mono font-semibold text-slate-900">
                {trip.date || '—'}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-500 block">{t.colOffLoadingDate}</span>
              <span className="text-xs sm:text-sm font-mono font-semibold text-slate-900">
                {trip.offLoadingDate || '—'}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-500 block mb-1">{t.colHandover}</span>
              {onToggleHandover ? (
                <button
                  type="button"
                  disabled={updatingHandover}
                  onClick={async () => {
                    setUpdatingHandover(true);
                    try {
                      await onToggleHandover(trip, !trip.deliveryNoteHandedOver);
                    } finally {
                      setUpdatingHandover(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                    trip.deliveryNoteHandedOver
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-sky-50 hover:border-sky-300'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 ${trip.deliveryNoteHandedOver ? 'text-emerald-700' : 'text-slate-400'}`} />
                  <span>
                    {trip.deliveryNoteHandedOver
                      ? `${t.handoverDone}${trip.handoverDate ? ` (${trip.handoverDate})` : ''}`
                      : t.handoverPending}
                  </span>
                </button>
              ) : (
                <span className="text-xs font-semibold text-slate-700">
                  {trip.deliveryNoteHandedOver ? `✓ ${t.handoverDone}` : t.handoverPending}
                </span>
              )}
            </div>
          </div>

          {/* Quick Payment Update */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                {t.paymentCollectionHeading}
              </h3>
              {trip.paymentStatus === 'paid' && (
                <button
                  type="button"
                  disabled={updatingPayment}
                  onClick={handleReopenUnpaid}
                  className="text-xs font-medium text-amber-700 hover:underline cursor-pointer"
                >
                  {t.reopenUnpaid}
                </button>
              )}
            </div>

            {trip.paymentStatus === 'unpaid' ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1">
                  <label htmlFor="quickReceived" className="sr-only">
                    {t.amountReceived}
                  </label>
                  <input
                    id="quickReceived"
                    type="number"
                    min="0"
                    step="0.01"
                    value={paymentInput}
                    onChange={(e) => setPaymentInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>
                <button
                  type="button"
                  disabled={updatingPayment}
                  onClick={() => handleApplyPayment(false)}
                  className="px-3.5 py-2 text-sm font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.updateReceivedBtn}
                </button>
                <button
                  type="button"
                  disabled={updatingPayment}
                  onClick={() => handleApplyPayment(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {t.markFullPaidBtn}
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-600">{t.paidLockNote}</p>
            )}
          </div>

          {/* Linked Diesel Account & Status */}
          <div className="border border-amber-200 bg-amber-50/40 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Fuel className="w-4 h-4 text-amber-600 shrink-0" />
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {t.drawerDieselHeading}
                </h3>
              </div>
              {linkedDiesel ? (
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                      linkedDiesel.status === 'settled'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                  >
                    {linkedDiesel.status === 'settled'
                      ? t.dieselStatusSettled
                      : t.dieselStatusPending}
                  </span>
                  {onEditDiesel && (
                    <button
                      type="button"
                      onClick={() => onEditDiesel(linkedDiesel)}
                      className="text-xs font-semibold text-slate-700 hover:text-slate-950 underline cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-xs font-medium text-slate-500">{t.dieselNotAdded}</span>
              )}
            </div>

            {linkedDiesel ? (
              <>
                <div className="grid grid-cols-3 gap-2.5 p-2.5 bg-white border border-amber-200/80 rounded-lg text-xs">
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-500 block truncate">{t.dieselColTotal}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 block truncate">
                      SAR {formatSAR(linkedDiesel.totalAmount)}
                    </span>
                    {linkedDiesel.totalLiters > 0 && (
                      <span className="text-[10px] font-mono text-slate-500">
                        {linkedDiesel.totalLiters.toFixed(1)} L
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-500 block truncate">{t.dieselColReceived}</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700 block truncate">
                      SAR {formatSAR(linkedDiesel.receivedAmount)}
                    </span>
                    {linkedDiesel.receivedLiters > 0 && (
                      <span className="text-[10px] font-mono text-emerald-700">
                        {linkedDiesel.receivedLiters.toFixed(1)} L
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-500 block truncate">{t.dieselColRemaining}</span>
                    <span
                      className={`font-mono font-bold tabular-nums block truncate ${
                        linkedDiesel.remainingAmount > 0 ? 'text-amber-700' : 'text-slate-500'
                      }`}
                    >
                      SAR {formatSAR(linkedDiesel.remainingAmount)}
                    </span>
                    {linkedDiesel.remainingLiters > 0 && (
                      <span className="text-[10px] font-mono text-amber-700">
                        {linkedDiesel.remainingLiters.toFixed(1)} L
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 truncate">
                  {linkedDiesel.stationOrRoute} · {dieselMethodText(linkedDiesel.paymentMethod)} ·{' '}
                  {linkedDiesel.entrySource === 'auto' || linkedDiesel.id.startsWith('auto_')
                    ? t.dieselSourceAutoTag
                    : t.dieselSourceManualTag}
                </p>

                {linkedDiesel.status === 'pending' ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    {onQuickReceiveDiesel && (
                      <div className="flex flex-1 gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={dieselAddInput}
                          onChange={(e) => setDieselAddInput(e.target.value)}
                          placeholder="+ SAR received"
                          className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                        />
                        <button
                          type="button"
                          disabled={updatingDiesel || !(Number(dieselAddInput) > 0)}
                          onClick={async () => {
                            const amt = Number(dieselAddInput) || 0;
                            if (amt <= 0) return;
                            setUpdatingDiesel(true);
                            try {
                              await onQuickReceiveDiesel(linkedDiesel, amt, 0);
                              setDieselAddInput('');
                            } finally {
                              setUpdatingDiesel(false);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-amber-300 rounded-lg hover:bg-amber-100 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                        >
                          {t.dieselQuickReceiveBtn}
                        </button>
                      </div>
                    )}
                    {onMarkFullDieselSettled && (
                      <button
                        type="button"
                        disabled={updatingDiesel}
                        onClick={async () => {
                          setUpdatingDiesel(true);
                          try {
                            await onMarkFullDieselSettled(linkedDiesel);
                          } finally {
                            setUpdatingDiesel(false);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.settleDieselQuickBtn}
                      </button>
                    )}
                  </div>
                ) : (
                  onReopenDiesel && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={updatingDiesel}
                        onClick={async () => {
                          setUpdatingDiesel(true);
                          try {
                            await onReopenDiesel(linkedDiesel);
                          } finally {
                            setUpdatingDiesel(false);
                          }
                        }}
                        className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                      >
                        {t.dieselReopenBtn}
                      </button>
                    </div>
                  )
                )}
              </>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-xs text-slate-600">{t.drawerNoDieselDesc}</p>
                {onAddDieselForTrip && (
                  <button
                    type="button"
                    onClick={() => onAddDieselForTrip(trip)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t.addDieselForTripBtn}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Mokhalpha Details */}
          {(trip.mokhalphaAmount > 0 || trip.mokhalphaDetails) && (
            <div className="border border-red-200 bg-red-50/60 rounded-lg p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-red-800 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  {t.mokhalphaDetailsHeading}
                </span>
                <span className="text-sm font-semibold font-mono tabular-nums text-red-700">
                  SAR {formatSAR(trip.mokhalphaAmount)}
                </span>
              </div>
              <p className="text-sm text-slate-800">
                {trip.mokhalphaDetails || '—'}
              </p>
            </div>
          )}

          {/* Notes */}
          {trip.notes && (
            <div className="space-y-1">
              <span className="text-xs font-medium text-slate-500">{t.dispatchNotesHeading}</span>
              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                {trip.notes}
              </p>
            </div>
          )}

          {/* Scanned Document Preview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                {t.scannedDocHeading}
              </h3>
              {scanDataUrl && (
                <button
                  type="button"
                  onClick={handleDownloadScan}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isPdf ? t.downloadPdfDoc : t.downloadA4Jpeg}
                </button>
              )}
            </div>

            {loadingScan ? (
              <div className="h-56 bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center text-sm text-slate-500 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.loadingScanText}
              </div>
            ) : scanDataUrl ? (
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-100 p-3 flex justify-center">
                <div className="aspect-[210/297] w-full max-w-[330px] bg-white border border-slate-300 shadow-sm overflow-hidden">
                  <AttachmentPreview
                    src={scanDataUrl}
                    alt={`A4 scanned delivery document ${trip.deliveryNo}`}
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            ) : (
              <div className="h-36 bg-slate-50 border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-500 gap-1.5">
                <FileImage className="w-5 h-5 text-slate-400" />
                <span className="text-xs">{t.noScanAttached}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
          {confirmDelete ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-red-700">{t.confirmDeleteQuestion}</span>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
              >
                {deleting ? t.deletingBtn : t.confirmDeleteBtn}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                {t.btnCancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              {t.deleteBtn}
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(trip)}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4 shrink-0" />
            {t.editTripBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

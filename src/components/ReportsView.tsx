import React, { useMemo, useState } from 'react';
import {
  FileImage,
  FileText,
  Share2,
  Copy,
  Check,
  MessageSquare,
  Loader2,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';
import {
  DriverProfile,
  StatusFilter,
  TripRecord,
  TripScopeFilter,
  formatSAR,
  getTodayDateString,
} from '../types';
import {
  buildShareSummaryText,
  computeReportSummary,
  generateReportJpegBlob,
  generateReportPdfBlob,
  triggerBlobDownload,
} from '../utils/reportExporter';
import { useLanguage } from '../i18n/LanguageContext';

interface ReportsViewProps {
  trips: TripRecord[];
  profile: DriverProfile | null;
  fetchScanForTrip: (trip: TripRecord) => Promise<string | null>;
  onToggleHandover?: (trip: TripRecord, handedOver: boolean) => Promise<void>;
  onBulkHandover?: (tripIds: string[], handedOver: boolean, handoverDate?: string) => Promise<void>;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  trips,
  profile,
  fetchScanForTrip,
  onToggleHandover,
  onBulkHandover,
}) => {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<TripScopeFilter>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [includeScansInPdf, setIncludeScansInPdf] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkHandoverDate, setBulkHandoverDate] = useState(getTodayDateString());
  const [handoverBusyId, setHandoverBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [exportingJpeg, setExportingJpeg] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      if (statusFilter !== 'all' && t.paymentStatus !== statusFilter) return false;
      const itemScope = t.tripScope === 'international' ? 'international' : 'local';
      if (scopeFilter !== 'all' && itemScope !== scopeFilter) return false;
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      return true;
    });
  }, [trips, statusFilter, scopeFilter, startDate, endDate]);

  const summary = useMemo(() => computeReportSummary(filteredTrips), [filteredTrips]);

  const filterLabel = useMemo(() => {
    const statusLabel =
      statusFilter === 'all' ? 'All Trips' : statusFilter === 'paid' ? 'Paid Trips' : 'Unpaid Trips';
    const scopePrefix =
      scopeFilter === 'local'
        ? 'Local (KSA) · '
        : scopeFilter === 'international'
        ? 'International · '
        : '';
    const base = `${scopePrefix}${statusLabel}`;
    if (startDate || endDate) {
      return `${base} (${startDate || 'Start'} to ${endDate || 'Present'})`;
    }
    return base;
  }, [statusFilter, scopeFilter, startDate, endDate]);

  const handleExportJpeg = async () => {
    setExportingJpeg(true);
    setFeedback('');
    try {
      const blob = await generateReportJpegBlob(filteredTrips, profile, filterLabel);
      const stamp = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(blob, `my-fleet-manager-report-${statusFilter}-${stamp}.jpg`);
      setFeedback('JPEG statement downloaded.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to export JPEG.');
    } finally {
      setExportingJpeg(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setFeedback('');
    try {
      const scanMap: Record<string, string> = {};
      if (includeScansInPdf) {
        for (const trip of filteredTrips) {
          if (trip.hasScan || trip.localScanDataUrl) {
            const url = await fetchScanForTrip(trip);
            if (url) scanMap[trip.id] = url;
          }
        }
      }
      const blob = await generateReportPdfBlob(
        filteredTrips,
        profile,
        filterLabel,
        includeScansInPdf ? scanMap : undefined
      );
      const stamp = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(blob, `my-fleet-manager-report-${statusFilter}-${stamp}.pdf`);
      setFeedback('PDF statement downloaded.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to export PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleShareNative = async () => {
    setSharing(true);
    setFeedback('');
    try {
      const text = buildShareSummaryText(filteredTrips, profile, filterLabel);
      const jpegBlob = await generateReportJpegBlob(filteredTrips, profile, filterLabel);
      const stamp = new Date().toISOString().slice(0, 10);
      const file = new File([jpegBlob], `my-fleet-manager-report-${stamp}.jpg`, { type: 'image/jpeg' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `My Fleet Manager Report (${filterLabel})`,
          text,
          files: [file],
        });
        setFeedback('Report shared.');
      } else if (navigator.share) {
        await navigator.share({
          title: `My Fleet Manager Report (${filterLabel})`,
          text,
        });
        setFeedback('Report summary shared.');
      } else {
        await navigator.clipboard.writeText(text);
        triggerBlobDownload(jpegBlob, `my-fleet-manager-report-${statusFilter}-${stamp}.jpg`);
        setFeedback('Summary copied to clipboard and JPEG report downloaded for sharing.');
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setFeedback('Share cancelled or unavailable in this browser; try WhatsApp or Download.');
      }
    } finally {
      setSharing(false);
    }
  };

  const handleCopyText = async () => {
    const text = buildShareSummaryText(filteredTrips, profile, filterLabel);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setFeedback('Formatted statement summary copied to clipboard.');
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    buildShareSummaryText(filteredTrips, profile, filterLabel)
  )}`;

  const filteredIds = useMemo(() => filteredTrips.map((row) => row.id), [filteredTrips]);
  const selectedInFilteredCount = useMemo(
    () => filteredIds.filter((id) => selectedIds.has(id)).length,
    [filteredIds, selectedIds]
  );
  const allFilteredSelected =
    filteredIds.length > 0 && selectedInFilteredCount === filteredIds.length;

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredIds.forEach((id) => next.delete(id));
      } else {
        filteredIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const selectPendingInFiltered = () => {
    const next = new Set<string>();
    filteredTrips.forEach((row) => {
      if (!row.deliveryNoteHandedOver) next.add(row.id);
    });
    setSelectedIds(next);
  };

  const handleRowTickHandover = async (trip: TripRecord) => {
    if (!onToggleHandover) return;
    setHandoverBusyId(trip.id);
    setFeedback('');
    try {
      await onToggleHandover(trip, !trip.deliveryNoteHandedOver);
      setFeedback(t.handoverSavedNotice);
    } finally {
      setHandoverBusyId(null);
    }
  };

  const handleStatementBulkHandover = async (handedOver: boolean) => {
    if (!onBulkHandover) return;
    const ids = filteredIds.filter((id) => selectedIds.has(id));
    if (ids.length === 0) return;
    setBulkBusy(true);
    setFeedback('');
    try {
      await onBulkHandover(ids, handedOver, handedOver ? bulkHandoverDate : '');
      setSelectedIds(new Set());
      setFeedback(t.handoverSavedNotice);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Filter & Export Control Bar */}
      <div className="bg-white border border-slate-200 border-b-4 border-b-indigo-500 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
              {t.reportsHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
              {t.reportsSubheading}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
            <div
              role="group"
              aria-label={t.fieldTripScope}
              className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-200/80 border border-slate-300/70 rounded-xl shadow-inner"
            >
              {(['all', 'local', 'international'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScopeFilter(sc)}
                  className={`px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all cursor-pointer truncate ${
                    scopeFilter === sc
                      ? sc === 'local'
                        ? 'bg-gradient-to-b from-sky-500 to-sky-700 text-white shadow-sm'
                        : sc === 'international'
                        ? 'bg-gradient-to-b from-indigo-500 to-indigo-700 text-white shadow-sm'
                        : 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sc === 'all'
                    ? t.scopeAll
                    : sc === 'local'
                    ? t.scopeLocal
                    : t.scopeInternational}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-200/80 border border-slate-300/70 rounded-xl shadow-inner">
              {(['all', 'paid', 'unpaid'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-2 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all cursor-pointer truncate ${
                    statusFilter === tab
                      ? tab === 'paid'
                        ? 'bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-sm'
                        : tab === 'unpaid'
                        ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-sm'
                        : 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'all' ? t.allTripsTab : tab === 'paid' ? t.paidOnlyTab : t.unpaidOnlyTab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-3 border-t border-slate-200">
          <div>
            <label htmlFor="reportStartDate" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.fromDate}
            </label>
            <input
              id="reportStartDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-300 border-b-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>
          <div>
            <label htmlFor="reportEndDate" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.toDate}
            </label>
            <input
              id="reportEndDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-300 border-b-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>
          <div className="flex flex-col justify-end gap-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer py-1.5 sm:py-2">
              <input
                type="checkbox"
                checked={includeScansInPdf}
                onChange={(e) => setIncludeScansInPdf(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 rounded shrink-0"
              />
              <span>{t.includeScansPdf}</span>
            </label>
          </div>
        </div>

        {/* Export Action Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-1">
          <button
            type="button"
            disabled={exportingJpeg}
            onClick={handleExportJpeg}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-sky-500 to-sky-700 border-b-4 border-b-sky-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer min-w-0"
          >
            {exportingJpeg ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin shrink-0" /> : <FileImage className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
            <span className="truncate">{t.downloadJpegReport}</span>
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 border-b-4 border-b-emerald-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 disabled:opacity-60 transition-all cursor-pointer min-w-0"
          >
            {exportingPdf ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin shrink-0" /> : <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
            <span className="truncate">{t.downloadPdfReport}</span>
          </button>

          <button
            type="button"
            disabled={sharing}
            onClick={handleShareNative}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-indigo-900 bg-gradient-to-b from-white to-indigo-50 border border-indigo-200 border-b-4 border-b-indigo-400 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer min-w-0"
          >
            {sharing ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin shrink-0" /> : <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" />}
            <span className="truncate">{t.shareReport}</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-emerald-900 bg-gradient-to-b from-emerald-50 to-emerald-100 border border-emerald-300 border-b-4 border-b-emerald-500 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all min-w-0"
          >
            <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 shrink-0" />
            <span className="truncate">{t.sendWhatsApp}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyText}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 border-b-4 border-b-slate-400 rounded-xl shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer min-w-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 shrink-0" /> : <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
            <span className="truncate">{copied ? t.copiedText : t.copyText}</span>
          </button>
        </div>

        {feedback && <p className="text-xs font-semibold text-emerald-700">{feedback}</p>}
      </div>

      {/* Live 3D Report Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-indigo-50/70 border border-sky-200 border-b-4 border-b-sky-500 shadow-[0_10px_22px_-8px_rgba(14,165,233,0.2)] min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-sky-800 uppercase tracking-wide block leading-tight break-words">{t.totalTripValue}</span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalTripAmount)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
            {summary.totalTrips} {t.tripCountWord} · {summary.localCount} {t.scopeLocal} · {summary.internationalCount} {t.scopeInternational}
          </span>
        </div>
        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 border border-emerald-200 border-b-4 border-b-emerald-500 shadow-[0_10px_22px_-8px_rgba(16,185,129,0.2)] min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-emerald-800 uppercase tracking-wide block leading-tight break-words">{t.amountReceived}</span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalReceived)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
            {summary.paidCount} {t.settledTripsCount}
          </span>
        </div>
        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/70 border border-amber-200 border-b-4 border-b-amber-500 shadow-[0_10px_22px_-8px_rgba(245,158,11,0.2)] min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-amber-800 uppercase tracking-wide block leading-tight break-words">{t.remainingDept}</span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalRemaining)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
            {summary.unpaidCount} {t.unpaidTripsCount}
          </span>
        </div>
        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-rose-50 via-white to-red-50/70 border border-rose-200 border-b-4 border-b-rose-500 shadow-[0_10px_22px_-8px_rgba(244,63,94,0.2)] min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-rose-800 uppercase tracking-wide block leading-tight break-words">{t.mokhalphaFines}</span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalMokhalpha)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 sm:mt-1.5 block leading-snug break-words">
            {t.includedBreakdown}
          </span>
        </div>
      </div>

      {/* Statement Table Preview */}
      <div className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-slate-100 via-indigo-50/40 to-emerald-50/40 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {t.statementPreview} · {scopeFilter === 'all' ? t.scopeAll : scopeFilter === 'local' ? t.scopeLocal : t.scopeInternational} · {statusFilter === 'all' ? t.allTripsTab : statusFilter === 'paid' ? t.paidOnlyTab : t.unpaidOnlyTab}
            </h3>
            {onToggleHandover && (
              <p className="text-[11px] text-slate-600 mt-0.5">{t.statementHandoverHint}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {summary.handedOverCount} / {filteredTrips.length} {t.handedCountLabel}
            </span>
            {onBulkHandover && filteredTrips.some((r) => !r.deliveryNoteHandedOver) && (
              <button
                type="button"
                onClick={selectPendingInFiltered}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-sky-50 hover:border-sky-300 cursor-pointer"
              >
                {t.bulkSelectPending}
              </button>
            )}
          </div>
        </div>

        {/* Statement Bulk Handover Action Bar */}
        {onBulkHandover && selectedInFilteredCount > 0 && (
          <div className="px-4 sm:px-6 py-2.5 bg-emerald-50/90 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
              <ClipboardCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {selectedInFilteredCount} {t.selectedCountWord}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label={t.handoverDateLabel}
                value={bulkHandoverDate}
                onChange={(e) => setBulkHandoverDate(e.target.value)}
                className="px-2.5 py-1 text-xs font-mono bg-white border border-emerald-300 rounded-lg"
              />
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleStatementBulkHandover(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs disabled:opacity-60 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.bulkHandoverBtn}</span>
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleStatementBulkHandover(false)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {t.bulkClearHandoverBtn}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {t.bulkClearSelection}
              </button>
            </div>
          </div>
        )}

        {filteredTrips.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {t.noMatchingReports}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  {onBulkHandover && (
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        aria-label={t.bulkSelectAll}
                        className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="py-3 px-4 text-start">{t.colDate}</th>
                  <th className="py-3 px-4 text-start">{t.colOffLoadingDate}</th>
                  <th className="py-3 px-4 text-start">{t.colDeliveryNo}</th>
                  <th className="py-3 px-4 text-start">{t.colRoute}</th>
                  <th className="py-3 px-4 text-start">{t.colScope}</th>
                  <th className="py-3 px-4 text-end">{t.colTripAmt}</th>
                  <th className="py-3 px-4 text-end">{t.colReceived}</th>
                  <th className="py-3 px-4 text-end">{t.colRemaining}</th>
                  <th className="py-3 px-4 text-start">{t.colMokhalpha}</th>
                  <th className="py-3 px-4 text-center">{t.colHandover}</th>
                  <th className="py-3 px-4 text-end">{t.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTrips.map((tRow) => {
                  const isHanded = Boolean(tRow.deliveryNoteHandedOver);
                  const isBusy = handoverBusyId === tRow.id;
                  return (
                  <tr
                    key={tRow.id}
                    className={`hover:bg-slate-50/70 ${
                      selectedIds.has(tRow.id) ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    {onBulkHandover && (
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(tRow.id)}
                          onChange={() => toggleSelectRow(tRow.id)}
                          aria-label={`Select delivery ${tRow.deliveryNo}`}
                          className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {tRow.date}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-sky-700 whitespace-nowrap">
                      {tRow.offLoadingDate || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {tRow.deliveryNo}
                    </td>
                    <td className="py-3 px-4 text-slate-800 whitespace-nowrap">
                      {tRow.tripFrom} → {tRow.tripTo}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                      <span
                        className={
                          tRow.tripScope === 'international'
                            ? 'text-indigo-700'
                            : 'text-sky-700'
                        }
                      >
                        {tRow.tripScope === 'international'
                          ? t.scopeInternational
                          : t.scopeLocal}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatSAR(tRow.tripAmount)}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatSAR(tRow.amountReceived)}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums font-semibold text-amber-700 whitespace-nowrap">
                      {formatSAR(tRow.remainingAmount)}
                    </td>
                    <td className="py-3 px-4 text-xs text-red-700 max-w-[200px] truncate">
                      {tRow.mokhalphaAmount > 0 || tRow.mokhalphaDetails
                        ? `SAR ${formatSAR(tRow.mokhalphaAmount)}${tRow.mokhalphaDetails ? ` · ${tRow.mokhalphaDetails}` : ''}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={!onToggleHandover || isBusy}
                        onClick={() => void handleRowTickHandover(tRow)}
                        title={t.markHandoverLabel}
                        aria-pressed={isHanded}
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                          isHanded
                            ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs hover:bg-emerald-700'
                            : 'bg-white border-slate-300 text-slate-600 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              isHanded ? 'text-white stroke-[3]' : 'text-slate-400'
                            }`}
                          />
                        )}
                        <span>{isHanded ? t.handoverDone : t.handoverPending}</span>
                      </button>
                      {isHanded && tRow.handoverDate && (
                        <span className="block text-[10px] font-mono text-emerald-700 mt-0.5">
                          {tRow.handoverDate}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-4 text-end text-xs font-semibold whitespace-nowrap ${
                        tRow.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {tRow.paymentStatus === 'paid' ? t.statusPaid : t.statusUnpaid}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

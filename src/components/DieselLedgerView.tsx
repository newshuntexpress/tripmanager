import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileImage,
  FileText,
  Fuel,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  DieselFilter,
  DieselPaymentMethod,
  DieselRecord,
  DriverProfile,
  formatSAR,
} from '../types';
import {
  buildDieselShareText,
  computeDieselSummary,
  generateDieselJpegBlob,
  generateDieselPdfBlob,
} from '../utils/dieselExporter';
import { triggerBlobDownload } from '../utils/reportExporter';
import { useLanguage } from '../i18n/LanguageContext';

interface DieselLedgerViewProps {
  records: DieselRecord[];
  loading: boolean;
  profile: DriverProfile;
  onAddNew: () => void;
  onEdit: (entry: DieselRecord) => void;
  onMarkFullReceived: (entry: DieselRecord) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const DieselLedgerView: React.FC<DieselLedgerViewProps> = ({
  records,
  loading,
  profile,
  onAddNew,
  onEdit,
  onMarkFullReceived,
  onDelete,
}) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<DieselFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exporting, setExporting] = useState<'jpeg' | 'pdf' | 'share' | null>(null);
  const [feedback, setFeedback] = useState('');

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.stationOrRoute.toLowerCase().includes(q) ||
        r.deliveryNo.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        r.date.includes(q)
      );
    });
  }, [records, filter, searchQuery]);

  const summary = useMemo(() => computeDieselSummary(filteredRecords), [filteredRecords]);

  const methodLabel = (method: DieselPaymentMethod) => {
    switch (method) {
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

  const filterLabel =
    filter === 'all'
      ? t.dieselFilterAll
      : filter === 'pending'
      ? t.dieselFilterPending
      : t.dieselFilterSettled;

  const handleExport = async (kind: 'jpeg' | 'pdf' | 'share') => {
    setExporting(kind);
    setFeedback('');
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      if (kind === 'jpeg') {
        const blob = await generateDieselJpegBlob(filteredRecords, profile, filterLabel);
        triggerBlobDownload(blob, `diesel-ledger-${stamp}.jpg`);
        setFeedback('Diesel JPEG statement downloaded.');
      } else if (kind === 'pdf') {
        const blob = await generateDieselPdfBlob(filteredRecords, profile, filterLabel);
        triggerBlobDownload(blob, `diesel-ledger-${stamp}.pdf`);
        setFeedback('Diesel PDF statement downloaded.');
      } else {
        const text = buildDieselShareText(filteredRecords, profile, filterLabel);
        const jpegBlob = await generateDieselJpegBlob(filteredRecords, profile, filterLabel);
        const file = new File([jpegBlob], `diesel-ledger-${stamp}.jpg`, { type: 'image/jpeg' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'Diesel Ledger Statement', text, files: [file] });
        } else if (navigator.share) {
          await navigator.share({ title: 'Diesel Ledger Statement', text });
        } else {
          await navigator.clipboard.writeText(text);
          setFeedback('Diesel summary copied to clipboard.');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setFeedback('Unable to export Diesel statement.');
      }
    } finally {
      setExporting(null);
      setTimeout(() => setFeedback(''), 3000);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    buildDieselShareText(filteredRecords, profile, filterLabel)
  )}`;

  const handleQuickSettle = async (entry: DieselRecord) => {
    setBusyId(entry.id);
    try {
      await onMarkFullReceived(entry);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {t.dieselHeading}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
            {t.dieselSubheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-amber-500 to-amber-700 border-b-4 border-b-amber-900 rounded-xl shadow-md hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.addDieselBtn}</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport('jpeg')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-sky-900 bg-white border border-sky-200 border-b-2 border-b-sky-400 rounded-xl shadow-xs hover:bg-sky-50 cursor-pointer"
          >
            {exporting === 'jpeg' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileImage className="w-3.5 h-3.5 text-sky-600" />}
            <span>{t.dieselExportJpeg}</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport('pdf')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-indigo-900 bg-white border border-indigo-200 border-b-2 border-b-indigo-400 rounded-xl shadow-xs hover:bg-indigo-50 cursor-pointer"
          >
            {exporting === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-indigo-600" />}
            <span>{t.dieselExportPdf}</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-300 border-b-2 border-b-emerald-500 rounded-xl shadow-xs hover:bg-emerald-100"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t.dieselWhatsAppBtn}</span>
          </a>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport('share')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 border-b-2 border-b-slate-400 rounded-xl shadow-xs hover:bg-slate-50 cursor-pointer"
          >
            {exporting === 'share' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5 text-slate-600" />}
            <span>{t.share}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p className="text-xs font-semibold text-emerald-700">{feedback}</p>
      )}

      {/* 4-Card Diesel KPI Strip */}
      <section aria-label="Diesel summary" className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-50 via-white to-sky-50/60 border border-slate-200 border-b-4 border-b-slate-500 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-slate-700 uppercase tracking-wide block leading-tight">
            {t.dieselTotalCardLabel}
          </span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalAmount)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 block truncate">
            {summary.totalEntries} {t.dieselTotalSub}
          </span>
        </div>

        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 border border-emerald-200 border-b-4 border-b-emerald-500 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-emerald-800 uppercase tracking-wide block leading-tight">
            {t.dieselReceivedCardLabel}
          </span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalReceivedAmount)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 block truncate">
            {summary.settledCount} {t.dieselStatusSettled} · {t.dieselReceivedSub}
          </span>
        </div>

        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/80 border border-amber-300 border-b-4 border-b-amber-600 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-amber-900 uppercase tracking-wide block leading-tight">
            {t.dieselRemainingCardLabel}
          </span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1 sm:mt-1.5 block truncate">
            SAR {formatSAR(summary.totalRemainingAmount)}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-amber-900/80 mt-1 block truncate">
            {summary.pendingCount} {t.dieselStatusPending} · {t.dieselRemainingSub}
          </span>
        </div>

        <div className="p-3 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 border border-sky-200 border-b-4 border-b-sky-500 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-sky-900 uppercase tracking-wide block leading-tight">
            {t.dieselLitersCardLabel}
          </span>
          <span className="text-base sm:text-2xl font-bold font-mono tabular-nums text-sky-700 mt-1 sm:mt-1.5 block truncate">
            {summary.receivedLiters.toFixed(1)} / {summary.totalLiters.toFixed(1)} {t.dieselLitersShort}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-slate-600 mt-1 block truncate">
            {t.dieselStatusPending}: {summary.remainingLiters.toFixed(1)} {t.dieselLitersShort}
          </span>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.dieselSearchPlaceholder}
            aria-label={t.dieselSearchPlaceholder}
            className="w-full ps-10 pe-4 py-2 sm:py-2.5 text-xs sm:text-sm bg-white border border-slate-200 border-b-2 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-600"
          />
        </div>

        <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-200/80 border border-slate-300/70 rounded-xl shadow-inner">
          {(['all', 'pending', 'settled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-2.5 sm:px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer truncate ${
                filter === tab
                  ? tab === 'settled'
                    ? 'bg-gradient-to-b from-emerald-500 to-emerald-700 text-white shadow-sm'
                    : tab === 'pending'
                    ? 'bg-gradient-to-b from-amber-500 to-amber-700 text-white shadow-sm'
                    : 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all'
                ? t.dieselFilterAll
                : tab === 'pending'
                ? t.dieselFilterPending
                : t.dieselFilterSettled}
            </button>
          ))}
        </div>
      </div>

      {/* Diesel Table & Mobile Cards */}
      <div className="bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 border border-amber-200 flex items-center justify-center mx-auto text-amber-700 shadow-sm">
              <Fuel className="w-7 h-7" />
            </div>
            <div className="max-w-sm mx-auto space-y-1.5">
              <h3 className="text-base font-bold text-slate-900">
                {records.length === 0 ? t.dieselEmptyTitle : t.noMatchingRecords}
              </h3>
              <p className="text-sm text-slate-500">
                {records.length === 0 ? t.dieselEmptyHint : t.dieselNoMatchHint}
              </p>
            </div>
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addDieselBtn}</span>
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-100 via-amber-50/40 to-emerald-50/40 border-b border-slate-200 text-xs font-bold text-slate-700">
                    <th className="py-3.5 px-4 text-start">{t.dieselColDate}</th>
                    <th className="py-3.5 px-4 text-start">{t.dieselColStation}</th>
                    <th className="py-3.5 px-4 text-start">{t.dieselColTripRef}</th>
                    <th className="py-3.5 px-4 text-start">{t.dieselColMethod}</th>
                    <th className="py-3.5 px-4 text-end">{t.dieselColTotal}</th>
                    <th className="py-3.5 px-4 text-end">{t.dieselColReceived}</th>
                    <th className="py-3.5 px-4 text-end">{t.dieselColRemaining}</th>
                    <th className="py-3.5 px-4 text-end">{t.dieselColLiters}</th>
                    <th className="py-3.5 px-4 text-start">{t.dieselColStatus}</th>
                    <th className="py-3.5 px-4 text-end">{t.dieselColActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredRecords.map((row) => {
                    const isBusy = busyId === row.id;
                    const isConfirming = confirmDeleteId === row.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => onEdit(row)}
                        className="hover:bg-amber-50/40 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="py-3.5 px-4 max-w-[230px]">
                          <p className="font-semibold text-slate-900 truncate">{row.stationOrRoute}</p>
                          {row.notes && (
                            <p className="text-[11px] text-slate-500 truncate">{row.notes}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {row.deliveryNo ? `#${row.deliveryNo}` : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {methodLabel(row.paymentMethod)}
                        </td>
                        <td className="py-3.5 px-4 text-end font-mono tabular-nums text-slate-900 whitespace-nowrap">
                          {formatSAR(row.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-end font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                          {formatSAR(row.receivedAmount)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-end font-mono tabular-nums font-bold whitespace-nowrap ${
                            row.remainingAmount > 0 ? 'text-amber-700' : 'text-slate-400'
                          }`}
                        >
                          {formatSAR(row.remainingAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-end font-mono tabular-nums text-xs text-sky-700 whitespace-nowrap">
                          {row.totalLiters > 0 || row.receivedLiters > 0
                            ? `${row.receivedLiters.toFixed(1)} / ${row.totalLiters.toFixed(1)} ${t.dieselLitersShort}`
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold ${
                              row.status === 'settled'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-amber-50 border-amber-300 text-amber-800'
                            }`}
                          >
                            {row.status === 'settled' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            {row.status === 'settled' ? t.dieselStatusSettled : t.dieselStatusPending}
                          </span>
                        </td>
                        <td
                          className="py-3.5 px-4 text-end whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            {row.status === 'pending' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickSettle(row)}
                                className="px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
                              >
                                {t.dieselMarkFullBtn}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onEdit(row)}
                              title={t.dieselReceiveMoreBtn}
                              aria-label={t.dieselReceiveMoreBtn}
                              className="p-1.5 text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {isConfirming ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleConfirmDelete(row.id)}
                                className="px-2 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                              >
                                {t.confirmDeleteBtn}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(row.id)}
                                title={t.deleteBtn}
                                aria-label={t.deleteBtn}
                                className="p-1.5 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden p-2.5 space-y-2.5 bg-slate-50/70">
              {filteredRecords.map((row) => {
                const isBusy = busyId === row.id;
                const isConfirming = confirmDeleteId === row.id;
                return (
                  <div
                    key={row.id}
                    onClick={() => onEdit(row)}
                    className="p-3 bg-white border border-slate-200 border-b-4 border-b-slate-300 rounded-2xl shadow-xs space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-600">
                        {row.date}
                        {row.deliveryNo ? ` · #${row.deliveryNo}` : ''} · {methodLabel(row.paymentMethod)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold shrink-0 ${
                          row.status === 'settled'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-300 text-amber-800'
                        }`}
                      >
                        {row.status === 'settled' ? t.dieselStatusSettled : t.dieselStatusPending}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">{row.stationOrRoute}</p>
                      {row.notes && <p className="text-xs text-slate-500 mt-0.5">{row.notes}</p>}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 min-w-0">
                        <span className="text-[10px] text-slate-500 block truncate">{t.dieselColTotal}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 block truncate">
                          {formatSAR(row.totalAmount)}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 min-w-0">
                        <span className="text-[10px] text-emerald-700 block truncate">{t.dieselColReceived}</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700 block truncate">
                          {formatSAR(row.receivedAmount)}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-amber-50/80 border border-amber-200/80 min-w-0">
                        <span className="text-[10px] text-amber-800 block truncate">{t.dieselColRemaining}</span>
                        <span className="font-mono tabular-nums font-bold text-amber-700 block truncate">
                          {formatSAR(row.remainingAmount)}
                        </span>
                      </div>
                    </div>

                    {(row.totalLiters > 0 || row.receivedLiters > 0) && (
                      <p className="text-[11px] font-mono text-sky-700">
                        {t.dieselColLiters}: {row.receivedLiters.toFixed(1)} / {row.totalLiters.toFixed(1)}{' '}
                        {t.dieselLitersShort}
                      </p>
                    )}

                    <div
                      className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {row.status === 'pending' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickSettle(row)}
                          className="px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer"
                        >
                          {t.dieselMarkFullBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(row)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                      >
                        {t.dieselReceiveMoreBtn}
                      </button>
                      {isConfirming ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleConfirmDelete(row.id)}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 rounded-lg cursor-pointer"
                        >
                          {t.confirmDeleteBtn}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(row.id)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg cursor-pointer"
                        >
                          {t.deleteBtn}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  X,
  Save,
  RefreshCw,
  Trash2,
  Loader2,
  Unlock,
  RotateCw,
  Crop,
  Grid3X3,
  Zap,
  Layers,
  Download,
  CheckCircle2,
  Fuel,
} from 'lucide-react';
import {
  DieselAutoSettings,
  DieselPaymentMethod,
  DieselRecord,
  DieselStatus,
  INTERNATIONAL_HUBS,
  PaymentStatus,
  SAUDI_HUBS,
  TripFormValues,
  TripRecord,
  TripScope,
  VALIDATION_BOUNDS,
  formatSAR,
  getTodayDateString,
} from '../types';
import {
  prepareRawScanImage,
  processDocumentScan,
  stitchTwoScansToA4,
} from '../utils/imageProcessor';
import {
  getAttachmentMimeType,
  isPdfDataUrl,
  isPdfFile,
  preparePdfUpload,
  renderPdfPageToImage,
} from '../utils/pdfRenderer';
import { AttachmentPreview } from './AttachmentPreview';
import { CamScannerEditor } from './CamScannerEditor';
import { useLanguage } from '../i18n/LanguageContext';

interface DocumentScannerModalProps {
  isOpen: boolean;
  editingTrip: TripRecord | null;
  initialScanDataUrl: string | null;
  dieselAutoSettings?: DieselAutoSettings;
  linkedDieselRecord?: DieselRecord | null;
  onClose: () => void;
  onSave: (values: TripFormValues, existingTrip: TripRecord | null) => Promise<void>;
  onReopenPaidTrip?: (trip: TripRecord) => Promise<void>;
}

export const DocumentScannerModal: React.FC<DocumentScannerModalProps> = ({
  isOpen,
  editingTrip,
  initialScanDataUrl,
  dieselAutoSettings,
  linkedDieselRecord,
  onClose,
  onSave,
  onReopenPaidTrip,
}) => {
  const { t } = useLanguage();
  const [date, setDate] = useState(getTodayDateString());
  const [offLoadingDate, setOffLoadingDate] = useState('');
  const [deliveryNo, setDeliveryNo] = useState('');
  const [tripFrom, setTripFrom] = useState('');
  const [tripTo, setTripTo] = useState('');
  const [tripScope, setTripScope] = useState<TripScope>('local');
  const [tripAmount, setTripAmount] = useState('');
  const [amountReceived, setAmountReceived] = useState('');
  const [mokhalphaDetails, setMokhalphaDetails] = useState('');
  const [mokhalphaAmount, setMokhalphaAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [deliveryNoteHandedOver, setDeliveryNoteHandedOver] = useState(false);
  const [handoverDate, setHandoverDate] = useState('');
  const [notes, setNotes] = useState('');
  const [autoSyncDiesel, setAutoSyncDiesel] = useState(true);
  const [dieselStation, setDieselStation] = useState('');
  const [dieselAmount, setDieselAmount] = useState('');
  const [dieselReceivedAmount, setDieselReceivedAmount] = useState('0');
  const [dieselLiters, setDieselLiters] = useState('');
  const [dieselReceivedLiters, setDieselReceivedLiters] = useState('0');
  const [dieselPaymentMethod, setDieselPaymentMethod] =
    useState<DieselPaymentMethod>('company_pump');
  const [dieselStatus, setDieselStatus] = useState<DieselStatus>('pending');
  const [dieselManuallyEdited, setDieselManuallyEdited] = useState(false);
  const [scanDataUrl, setScanDataUrl] = useState<string | null>(null);
  const [rawEditUrl, setRawEditUrl] = useState<string | null>(null);
  const [editorInitialStep, setEditorInitialStep] = useState<'crop' | 'enhance'>('crop');
  const [stitchingSecondPage, setStitchingSecondPage] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraGrid, setCameraGrid] = useState(true);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState('');
  const [aiPopulatedResult, setAiPopulatedResult] = useState<{
    categoryLabel: string;
    populatedFields: string[];
    summary: string;
  } | null>(null);
  const [aiHighlightedFields, setAiHighlightedFields] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [reopening, setReopening] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const secondPageInputRef = useRef<HTMLInputElement | null>(null);

  const isPaidTrip = Boolean(editingTrip && editingTrip.paymentStatus === 'paid');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setTorchSupported(false);
    setTorchOn(false);
  };

  const effectiveDieselDefaults: DieselAutoSettings = dieselAutoSettings ?? {
    enabled: true,
    localDefaultAmount: 350,
    localDefaultLiters: 550,
    internationalDefaultAmount: 700,
    internationalDefaultLiters: 1100,
    defaultMethod: 'company_pump',
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    if (editingTrip) {
      const scope: TripScope =
        editingTrip.tripScope === 'international' ? 'international' : 'local';
      setDate(editingTrip.date);
      setOffLoadingDate(editingTrip.offLoadingDate || '');
      setDeliveryNo(editingTrip.deliveryNo);
      setTripFrom(editingTrip.tripFrom);
      setTripTo(editingTrip.tripTo);
      setTripScope(scope);
      setTripAmount(String(editingTrip.tripAmount));
      setAmountReceived(String(editingTrip.amountReceived));
      setMokhalphaDetails(editingTrip.mokhalphaDetails);
      setMokhalphaAmount(editingTrip.mokhalphaAmount ? String(editingTrip.mokhalphaAmount) : '');
      setPaymentStatus(editingTrip.paymentStatus);
      setDeliveryNoteHandedOver(Boolean(editingTrip.deliveryNoteHandedOver));
      setHandoverDate(editingTrip.handoverDate || '');
      setNotes(editingTrip.notes);
      setScanDataUrl(initialScanDataUrl || editingTrip.localScanDataUrl || null);

      if (linkedDieselRecord) {
        setAutoSyncDiesel(true);
        setDieselStation(linkedDieselRecord.stationOrRoute || '');
        setDieselAmount(linkedDieselRecord.totalAmount ? String(linkedDieselRecord.totalAmount) : '');
        setDieselReceivedAmount(String(linkedDieselRecord.receivedAmount ?? 0));
        setDieselLiters(linkedDieselRecord.totalLiters ? String(linkedDieselRecord.totalLiters) : '');
        setDieselReceivedLiters(String(linkedDieselRecord.receivedLiters ?? 0));
        setDieselPaymentMethod(linkedDieselRecord.paymentMethod);
        setDieselStatus(linkedDieselRecord.status);
        setDieselManuallyEdited(true);
      } else {
        setAutoSyncDiesel(false);
        setDieselStation('');
        setDieselAmount(
          String(
            scope === 'international'
              ? effectiveDieselDefaults.internationalDefaultAmount
              : effectiveDieselDefaults.localDefaultAmount
          )
        );
        setDieselReceivedAmount('0');
        setDieselLiters(
          String(
            scope === 'international'
              ? effectiveDieselDefaults.internationalDefaultLiters
              : effectiveDieselDefaults.localDefaultLiters
          )
        );
        setDieselReceivedLiters('0');
        setDieselPaymentMethod(effectiveDieselDefaults.defaultMethod);
        setDieselStatus('pending');
        setDieselManuallyEdited(false);
      }
    } else {
      setDate(getTodayDateString());
      setOffLoadingDate('');
      setDeliveryNo('');
      setTripFrom('');
      setTripTo('');
      setTripScope('local');
      setTripAmount('');
      setAmountReceived('0');
      setMokhalphaDetails('');
      setMokhalphaAmount('');
      setPaymentStatus('unpaid');
      setDeliveryNoteHandedOver(false);
      setHandoverDate('');
      setNotes('');
      setScanDataUrl(null);
      setAutoSyncDiesel(effectiveDieselDefaults.enabled);
      setDieselStation('');
      setDieselAmount(String(effectiveDieselDefaults.localDefaultAmount));
      setDieselReceivedAmount('0');
      setDieselLiters(String(effectiveDieselDefaults.localDefaultLiters));
      setDieselReceivedLiters('0');
      setDieselPaymentMethod(effectiveDieselDefaults.defaultMethod);
      setDieselStatus('pending');
      setDieselManuallyEdited(false);
    }

    setFormError('');
    setExtractNotice('');
    setAiPopulatedResult(null);
    setAiHighlightedFields(new Set());
    setCameraError('');
    setRawEditUrl(null);
    setEditorInitialStep('crop');
    setStitchingSecondPage(false);
  }, [isOpen, editingTrip, initialScanDataUrl]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  if (!isOpen) return null;

  const numericTripAmount = Math.max(0, Number(tripAmount) || 0);
  const numericReceived = Math.max(0, Number(amountReceived) || 0);
  const remainingAmount = Math.max(0, numericTripAmount - numericReceived);
  const numericMokhalpha = Math.max(0, Number(mokhalphaAmount) || 0);
  const numericDieselTotal = Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Math.max(0, Number(dieselAmount) || 0));
  const numericDieselReceived = Math.min(VALIDATION_BOUNDS.maxCurrencyAmount, Math.max(0, Number(dieselReceivedAmount) || 0));
  const remainingDieselAmount =
    dieselStatus === 'settled'
      ? 0
      : Math.max(0, Number((numericDieselTotal - numericDieselReceived).toFixed(2)));

  const startCamera = async (forSecondPage = false) => {
    setCameraError('');
    setStitchingSecondPage(forSecondPage);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
      setTorchSupported(Boolean(caps?.torch));
      setTorchOn(false);
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch (err) {
      setStitchingSecondPage(false);
      setCameraError(
        err instanceof Error
          ? `Camera unavailable (${err.message}). Use Upload Document Photo instead.`
          : 'Camera unavailable. Use Upload Document Photo instead.'
      );
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // Torch constraint unsupported on this device
    }
  };

  const captureFromCamera = async () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1920;
    canvas.height = video.videoHeight || 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();

    const rawUrl = canvas.toDataURL('image/jpeg', 0.94);
    const prepared = await prepareRawScanImage(rawUrl, 0, true);
    setEditorInitialStep('crop');
    setRawEditUrl(prepared.dataUrl);
    setExtractNotice(
      stitchingSecondPage
        ? 'Crop the 2nd page, enhance it, and it will stitch cleanly onto your A4 sheet.'
        : 'Drag the 4 corners to frame your document, then apply Clean HD A4 filters.'
    );
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    forSecondPage = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    setExtractNotice('');
    try {
      if (isPdfFile(file)) {
        if (forSecondPage) {
          const buffer = await file.arrayBuffer();
          const rendered = await renderPdfPageToImage(new Uint8Array(buffer), {
            pageNumber: 1,
            maxWidth: 1600,
            quality: 0.92,
          });
          const prepared = await prepareRawScanImage(rendered.dataUrl, 0, true);
          setStitchingSecondPage(true);
          setEditorInitialStep('crop');
          setRawEditUrl(prepared.dataUrl);
          setExtractNotice(
            'Crop page 1 of the PDF, then enhance to combine both pages on one A4 sheet.'
          );
          return;
        }

        const pdfResult = await preparePdfUpload(file);
        if (pdfResult.isPdf) {
          setStitchingSecondPage(false);
          setRawEditUrl(null);
          setScanDataUrl(pdfResult.dataUrl);
          setExtractNotice(
            `PDF attached (${pdfResult.numPages} page${pdfResult.numPages > 1 ? 's' : ''}).`
          );
          if (!editingTrip || (!tripFrom && !tripTo && !tripAmount)) {
            void extractFromScan(pdfResult.dataUrl, true);
          }
        } else {
          const prepared = await prepareRawScanImage(pdfResult.dataUrl, 0, true);
          setStitchingSecondPage(false);
          setEditorInitialStep('enhance');
          setRawEditUrl(prepared.dataUrl);
          setExtractNotice(
            'Large PDF rendered to A4 HD image for cloud storage. Apply Clean HD filter or save directly.'
          );
        }
        return;
      }

      const prepared = await prepareRawScanImage(file, 0, true);
      setStitchingSecondPage(forSecondPage);
      setEditorInitialStep('crop');
      setRawEditUrl(prepared.dataUrl);
      setExtractNotice(
        forSecondPage
          ? 'Crop the 2nd photo, then enhance to combine both pages on one A4 sheet.'
          : 'Drag the 4 corners to crop, then select Magic Color, Super Clean, or Ultra HD.'
      );
    } catch (err) {
      setStitchingSecondPage(false);
      setCameraError(err instanceof Error ? err.message : 'Unable to process selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConvertPdfToHdScan = async () => {
    if (!scanDataUrl || !isPdfDataUrl(scanDataUrl)) return;
    setCameraError('');
    try {
      const rendered = await renderPdfPageToImage(scanDataUrl, {
        pageNumber: 1,
        maxWidth: 1600,
        quality: 0.92,
      });
      const prepared = await prepareRawScanImage(rendered.dataUrl, 0, true);
      setStitchingSecondPage(false);
      setEditorInitialStep('enhance');
      setRawEditUrl(prepared.dataUrl);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Unable to convert PDF to HD scan.');
    }
  };

  const handleRotateScan = async () => {
    if (!scanDataUrl || isPdfDataUrl(scanDataUrl)) return;
    try {
      const { dataUrl } = await processDocumentScan(scanDataUrl, false, 90, false);
      setScanDataUrl(dataUrl);
    } catch {
      // Ignore rotation failure
    }
  };

  const handleDownloadCurrentScan = () => {
    if (!scanDataUrl) return;
    const isPdf = isPdfDataUrl(scanDataUrl);
    const link = document.createElement('a');
    link.href = scanDataUrl;
    link.download = `Waybill_${deliveryNo.trim() || 'Scan'}.${isPdf ? 'pdf' : 'jpg'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const extractFromScan = async (overrideDataUrl?: string, isAuto = false) => {
    const targetUrl = overrideDataUrl || scanDataUrl;
    if (!targetUrl) return;

    setExtracting(true);
    setExtractNotice(
      isAuto
        ? 'Parsing scanned document with Gemini AI...'
        : 'Re-analyzing scanned document with Gemini AI...'
    );
    setAiPopulatedResult(null);
    setFormError('');

    try {
      const response = await fetch('/api/scan/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: targetUrl,
          mimeType: getAttachmentMimeType(targetUrl),
        }),
      });

      const payload = (await response.json()) as {
        extracted?: {
          documentCategory?: string;
          tripScope?: string;
          date?: string;
          offLoadingDate?: string;
          deliveryNo?: string;
          tripFrom?: string;
          tripTo?: string;
          tripAmount?: number;
          amountReceived?: number;
          mokhalphaDetails?: string;
          mokhalphaAmount?: number;
          notes?: string;
        };
        error?: string;
      };

      if (!response.ok || !payload.extracted) {
        throw new Error(payload.error || 'Could not read document details.');
      }

      const ext = payload.extracted;
      const populatedFields: string[] = [];
      const highlighted = new Set<string>();
      const detailParts: string[] = [];

      if (ext.date && VALIDATION_BOUNDS.datePattern.test(ext.date)) {
        setDate(ext.date);
        populatedFields.push('Date of Loading');
        highlighted.add('date');
      }
      if (ext.offLoadingDate && VALIDATION_BOUNDS.datePattern.test(ext.offLoadingDate)) {
        setOffLoadingDate(ext.offLoadingDate);
        populatedFields.push('Date of Unloading');
        highlighted.add('offLoadingDate');
      }
      if (ext.deliveryNo && ext.deliveryNo.trim()) {
        const cleanDel = ext.deliveryNo.trim().slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength);
        setDeliveryNo(cleanDel);
        populatedFields.push('Delivery No.');
        highlighted.add('deliveryNo');
      }
      if (ext.tripScope === 'international' || ext.tripScope === 'local') {
        setTripScope(ext.tripScope);
        if (!dieselManuallyEdited) {
          setDieselAmount(
            String(
              ext.tripScope === 'international'
                ? effectiveDieselDefaults.internationalDefaultAmount
                : effectiveDieselDefaults.localDefaultAmount
            )
          );
          setDieselLiters(
            String(
              ext.tripScope === 'international'
                ? effectiveDieselDefaults.internationalDefaultLiters
                : effectiveDieselDefaults.localDefaultLiters
            )
          );
        }
        populatedFields.push(t.colScope);
        highlighted.add('tripScope');
        detailParts.push(
          ext.tripScope === 'international' ? t.scopeInternational : t.scopeLocal
        );
      }
      if (ext.tripFrom && ext.tripFrom.trim()) {
        const cleanFrom = ext.tripFrom.trim().slice(0, VALIDATION_BOUNDS.cityMaxLength);
        setTripFrom(cleanFrom);
        populatedFields.push('Trip From');
        highlighted.add('tripFrom');
        detailParts.push(`Trip From: ${cleanFrom}`);
      }
      if (ext.tripTo && ext.tripTo.trim()) {
        const cleanTo = ext.tripTo.trim().slice(0, VALIDATION_BOUNDS.cityMaxLength);
        setTripTo(cleanTo);
        populatedFields.push('Trip To');
        highlighted.add('tripTo');
        detailParts.push(`Trip To: ${cleanTo}`);
      }
      if (typeof ext.tripAmount === 'number' && ext.tripAmount > 0) {
        setTripAmount(String(ext.tripAmount));
        populatedFields.push('Trip Amount');
        highlighted.add('tripAmount');
        detailParts.push(`Trip Amount: SAR ${formatSAR(ext.tripAmount)}`);
      }
      if (typeof ext.amountReceived === 'number' && ext.amountReceived > 0) {
        setAmountReceived(String(ext.amountReceived));
        populatedFields.push('Amount Received');
      }
      if (ext.mokhalphaDetails && ext.mokhalphaDetails.trim()) {
        setMokhalphaDetails(
          ext.mokhalphaDetails.trim().slice(0, VALIDATION_BOUNDS.mokhalphaDetailsMaxLength)
        );
        populatedFields.push('Mokhalpha Details');
      }
      if (typeof ext.mokhalphaAmount === 'number' && ext.mokhalphaAmount > 0) {
        setMokhalphaAmount(String(ext.mokhalphaAmount));
        populatedFields.push('Mokhalpha Fine');
      }
      if (ext.notes && ext.notes.trim()) {
        setNotes(ext.notes.trim().slice(0, VALIDATION_BOUNDS.notesMaxLength));
      }

      const totalVal = typeof ext.tripAmount === 'number' ? ext.tripAmount : 0;
      const recvVal = typeof ext.amountReceived === 'number' ? ext.amountReceived : 0;
      if (totalVal > 0 && recvVal >= totalVal) {
        setPaymentStatus('paid');
      }

      const categoryMap: Record<string, string> = {
        delivery_note: 'Delivery Note',
        mokhalpha_violation: 'Mokhalpha Violation',
        payment_receipt: 'Payment Receipt',
        other: 'Scanned Document',
      };
      const categoryLabel =
        categoryMap[String(ext.documentCategory || 'delivery_note')] || 'Delivery Note';

      setAiHighlightedFields(highlighted);

      if (populatedFields.length > 0) {
        const summaryText =
          detailParts.length > 0
            ? `${detailParts.join(' · ')}. Verify fields before saving.`
            : `Populated ${populatedFields.join(', ')}. Verify fields before saving.`;
        setAiPopulatedResult({
          categoryLabel,
          populatedFields,
          summary: summaryText,
        });
        setExtractNotice(`AI (${categoryLabel}): Populated ${populatedFields.join(', ')}.`);
      } else {
        setAiPopulatedResult({
          categoryLabel,
          populatedFields: [],
          summary: 'No route or trip amount text detected on this image. Please fill fields manually.',
        });
        setExtractNotice(
          `Analyzed as ${categoryLabel}, but no Trip From, Trip To, or Trip Amount was readable.`
        );
      }
    } catch (err) {
      setExtractNotice(
        err instanceof Error ? err.message : 'Auto-fill unavailable. Enter fields manually.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleStatusChange = (next: PaymentStatus) => {
    setPaymentStatus(next);
    if (next === 'paid' && numericTripAmount > 0 && numericReceived < numericTripAmount) {
      setAmountReceived(String(numericTripAmount));
    }
  };

  const handleUnlockPaidTrip = async () => {
    if (!editingTrip || !onReopenPaidTrip) return;
    setReopening(true);
    try {
      await onReopenPaidTrip(editingTrip);
    } finally {
      setReopening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanDelivery = deliveryNo.trim().slice(0, VALIDATION_BOUNDS.deliveryNoMaxLength);
    const cleanFrom = tripFrom.trim().slice(0, VALIDATION_BOUNDS.cityMaxLength);
    const cleanTo = tripTo.trim().slice(0, VALIDATION_BOUNDS.cityMaxLength);

    if (!VALIDATION_BOUNDS.datePattern.test(date)) {
      setFormError('Please select a valid Date of Loading (YYYY-MM-DD).');
      return;
    }
    if (offLoadingDate && !VALIDATION_BOUNDS.datePattern.test(offLoadingDate)) {
      setFormError('Please select a valid Date of Unloading (YYYY-MM-DD).');
      return;
    }
    if (handoverDate && !VALIDATION_BOUNDS.datePattern.test(handoverDate)) {
      setFormError('Please select a valid Handover Date (YYYY-MM-DD).');
      return;
    }
    if (!cleanDelivery) {
      setFormError('Delivery No. / Waybill number is required.');
      return;
    }
    if (!cleanFrom || !cleanTo) {
      setFormError('Both Trip From and Trip To locations are required.');
      return;
    }
    if (
      numericTripAmount > VALIDATION_BOUNDS.maxCurrencyAmount ||
      numericReceived > VALIDATION_BOUNDS.maxCurrencyAmount ||
      numericMokhalpha > VALIDATION_BOUNDS.maxCurrencyAmount
    ) {
      setFormError('Amount exceeds maximum allowed limit.');
      return;
    }

    const cleanHandoverDate = deliveryNoteHandedOver
      ? handoverDate || getTodayDateString()
      : '';

    setSaving(true);
    try {
      const numericDieselAmount = Math.min(
        VALIDATION_BOUNDS.maxCurrencyAmount,
        Math.max(0, Number(dieselAmount) || 0)
      );
      const numericDieselRec = Math.min(
        VALIDATION_BOUNDS.maxCurrencyAmount,
        Math.max(0, Number(dieselReceivedAmount) || 0)
      );
      const numericDieselLiters = Math.min(
        VALIDATION_BOUNDS.maxLiters,
        Math.max(0, Number(dieselLiters) || 0)
      );
      const numericDieselRecLiters = Math.min(
        VALIDATION_BOUNDS.maxLiters,
        Math.max(0, Number(dieselReceivedLiters) || 0)
      );
      const resolvedDieselReceived =
        dieselStatus === 'settled' && numericDieselAmount > 0 && numericDieselRec < numericDieselAmount
          ? numericDieselAmount
          : numericDieselRec;
      const resolvedDieselRecLiters =
        dieselStatus === 'settled' && numericDieselLiters > 0 && numericDieselRecLiters < numericDieselLiters
          ? numericDieselLiters
          : numericDieselRecLiters;

      await onSave(
        {
          date,
          offLoadingDate,
          deliveryNo: cleanDelivery,
          tripFrom: cleanFrom,
          tripTo: cleanTo,
          tripScope,
          tripAmount: numericTripAmount,
          amountReceived: numericReceived,
          mokhalphaDetails: mokhalphaDetails
            .trim()
            .slice(0, VALIDATION_BOUNDS.mokhalphaDetailsMaxLength),
          mokhalphaAmount: numericMokhalpha,
          paymentStatus,
          deliveryNoteHandedOver,
          handoverDate: cleanHandoverDate,
          notes: notes.trim().slice(0, VALIDATION_BOUNDS.notesMaxLength),
          scanDataUrl,
          autoSyncDiesel,
          dieselStation: dieselStation.trim().slice(0, VALIDATION_BOUNDS.stationMaxLength),
          dieselAmount: numericDieselAmount,
          dieselReceivedAmount: resolvedDieselReceived,
          dieselLiters: numericDieselLiters,
          dieselReceivedLiters: resolvedDieselRecLiters,
          dieselPaymentMethod,
          dieselStatus,
        },
        editingTrip
      );
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save trip record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-xl overflow-hidden my-auto max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <h2 id="scanner-modal-title" className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {editingTrip ? `${t.modalEditTitle} #${editingTrip.deliveryNo}` : t.modalNewTitle}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-2">
              {t.modalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner modal"
            className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* Left Column: Document Scanner */}
            <div className="lg:col-span-5 p-4 sm:p-6 space-y-3.5 sm:space-y-4 bg-slate-50/70">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t.camScannerHeading}
                </h3>
                {scanDataUrl && !rawEditUrl && (
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {isPdfDataUrl(scanDataUrl) ? (
                      <button
                        type="button"
                        onClick={() => void handleConvertPdfToHdScan()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {t.convertToHdScan}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setStitchingSecondPage(false);
                            setEditorInitialStep('enhance');
                            setRawEditUrl(scanDataUrl);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {t.btnCleanHd}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStitchingSecondPage(false);
                            setEditorInitialStep('crop');
                            setRawEditUrl(scanDataUrl);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          {t.btnCrop}
                        </button>
                        <button
                          type="button"
                          onClick={() => secondPageInputRef.current?.click()}
                          title="Stitch a 2nd photo or PDF page onto the same A4 page"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          {t.btnSecondPage}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRotateScan()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleDownloadCurrentScan}
                      title={isPdfDataUrl(scanDataUrl) ? 'Download PDF document' : 'Download A4 scan JPEG'}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanDataUrl(null)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* CamScanner Studio / A4 Camera / Upload Frame */}
              {rawEditUrl ? (
                <CamScannerEditor
                  rawImageUrl={rawEditUrl}
                  initialStep={editorInitialStep}
                  onCancel={() => {
                    setRawEditUrl(null);
                    setStitchingSecondPage(false);
                  }}
                  onApply={(processedA4DataUrl) => {
                    if (stitchingSecondPage && scanDataUrl) {
                      void stitchTwoScansToA4(scanDataUrl, processedA4DataUrl, 'hd').then(
                        (stitched) => {
                          setScanDataUrl(stitched.dataUrl);
                          setRawEditUrl(null);
                          setStitchingSecondPage(false);
                          void extractFromScan(stitched.dataUrl, true);
                        }
                      );
                    } else {
                      setScanDataUrl(processedA4DataUrl);
                      setRawEditUrl(null);
                      if (!editingTrip || (!tripFrom && !tripTo && !tripAmount)) {
                        void extractFromScan(processedA4DataUrl, true);
                      } else {
                        setExtractNotice(
                          'Clean HD A4 scan updated. Click Auto-Fill Fields from Scan to re-parse.'
                        );
                      }
                    }
                  }}
                />
              ) : (
                <div className="border border-slate-200 bg-white rounded-lg overflow-hidden">
                  {cameraActive ? (
                    <div className="relative bg-slate-950">
                      <div className="relative aspect-[210/297] max-h-[380px] mx-auto overflow-hidden">
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-4 border-2 border-dashed border-emerald-400/75 rounded pointer-events-none" />
                        {cameraGrid && (
                          <div className="absolute inset-4 grid grid-cols-3 grid-rows-3 pointer-events-none">
                            {Array.from({ length: 9 }).map((_, idx) => (
                              <div
                                key={idx}
                                className="border border-white/20"
                              />
                            ))}
                          </div>
                        )}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCameraGrid((g) => !g)}
                            title="Toggle framing grid"
                            className={`p-1.5 rounded-md text-xs cursor-pointer ${
                              cameraGrid
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900/75 text-slate-200'
                            }`}
                          >
                            <Grid3X3 className="w-3.5 h-3.5" />
                          </button>
                          {torchSupported && (
                            <button
                              type="button"
                              onClick={() => void toggleTorch()}
                              title="Toggle camera flash"
                              className={`p-1.5 rounded-md text-xs cursor-pointer ${
                                torchOn
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-900/75 text-slate-200'
                              }`}
                            >
                              <Zap className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="p-3 bg-slate-900 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg hover:bg-slate-700 cursor-pointer"
                        >
                          {t.cancelCamera}
                        </button>
                        <button
                          type="button"
                          onClick={captureFromCamera}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer"
                        >
                          <Camera className="w-4 h-4" />
                          {stitchingSecondPage ? t.captureSecondPage : t.captureDocument}
                        </button>
                      </div>
                    </div>
                  ) : scanDataUrl ? (
                    <div className="bg-slate-100 p-2.5 sm:p-3 flex justify-center">
                      <div className="aspect-[210/297] h-[250px] sm:h-[340px] bg-white border border-slate-300 shadow-sm overflow-hidden">
                        <AttachmentPreview
                          src={scanDataUrl}
                          alt="A4 portrait auto-fitted waybill or mokhalpha document"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="aspect-[210/297] max-h-[250px] sm:max-h-[340px] mx-auto flex flex-col items-center justify-center p-4 sm:p-6 text-center space-y-2.5 sm:space-y-3">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                        <Camera className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-slate-900">
                          {t.camHdTitle}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
                          {t.camHdDesc}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Scanner Controls */}
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => void startCamera(false)}
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer min-w-0"
                >
                  <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600 shrink-0" />
                  <span className="truncate">{scanDataUrl ? t.rescanCamera : t.openCamera}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer min-w-0"
                >
                  <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600 shrink-0" />
                  <span className="truncate">{t.uploadPhoto}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => void handleFileUpload(e, false)}
                  className="hidden"
                />
                <input
                  ref={secondPageInputRef}
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => void handleFileUpload(e, true)}
                  className="hidden"
                />
              </div>

              {scanDataUrl && (
                <button
                  type="button"
                  disabled={extracting}
                  onClick={() => void extractFromScan(undefined, false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {extracting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span className="truncate">{t.autoCategorizingBtn}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t.autoFillBtn}</span>
                    </>
                  )}
                </button>
              )}

              {cameraError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {cameraError}
                </p>
              )}
              {extractNotice && (
                <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5">
                  {extractNotice}
                </p>
              )}
            </div>

            {/* Right Column: Trip & Payment Ledger Fields */}
            <div className="lg:col-span-7 p-4 sm:p-6 space-y-4 sm:space-y-5">
              {isPaidTrip && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <p className="text-xs font-medium text-emerald-900">
                    Marked as Paid — all fields remain editable if you need corrections.
                  </p>
                  {onReopenPaidTrip && (
                    <button
                      type="button"
                      disabled={reopening}
                      onClick={handleUnlockPaidTrip}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-900 bg-white border border-emerald-300 rounded-lg hover:bg-emerald-100 shrink-0 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      {reopening ? t.unlockingBtn : t.unlockTripBtn}
                    </button>
                  )}
                </div>
              )}

              {extracting && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2.5 p-3 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg"
                >
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
                  <span>
                    {t.aiAnalyzingBanner}
                  </span>
                </div>
              )}

              {!extracting && aiPopulatedResult && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start justify-between gap-3 p-3 text-xs bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-950"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-emerald-900">
                        {aiPopulatedResult.categoryLabel}
                        <span aria-hidden="true"> · </span>
                        {aiPopulatedResult.populatedFields.length > 0
                          ? `Auto-populated ${aiPopulatedResult.populatedFields.join(', ')}`
                          : 'Scan analyzed'}
                      </p>
                      <p className="text-emerald-800 break-words">
                        {aiPopulatedResult.summary}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiPopulatedResult(null)}
                    aria-label="Dismiss AI auto-fill notification"
                    className="p-1 text-emerald-700 hover:text-emerald-950 rounded cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {formError && (
                <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="tripDate" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldDate}
                    {aiHighlightedFields.has('date') && (
                      <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                    )}
                  </label>
                  <input
                    id="tripDate"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setAiHighlightedFields((prev) => {
                        const next = new Set(prev);
                        next.delete('date');
                        return next;
                      });
                    }}
                    className={`w-full px-3 py-2.5 text-sm font-mono bg-white border rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 ${
                      aiHighlightedFields.has('date')
                        ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="offLoadingDate" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldOffLoadingDate}
                    {aiHighlightedFields.has('offLoadingDate') && (
                      <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                    )}
                  </label>
                  <input
                    id="offLoadingDate"
                    type="date"
                    value={offLoadingDate}
                    onChange={(e) => {
                      setOffLoadingDate(e.target.value);
                      setAiHighlightedFields((prev) => {
                        const next = new Set(prev);
                        next.delete('offLoadingDate');
                        return next;
                      });
                    }}
                    className={`w-full px-3 py-2.5 text-sm font-mono bg-white border rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 ${
                      aiHighlightedFields.has('offLoadingDate')
                        ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="deliveryNo" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldDeliveryNo}
                    {aiHighlightedFields.has('deliveryNo') && (
                      <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                    )}
                  </label>
                  <input
                    id="deliveryNo"
                    type="text"
                    required
                    maxLength={VALIDATION_BOUNDS.deliveryNoMaxLength}
                    value={deliveryNo}
                    onChange={(e) => {
                      setDeliveryNo(e.target.value);
                      setAiHighlightedFields((prev) => {
                        const next = new Set(prev);
                        next.delete('deliveryNo');
                        return next;
                      });
                    }}
                    placeholder="e.g. DN-2026-4419"
                    className={`w-full px-3 py-2.5 text-sm font-mono bg-white border rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 ${
                      aiHighlightedFields.has('deliveryNo')
                        ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* Trip Scope: Local (KSA) vs International */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <span className="block text-xs font-semibold text-slate-800">
                      {t.fieldTripScope}
                      {aiHighlightedFields.has('tripScope') && (
                        <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                      )}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      {tripScope === 'international'
                        ? t.tripScopeInternationalHint
                        : t.tripScopeLocalHint}
                    </span>
                  </div>
                  <div className="inline-flex items-center p-1 bg-slate-200/80 rounded-lg border border-slate-300/70 self-start shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setTripScope('local');
                        if (!dieselManuallyEdited) {
                          setDieselAmount(String(effectiveDieselDefaults.localDefaultAmount));
                          setDieselLiters(String(effectiveDieselDefaults.localDefaultLiters));
                        }
                        setAiHighlightedFields((prev) => {
                          const next = new Set(prev);
                          next.delete('tripScope');
                          return next;
                        });
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-60 ${
                        tripScope === 'local'
                          ? 'bg-white text-emerald-800 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.scopeLocal}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTripScope('international');
                        if (!dieselManuallyEdited) {
                          setDieselAmount(String(effectiveDieselDefaults.internationalDefaultAmount));
                          setDieselLiters(String(effectiveDieselDefaults.internationalDefaultLiters));
                        }
                        setAiHighlightedFields((prev) => {
                          const next = new Set(prev);
                          next.delete('tripScope');
                          return next;
                        });
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-60 ${
                        tripScope === 'international'
                          ? 'bg-white text-indigo-800 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.scopeInternational}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tripFrom" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldTripFrom}
                    {aiHighlightedFields.has('tripFrom') && (
                      <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                    )}
                  </label>
                  <input
                    id="tripFrom"
                    list="trip-hubs-list"
                    type="text"
                    required
                    maxLength={VALIDATION_BOUNDS.cityMaxLength}
                    value={tripFrom}
                    onChange={(e) => {
                      setTripFrom(e.target.value);
                      setAiHighlightedFields((prev) => {
                        const next = new Set(prev);
                        next.delete('tripFrom');
                        return next;
                      });
                    }}
                    placeholder="e.g. Dammam"
                    className={`w-full px-3 py-2.5 text-sm bg-white border rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 ${
                      aiHighlightedFields.has('tripFrom')
                        ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="tripTo" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldTripTo}
                    {aiHighlightedFields.has('tripTo') && (
                      <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                    )}
                  </label>
                  <input
                    id="tripTo"
                    list="trip-hubs-list"
                    type="text"
                    required
                    maxLength={VALIDATION_BOUNDS.cityMaxLength}
                    value={tripTo}
                    onChange={(e) => {
                      setTripTo(e.target.value);
                      setAiHighlightedFields((prev) => {
                        const next = new Set(prev);
                        next.delete('tripTo');
                        return next;
                      });
                    }}
                    placeholder={tripScope === 'international' ? 'e.g. Dubai (UAE)' : 'e.g. Riyadh'}
                    className={`w-full px-3 py-2.5 text-sm bg-white border rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 ${
                      aiHighlightedFields.has('tripTo')
                        ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <datalist id="trip-hubs-list">
                  {SAUDI_HUBS.map((city) => (
                    <option key={city} value={city} />
                  ))}
                  {tripScope === 'international' &&
                    INTERNATIONAL_HUBS.map((hub) => <option key={hub} value={hub} />)}
                </datalist>
              </div>

              {/* Financial Amounts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="tripAmount" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldTripAmount}
                    {aiHighlightedFields.has('tripAmount') && (
                      <span className="text-emerald-700 font-normal"> · {t.aiFilledTag}</span>
                    )}
                  </label>
                  <input
                    id="tripAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={tripAmount}
                    onChange={(e) => {
                      setTripAmount(e.target.value);
                      setAiHighlightedFields((prev) => {
                        const next = new Set(prev);
                        next.delete('tripAmount');
                        return next;
                      });
                    }}
                    placeholder="0.00"
                    className={`w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 ${
                      aiHighlightedFields.has('tripAmount')
                        ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                        : 'border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="amountReceived" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldAmountReceived}
                  </label>
                  <input
                    id="amountReceived"
                    type="number"
                    min="0"
                    step="0.01"
                    value={amountReceived}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAmountReceived(val);
                      const num = Number(val) || 0;
                      if (numericTripAmount > 0 && num >= numericTripAmount) {
                        setPaymentStatus('paid');
                      } else if (num < numericTripAmount) {
                        setPaymentStatus('unpaid');
                      }
                    }}
                    placeholder="0.00"
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldRemainingDept}
                  </span>
                  <div className="px-3 py-2.5 text-sm font-mono font-semibold tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-amber-700">
                    SAR {formatSAR(remainingAmount)}
                  </div>
                </div>
              </div>

              {/* Payment Status Segmented Control */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div>
                  <span className="text-xs font-medium text-slate-700 block">{t.paymentStatusLabel}</span>
                  <span className="text-xs text-slate-500">
                    {t.paymentStatusHint}
                  </span>
                </div>
                <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
                  <button
                    type="button"
                    onClick={() => handleStatusChange('unpaid')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      paymentStatus === 'unpaid'
                        ? 'bg-white text-red-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.statusUnpaid}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('paid')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      paymentStatus === 'paid'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.statusPaid}
                  </button>
                </div>
              </div>

              {/* Delivery Note Handover to Transport Dept */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <label className="inline-flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={deliveryNoteHandedOver}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDeliveryNoteHandedOver(checked);
                        if (checked && !handoverDate) {
                          setHandoverDate(getTodayDateString());
                        }
                      }}
                      className="mt-0.5 w-4 h-4 accent-emerald-700 rounded cursor-pointer shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-900">
                        {t.markHandoverLabel}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {t.markHandoverHint}
                      </span>
                    </span>
                  </label>

                  {deliveryNoteHandedOver && (
                    <div className="sm:w-44 shrink-0">
                      <label htmlFor="handoverDateInput" className="block text-[11px] font-medium text-slate-600 mb-1">
                        {t.handoverDateLabel}
                      </label>
                      <input
                        id="handoverDateInput"
                        type="date"
                        value={handoverDate}
                        onChange={(e) => setHandoverDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-emerald-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Auto-Update Diesel Allowance & Status for This Trip */}
              <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="inline-flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoSyncDiesel}
                      onChange={(e) => setAutoSyncDiesel(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-amber-600 rounded cursor-pointer shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <Fuel className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{t.tripDieselSectionTitle}</span>
                      </span>
                      <span className="block text-[11px] text-slate-600">
                        {t.tripDieselAutoHint}
                      </span>
                    </span>
                  </label>

                  {autoSyncDiesel && (
                    <div className="inline-flex items-center p-0.5 bg-amber-100/90 rounded-lg border border-amber-200 self-start shrink-0">
                      <button
                        type="button"
                        onClick={() => setDieselStatus('pending')}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                          dieselStatus === 'pending'
                            ? 'bg-white text-amber-800 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.dieselStatusPending}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDieselStatus('settled');
                          if (numericDieselTotal > 0 && numericDieselReceived < numericDieselTotal) {
                            setDieselReceivedAmount(String(numericDieselTotal));
                          }
                          const litTotal = Math.max(0, Number(dieselLiters) || 0);
                          const litRec = Math.max(0, Number(dieselReceivedLiters) || 0);
                          if (litTotal > 0 && litRec < litTotal) {
                            setDieselReceivedLiters(String(litTotal));
                          }
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                          dieselStatus === 'settled'
                            ? 'bg-white text-emerald-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.dieselStatusSettled}
                      </button>
                    </div>
                  )}
                </div>

                {autoSyncDiesel && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label htmlFor="tripDieselAmount" className="block text-[11px] font-medium text-slate-700 mb-1">
                          {t.tripDieselAmountLabel}
                        </label>
                        <input
                          id="tripDieselAmount"
                          type="number"
                          min="0"
                          step="0.01"
                          value={dieselAmount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDieselAmount(val);
                            setDieselManuallyEdited(true);
                            const tAmt = Math.max(0, Number(val) || 0);
                            if (tAmt > 0 && numericDieselReceived >= tAmt) {
                              setDieselStatus('settled');
                            } else if (numericDieselReceived < tAmt && dieselStatus === 'settled') {
                              setDieselStatus('pending');
                            }
                          }}
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100"
                        />
                      </div>

                      <div>
                        <label htmlFor="tripDieselReceived" className="block text-[11px] font-medium text-slate-700 mb-1">
                          {t.tripDieselReceivedLabel}
                        </label>
                        <input
                          id="tripDieselReceived"
                          type="number"
                          min="0"
                          step="0.01"
                          value={dieselReceivedAmount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDieselReceivedAmount(val);
                            setDieselManuallyEdited(true);
                            const rAmt = Math.max(0, Number(val) || 0);
                            if (numericDieselTotal > 0 && rAmt >= numericDieselTotal) {
                              setDieselStatus('settled');
                            } else if (rAmt < numericDieselTotal) {
                              setDieselStatus('pending');
                            }
                          }}
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100"
                        />
                      </div>

                      <div>
                        <span className="block text-[11px] font-medium text-slate-700 mb-1">
                          {t.tripDieselRemainingLabel}
                        </span>
                        <div
                          className={`px-2.5 py-1.5 text-xs font-mono font-semibold tabular-nums bg-white border rounded-lg ${
                            remainingDieselAmount > 0
                              ? 'border-amber-300 text-amber-700'
                              : 'border-emerald-200 text-emerald-700'
                          }`}
                        >
                          SAR {formatSAR(remainingDieselAmount)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label htmlFor="tripDieselLiters" className="block text-[11px] font-medium text-slate-700 mb-1">
                          {t.tripDieselLitersLabel}
                        </label>
                        <input
                          id="tripDieselLiters"
                          type="number"
                          min="0"
                          step="0.1"
                          value={dieselLiters}
                          onChange={(e) => {
                            setDieselLiters(e.target.value);
                            setDieselManuallyEdited(true);
                          }}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100"
                        />
                      </div>

                      <div>
                        <label htmlFor="tripDieselRecLiters" className="block text-[11px] font-medium text-slate-700 mb-1">
                          {t.tripDieselReceivedLitersLabel}
                        </label>
                        <input
                          id="tripDieselRecLiters"
                          type="number"
                          min="0"
                          step="0.1"
                          value={dieselReceivedLiters}
                          onChange={(e) => {
                            setDieselReceivedLiters(e.target.value);
                            setDieselManuallyEdited(true);
                          }}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100"
                        />
                      </div>

                      <div>
                        <label htmlFor="tripDieselMethod" className="block text-[11px] font-medium text-slate-700 mb-1">
                          {t.dieselFieldMethod}
                        </label>
                        <select
                          id="tripDieselMethod"
                          value={dieselPaymentMethod}
                          onChange={(e) => {
                            setDieselPaymentMethod(e.target.value as DieselPaymentMethod);
                            setDieselManuallyEdited(true);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100"
                        >
                          <option value="company_pump">{t.dieselMethodCompanyPump}</option>
                          <option value="cash">{t.dieselMethodCash}</option>
                          <option value="card">{t.dieselMethodCard}</option>
                          <option value="pocket">{t.dieselMethodPocket}</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="tripDieselStation" className="block text-[11px] font-medium text-slate-700 mb-1">
                        {t.tripDieselStationLabel}
                      </label>
                      <input
                        id="tripDieselStation"
                        type="text"
                        maxLength={VALIDATION_BOUNDS.stationMaxLength}
                        value={dieselStation}
                        onChange={(e) => setDieselStation(e.target.value)}
                        placeholder={
                          tripFrom && tripTo ? `${tripFrom} → ${tripTo}` : 'e.g. Aldrees Pump / Route'
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Mokhalpha Details */}
              <div className="pt-2 border-t border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="mokhalphaDetails" className="block text-xs font-medium text-slate-700 mb-1.5">
                      {t.fieldMokhalphaDetails}
                    </label>
                    <input
                      id="mokhalphaDetails"
                      type="text"
                      maxLength={VALIDATION_BOUNDS.mokhalphaDetailsMaxLength}
                      value={mokhalphaDetails}
                      onChange={(e) => setMokhalphaDetails(e.target.value)}
                      placeholder="e.g. Weighbridge overload / Speed radar #8821"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="mokhalphaAmount" className="block text-xs font-medium text-slate-700 mb-1.5">
                      {t.fieldMokhalphaAmount}
                    </label>
                    <input
                      id="mokhalphaAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={mokhalphaAmount}
                      onChange={(e) => setMokhalphaAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="tripNotes" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.fieldNotes}
                  </label>
                  <input
                    id="tripNotes"
                    type="text"
                    maxLength={VALIDATION_BOUNDS.notesMaxLength}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Cargo type, gate pass number, or transport dept. contact"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
            <div className="text-xs text-slate-500 hidden sm:flex items-center gap-3">
              <span>
                {t.tripLabelShort}: <strong className="font-mono text-slate-900">SAR {formatSAR(remainingAmount)}</strong>
              </span>
              {autoSyncDiesel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.dieselLabelShort}: <strong className="font-mono text-amber-700">SAR {formatSAR(remainingDieselAmount)}</strong>
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 sm:gap-3 ms-auto w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {t.btnCancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                    <span>{t.btnSaving}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 shrink-0" />
                    <span>{editingTrip ? t.btnSaveChanges : t.btnSaveTripScan}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

import { jsPDF } from 'jspdf';
import { DriverProfile, TripRecord, formatSAR } from '../types';
import { isPdfDataUrl, renderPdfPageToImage } from './pdfRenderer';

export interface ReportSummary {
  totalTrips: number;
  localCount: number;
  internationalCount: number;
  paidCount: number;
  unpaidCount: number;
  handedOverCount: number;
  pendingHandoverCount: number;
  totalTripAmount: number;
  totalReceived: number;
  totalRemaining: number;
  totalMokhalpha: number;
  paidAmountTotal: number;
  unpaidBalanceTotal: number;
}

export function computeReportSummary(trips: TripRecord[]): ReportSummary {
  return trips.reduce<ReportSummary>(
    (acc, t) => {
      acc.totalTrips += 1;
      acc.totalTripAmount += t.tripAmount;
      acc.totalReceived += t.amountReceived;
      acc.totalRemaining += t.remainingAmount;
      acc.totalMokhalpha += t.mokhalphaAmount;
      if (t.tripScope === 'international') {
        acc.internationalCount += 1;
      } else {
        acc.localCount += 1;
      }
      if (t.paymentStatus === 'paid') {
        acc.paidCount += 1;
        acc.paidAmountTotal += t.tripAmount;
      } else {
        acc.unpaidCount += 1;
        acc.unpaidBalanceTotal += t.remainingAmount;
      }
      if (t.deliveryNoteHandedOver) {
        acc.handedOverCount += 1;
      } else {
        acc.pendingHandoverCount += 1;
      }
      return acc;
    },
    {
      totalTrips: 0,
      localCount: 0,
      internationalCount: 0,
      paidCount: 0,
      unpaidCount: 0,
      handedOverCount: 0,
      pendingHandoverCount: 0,
      totalTripAmount: 0,
      totalReceived: 0,
      totalRemaining: 0,
      totalMokhalpha: 0,
      paidAmountTotal: 0,
      unpaidBalanceTotal: 0,
    }
  );
}

export function buildShareSummaryText(
  trips: TripRecord[],
  profile: DriverProfile | null,
  filterLabel: string
): string {
  const summary = computeReportSummary(trips);
  const lines: string[] = [
    `MY FLEET MANAGER — TRANSPORT STATEMENT (${filterLabel})`,
    `Generated: ${new Date().toLocaleDateString('en-GB')}`,
  ];

  if (profile) {
    lines.push(
      `Driver: ${profile.driverName || '—'} | Plate: ${profile.truckPlate || '—'}`,
      `Transport Dept: ${profile.transportCompany || '—'}`
    );
  }

  lines.push(
    '',
    'FINANCIAL SUMMARY (SAR)',
    `• Total Trips: ${summary.totalTrips} (${summary.localCount} Local / ${summary.internationalCount} International | ${summary.paidCount} Paid / ${summary.unpaidCount} Unpaid | DN Handed: ${summary.handedOverCount}/${summary.totalTrips})`,
    `• Total Trip Value: SAR ${formatSAR(summary.totalTripAmount)}`,
    `• Amount Received: SAR ${formatSAR(summary.totalReceived)}`,
    `• Remaining from Transport Dept: SAR ${formatSAR(summary.totalRemaining)}`,
    `• Mokhalpha Fines: SAR ${formatSAR(summary.totalMokhalpha)}`,
    `• Paid Trips Total: SAR ${formatSAR(summary.paidAmountTotal)}`,
    `• Unpaid Balance Due: SAR ${formatSAR(summary.unpaidBalanceTotal)}`,
    '',
    'TRIP BREAKDOWN:'
  );

  trips.slice(0, 40).forEach((t, idx) => {
    const scopeTag = t.tripScope === 'international' ? 'INTL' : 'LOCAL';
    const mokhalphaNote =
      t.mokhalphaAmount > 0 || t.mokhalphaDetails
        ? ` | Mokhalpha: SAR ${formatSAR(t.mokhalphaAmount)}${t.mokhalphaDetails ? ` (${t.mokhalphaDetails})` : ''}`
        : '';
    const offloadNote = t.offLoadingDate ? ` | Unload: ${t.offLoadingDate}` : '';
    const handoverNote = t.deliveryNoteHandedOver
      ? `DN: ✓ Handed Over${t.handoverDate ? ` (${t.handoverDate})` : ''}`
      : 'DN: Pending';
    lines.push(
      `${idx + 1}. [${scopeTag} | Load: ${t.date}${offloadNote}] Del#${t.deliveryNo} | ${t.tripFrom} -> ${t.tripTo} | Total: ${formatSAR(t.tripAmount)} | Recv: ${formatSAR(t.amountReceived)} | Rem: ${formatSAR(t.remainingAmount)} | ${handoverNote} | ${t.paymentStatus.toUpperCase()}${mokhalphaNote}`
    );
  });

  if (trips.length > 40) {
    lines.push(`...and ${trips.length - 40} more trip(s). See attached PDF/JPEG report.`);
  }

  return lines.join('\n');
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}...`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}...`;
}

/**
 * Generates an A4 Portrait (1240px wide, auto-fit height >= 1754px) JPEG statement.
 */
export async function generateReportJpegBlob(
  trips: TripRecord[],
  profile: DriverProfile | null,
  filterLabel: string
): Promise<Blob> {
  const summary = computeReportSummary(trips);
  const width = 1240; // A4 Portrait width at 150 DPI
  const minA4Height = 1754; // A4 Portrait height at 150 DPI
  const padding = 48;
  const headerHeight = 186;
  const kpiCardHeight = 112;
  const kpiGap = 16;
  const kpiBlockHeight = kpiCardHeight * 2 + kpiGap; // 2x2 portrait grid
  const tableHeaderHeight = 48;
  const rowHeight = 76;
  const footerHeight = 104;
  const displayTrips = trips.slice(0, 80);

  const computedHeight =
    headerHeight +
    28 +
    kpiBlockHeight +
    28 +
    tableHeaderHeight +
    Math.max(1, displayTrips.length) * rowHeight +
    footerHeight +
    padding;
  const totalHeight = Math.max(minA4Height, computedHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas for JPEG report.');
  }

  // White A4 sheet background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);

  // Header Band
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, headerHeight);
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 0, width, 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MY FLEET MANAGER', padding, 68);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 17px "Public Sans", system-ui, sans-serif';
  ctx.fillText(`SAUDI TRANSPORT STATEMENT · ${filterLabel.toUpperCase()}`, padding, 104);

  const driverLine = profile
    ? `Driver: ${profile.driverName || '—'}  |  Plate: ${profile.truckPlate || '—'}  |  Dept: ${profile.transportCompany || '—'}`
    : 'Saudi Arabia Freight & Transport Logistics Statement';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 16px "Public Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, driverLine, width - padding * 2), padding, 146);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(`DATE: ${new Date().toISOString().slice(0, 10)}`, width - padding, 68);
  ctx.fillStyle = '#34D399';
  ctx.fillText(
    `TRIPS: ${summary.totalTrips} (${summary.localCount}L / ${summary.internationalCount}I · ${summary.paidCount}P / ${summary.unpaidCount}U)`,
    width - padding,
    104
  );
  ctx.textAlign = 'left';

  // 2x2 Portrait KPI Grid
  const kpiTop = headerHeight + 28;
  const contentWidth = width - padding * 2;
  const kpiCardWidth = (contentWidth - kpiGap) / 2;

  const kpis = [
    {
      label: 'TOTAL TRIP VALUE',
      value: `SAR ${formatSAR(summary.totalTripAmount)}`,
      sub: `Paid Total: SAR ${formatSAR(summary.paidAmountTotal)}`,
      accent: '#0F172A',
    },
    {
      label: 'AMOUNT RECEIVED',
      value: `SAR ${formatSAR(summary.totalReceived)}`,
      sub: `${summary.paidCount} Settled Trips`,
      accent: '#047857',
    },
    {
      label: 'REMAINING (TRANSPORT DEPT.)',
      value: `SAR ${formatSAR(summary.totalRemaining)}`,
      sub: `${summary.unpaidCount} Unpaid / Balance Due`,
      accent: '#D97706',
    },
    {
      label: 'MOKHALPHA VIOLATIONS',
      value: `SAR ${formatSAR(summary.totalMokhalpha)}`,
      sub: 'Logged Traffic & Route Fines',
      accent: '#DC2626',
    },
  ];

  kpis.forEach((kpi, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = padding + col * (kpiCardWidth + kpiGap);
    const y = kpiTop + row * (kpiCardHeight + kpiGap);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x, y, kpiCardWidth, kpiCardHeight);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, kpiCardWidth, kpiCardHeight);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 13px "Public Sans", system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 18, y + 28);

    ctx.fillStyle = kpi.accent;
    ctx.font = '600 26px "IBM Plex Mono", monospace';
    ctx.fillText(kpi.value, x + 18, y + 66);

    ctx.fillStyle = '#475569';
    ctx.font = '400 14px "Public Sans", system-ui, sans-serif';
    ctx.fillText(kpi.sub, x + 18, y + 94);
  });

  // Auto-Fit Portrait Table Header
  const tableTop = kpiTop + kpiBlockHeight + 28;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(padding, tableTop, contentWidth, tableHeaderHeight);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padding, tableTop, contentWidth, tableHeaderHeight);

  const cols = [
    { label: 'LOAD / UNLOAD / DEL#', x: padding + 14, w: 205, align: 'left' as const },
    { label: 'ROUTE & MOKHALPHA', x: padding + 228, w: 260, align: 'left' as const },
    { label: 'TRIP AMT', x: padding + 615, w: 110, align: 'right' as const },
    { label: 'RECEIVED', x: padding + 735, w: 110, align: 'right' as const },
    { label: 'REMAINING', x: padding + 865, w: 115, align: 'right' as const },
    { label: 'FINE', x: padding + 955, w: 80, align: 'right' as const },
    { label: 'DN ✓', x: padding + 1042, w: 72, align: 'center' as const },
    { label: 'STATUS', x: padding + contentWidth - 14, w: 76, align: 'right' as const },
  ];

  ctx.fillStyle = '#334155';
  ctx.font = '700 12px "Public Sans", system-ui, sans-serif';
  cols.forEach((col) => {
    ctx.textAlign = col.align;
    ctx.fillText(col.label, col.x, tableTop + 29);
  });
  ctx.textAlign = 'left';

  // Table Rows
  let currentY = tableTop + tableHeaderHeight;
  if (displayTrips.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 17px "Public Sans", system-ui, sans-serif';
    ctx.fillText('No trip records match the selected report filter.', padding + 18, currentY + 42);
    currentY += rowHeight;
  } else {
    displayTrips.forEach((trip, idx) => {
      if (idx % 2 === 1) {
        ctx.fillStyle = '#FAFAFA';
        ctx.fillRect(padding, currentY, contentWidth, rowHeight);
      }
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, currentY + rowHeight);
      ctx.lineTo(padding + contentWidth, currentY + rowHeight);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.fillText(`L: ${trip.date}`, cols[0].x, currentY + 22);

      if (trip.offLoadingDate) {
        ctx.fillStyle = '#0369A1';
        ctx.fillText(`U: ${trip.offLoadingDate}`, cols[0].x, currentY + 41);
      } else {
        ctx.fillStyle = '#94A3B8';
        ctx.fillText('U: —', cols[0].x, currentY + 41);
      }

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      ctx.fillText(truncateText(ctx, `#${trip.deliveryNo}`, cols[0].w), cols[0].x, currentY + 62);

      ctx.fillStyle = '#0F172A';
      ctx.font = '500 15px "Public Sans", system-ui, sans-serif';
      const scopeTag = trip.tripScope === 'international' ? 'INTL' : 'LOCAL';
      const routeText = `[${scopeTag}] ${trip.tripFrom} -> ${trip.tripTo}`;
      ctx.fillText(
        truncateText(ctx, routeText, cols[1].w),
        cols[1].x,
        trip.mokhalphaDetails ? currentY + 30 : currentY + 44
      );

      if (trip.mokhalphaDetails) {
        ctx.fillStyle = '#DC2626';
        ctx.font = '400 13px "Public Sans", system-ui, sans-serif';
        ctx.fillText(
          truncateText(ctx, `Mokhalpha: ${trip.mokhalphaDetails}`, cols[1].w),
          cols[1].x,
          currentY + 54
        );
      }

      const midY = currentY + 44;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText(formatSAR(trip.tripAmount), cols[2].x, midY);

      ctx.fillStyle = '#047857';
      ctx.fillText(formatSAR(trip.amountReceived), cols[3].x, midY);

      ctx.fillStyle = trip.remainingAmount > 0 ? '#D97706' : '#64748B';
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      ctx.fillText(formatSAR(trip.remainingAmount), cols[4].x, midY);

      ctx.fillStyle = trip.mokhalphaAmount > 0 ? '#DC2626' : '#94A3B8';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText(formatSAR(trip.mokhalphaAmount), cols[5].x, midY);

      ctx.textAlign = 'center';
      if (trip.deliveryNoteHandedOver) {
        ctx.fillStyle = '#047857';
        ctx.font = '700 16px "Public Sans", system-ui, sans-serif';
        ctx.fillText('✓', cols[6].x, trip.handoverDate ? currentY + 36 : midY);
        if (trip.handoverDate) {
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillText(trip.handoverDate, cols[6].x, currentY + 56);
        }
      } else {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 13px "Public Sans", system-ui, sans-serif';
        ctx.fillText('—', cols[6].x, midY);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = trip.paymentStatus === 'paid' ? '#047857' : '#DC2626';
      ctx.font = '700 14px "Public Sans", system-ui, sans-serif';
      ctx.fillText(trip.paymentStatus.toUpperCase(), cols[7].x, midY);

      ctx.textAlign = 'left';
      currentY += rowHeight;
    });
  }

  // Totals Footer Band
  const footerTop = currentY + 18;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(padding, footerTop, contentWidth, 62);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 16px "Public Sans", system-ui, sans-serif';
  ctx.fillText('TOTALS (SAR)', padding + 16, footerTop + 37);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText(formatSAR(summary.totalTripAmount), cols[2].x, footerTop + 37);

  ctx.fillStyle = '#34D399';
  ctx.fillText(formatSAR(summary.totalReceived), cols[3].x, footerTop + 37);

  ctx.fillStyle = '#FBBF24';
  ctx.fillText(formatSAR(summary.totalRemaining), cols[4].x, footerTop + 37);

  ctx.fillStyle = '#FCA5A5';
  ctx.fillText(formatSAR(summary.totalMokhalpha), cols[5].x, footerTop + 37);

  ctx.textAlign = 'left';

  if (trips.length > displayTrips.length) {
    ctx.fillStyle = '#64748B';
    ctx.font = '400 13px "Public Sans", system-ui, sans-serif';
    ctx.fillText(
      `Showing first ${displayTrips.length} of ${trips.length} trips. Export PDF for complete multi-page statement.`,
      padding,
      footerTop + 88
    );
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode JPEG report.'));
        }
      },
      'image/jpeg',
      0.94
    );
  });
}

/**
 * Generates an A4 Portrait (210 x 297 mm) multi-page auto-fitted PDF statement
 * with optional A4 Portrait auto-fitted scanned document pages appended.
 */
export async function generateReportPdfBlob(
  trips: TripRecord[],
  profile: DriverProfile | null,
  filterLabel: string,
  scanImages?: Record<string, string>
): Promise<Blob> {
  const summary = computeReportSummary(trips);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 12;
  const contentW = pageWidth - margin * 2; // 186mm

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(4, 120, 87);
  doc.rect(0, 0, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MY FLEET MANAGER', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(203, 213, 225);
  doc.text(`Saudi Transport Statement · ${filterLabel}`, margin, 20);

  const driverInfo = profile
    ? `Driver: ${profile.driverName || '—'}  |  Plate: ${profile.truckPlate || '—'}  |  Dept: ${profile.transportCompany || '—'}`
    : 'Transport Logistics & Payment Summary';
  doc.text(driverInfo.slice(0, 88), margin, 27.5);

  doc.setTextColor(226, 232, 240);
  doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`, pageWidth - margin, 13, {
    align: 'right',
  });
  doc.setTextColor(52, 211, 153);
  doc.text(
    `Trips: ${summary.totalTrips} (${summary.localCount}L/${summary.internationalCount}I · ${summary.paidCount}P/${summary.unpaidCount}U)`,
    pageWidth - margin,
    20,
    { align: 'right' }
  );

  // 2x2 Portrait KPI Summary Grid
  const boxY = 40;
  const boxGap = 4;
  const boxW = (contentW - boxGap) / 2;
  const boxH = 19;

  const summaryBoxes = [
    {
      label: 'TOTAL TRIP VALUE',
      val: `SAR ${formatSAR(summary.totalTripAmount)}`,
      sub: `Paid Trips: SAR ${formatSAR(summary.paidAmountTotal)}`,
      color: [15, 23, 42] as const,
    },
    {
      label: 'AMOUNT RECEIVED',
      val: `SAR ${formatSAR(summary.totalReceived)}`,
      sub: `${summary.paidCount} Settled Records`,
      color: [4, 120, 87] as const,
    },
    {
      label: 'REMAINING (TRANSPORT DEPT.)',
      val: `SAR ${formatSAR(summary.totalRemaining)}`,
      sub: `${summary.unpaidCount} Unpaid Balance Due`,
      color: [217, 119, 6] as const,
    },
    {
      label: 'MOKHALPHA FINES',
      val: `SAR ${formatSAR(summary.totalMokhalpha)}`,
      sub: 'Logged Violation Deductions',
      color: [220, 38, 38] as const,
    },
  ];

  summaryBoxes.forEach((box, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + col * (boxW + boxGap);
    const yBox = boxY + row * (boxH + boxGap);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(x, yBox, boxW, boxH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, x + 3.5, yBox + 5.2);

    doc.setFontSize(11.5);
    doc.setTextColor(box.color[0], box.color[1], box.color[2]);
    doc.text(box.val, x + 3.5, yBox + 11.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(box.sub, x + 3.5, yBox + 16.5);
  });

  // Auto-fit Portrait Table Columns (186mm printable width)
  const colX = {
    dateDel: margin + 2,
    routeMokh: margin + 39,
    tripAmt: margin + 104,
    received: margin + 124,
    remaining: margin + 144,
    fine: margin + 158,
    handover: margin + 168,
    status: pageWidth - margin - 2,
  };

  let y = boxY + boxH * 2 + boxGap + 6;
  const drawTableHeader = (startY: number) => {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, startY, contentW, 8.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(51, 65, 85);

    doc.text('LOAD / UNLOAD / DEL#', colX.dateDel, startY + 5.6);
    doc.text('ROUTE & MOKHALPHA', colX.routeMokh, startY + 5.6);
    doc.text('TRIP AMT', colX.tripAmt, startY + 5.6, { align: 'right' });
    doc.text('RECV', colX.received, startY + 5.6, { align: 'right' });
    doc.text('REM', colX.remaining, startY + 5.6, { align: 'right' });
    doc.text('FINE', colX.fine, startY + 5.6, { align: 'right' });
    doc.text('DN', colX.handover, startY + 5.6, { align: 'center' });
    doc.text('STATUS', colX.status, startY + 5.6, { align: 'right' });
  };

  drawTableHeader(y);
  y += 8.5;

  if (trips.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No trip records match the selected filter.', margin + 4, y + 10);
    y += 16;
  } else {
    trips.forEach((trip, idx) => {
      const rowH = trip.mokhalphaDetails || trip.offLoadingDate ? 12.5 : 10;
      if (y + rowH > pageHeight - 18) {
        doc.addPage('a4', 'portrait');
        y = 14;
        drawTableHeader(y);
        y += 8.5;
      }

      if (idx % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(margin, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + rowH, pageWidth - margin, y + rowH);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.4);
      doc.setTextColor(71, 85, 105);
      doc.text(`L:${trip.date}`, colX.dateDel, y + 3.8);
      if (trip.offLoadingDate) {
        doc.setTextColor(3, 105, 161);
        doc.text(`U:${trip.offLoadingDate}`, colX.dateDel, y + 7.2);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(15, 23, 42);
      doc.text(`#${trip.deliveryNo}`.slice(0, 16), colX.dateDel, trip.offLoadingDate ? y + 10.8 : y + 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      const scopeTag = trip.tripScope === 'international' ? 'INTL' : 'LOCAL';
      const route = `[${scopeTag}] ${trip.tripFrom} -> ${trip.tripTo}`.slice(0, 32);
      doc.text(route, colX.routeMokh, trip.mokhalphaDetails ? y + 4.5 : y + 6.4);

      if (trip.mokhalphaDetails) {
        doc.setFontSize(6.5);
        doc.setTextColor(185, 28, 28);
        doc.text(`Mokhalpha: ${trip.mokhalphaDetails}`.slice(0, 32), colX.routeMokh, y + 9.4);
      }

      const numY = rowH > 10 ? y + 7 : y + 6.4;
      doc.setFontSize(7.2);
      doc.setTextColor(15, 23, 42);
      doc.text(formatSAR(trip.tripAmount), colX.tripAmt, numY, { align: 'right' });

      doc.setTextColor(4, 120, 87);
      doc.text(formatSAR(trip.amountReceived), colX.received, numY, { align: 'right' });

      doc.setTextColor(
        trip.remainingAmount > 0 ? 217 : 100,
        trip.remainingAmount > 0 ? 119 : 116,
        trip.remainingAmount > 0 ? 6 : 139
      );
      doc.text(formatSAR(trip.remainingAmount), colX.remaining, numY, { align: 'right' });

      doc.setTextColor(
        trip.mokhalphaAmount > 0 ? 220 : 148,
        trip.mokhalphaAmount > 0 ? 38 : 163,
        trip.mokhalphaAmount > 0 ? 38 : 184
      );
      doc.text(formatSAR(trip.mokhalphaAmount), colX.fine, numY, { align: 'right' });

      // Vector tick mark for Delivery Note Handover
      if (trip.deliveryNoteHandedOver) {
        doc.setDrawColor(4, 120, 87);
        doc.setLineWidth(0.55);
        const cx = colX.handover;
        const cy = numY - 1.2;
        doc.line(cx - 1.6, cy, cx - 0.3, cy + 1.4);
        doc.line(cx - 0.3, cy + 1.4, cx + 2.0, cy - 1.4);
        doc.setLineWidth(0.2);
      } else {
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text('-', colX.handover, numY, { align: 'center' });
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      if (trip.paymentStatus === 'paid') {
        doc.setTextColor(4, 120, 87);
      } else {
        doc.setTextColor(220, 38, 38);
      }
      doc.text(trip.paymentStatus.toUpperCase(), colX.status, numY, { align: 'right' });

      y += rowH;
    });
  }

  // Grand Total Row
  if (y > pageHeight - 20) {
    doc.addPage('a4', 'portrait');
    y = 16;
  }
  y += 3;
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentW, 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('GRAND TOTALS (SAR)', margin + 3, y + 6.4);
  doc.text(formatSAR(summary.totalTripAmount), colX.tripAmt, y + 6.4, { align: 'right' });
  doc.setTextColor(52, 211, 153);
  doc.text(formatSAR(summary.totalReceived), colX.received, y + 6.4, { align: 'right' });
  doc.setTextColor(251, 191, 36);
  doc.text(formatSAR(summary.totalRemaining), colX.remaining, y + 6.4, { align: 'right' });
  doc.setTextColor(252, 165, 165);
  doc.text(formatSAR(summary.totalMokhalpha), colX.fine, y + 6.4, { align: 'right' });

  // Append scanned document pages as A4 Portrait Auto-Fit sheets
  if (scanImages) {
    for (const trip of trips) {
      const scanUrl = scanImages[trip.id];
      if (!scanUrl) continue;
      doc.addPage('a4', 'portrait');
      const a4W = doc.internal.pageSize.getWidth();
      const a4H = doc.internal.pageSize.getHeight();
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, a4W, 16, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(
        `A4 Portrait Scan · Del #${trip.deliveryNo} · ${trip.tripFrom} -> ${trip.tripTo} (${trip.date})`,
        margin,
        10.5
      );
      try {
        const renderableUrl = isPdfDataUrl(scanUrl)
          ? (await renderPdfPageToImage(scanUrl, { pageNumber: 1, maxWidth: 1100, quality: 0.9 })).dataUrl
          : scanUrl;
        const format = renderableUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        const availW = a4W - margin * 2;
        const availH = a4H - 22;
        const a4Ratio = 210 / 297;
        let renderH = availH;
        let renderW = renderH * a4Ratio;
        if (renderW > availW) {
          renderW = availW;
          renderH = renderW / a4Ratio;
        }
        const offsetX = (a4W - renderW) / 2;
        doc.addImage(renderableUrl, format, offsetX, 19, renderW, renderH, undefined, 'FAST');
      } catch {
        doc.setTextColor(220, 38, 38);
        doc.setFontSize(10);
        doc.text('Unable to render scanned document attachment.', margin, 32);
      }
    }
  }

  return doc.output('blob');
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

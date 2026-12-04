import { jsPDF } from 'jspdf';
import { DieselPaymentMethod, DieselRecord, DriverProfile, formatSAR } from '../types';

export interface DieselSummary {
  totalEntries: number;
  pendingCount: number;
  settledCount: number;
  totalAmount: number;
  totalReceivedAmount: number;
  totalRemainingAmount: number;
  totalLiters: number;
  receivedLiters: number;
  remainingLiters: number;
}

export function computeDieselSummary(records: DieselRecord[]): DieselSummary {
  return records.reduce<DieselSummary>(
    (acc, r) => {
      acc.totalEntries += 1;
      acc.totalAmount += r.totalAmount;
      acc.totalReceivedAmount += r.receivedAmount;
      acc.totalRemainingAmount += r.remainingAmount;
      acc.totalLiters += r.totalLiters;
      acc.receivedLiters += r.receivedLiters;
      acc.remainingLiters += r.remainingLiters;
      if (r.status === 'settled') {
        acc.settledCount += 1;
      } else {
        acc.pendingCount += 1;
      }
      return acc;
    },
    {
      totalEntries: 0,
      pendingCount: 0,
      settledCount: 0,
      totalAmount: 0,
      totalReceivedAmount: 0,
      totalRemainingAmount: 0,
      totalLiters: 0,
      receivedLiters: 0,
      remainingLiters: 0,
    }
  );
}

function methodLabel(method: DieselPaymentMethod): string {
  switch (method) {
    case 'company_pump':
      return 'Company Pump';
    case 'cash':
      return 'Cash';
    case 'card':
      return 'Fuel Card';
    case 'pocket':
      return 'Driver Pocket';
  }
}

export function buildDieselShareText(
  records: DieselRecord[],
  profile: DriverProfile | null,
  filterLabel: string
): string {
  const summary = computeDieselSummary(records);
  const lines: string[] = [
    `MY FLEET MANAGER — DIESEL LEDGER (${filterLabel})`,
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
    'DIESEL ACCOUNT SUMMARY (SAR)',
    `• Total Entries: ${summary.totalEntries} (${summary.settledCount} Settled / ${summary.pendingCount} Pending)`,
    `• Total Diesel Payable: SAR ${formatSAR(summary.totalAmount)}`,
    `• Diesel Received: SAR ${formatSAR(summary.totalReceivedAmount)}`,
    `• Remaining Balance Due: SAR ${formatSAR(summary.totalRemainingAmount)}`,
    ...(summary.totalLiters > 0 || summary.receivedLiters > 0
      ? [
          `• Liters: ${summary.receivedLiters.toFixed(1)} L Received / ${summary.remainingLiters.toFixed(1)} L Remaining (Total ${summary.totalLiters.toFixed(1)} L)`,
        ]
      : []),
    '',
    'DIESEL ENTRIES:'
  );

  records.slice(0, 40).forEach((r, idx) => {
    const sourceTag = r.entrySource === 'auto' || r.id.startsWith('auto_') ? 'Auto · Trip' : 'Manual';
    const refPart = r.deliveryNo ? ` | Del#${r.deliveryNo}` : '';
    const literPart =
      r.totalLiters > 0 || r.receivedLiters > 0
        ? ` | ${r.receivedLiters.toFixed(1)}/${r.totalLiters.toFixed(1)} L`
        : '';
    const notesPart = r.notes ? ` | ${r.notes}` : '';
    lines.push(
      `${idx + 1}. [${r.date}] [${sourceTag}] ${r.stationOrRoute}${refPart} (${methodLabel(r.paymentMethod)}) | Total: ${formatSAR(r.totalAmount)} | Received: ${formatSAR(r.receivedAmount)} | Remaining: ${formatSAR(r.remainingAmount)}${literPart} | ${r.status === 'settled' ? 'SETTLED' : 'PENDING'}${notesPart}`
    );
  });

  if (records.length > 40) {
    lines.push(`...and ${records.length - 40} more entry(s). See attached PDF/JPEG statement.`);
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

export async function generateDieselJpegBlob(
  records: DieselRecord[],
  profile: DriverProfile | null,
  filterLabel: string
): Promise<Blob> {
  const summary = computeDieselSummary(records);
  const width = 1240;
  const minA4Height = 1754;
  const padding = 48;
  const headerHeight = 186;
  const kpiCardHeight = 112;
  const kpiGap = 16;
  const kpiBlockHeight = kpiCardHeight * 2 + kpiGap;
  const tableHeaderHeight = 48;
  const rowHeight = 72;
  const footerHeight = 104;
  const displayRows = records.slice(0, 80);

  const computedHeight =
    headerHeight +
    28 +
    kpiBlockHeight +
    28 +
    tableHeaderHeight +
    Math.max(1, displayRows.length) * rowHeight +
    footerHeight +
    padding;
  const totalHeight = Math.max(minA4Height, computedHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas for Diesel JPEG.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);

  // Header Band
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, headerHeight);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, 0, width, 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MY FLEET MANAGER · DIESEL LEDGER', padding, 68);

  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 17px "Public Sans", system-ui, sans-serif';
  ctx.fillText(`FUEL RECEIVED & REMAINING STATEMENT · ${filterLabel.toUpperCase()}`, padding, 104);

  const driverLine = profile
    ? `Driver: ${profile.driverName || '—'}  |  Plate: ${profile.truckPlate || '—'}  |  Dept: ${profile.transportCompany || '—'}`
    : 'Diesel Allowance, Received & Remaining Balance Ledger';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 16px "Public Sans", system-ui, sans-serif';
  ctx.fillText(truncateText(ctx, driverLine, width - padding * 2), padding, 146);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(`DATE: ${new Date().toISOString().slice(0, 10)}`, width - padding, 68);
  ctx.fillStyle = '#FBBF24';
  ctx.fillText(
    `ENTRIES: ${summary.totalEntries} (${summary.settledCount} SETTLED / ${summary.pendingCount} PENDING)`,
    width - padding,
    104
  );
  ctx.textAlign = 'left';

  // 2x2 KPI Grid
  const kpiTop = headerHeight + 28;
  const contentWidth = width - padding * 2;
  const kpiCardWidth = (contentWidth - kpiGap) / 2;

  const kpis = [
    {
      label: 'TOTAL DIESEL PAYABLE',
      value: `SAR ${formatSAR(summary.totalAmount)}`,
      sub: `${summary.totalEntries} Fuel Entries`,
      accent: '#0F172A',
    },
    {
      label: 'DIESEL RECEIVED',
      value: `SAR ${formatSAR(summary.totalReceivedAmount)}`,
      sub: `${summary.settledCount} Settled Entries`,
      accent: '#047857',
    },
    {
      label: 'REMAINING BALANCE DUE',
      value: `SAR ${formatSAR(summary.totalRemainingAmount)}`,
      sub: `${summary.pendingCount} Pending Collection`,
      accent: '#D97706',
    },
    {
      label: 'DIESEL LITERS SUMMARY',
      value: `${summary.receivedLiters.toFixed(1)} L / ${summary.totalLiters.toFixed(1)} L`,
      sub: `Remaining: ${summary.remainingLiters.toFixed(1)} L`,
      accent: '#0369A1',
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

  // Table Header
  const tableTop = kpiTop + kpiBlockHeight + 28;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(padding, tableTop, contentWidth, tableHeaderHeight);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padding, tableTop, contentWidth, tableHeaderHeight);

  const cols = [
    { label: 'DATE / REF', x: padding + 14, w: 160, align: 'left' as const },
    { label: 'PUMP / ROUTE & MODE', x: padding + 184, w: 320, align: 'left' as const },
    { label: 'TOTAL SAR', x: padding + 635, w: 115, align: 'right' as const },
    { label: 'RECEIVED', x: padding + 775, w: 120, align: 'right' as const },
    { label: 'REMAINING', x: padding + 915, w: 120, align: 'right' as const },
    { label: 'LITERS', x: padding + 1020, w: 85, align: 'right' as const },
    { label: 'STATUS', x: padding + contentWidth - 14, w: 95, align: 'right' as const },
  ];

  ctx.fillStyle = '#334155';
  ctx.font = '700 12px "Public Sans", system-ui, sans-serif';
  cols.forEach((col) => {
    ctx.textAlign = col.align;
    ctx.fillText(col.label, col.x, tableTop + 29);
  });
  ctx.textAlign = 'left';

  let currentY = tableTop + tableHeaderHeight;
  if (displayRows.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 17px "Public Sans", system-ui, sans-serif';
    ctx.fillText('No diesel entries match the selected filter.', padding + 18, currentY + 42);
    currentY += rowHeight;
  } else {
    displayRows.forEach((row, idx) => {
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
      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillText(row.date, cols[0].x, currentY + 28);
      ctx.fillStyle = '#0F172A';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText(row.deliveryNo ? `Del#${row.deliveryNo}` : 'General Fuel', cols[0].x, currentY + 51);

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 15px "Public Sans", system-ui, sans-serif';
      ctx.fillText(truncateText(ctx, row.stationOrRoute, cols[1].w), cols[1].x, currentY + 28);
      ctx.fillStyle = '#64748B';
      ctx.font = '400 13px "Public Sans", system-ui, sans-serif';
      const sourceLabel = row.entrySource === 'auto' || row.id.startsWith('auto_') ? 'Auto · Trip' : 'Manual';
      const subText = `${sourceLabel} · ${methodLabel(row.paymentMethod)}${row.notes ? ` · ${row.notes}` : ''}`;
      ctx.fillText(truncateText(ctx, subText, cols[1].w), cols[1].x, currentY + 51);

      const midY = currentY + 42;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText(formatSAR(row.totalAmount), cols[2].x, midY);

      ctx.fillStyle = '#047857';
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      ctx.fillText(formatSAR(row.receivedAmount), cols[3].x, midY);

      ctx.fillStyle = row.remainingAmount > 0 ? '#D97706' : '#64748B';
      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillText(formatSAR(row.remainingAmount), cols[4].x, midY);

      ctx.fillStyle = '#0369A1';
      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillText(
        row.totalLiters > 0 ? `${row.receivedLiters.toFixed(0)}/${row.totalLiters.toFixed(0)}L` : '—',
        cols[5].x,
        midY
      );

      ctx.fillStyle = row.status === 'settled' ? '#047857' : '#D97706';
      ctx.font = '700 13px "Public Sans", system-ui, sans-serif';
      ctx.fillText(row.status === 'settled' ? 'SETTLED' : 'PENDING', cols[6].x, midY);

      ctx.textAlign = 'left';
      currentY += rowHeight;
    });
  }

  const footerTop = currentY + 18;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(padding, footerTop, contentWidth, 62);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 16px "Public Sans", system-ui, sans-serif';
  ctx.fillText('TOTALS (SAR)', padding + 16, footerTop + 37);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText(formatSAR(summary.totalAmount), cols[2].x, footerTop + 37);
  ctx.fillStyle = '#34D399';
  ctx.fillText(formatSAR(summary.totalReceivedAmount), cols[3].x, footerTop + 37);
  ctx.fillStyle = '#FBBF24';
  ctx.fillText(formatSAR(summary.totalRemainingAmount), cols[4].x, footerTop + 37);
  ctx.fillStyle = '#7DD3FC';
  ctx.fillText(`${summary.receivedLiters.toFixed(0)}/${summary.totalLiters.toFixed(0)}L`, cols[5].x, footerTop + 37);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode Diesel JPEG report.'));
      },
      'image/jpeg',
      0.94
    );
  });
}

export async function generateDieselPdfBlob(
  records: DieselRecord[],
  profile: DriverProfile | null,
  filterLabel: string
): Promise<Blob> {
  const summary = computeDieselSummary(records);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentW = pageWidth - margin * 2;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 0, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('MY FLEET MANAGER · DIESEL LEDGER', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(252, 211, 77);
  doc.text(`Diesel Received & Remaining Balance · ${filterLabel}`, margin, 20);

  const driverInfo = profile
    ? `Driver: ${profile.driverName || '—'}  |  Plate: ${profile.truckPlate || '—'}  |  Dept: ${profile.transportCompany || '—'}`
    : 'Fleet Diesel Accounting Statement';
  doc.setTextColor(226, 232, 240);
  doc.text(driverInfo.slice(0, 88), margin, 27.5);

  doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`, pageWidth - margin, 13, { align: 'right' });
  doc.setTextColor(251, 191, 36);
  doc.text(
    `Entries: ${summary.totalEntries} (${summary.settledCount} Settled / ${summary.pendingCount} Pending)`,
    pageWidth - margin,
    20,
    { align: 'right' }
  );

  const boxY = 40;
  const boxGap = 4;
  const boxW = (contentW - boxGap) / 2;
  const boxH = 19;

  const boxes = [
    {
      label: 'TOTAL DIESEL PAYABLE',
      val: `SAR ${formatSAR(summary.totalAmount)}`,
      sub: `${summary.totalEntries} Logged Entries`,
      color: [15, 23, 42] as const,
    },
    {
      label: 'DIESEL RECEIVED',
      val: `SAR ${formatSAR(summary.totalReceivedAmount)}`,
      sub: `${summary.settledCount} Settled`,
      color: [4, 120, 87] as const,
    },
    {
      label: 'REMAINING BALANCE DUE',
      val: `SAR ${formatSAR(summary.totalRemainingAmount)}`,
      sub: `${summary.pendingCount} Pending Collection`,
      color: [217, 119, 6] as const,
    },
    {
      label: 'LITERS (RECEIVED / TOTAL)',
      val: `${summary.receivedLiters.toFixed(1)} L / ${summary.totalLiters.toFixed(1)} L`,
      sub: `Remaining: ${summary.remainingLiters.toFixed(1)} L`,
      color: [3, 105, 161] as const,
    },
  ];

  boxes.forEach((box, i) => {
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

  const colX = {
    date: margin + 2,
    station: margin + 29,
    total: margin + 106,
    received: margin + 128,
    remaining: margin + 150,
    liters: margin + 167,
    status: pageWidth - margin - 2,
  };

  let y = boxY + boxH * 2 + boxGap + 6;
  const drawHeader = (startY: number) => {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, startY, contentW, 8.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(51, 65, 85);
    doc.text('DATE / DEL#', colX.date, startY + 5.6);
    doc.text('PUMP / ROUTE & MODE', colX.station, startY + 5.6);
    doc.text('TOTAL', colX.total, startY + 5.6, { align: 'right' });
    doc.text('RECEIVED', colX.received, startY + 5.6, { align: 'right' });
    doc.text('REMAINING', colX.remaining, startY + 5.6, { align: 'right' });
    doc.text('LITERS', colX.liters, startY + 5.6, { align: 'right' });
    doc.text('STATUS', colX.status, startY + 5.6, { align: 'right' });
  };

  drawHeader(y);
  y += 8.5;

  if (records.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No diesel entries match the selected filter.', margin + 4, y + 10);
    y += 16;
  } else {
    records.forEach((row, idx) => {
      const rowH = 11;
      if (y + rowH > pageHeight - 18) {
        doc.addPage('a4', 'portrait');
        y = 14;
        drawHeader(y);
        y += 8.5;
      }
      if (idx % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(margin, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + rowH, pageWidth - margin, y + rowH);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(71, 85, 105);
      doc.text(row.date, colX.date, y + 4.4);
      doc.setFont('helvetica', 'bold');
      doc.text(row.deliveryNo ? `#${row.deliveryNo}`.slice(0, 14) : 'General', colX.date, y + 8.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(15, 23, 42);
      doc.text(row.stationOrRoute.slice(0, 34), colX.station, y + 4.6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.4);
      doc.setTextColor(100, 116, 139);
      const sourceLabel = row.entrySource === 'auto' || row.id.startsWith('auto_') ? 'Auto' : 'Manual';
      doc.text(`${sourceLabel} · ${methodLabel(row.paymentMethod)}${row.notes ? ` · ${row.notes}` : ''}`.slice(0, 42), colX.station, y + 8.6);

      const numY = y + 6.6;
      doc.setFontSize(7.2);
      doc.setTextColor(15, 23, 42);
      doc.text(formatSAR(row.totalAmount), colX.total, numY, { align: 'right' });

      doc.setTextColor(4, 120, 87);
      doc.text(formatSAR(row.receivedAmount), colX.received, numY, { align: 'right' });

      doc.setTextColor(row.remainingAmount > 0 ? 217 : 100, row.remainingAmount > 0 ? 119 : 116, row.remainingAmount > 0 ? 6 : 139);
      doc.text(formatSAR(row.remainingAmount), colX.remaining, numY, { align: 'right' });

      doc.setTextColor(3, 105, 161);
      doc.text(
        row.totalLiters > 0 ? `${row.receivedLiters.toFixed(0)}/${row.totalLiters.toFixed(0)}` : '-',
        colX.liters,
        numY,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(row.status === 'settled' ? 4 : 217, row.status === 'settled' ? 120 : 119, row.status === 'settled' ? 87 : 6);
      doc.text(row.status === 'settled' ? 'SETTLED' : 'PENDING', colX.status, numY, { align: 'right' });

      y += rowH;
    });
  }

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
  doc.text(formatSAR(summary.totalAmount), colX.total, y + 6.4, { align: 'right' });
  doc.setTextColor(52, 211, 153);
  doc.text(formatSAR(summary.totalReceivedAmount), colX.received, y + 6.4, { align: 'right' });
  doc.setTextColor(251, 191, 36);
  doc.text(formatSAR(summary.totalRemainingAmount), colX.remaining, y + 6.4, { align: 'right' });
  doc.setTextColor(125, 211, 252);
  doc.text(`${summary.receivedLiters.toFixed(0)}/${summary.totalLiters.toFixed(0)}`, colX.liters, y + 6.4, { align: 'right' });

  return doc.output('blob');
}

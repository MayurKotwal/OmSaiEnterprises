import {
  type BillingLedgerRow,
  type BillingPaymentReceiptRow,
  type LedgerDateRange,
  buildAccountLedgerDisplay,
  formatInr,
  labelForLedgerDateRange,
  normalizeLedgerDateRange,
} from '@/lib/accountLedgerStatement';

export type LedgerBrand = 'gst' | 'nongst';

const GST_BRAND = {
  title: 'OM SAI ENTERPRISES',
  docLabel: 'LEDGER ACCOUNT',
  address:
    'GATE NO 12, WAGHESHWAR PATH, SILVER BLUE FAMILY RESTO & BAR, MOSHI, PUNE, MAHARASHTRA, 412105, INDIA',
  phones: '9767723176, 9762230555',
  gstin: '27BBYPB0908G2ZL',
};

const NONGST_BRAND = {
  title: 'OM SAI GENERATORS',
  docLabel: 'LEDGER ACCOUNT',
  address: 'Pune, Maharashtra, India',
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsvCell(s: string): string {
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function partyCompanyFromRows(rows: BillingLedgerRow[]): string {
  for (const r of rows) {
    const c = r.Company && String(r.Company).trim();
    if (c) return c;
  }
  return '';
}

/** Printable HTML styled like invoice header + Tally-style ledger table */
function ledgerExportSuffix(range: LedgerDateRange): string {
  const { startDate, endDate } = normalizeLedgerDateRange(range);
  if (!startDate && !endDate) return 'all';
  return [startDate || 'start', endDate || 'end'].join('_');
}

export function buildTallyLedgerHtml(opts: {
  brand: LedgerBrand;
  customerName: string;
  dateRange: LedgerDateRange;
  rows: BillingLedgerRow[];
  paymentReceipts?: BillingPaymentReceiptRow[];
  generatedAt?: Date;
}): string {
  const brandBlock = opts.brand === 'gst' ? GST_BRAND : NONGST_BRAND;
  const view = buildAccountLedgerDisplay(
    opts.rows,
    opts.dateRange,
    opts.paymentReceipts ?? []
  );
  const partyCo = partyCompanyFromRows(opts.rows);
  const periodText = view.periodLabel;
  const genTime = (opts.generatedAt ?? new Date()).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const tableRows = view.rows
    .filter((r) => r.kind !== 'closing')
    .map((r) => {
      const rowBg = r.kind === 'opening' ? 'background:#f5f5f5;font-weight:600;' : '';
      const debit = r.debit ? formatInr(r.debit) : '';
      const credit = r.credit ? formatInr(r.credit) : '';
      return `<tr style="${rowBg}">
        <td style="padding:6px 8px;border:1px solid #000;">${escapeHtml(r.dateDisplay)}</td>
        <td style="padding:6px 8px;border:1px solid #000;text-align:center;">${escapeHtml(r.drCr)}</td>
        <td style="padding:6px 8px;border:1px solid #000;text-align:left;">${escapeHtml(r.particulars)}</td>
        <td style="padding:6px 8px;border:1px solid #000;text-align:center;">${escapeHtml(r.vchType)}</td>
        <td style="padding:6px 8px;border:1px solid #000;text-align:center;">${escapeHtml(r.vchNo)}</td>
        <td style="padding:6px 8px;border:1px solid #000;text-align:right;">${debit ? escapeHtml(debit) : '—'}</td>
        <td style="padding:6px 8px;border:1px solid #000;text-align:right;">${credit ? escapeHtml(credit) : '—'}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Ledger — ${escapeHtml(opts.customerName)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #000; margin: 0; padding: 16px; }
    .sheet { max-width: 800px; margin: 0 auto; border: 1px solid #000; padding: 12px 14px; }
    .doc-type { text-align: center; font-size: 11px; letter-spacing: 0.12em; margin-bottom: 4px; }
    .header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .brand h1 { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: 0.04em; }
    .addr { font-size: 10px; text-align: center; margin-top: 6px; line-height: 1.45; }
    .meta { font-size: 10px; text-align: center; margin-top: 4px; }
    hr { border: none; border-top: 1px solid #000; margin: 8px 0; }
    .party-block { border: 1px solid #000; padding: 10px 12px; margin: 10px 0; }
    .party-block strong { font-size: 12px; }
    .party-sub { font-size: 10px; color: #222; margin-top: 4px; }
    table.ledger { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10px; }
    table.ledger th { background: #e0e0e0; font-weight: 700; padding: 7px 6px; border: 1px solid #000; text-align: center; }
    .summary { margin-top: 12px; padding: 8px 10px; border: 1px solid #000; font-size: 10px; }
    .footer { margin-top: 14px; font-size: 9px; text-align: center; color: #444; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="doc-type">${escapeHtml(brandBlock.docLabel)}</div>
    <div class="header-row">
      <div class="brand">
        <h1>${escapeHtml(brandBlock.title)}</h1>
      </div>
    </div>
    <div class="addr">${escapeHtml(brandBlock.address)}</div>
    <div class="meta">
      ${
        opts.brand === 'gst'
          ? `Mobile: <strong>${escapeHtml(GST_BRAND.phones)}</strong> &nbsp;|&nbsp; GSTIN: <strong>${escapeHtml(GST_BRAND.gstin)}</strong>`
          : 'Non-GST billing &mdash; generator / services ledger'
      }
    </div>
    <hr />
    <div class="party-block">
      <div><strong>Party (ledger account):</strong> ${escapeHtml(opts.customerName)}</div>
      ${partyCo ? `<div class="party-sub">Company on record: ${escapeHtml(partyCo)}</div>` : ''}
      <div class="party-sub">Period: ${escapeHtml(periodText)} &nbsp;|&nbsp; Generated: ${escapeHtml(genTime)}</div>
    </div>
    <table class="ledger">
      <thead>
        <tr>
          <th style="width:9%;">Date</th>
          <th style="width:5%;">Dr/Cr</th>
          <th style="width:32%;">Particulars</th>
          <th style="width:10%;">Vch type</th>
          <th style="width:9%;">Vch no.</th>
          <th style="width:12%;">Debit (₹)</th>
          <th style="width:12%;">Credit (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows || `<tr><td colspan="7" style="padding:10px;border:1px solid #000;text-align:center;">No rows</td></tr>`}
      </tbody>
    </table>
    <div class="summary">
      <div><strong>Period total —</strong> Debit ${escapeHtml(formatInr(view.periodDebit))}
      &nbsp;·&nbsp; Credit ${escapeHtml(formatInr(view.periodCredit))}</div>
      <div style="margin-top:6px;"><strong>Outstanding (closing balance):</strong> ${escapeHtml(formatInr(view.closingOutstanding))}</div>
    </div>
    <div class="footer">Computer-generated statement. Use Print → Save as PDF for a PDF file.</div>
  </div>
</body>
</html>`;
}

export function printTallyLedgerPdf(opts: {
  brand: LedgerBrand;
  customerName: string;
  dateRange: LedgerDateRange;
  rows: BillingLedgerRow[];
  paymentReceipts?: BillingPaymentReceiptRow[];
}): void {
  if (!opts.customerName || !opts.rows.length) {
    window.alert('Select a customer and click Search to load ledger data before exporting.');
    return;
  }
  const view = buildAccountLedgerDisplay(
    opts.rows,
    opts.dateRange,
    opts.paymentReceipts ?? []
  );
  if (!view.rows.length) {
    window.alert('No ledger lines in the selected period to export.');
    return;
  }
  const html = buildTallyLedgerHtml(opts);
  const w = window.open('', '_blank');
  if (!w) {
    window.alert('Popup blocked. Allow popups to print or save as PDF.');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
}

export function downloadLedgerExcelCsv(opts: {
  brand: LedgerBrand;
  customerName: string;
  dateRange: LedgerDateRange;
  rows: BillingLedgerRow[];
  paymentReceipts?: BillingPaymentReceiptRow[];
}): void {
  if (!opts.customerName || !opts.rows.length) {
    window.alert('Select a customer and click Search to load ledger data before exporting.');
    return;
  }
  const view = buildAccountLedgerDisplay(
    opts.rows,
    opts.dateRange,
    opts.paymentReceipts ?? []
  );
  if (!view.rows.length) {
    window.alert('No ledger lines in the selected period to export.');
    return;
  }
  const brandTitle = opts.brand === 'gst' ? GST_BRAND.title : NONGST_BRAND.title;
  const lines: string[] = [];
  lines.push(escapeCsvCell(brandTitle));
  lines.push(`Ledger,${escapeCsvCell(opts.customerName)}`);
  lines.push(`Period,${escapeCsvCell(labelForLedgerDateRange(opts.dateRange))}`);
  lines.push('');
  lines.push(
    [
      'Date',
      'Dr/Cr',
      'Particulars',
      'Vch type',
      'Vch no.',
      'Debit',
      'Credit',
    ].join(',')
  );
  for (const r of view.rows.filter((row) => row.kind !== 'closing')) {
    lines.push(
      [
        escapeCsvCell(r.dateDisplay),
        escapeCsvCell(r.drCr),
        escapeCsvCell(r.particulars),
        escapeCsvCell(r.vchType),
        escapeCsvCell(r.vchNo),
        escapeCsvCell(r.debit ? formatInr(r.debit) : ''),
        escapeCsvCell(r.credit ? formatInr(r.credit) : ''),
      ].join(',')
    );
  }
  lines.push('');
  lines.push(
    `Period total,Debit,${escapeCsvCell(formatInr(view.periodDebit))},Credit,${escapeCsvCell(formatInr(view.periodCredit))}`
  );
  lines.push(
    `Outstanding (closing),,,,,${escapeCsvCell(formatInr(view.closingOutstanding))}`
  );

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = opts.customerName.replace(/[^\w\s-]/g, '').trim().slice(0, 40) || 'ledger';
  a.href = url;
  a.download = `Ledger_${safeName}_${ledgerExportSuffix(opts.dateRange)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

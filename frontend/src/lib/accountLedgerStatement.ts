/**
 * Builds Tally-style account lines (invoice = credit to receivable, payment = debit)
 * from gstBillingLedger / nongstBillingLedger rows.
 */

export interface BillingLedgerRow {
  Date: string;
  InvoiceNo: string;
  CustomerName?: string | null;
  Company?: string | null;
  PaymentMethod?: string | null;
  PaymentReceivedDate?: string | null;
  TotalAmount?: number | string | null;
  TotalPaid?: number | string | null;
}

/** One cash/advance payment event from billing_payment_receipt */
export interface BillingPaymentReceiptRow {
  invoiceNo?: string | null;
  amount?: number | string | null;
  paymentMethod?: string | null;
  paymentReceivedDate?: string | null;
  createdAt?: string | null;
}

/** Custom date window for the account ledger (YYYY-MM-DD). Empty = no bound on that side. */
export interface LedgerDateRange {
  startDate: string | null;
  endDate: string | null;
}

export const ALL_LEDGER_DATES: LedgerDateRange = {
  startDate: null,
  endDate: null,
};

export interface JournalLine {
  ts: number;
  sortOrd: number;
  dayKey: string;
  particulars: string;
  vchType: string;
  vchNo: string;
  debit: number;
  credit: number;
}

export interface AccountDisplayRow {
  key: string;
  dateDisplay: string;
  drCr: string;
  particulars: string;
  vchType: string;
  vchNo: string;
  debit: number;
  credit: number;
  outstanding: number;
  kind: 'opening' | 'line' | 'closing';
}

function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? 0));
  return Number.isFinite(n) ? n : 0;
}

function sliceDayKeyFromMysqlDate(d: string | undefined | null): string {
  if (!d) return '';
  const s = String(d).trim();
  return s.length >= 10 ? s.slice(0, 10) : s;
}

function parseDayToTs(dayKey: string): number {
  if (!dayKey || dayKey.length < 10) return 0;
  const t = Date.parse(`${dayKey}T12:00:00`);
  return Number.isFinite(t) ? t : 0;
}

export function formatInr(n: number): string {
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatLedgerDate(ts: number): string {
  if (!ts) return '-';
  return new Date(ts).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toYmd(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function normalizeLedgerDateRange(range: LedgerDateRange): LedgerDateRange {
  const startDate = range.startDate?.trim().slice(0, 10) || null;
  const endDate = range.endDate?.trim().slice(0, 10) || null;
  if (startDate && endDate && startDate > endDate) {
    return { startDate: endDate, endDate: startDate };
  }
  return { startDate, endDate };
}

export function labelForLedgerDateRange(range: LedgerDateRange): string {
  const { startDate, endDate } = normalizeLedgerDateRange(range);
  if (!startDate && !endDate) return 'All dates';
  const fmt = (d: string) =>
    new Date(parseDayToTs(d)).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  if (startDate && endDate) return `${fmt(startDate)} – ${fmt(endDate)}`;
  if (startDate) return `From ${fmt(startDate)}`;
  return `Up to ${fmt(endDate!)}`;
}

export function ledgerPresetThisMonth(ref: Date = new Date()): LedgerDateRange {
  const y = ref.getFullYear();
  const m = ref.getMonth();
  return {
    startDate: toYmd(new Date(y, m, 1)),
    endDate: toYmd(new Date(y, m + 1, 0)),
  };
}

export function ledgerPresetThisYear(ref: Date = new Date()): LedgerDateRange {
  const y = ref.getFullYear();
  return { startDate: `${y}-01-01`, endDate: `${y}-12-31` };
}

function paymentReceiptsForInvoice(
  receipts: BillingPaymentReceiptRow[],
  invoiceNo: string
): BillingPaymentReceiptRow[] {
  const inv = String(invoiceNo ?? '').trim();
  return receipts.filter(
    (p) => p.invoiceNo != null && String(p.invoiceNo).trim() === inv
  );
}

function addPaymentJournalLines(
  out: JournalLine[],
  receipts: BillingPaymentReceiptRow[],
  legacy?: {
    invoiceNo: string;
    amount: number;
    method: string;
    payDay: string;
  }
): void {
  for (const p of receipts) {
    const amt = toNum(p.amount);
    if (amt <= 0) continue;
    const inv = p.invoiceNo != null && String(p.invoiceNo).trim() !== '';
    const payDayRaw = p.paymentReceivedDate
      ? sliceDayKeyFromMysqlDate(String(p.paymentReceivedDate))
      : sliceDayKeyFromMysqlDate(p.createdAt);
    const payDay =
      payDayRaw && payDayRaw.length >= 10 ? payDayRaw : sliceDayKeyFromMysqlDate(p.createdAt);
    const method =
      p.paymentMethod && String(p.paymentMethod).trim() !== ''
        ? String(p.paymentMethod)
        : 'Payment';
    const particulars = inv
      ? `Payment received — ${method} (Invoice ${p.invoiceNo})`
      : `Advance payment — ${method}`;
    out.push({
      ts: parseDayToTs(payDay),
      sortOrd: 1,
      dayKey: payDay,
      particulars,
      vchType: inv ? 'Payment' : 'Advance',
      vchNo: inv ? String(p.invoiceNo) : 'ADV',
      debit: amt,
      credit: 0,
    });
  }

  if (legacy && legacy.amount > 0) {
    out.push({
      ts: parseDayToTs(legacy.payDay),
      sortOrd: 1,
      dayKey: legacy.payDay,
      particulars: `Payment received — ${legacy.method}`,
      vchType: 'Payment',
      vchNo: legacy.invoiceNo,
      debit: legacy.amount,
      credit: 0,
    });
  }
}

export function expandBillingRowsToJournal(
  rows: BillingLedgerRow[],
  paymentReceipts: BillingPaymentReceiptRow[] = []
): JournalLine[] {
  const out: JournalLine[] = [];
  const invoiceReceipts = paymentReceipts.filter(
    (p) => p.invoiceNo != null && String(p.invoiceNo).trim() !== ''
  );
  const advanceReceipts = paymentReceipts.filter(
    (p) => p.invoiceNo == null || String(p.invoiceNo).trim() === ''
  );

  const sorted = [...rows].sort((a, b) => {
    const da = sliceDayKeyFromMysqlDate(a.Date);
    const db = sliceDayKeyFromMysqlDate(b.Date);
    if (da !== db) return da.localeCompare(db);
    return String(a.InvoiceNo).localeCompare(String(b.InvoiceNo));
  });

  for (const row of sorted) {
    const invDay = sliceDayKeyFromMysqlDate(row.Date);
    const invTs = parseDayToTs(invDay);
    const totalAmount = toNum(row.TotalAmount);
    const totalPaid = toNum(row.TotalPaid);
    const invNo = String(row.InvoiceNo ?? '');

    if (totalAmount > 0) {
      out.push({
        ts: invTs,
        sortOrd: 0,
        dayKey: invDay,
        particulars: `Invoice ${row.InvoiceNo}`,
        vchType: 'Invoice',
        vchNo: invNo,
        debit: 0,
        credit: totalAmount,
      });
    }

    const invPayments = paymentReceiptsForInvoice(invoiceReceipts, invNo);
    const receiptSum = invPayments.reduce((s, p) => s + toNum(p.amount), 0);

    addPaymentJournalLines(out, invPayments);

    if (totalPaid > receiptSum + 0.005) {
      const payDayRaw = row.PaymentReceivedDate
        ? sliceDayKeyFromMysqlDate(String(row.PaymentReceivedDate))
        : '';
      const payDay = payDayRaw && payDayRaw.length >= 10 ? payDayRaw : invDay;
      const method =
        row.PaymentMethod && String(row.PaymentMethod) !== 'None'
          ? String(row.PaymentMethod)
          : 'Payment';
      addPaymentJournalLines(out, [], {
        invoiceNo: invNo,
        amount: totalPaid - receiptSum,
        method,
        payDay,
      });
    }
  }

  addPaymentJournalLines(out, advanceReceipts);

  out.sort((a, b) => {
    if (a.ts !== b.ts) return a.ts - b.ts;
    if (a.sortOrd !== b.sortOrd) return a.sortOrd - b.sortOrd;
    return a.particulars.localeCompare(b.particulars);
  });
  return out;
}

function sumJournalBeforeDay(journal: JournalLine[], beforeDay: string): number {
  let bal = 0;
  for (const j of journal) {
    if (j.dayKey < beforeDay) {
      bal += j.credit - j.debit;
    }
  }
  return bal;
}

export function buildAccountLedgerDisplay(
  rows: BillingLedgerRow[],
  dateRange: LedgerDateRange,
  paymentReceipts: BillingPaymentReceiptRow[] = []
): {
  rows: AccountDisplayRow[];
  periodLabel: string;
  periodDebit: number;
  periodCredit: number;
  closingOutstanding: number;
} {
  const journal = expandBillingRowsToJournal(rows, paymentReceipts);
  const { startDate, endDate } = normalizeLedgerDateRange(dateRange);
  const label = labelForLedgerDateRange(dateRange);
  const useWindow = Boolean(startDate || endDate);

  const periodLines = useWindow
    ? journal.filter((j) => {
        if (startDate && j.dayKey < startDate) return false;
        if (endDate && j.dayKey > endDate) return false;
        return true;
      })
    : [...journal];

  let opening = 0;
  if (startDate) {
    opening = sumJournalBeforeDay(journal, startDate);
  }

  const display: AccountDisplayRow[] = [];
  let k = 0;
  let running = useWindow ? opening : 0;

  if (useWindow && opening !== 0 && startDate) {
    display.push({
      key: `op-${k++}`,
      dateDisplay: formatLedgerDate(parseDayToTs(startDate)),
      drCr: opening > 0 ? 'Cr' : 'Dr',
      particulars: 'Opening balance (brought forward)',
      vchType: '—',
      vchNo: '—',
      debit: opening < 0 ? Math.abs(opening) : 0,
      credit: opening > 0 ? opening : 0,
      outstanding: opening,
      kind: 'opening',
    });
  }

  let periodDebit = 0;
  let periodCredit = 0;

  for (const j of periodLines) {
    running += j.credit - j.debit;
    periodDebit += j.debit;
    periodCredit += j.credit;
    display.push({
      key: `ln-${k++}`,
      dateDisplay: formatLedgerDate(j.ts),
      drCr: j.debit > 0 ? 'Dr' : j.credit > 0 ? 'Cr' : '',
      particulars: j.particulars,
      vchType: j.vchType,
      vchNo: j.vchNo,
      debit: j.debit,
      credit: j.credit,
      outstanding: running,
      kind: 'line',
    });
  }

  const closing = running;
  const hasActivity = periodLines.length > 0 || (useWindow && opening !== 0);

  if (hasActivity || (!useWindow && journal.length > 0)) {
    const endTs =
      useWindow && endDate
        ? parseDayToTs(endDate)
        : journal.length
          ? journal[journal.length - 1].ts
          : 0;
    display.push({
      key: `cl-${k++}`,
      dateDisplay: endTs ? formatLedgerDate(endTs) : '—',
      drCr: closing > 0 ? 'Cr' : closing < 0 ? 'Dr' : '',
      particulars: 'Closing balance (outstanding receivable)',
      vchType: '—',
      vchNo: '—',
      debit: closing < 0 ? Math.abs(closing) : 0,
      credit: closing > 0 ? closing : 0,
      outstanding: closing,
      kind: 'closing',
    });
  }

  return {
    rows: display,
    periodLabel: label,
    periodDebit,
    periodCredit,
    closingOutstanding: closing,
  };
}

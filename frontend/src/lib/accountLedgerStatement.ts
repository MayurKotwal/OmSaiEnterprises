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

export type StatementPeriod = 'all' | 'month' | 'year';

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

/** YYYY-MM-DD for first day of month/year in local time */
export function boundsForPeriod(
  period: StatementPeriod,
  ref: Date = new Date()
): { start: string | null; end: string | null; label: string } {
  if (period === 'all') {
    return { start: null, end: null, label: 'All dates' };
  }
  const y = ref.getFullYear();
  const m = ref.getMonth();
  if (period === 'month') {
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    const startStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
    const endStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
    return {
      start: startStr,
      end: endStr,
      label: start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    };
  }
  const start = new Date(y, 0, 1);
  const end = new Date(y, 11, 31);
  const pad = (n: number) => String(n).padStart(2, '0');
  const startStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
  const endStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
  return { start: startStr, end: endStr, label: `Year ${y}` };
}

export function expandBillingRowsToJournal(rows: BillingLedgerRow[]): JournalLine[] {
  const out: JournalLine[] = [];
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
    const payDayRaw = row.PaymentReceivedDate
      ? sliceDayKeyFromMysqlDate(String(row.PaymentReceivedDate))
      : '';
    const payDay = payDayRaw && payDayRaw.length >= 10 ? payDayRaw : invDay;
    const payTs = parseDayToTs(payDay);

    if (totalAmount > 0) {
      out.push({
        ts: invTs,
        sortOrd: 0,
        dayKey: invDay,
        particulars: `Invoice ${row.InvoiceNo}`,
        vchType: 'Invoice',
        vchNo: String(row.InvoiceNo ?? ''),
        debit: 0,
        credit: totalAmount,
      });
    }

    if (totalPaid > 0) {
      const method = row.PaymentMethod && String(row.PaymentMethod) !== 'None'
        ? String(row.PaymentMethod)
        : 'Payment';
      out.push({
        ts: payTs,
        sortOrd: 1,
        dayKey: payDay,
        particulars: `Payment received — ${method}`,
        vchType: 'Payment',
        vchNo: String(row.InvoiceNo ?? ''),
        debit: totalPaid,
        credit: 0,
      });
    }
  }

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
  period: StatementPeriod,
  refDate: Date = new Date()
): {
  rows: AccountDisplayRow[];
  periodLabel: string;
  periodDebit: number;
  periodCredit: number;
  closingOutstanding: number;
} {
  const journal = expandBillingRowsToJournal(rows);
  const { start, end, label } = boundsForPeriod(period, refDate);
  const useWindow = Boolean(start && end);

  const periodLines = useWindow
    ? journal.filter((j) => j.dayKey >= start! && j.dayKey <= end!)
    : [...journal];

  let opening = 0;
  if (useWindow) {
    opening = sumJournalBeforeDay(journal, start!);
  }

  const display: AccountDisplayRow[] = [];
  let k = 0;
  let running = useWindow ? opening : 0;

  if (useWindow && opening !== 0) {
    display.push({
      key: `op-${k++}`,
      dateDisplay: formatLedgerDate(parseDayToTs(start!)),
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
    const endTs = useWindow && end ? parseDayToTs(end) : journal.length ? journal[journal.length - 1].ts : 0;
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

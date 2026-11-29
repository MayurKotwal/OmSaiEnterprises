'use client';

import React, { useMemo, useState } from 'react';
import {
  type BillingLedgerRow,
  type BillingPaymentReceiptRow,
  type LedgerDateRange,
  ALL_LEDGER_DATES,
  buildAccountLedgerDisplay,
  formatInr,
  ledgerPresetThisMonth,
  ledgerPresetThisYear,
} from '@/lib/accountLedgerStatement';

const th: React.CSSProperties = {
  padding: 10,
  border: '1px solid #ccc',
  textAlign: 'center',
  fontWeight: 600,
};

const td: React.CSSProperties = {
  padding: 8,
  border: '1px solid #ccc',
  textAlign: 'center',
};

const dateInputStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid #ccc',
};

const presetBtnStyle: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 6,
  border: '1px solid #ccc',
  background: '#fff',
  cursor: 'pointer',
  fontSize: 13,
};

interface AccountLedgerSectionProps {
  rows: BillingLedgerRow[];
  /** Individual payment rows from billing_payment_receipt */
  paymentReceipts?: BillingPaymentReceiptRow[];
  customerName: string;
  ledgerTitle: string;
  /** Controlled date range (e.g. for export). */
  dateRange?: LedgerDateRange;
  onDateRangeChange?: (range: LedgerDateRange) => void;
}

export function AccountLedgerSection({
  rows,
  paymentReceipts = [],
  customerName,
  ledgerTitle,
  dateRange: dateRangeProp,
  onDateRangeChange,
}: AccountLedgerSectionProps) {
  const [internalRange, setInternalRange] = useState<LedgerDateRange>(ALL_LEDGER_DATES);
  const dateRange = dateRangeProp ?? internalRange;
  const setDateRange = onDateRangeChange ?? setInternalRange;

  const view = useMemo(
    () => buildAccountLedgerDisplay(rows, dateRange, paymentReceipts),
    [rows, dateRange, paymentReceipts]
  );

  if (!customerName) {
    return null;
  }

  return (
    <div style={{ marginTop: 24, marginBottom: 16 }}>
      <h3 style={{ marginBottom: 8 }}>
        Customer account ledger ({ledgerTitle})
      </h3>
      <p style={{ fontSize: 14, color: '#555', marginBottom: 12, maxWidth: 720 }}>
        Invoices appear as credits (billed amounts). Payments appear as debits. Closing
        outstanding is shown below the table. Pick a start and/or end date to filter the
        ledger; leave both empty for full history.
      </p>
      <div
        style={{
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>From</span>
          <input
            type="date"
            aria-label="Ledger start date"
            value={dateRange.startDate ?? ''}
            onChange={(e) =>
              setDateRange({
                ...dateRange,
                startDate: e.target.value || null,
              })
            }
            style={dateInputStyle}
          />
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>To</span>
          <input
            type="date"
            aria-label="Ledger end date"
            value={dateRange.endDate ?? ''}
            onChange={(e) =>
              setDateRange({
                ...dateRange,
                endDate: e.target.value || null,
              })
            }
            style={dateInputStyle}
          />
        </label>
        <button
          type="button"
          style={presetBtnStyle}
          onClick={() => setDateRange(ALL_LEDGER_DATES)}
        >
          All dates
        </button>
        <button
          type="button"
          style={presetBtnStyle}
          onClick={() => setDateRange(ledgerPresetThisMonth())}
        >
          This month
        </button>
        <button
          type="button"
          style={presetBtnStyle}
          onClick={() => setDateRange(ledgerPresetThisYear())}
        >
          This year
        </button>
        <span style={{ color: '#666', width: '100%' }}>{view.periodLabel}</span>
      </div>

      {rows.length === 0 ? (
        <p style={{ color: '#888' }}>
          Load full customer history to see this ledger (click Search after selecting a
          customer). Date filters above still apply to the invoice table; this section
          uses complete invoice history for correct opening balances.
        </p>
      ) : view.rows.length === 0 ? (
        <p style={{ color: '#888' }}>No transactions in this period.</p>
      ) : (
        <>
          <div style={{ overflowX: 'auto', border: '1px solid #ccc', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#d3d3d3' }}>
                  <th style={th}>Date</th>
                  <th style={th}>Dr/Cr</th>
                  <th style={{ ...th, textAlign: 'left', minWidth: 220 }}>Particulars</th>
                  <th style={th}>Vch type</th>
                  <th style={th}>Vch no.</th>
                  <th style={th}>Debit</th>
                  <th style={th}>Credit</th>
                </tr>
              </thead>
              <tbody>
                {view.rows
                  .filter((r) => r.kind !== 'closing')
                  .map((r) => (
                    <tr
                      key={r.key}
                      style={{
                        background: r.kind === 'opening' ? '#f5f0fa' : undefined,
                      }}
                    >
                      <td style={td}>{r.dateDisplay}</td>
                      <td style={td}>{r.drCr}</td>
                      <td style={{ ...td, textAlign: 'left' }}>{r.particulars}</td>
                      <td style={td}>{r.vchType}</td>
                      <td style={td}>{r.vchNo}</td>
                      <td style={td}>{r.debit ? formatInr(r.debit) : '—'}</td>
                      <td style={td}>{r.credit ? formatInr(r.credit) : '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div
            style={{
              marginTop: 10,
              padding: 12,
              background: '#f9f9f9',
              borderRadius: 6,
              border: '1px solid #ccc',
              fontSize: 14,
            }}
          >
            <div>
              <strong>Period total —</strong> Debit {formatInr(view.periodDebit)} · Credit{' '}
              {formatInr(view.periodCredit)}
            </div>
            <div style={{ marginTop: 8, fontSize: 15 }}>
              <strong>Outstanding (closing balance):</strong>{' '}
              {formatInr(view.closingOutstanding)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

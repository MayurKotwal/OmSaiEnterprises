'use client';

import React, { useMemo, useState } from 'react';
import {
  type BillingLedgerRow,
  type StatementPeriod,
  buildAccountLedgerDisplay,
  formatInr,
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

interface AccountLedgerSectionProps {
  rows: BillingLedgerRow[];
  customerName: string;
  ledgerTitle: string;
  /** When set with onPeriodChange, period is controlled by parent (e.g. for export). */
  period?: StatementPeriod;
  onPeriodChange?: (p: StatementPeriod) => void;
}

export function AccountLedgerSection({
  rows,
  customerName,
  ledgerTitle,
  period: periodProp,
  onPeriodChange,
}: AccountLedgerSectionProps) {
  const [internalPeriod, setInternalPeriod] = useState<StatementPeriod>('all');
  const period = periodProp ?? internalPeriod;
  const setPeriod = onPeriodChange ?? setInternalPeriod;

  const view = useMemo(
    () => buildAccountLedgerDisplay(rows, period),
    [rows, period]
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
        Invoices appear as credits (billed amounts). Payments appear as debits. The
        outstanding column is a running balance (amount still receivable). Use the period
        control to review this month, this calendar year, or full history.
      </p>
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <label htmlFor="account-ledger-period">Period</label>
        <select
          id="account-ledger-period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as StatementPeriod)}
          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #ccc' }}
        >
          <option value="all">All dates</option>
          <option value="month">This month</option>
          <option value="year">This calendar year</option>
        </select>
        <span style={{ color: '#666' }}>{view.periodLabel}</span>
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
                  <th style={th}>Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {view.rows.map((r) => (
                  <tr
                    key={r.key}
                    style={{
                      background:
                        r.kind === 'opening' || r.kind === 'closing'
                          ? '#f5f0fa'
                          : undefined,
                    }}
                  >
                    <td style={td}>{r.dateDisplay}</td>
                    <td style={td}>{r.drCr}</td>
                    <td style={{ ...td, textAlign: 'left' }}>{r.particulars}</td>
                    <td style={td}>{r.vchType}</td>
                    <td style={td}>{r.vchNo}</td>
                    <td style={td}>{r.debit ? formatInr(r.debit) : '—'}</td>
                    <td style={td}>{r.credit ? formatInr(r.credit) : '—'}</td>
                    <td
                      style={{
                        ...td,
                        fontWeight: r.kind === 'closing' ? 600 : undefined,
                      }}
                    >
                      {formatInr(r.outstanding)}
                    </td>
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
            <strong>Period movements:</strong> Debit {formatInr(view.periodDebit)} · Credit{' '}
            {formatInr(view.periodCredit)} ·{' '}
            <strong>Closing outstanding {formatInr(view.closingOutstanding)}</strong>
          </div>
        </>
      )}
    </div>
  );
}

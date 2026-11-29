/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */

'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { getApiBaseUrl } from '@/lib/apiBase';

// Dynamically import react-select without SSR.
const ReactSelect = dynamic(() => import('react-select'), { ssr: false });

function localDateInputValue(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const NonAddPaymentPopup = () => {
  const router = useRouter();
  const [customerList, setCustomerList] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentReceivedDate, setPaymentReceivedDate] = useState(() =>
    localDateInputValue()
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCustomerNames();
  }, []);

  const fetchCustomerNames = async () => {
    try {
      const response = await axios.get(`${getApiBaseUrl()}/nongstcustomer`);
      const customers = (response.data as any[]).map((customer: any) => ({
        label: customer.name,
        value: customer.name,
      }));
      setCustomerList(customers);
    } catch (error) {
      console.error('Error fetching customer names:', error);
    }
  };

  const handleSave = async () => {
    setError('');
    if (!selectedCustomer || !paymentAmount) {
      setError('Please fill all fields.');
      return;
    }

    setSaving(true);
    try {
      const response = await axios.post(`${getApiBaseUrl()}/nonaddPayment`, {
        customer_id: selectedCustomer.value,
        amount: parseFloat(paymentAmount),
        method: paymentMethod,
        paymentReceivedDate,
      });
      sessionStorage.setItem(
        'billingLedgerResume',
        JSON.stringify({
          ledger: 'nongst',
          customer: selectedCustomer.value as string,
        })
      );
      const data = response.data as {
        message?: string;
        advanceRecorded?: number;
      };
      const msg =
        data.message ||
        (data.advanceRecorded && data.advanceRecorded > 0
          ? `Advance of ₹${data.advanceRecorded.toFixed(2)} recorded (no pending invoices).`
          : 'Payment saved successfully.');
      window.alert(msg);
      router.push('/NonGstBilling_ledger');
    } catch (error: unknown) {
      console.error('Error adding payment:', error);
      let msg = 'Failed to add payment. Please try again.';
      if (axios.isAxiosError(error) && error.response?.data) {
        const d = error.response.data as { error?: string };
        if (typeof d.error === 'string') msg = d.error;
      }
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const clearForm = () => {
    setSelectedCustomer(null);
    setPaymentAmount('');
    setPaymentMethod('cash');
    setPaymentReceivedDate(localDateInputValue());
    setError('');
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="bg-white p-6 rounded-lg shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Add Payment</h2>

        <ReactSelect
          options={customerList}
          value={selectedCustomer}
          onChange={setSelectedCustomer}
          placeholder="Select Customer"
          className="mb-4"
        />

        <input
          type="number"
          placeholder="Payment Amount"
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(e.target.value)}
          className="w-full p-2 border border-gray-300 rounded mb-4"
        />

        <label className="block text-sm font-medium text-gray-700 mb-1">
          Payment received date
        </label>
        <input
          type="date"
          value={paymentReceivedDate}
          onChange={(e) => setPaymentReceivedDate(e.target.value)}
          className="w-full p-2 border border-gray-300 rounded mb-4"
        />

        <div className="mb-4">
          <p className="mb-2 font-medium">Payment Method:</p>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="cash"
                checked={paymentMethod === 'cash'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <span>Cash</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="bankTransfer"
                checked={paymentMethod === 'bankTransfer'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <span>Bank Transfer</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="upi"
                checked={paymentMethod === 'upi'}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <span>UPI</span>
            </label>
          </div>
        </div>

        {error && <p className="text-red-500 mb-4">{error}</p>}

        <div className="flex justify-between">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white p-2 rounded w-1/2 mr-2"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            onClick={clearForm}
            className="bg-gray-500 hover:bg-gray-600 text-white p-2 rounded w-1/2"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
};

export default NonAddPaymentPopup;

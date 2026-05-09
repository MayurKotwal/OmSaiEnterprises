/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */

"use client";

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { FaTrash } from 'react-icons/fa';
import Image from 'next/image';
import { getApiBaseUrl } from '@/lib/apiBase';

type NonGstInvoiceRow = {
  customer_name: string;
  created_at: string;
  editable?: boolean;
};

const ViewNonGSTInvoices = () => {
  const normalizeInvoiceRow = (row: Record<string, unknown>): NonGstInvoiceRow => {
    const raw = row.editable;
    const editable =
      raw === true ||
      raw === 1 ||
      raw === '1' ||
      Number(raw) === 1 ||
      (typeof raw === 'bigint' && Number(raw) === 1);
    return {
      customer_name: String(row.customer_name ?? ''),
      created_at: String(row.created_at ?? ''),
      editable,
    };
  };

  const canEditInvoice = (item: NonGstInvoiceRow) => Boolean(item.editable);

  const [invoices, setInvoices] = useState<NonGstInvoiceRow[]>([]);
  const [searchName, setSearchName] = useState('');
  const [filteredInvoices, setFilteredInvoices] = useState<NonGstInvoiceRow[]>([]);
  const router = useRouter();

  // Component to format a date string for display (MM/DD/YYYY at HH:mm:ss)
  const FormattedDate = ({ dateString }: { dateString: string }) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is zero-indexed
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return (
      <span>
        {month}/{day}/{year} at {hours}:{minutes}:{seconds}
      </span>
    );
  };

  // Function to format a date string for use in URLs (YYYY-MM-DD HH:mm:ss)
  const formatDateForUrl = (dateString: string) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const response = await axios.get(`${getApiBaseUrl()}/allnongstinvoices`);
      const rows = (response.data as Record<string, unknown>[]).map(normalizeInvoiceRow);
      setInvoices(rows);
      setFilteredInvoices(rows);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    }
  };

  const searchByCustomer = async () => {
    const q = searchName.trim();
    if (!q) {
      window.alert('Please enter a customer name.');
      return;
    }
    try {
      const response = await axios.get(
        `${getApiBaseUrl()}/nongstinvoices/customer/${encodeURIComponent(q)}`
      );
      const rows = (response.data as Record<string, unknown>[]).map(normalizeInvoiceRow);
      setFilteredInvoices(rows);
      if (rows.length === 0) {
        window.alert('No invoices found for this customer.');
      }
    } catch (error) {
      console.error('Error searching invoices:', error);
      window.alert('Search failed. Check that the API server is running.');
    }
  };

  // Function to open the download URL in a new browser tab
  const openInBrowser = (customerName: string, createdAt: string) => {
    const formattedDate = formatDateForUrl(createdAt);
    const encodedCreatedAt = encodeURIComponent(formattedDate);
    const url = `${getApiBaseUrl()}/nongstinvoices/${encodeURIComponent(customerName)}/${encodedCreatedAt}/download`;
    window.open(url, '_blank');
  };

  const deleteNonGstInvoice = async (customerName: string, createdAt: string) => {
    const formattedDate = formatDateForUrl(createdAt);
    const encodedCreatedAt = encodeURIComponent(formattedDate);
    const url = `${getApiBaseUrl()}/deleteNonGstinvoices/${encodeURIComponent(customerName)}/${encodedCreatedAt}`;
    try {
      await axios.delete(url);
      window.alert('Invoice deleted successfully');
      setInvoices(prev =>
        prev.filter(
          invoice =>
            !(invoice.customer_name === customerName && invoice.created_at === createdAt)
        )
      );

      setFilteredInvoices(prev =>
        prev.filter(
          invoice =>
            !(invoice.customer_name === customerName && invoice.created_at === createdAt)
        )
      );
    } catch (error) {
      console.error('Error deleting invoice:', error);
      window.alert('Failed to delete invoice');
    }
  };

  const confirmDeleteNonGstInvoice = (customerName: string, createdAt: string) => {
    if (window.confirm('Are you sure you want to delete this Non-GST invoice?')) {
      deleteNonGstInvoice(customerName, createdAt);
    }
  };


  return (
    <div className="container">
      {/* Header with User Info */}
      <div className="header-container">
        <div className="user-img">
          <Image
            src="/webbuild/images/usericon.png"
            alt="User Icon"
            width={50}
            height={50}
            className="usrimg"
          />
        </div>
        <div className="user-info">
          <p className="helloname">Hello,</p>
          <p className="username">OmSai</p>
        </div>
      </div>

      <h2>This is Non GST section</h2>

      {/* Navigation Buttons */}
      <div className="buttons-container">
        <button
          className="view-invoices-button"
          onClick={() => router.push('/GenerateNonGSTInvoice')}
        >
          New Invoice
        </button>
        <button
          className="view-invoices-button"
          onClick={() => router.push('/NonGstBilling_ledger')}
        >
          Billing Ledger
        </button>
      </div>

      {/* Search Section */}
      <input
        type="text"
        className="search-input"
        placeholder="Search by customer name"
        value={searchName}
        onChange={(e) => setSearchName(e.target.value)}
      />
      <button className="search-button" onClick={searchByCustomer}>
        Search
      </button>

      {/* Invoice List */}
      <div className="invoices-list">
        {filteredInvoices.map((item, index) => (
          <div key={index} className="invoice-item">
            <div
              className="delete-icon"
              onClick={() => confirmDeleteNonGstInvoice(item.customer_name, item.created_at)}
            >
              <FaTrash size={24} color="red" />
            </div>
            <p className="invoice-text">Customer: {item.customer_name}</p>
            <p>
              <FormattedDate dateString={item.created_at} />
            </p>
            <div className="invoice-actions">
              <button
                type="button"
                className={canEditInvoice(item) ? 'edit-button' : 'edit-button edit-button-disabled'}
                disabled={!canEditInvoice(item)}
                title={
                  canEditInvoice(item)
                    ? 'Edit line items and totals'
                    : 'Older PDF-only invoices have no saved product data to edit.'
                }
                onClick={() =>
                  router.push(
                    `/EditNonGSTInvoice?customer=${encodeURIComponent(item.customer_name)}&created=${encodeURIComponent(formatDateForUrl(item.created_at))}`
                  )
                }
              >
                Edit
              </button>
              <button
                type="button"
                className="download-button"
                onClick={() => openInBrowser(item.customer_name, item.created_at)}
              >
                Download
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Styled JSX for component styling */}
      <style jsx>{`
        .container {
          padding: 20px;
        }
        .header-container {
          display: flex;
          align-items: center;
          margin-bottom: 20px;
        }
        .user-img {
          width: 50px;
          height: 50px;
          border-radius: 20px;
          overflow: hidden;
        }
        .user-info {
          margin-left: 10px;
        }
        .helloname {
          font-size: 14px;
          color: gray;
          margin: 0;
        }
        .username {
          font-size: 18px;
          font-weight: bold;
          color: darkslategrey;
          margin: 0;
        }
        .buttons-container {
          display: flex;
          justify-content: space-between;
          margin-bottom: 20px;
        }
        .view-invoices-button {
          padding: 10px;
          width: 48%;
          background-color: #841584;
          border: none;
          border-radius: 18px;
          color: white;
          font-size: 16px;
          cursor: pointer;
        }
        .search-input {
          height: 40px;
          width: 100%;
          border: 1px solid gray;
          margin-bottom: 12px;
          padding: 8px;
          border-radius: 5px;
          box-sizing: border-box;
        }
        .search-button {
          background-color: #841584;
          padding: 10px 0;
          border: none;
          border-radius: 5px;
          margin-bottom: 20px;
          width: 100%;
          color: white;
          font-size: 16px;
          cursor: pointer;
        }
        .invoice-item {
          position: relative;
          padding: 16px;
          border-bottom: 1px solid gray;
          background-color: #f9f9f9;
          margin: 8px 0;
          border-radius: 5px;
        }
        .invoice-text {
          font-size: 16px;
          margin-bottom: 8px;
        }
        .delete-icon {
          position: absolute;
          top: 8px;
          right: 8px;
          z-index: 1;
          cursor: pointer;
        }
        .invoice-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 10px;
        }
        .edit-button {
          background-color: white;
          color: #841584;
          border: 2px solid #841584;
          padding: 10px;
          border-radius: 5px;
          font-size: 16px;
          cursor: pointer;
          width: 100%;
        }
        .edit-button-disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .download-button {
          background-color: darkslategrey;
          padding: 10px;
          border: none;
          border-radius: 5px;
          color: white;
          font-size: 16px;
          cursor: pointer;
          width: 100%;
        }
      `}</style>
    </div>
  );
};

export default ViewNonGSTInvoices;

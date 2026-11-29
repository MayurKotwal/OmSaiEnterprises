"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardContent,
  CardActions,
  TextField,
  Typography,
  CircularProgress,
} from "@mui/material";
import { getApiBaseUrl } from "@/lib/apiBase";
import { decimalInputSlotProps } from "@/lib/numericFieldProps";

interface Product {
  name: string;
  quantity: string;
  rate: string;
}

export default function EditNonGSTInvoice() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerParam, setCustomerParam] = useState("");
  const [createdParam, setCreatedParam] = useState("");

  const [customerDetails, setCustomerDetails] = useState({
    name: "",
    mobile: "",
    address: "",
  });
  const [products, setProducts] = useState<Product[]>([
    { name: "", quantity: "", rate: "" },
  ]);

  const loadPayload = useCallback(async () => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const customer = sp.get("customer") || "";
    const createdRaw = sp.get("created") || "";
    if (!customer || !createdRaw) {
      setError("Missing customer or created date. Open this page from View Non-GST Invoices → Edit.");
      setLoading(false);
      return;
    }
    setCustomerParam(customer);
    setCreatedParam(createdRaw);
    const base = getApiBaseUrl();
    const url = `${base}/nongstinvoices/${encodeURIComponent(customer)}/${encodeURIComponent(createdRaw)}/payload`;
    try {
      const { data } = await axios.get(url);
      if (!data.editable || !data.payload) {
        setError(
          data.message ||
            "This invoice cannot be edited (no saved product data)."
        );
        setLoading(false);
        return;
      }
      const p = data.payload;
      setCustomerDetails({
        name: p.customerName || "",
        mobile: p.customerMobile || "",
        address: p.customerAddress || "",
      });
      const lines = Array.isArray(p.products) ? p.products : [];
      setProducts(
        lines.length
          ? lines.map((x: { name?: string; quantity?: number; rate?: number }) => ({
              name: x.name || "",
              quantity: String(x.quantity ?? ""),
              rate: String(x.rate ?? ""),
            }))
          : [{ name: "", quantity: "", rate: "" }]
      );
      setError(null);
    } catch (e) {
      console.error(e);
      setError("Could not load invoice for editing.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayload();
  }, [loadPayload]);

  const handleCustomerChange = (key: string, value: string) => {
    setCustomerDetails((prev) => ({ ...prev, [key]: value }));
  };

  const addProduct = () => {
    setProducts((prev) => [...prev, { name: "", quantity: "", rate: "" }]);
  };

  const deleteProduct = (index: number) => {
    setProducts((prev) => prev.filter((_, i) => i !== index));
  };

  const saveInvoice = async () => {
    if (!customerParam || !createdParam) return;
    setSaving(true);
    setError(null);
    const base = getApiBaseUrl();
    const url = `${base}/nongstinvoices/${encodeURIComponent(customerParam)}/${encodeURIComponent(createdParam)}`;
    try {
      await axios.put(url, {
        customerMobile: customerDetails.mobile,
        customerAddress: customerDetails.address,
        products: products.map((product) => ({
          name: product.name,
          quantity: parseFloat(product.quantity),
          rate: parseFloat(product.rate),
        })),
      });
      window.alert("Invoice updated successfully.");
      router.push("/ViewNonGSTinvoices");
    } catch (e: unknown) {
      console.error(e);
      let msg = "Failed to update invoice.";
      if (axios.isAxiosError(e) && e.response?.data?.error) {
        msg = String(e.response.data.error);
      }
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex justify-center items-center min-h-[200px]">
        <CircularProgress sx={{ color: "#841584" }} />
      </div>
    );
  }

  return (
    <div className="p-6">
      <Typography variant="h5" gutterBottom>
        Edit non-GST invoice
      </Typography>
      {error && (
        <Typography color="error" className="mb-4">
          {error}
        </Typography>
      )}

      <Card className="mb-6">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Customer (name is fixed for this invoice)
          </Typography>
          <TextField label="Customer name" value={customerDetails.name} fullWidth margin="normal" disabled />
          {(["mobile", "address"] as const).map((field) => (
            <TextField
              key={field}
              label={field.charAt(0).toUpperCase() + field.slice(1)}
              value={customerDetails[field]}
              onChange={(e) => handleCustomerChange(field, e.target.value)}
              fullWidth
              margin="normal"
            />
          ))}
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Products
          </Typography>
          {products.map((product, index) => (
            <Card key={index} className="mb-4">
              <CardContent>
                <Typography variant="subtitle1">Product {index + 1}</Typography>
                <TextField
                  label="Product name"
                  value={product.name}
                  onChange={(e) => {
                    const next = [...products];
                    next[index].name = e.target.value;
                    setProducts(next);
                  }}
                  fullWidth
                  margin="dense"
                />
                <TextField
                  label="Quantity"
                  type="text"
                  slotProps={decimalInputSlotProps}
                  value={product.quantity}
                  onChange={(e) => {
                    const next = [...products];
                    next[index].quantity = e.target.value;
                    setProducts(next);
                  }}
                  fullWidth
                  margin="dense"
                />
                <TextField
                  label="Rate"
                  type="text"
                  slotProps={decimalInputSlotProps}
                  value={product.rate}
                  onChange={(e) => {
                    const next = [...products];
                    next[index].rate = e.target.value;
                    setProducts(next);
                  }}
                  fullWidth
                  margin="dense"
                />
              </CardContent>
              <CardActions>
                <Button variant="outlined" color="error" onClick={() => deleteProduct(index)}>
                  Remove line
                </Button>
              </CardActions>
            </Card>
          ))}
          <Button variant="outlined" onClick={addProduct}>
            Add product line
          </Button>
        </CardContent>
      </Card>

      <div className="flex gap-2 flex-wrap">
        <Button variant="outlined" onClick={() => router.push("/ViewNonGSTinvoices")}>
          Cancel
        </Button>
        <Button
          variant="contained"
          sx={{ backgroundColor: "#841584" }}
          onClick={saveInvoice}
          disabled={saving}
        >
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}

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

interface Customer {
  name: string;
  mobile: string;
  address: string;
  gstin: string;
}

interface Product {
  name: string;
  quantity: string;
  rate: string;
  gst: string;
  hsn: string;
}

function formatDateForUrl(dateString: string): string {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export default function EditGstInvoice() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerParam, setCustomerParam] = useState("");
  const [createdParam, setCreatedParam] = useState("");

  const [customerDetails, setCustomerDetails] = useState<Customer>({
    name: "",
    mobile: "",
    address: "",
    gstin: "",
  });
  const [products, setProducts] = useState<Product[]>([
    { name: "", quantity: "", rate: "", gst: "18", hsn: "998717" },
  ]);

  const loadPayload = useCallback(async () => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const customer = sp.get("customer") || "";
    const createdRaw = sp.get("created") || "";
    if (!customer || !createdRaw) {
      setError("Missing customer or created date. Open this page from View Invoices → Edit.");
      setLoading(false);
      return;
    }
    setCustomerParam(customer);
    setCreatedParam(createdRaw);
    const base = getApiBaseUrl();
    const url = `${base}/invoices/${encodeURIComponent(customer)}/${encodeURIComponent(createdRaw)}/payload`;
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
        gstin: p.customerGstin || "",
      });
      const lines = Array.isArray(p.products) ? p.products : [];
      setProducts(
        lines.length
          ? lines.map((x: { name?: string; quantity?: number; rate?: number; gst?: number; hsn?: string }) => ({
              name: x.name || "",
              quantity: String(x.quantity ?? ""),
              rate: String(x.rate ?? ""),
              gst: String(x.gst ?? "18"),
              hsn: String(x.hsn ?? "998717"),
            }))
          : [{ name: "", quantity: "", rate: "", gst: "18", hsn: "998717" }]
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

  const handleCustomerChange = (key: keyof Customer, value: string) => {
    setCustomerDetails((prev) => ({ ...prev, [key]: value }));
  };

  const addProduct = () => {
    setProducts((prev) => [
      ...prev,
      { name: "", quantity: "", rate: "", gst: "18", hsn: "998717" },
    ]);
  };

  const deleteProduct = (index: number) => {
    setProducts((prev) => prev.filter((_, i) => i !== index));
  };

  const saveInvoice = async () => {
    if (!customerParam || !createdParam) return;
    setSaving(true);
    setError(null);
    const base = getApiBaseUrl();
    const url = `${base}/invoices/${encodeURIComponent(customerParam)}/${encodeURIComponent(createdParam)}`;
    try {
      await axios.put(url, {
        customerMobile: customerDetails.mobile,
        customerAddress: customerDetails.address,
        customerGstin: customerDetails.gstin,
        products: products.map((product) => ({
          name: product.name,
          quantity: parseFloat(product.quantity),
          rate: parseFloat(product.rate),
          gst: parseFloat(product.gst),
          hsn: product.hsn,
        })),
      });
      window.alert("Invoice updated successfully.");
      router.push("/ViewInvoices");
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
        Edit GST invoice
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
          {(["mobile", "address", "gstin"] as const).map((field) => (
            <TextField
              key={field}
              label={field === "gstin" ? "GSTIN" : field.charAt(0).toUpperCase() + field.slice(1)}
              value={customerDetails[field]}
              onChange={(e) => handleCustomerChange(field, e.target.value)}
              fullWidth
              margin="normal"
              inputProps={field === "gstin" ? { style: { textTransform: "uppercase" } } : {}}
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
                <Typography variant="subtitle1" gutterBottom>
                  Product {index + 1}
                </Typography>
                <TextField
                  label="Product name"
                  value={product.name}
                  onChange={(e) => {
                    const next = [...products];
                    next[index].name = e.target.value;
                    setProducts(next);
                  }}
                  fullWidth
                  margin="normal"
                />
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="Quantity"
                    type="number"
                    value={product.quantity}
                    onChange={(e) => {
                      const next = [...products];
                      next[index].quantity = e.target.value;
                      setProducts(next);
                    }}
                    margin="normal"
                  />
                  <TextField
                    label="Rate"
                    type="number"
                    value={product.rate}
                    onChange={(e) => {
                      const next = [...products];
                      next[index].rate = e.target.value;
                      setProducts(next);
                    }}
                    margin="normal"
                  />
                  <TextField
                    label="GST (%)"
                    type="number"
                    value={product.gst}
                    onChange={(e) => {
                      const next = [...products];
                      next[index].gst = e.target.value;
                      setProducts(next);
                    }}
                    margin="normal"
                  />
                  <TextField
                    label="HSN"
                    value={product.hsn}
                    onChange={(e) => {
                      const next = [...products];
                      next[index].hsn = e.target.value;
                      setProducts(next);
                    }}
                    margin="normal"
                  />
                </div>
              </CardContent>
              <CardActions>
                <Button color="error" onClick={() => deleteProduct(index)}>
                  Remove line
                </Button>
              </CardActions>
            </Card>
          ))}
          <Button variant="outlined" onClick={addProduct} className="mt-2">
            Add product line
          </Button>
        </CardContent>
      </Card>

      <div className="flex gap-2 flex-wrap">
        <Button variant="outlined" onClick={() => router.push("/ViewInvoices")}>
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

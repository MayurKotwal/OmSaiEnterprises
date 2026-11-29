/* eslint-disable @typescript-eslint/no-explicit-any */


"use client"; // Ensures it runs in the browser

import { useState, useEffect } from "react";
import axios from "axios";
import { getApiBaseUrl } from "@/lib/apiBase";
import { decimalInputSlotProps } from "@/lib/numericFieldProps";
import {
  Button,
  Card,
  CardContent,
  CardActions,
  TextField,
  Typography,
} from "@mui/material";

const GenerateNonGSTInvoice = () => {
  const [isNewCustomer, setIsNewCustomer] = useState<boolean>(true);
  const [customerDetails, setCustomerDetails] = useState({
    name: "",
    mobile: "",
    address: "",
  });
  const [customersList, setCustomersList] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [products, setProducts] = useState<{ name: string; quantity: string; rate: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<{ mobile?: string }>({});
  const [submitError, setSubmitError] = useState<string>("");
  const [submitSuccess, setSubmitSuccess] = useState<string>("");

  useEffect(() => {
    axios
      .get(`${getApiBaseUrl()}/nongstcustomer`)
      .then((response) => setCustomersList(response.data as any[]))
      .catch((error) => console.error("Error fetching customers:", error));
  }, []);

  const handleCustomerChange = (key: string, value: string) => {
    setCustomerDetails((prev) => ({ ...prev, [key]: value }));
    // clear field-level error when user edits
    if (key === "mobile") setFieldErrors((prev) => ({ ...prev, mobile: undefined }));
    setSubmitError("");
  };

  const handleExistingCustomerSearch = () => {
    const matchedCustomer = customersList.find(
      (customer) =>
        customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.mobile.includes(searchQuery)
    );

    if (matchedCustomer) {
      setSelectedCustomer(matchedCustomer);
      setCustomerDetails(matchedCustomer);
    } else {
      window.alert("No customer matches your search.");
    }
  };

  const addProduct = () => {
    setProducts([...products, { name: "", quantity: "", rate: "" }]);
  };

  const deleteProduct = (index: number) => {
    setProducts(products.filter((_, i) => i !== index));
  };

  const generateInvoice = async () => {
    setSubmitError("");
    setSubmitSuccess("");
    setFieldErrors({});
    try {
      const response = await axios.post(`${getApiBaseUrl()}/generate-nongst-bill`, {
        customerName: customerDetails.name,
        customerMobile: customerDetails.mobile,
        customerAddress: customerDetails.address,
        products: products.map((product) => ({
          name: product.name,
          quantity: parseFloat(product.quantity),
          rate: parseFloat(product.rate),
        })),
      });

      if (response.status === 200) {
        setSubmitSuccess("Invoice generated successfully!");
      }
    } catch (error: any) {
      const data = error?.response?.data;
      if (error?.response?.status === 409 && data?.error === "DUPLICATE_MOBILE") {
        setFieldErrors({ mobile: "This mobile number is already registered." });
      } else {
        setSubmitError(data?.message || "Failed to generate invoice. Please try again.");
      }
    }
  };

  return (
    <div className="p-6">
      <div className="flex gap-4 mb-6">
        <Button variant="contained" onClick={() => setIsNewCustomer(true)}>
          New Customer
        </Button>
        <Button variant="contained" onClick={() => setIsNewCustomer(false)}>
          Existing Customer
        </Button>
      </div>

      {isNewCustomer ? (
        <Card className="mb-6 p-4">
          <CardContent>
            <Typography variant="h6">New Customer Details</Typography>
            {["name", "mobile", "address"].map((field) => (
              <TextField
                key={field}
                label={`Customer ${field.charAt(0).toUpperCase() + field.slice(1)}`}
                value={customerDetails[field as keyof typeof customerDetails]}
                onChange={(e) => handleCustomerChange(field, e.target.value)}
                fullWidth
                margin="dense"
                error={field === "mobile" && !!fieldErrors.mobile}
                helperText={field === "mobile" ? fieldErrors.mobile : undefined}
              />
            ))}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="mb-6 p-4">
            <CardContent>
              <Typography variant="h6">Search Existing Customer</Typography>
              <TextField
                label="Search Customer"
                placeholder="Search by name or mobile"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                fullWidth
                margin="dense"
              />
              <Button variant="outlined" onClick={handleExistingCustomerSearch}>
                Search
              </Button>
            </CardContent>
          </Card>

          {selectedCustomer && (
            <Card className="mb-6 p-4">
              <CardContent>
                <Typography variant="h6">Customer Details</Typography>
                {["name", "mobile", "address"].map((field) => (
                  <TextField
                    key={field}
                    label={`Customer ${field.charAt(0).toUpperCase() + field.slice(1)}`}
                    value={customerDetails[field as keyof typeof customerDetails]}
                    onChange={(e) => handleCustomerChange(field, e.target.value)}
                    fullWidth
                    margin="dense"
                  />
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Card className="mb-6 p-4">
        <CardContent>
          <Typography variant="h6">Products</Typography>
          {products.map((product, index) => (
            <Card key={index} className="mb-4 p-2">
              <CardContent>
                <Typography variant="subtitle1">Product {index + 1}</Typography>
                <TextField
                  label="Product Name"
                  value={product.name}
                  onChange={(e) => {
                    const updatedProducts = [...products];
                    updatedProducts[index].name = e.target.value;
                    setProducts(updatedProducts);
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
                    const updatedProducts = [...products];
                    updatedProducts[index].quantity = e.target.value;
                    setProducts(updatedProducts);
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
                    const updatedProducts = [...products];
                    updatedProducts[index].rate = e.target.value;
                    setProducts(updatedProducts);
                  }}
                  fullWidth
                  margin="dense"
                />
              </CardContent>
              <CardActions>
                <Button variant="outlined" color="error" onClick={() => deleteProduct(index)}>
                  Delete
                </Button>
              </CardActions>
            </Card>
          ))}
          <Button variant="outlined" onClick={addProduct}>
            Add Product
          </Button>
        </CardContent>
      </Card>

      <Button variant="contained" onClick={generateInvoice}>
        Generate Invoice
      </Button>

      {submitError && (
        <Typography color="error" variant="body2" className="mt-3">
          {submitError}
        </Typography>
      )}
      {submitSuccess && (
        <Typography color="success.main" variant="body2" className="mt-3">
          {submitSuccess}
        </Typography>
      )}
    </div>
  );
};

export default GenerateNonGSTInvoice;

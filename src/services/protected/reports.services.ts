import api from "../api";
import {
  PurchaseReportResponse,
  PurchaseReportParams,
  PharmacySalesResponse,
  PharmacySalesParams,
  ProductSalesResponse,
  ProductSalesParams,
} from "../../types/services/protected/reports.types";

// Get Purchase Report
const getPurchaseReport = async (params?: PurchaseReportParams) => {
  const queryParams = new URLSearchParams();

  if (params?.pharmacy_id) queryParams.append('pharmacy_id', params.pharmacy_id.toString());
  if (params?.start_date) queryParams.append('start_date', params.start_date);
  if (params?.end_date) queryParams.append('end_date', params.end_date);
  if (params?.entry_type) queryParams.append('entry_type', params.entry_type);
  if (params?.per_page) queryParams.append('per_page', params.per_page.toString());
  if (params?.page) queryParams.append('page', params.page.toString());

  const queryString = queryParams.toString();
  const url = queryString
    ? `/administrator/reports/purchases?${queryString}`
    : '/administrator/reports/purchases';

  const response = await api.get<PurchaseReportResponse>(url);
  return response.data;
};

// Get Pharmacy Sales Report
const getPharmacySalesReport = async (params?: PharmacySalesParams) => {
  const queryParams = new URLSearchParams();

  if (params?.start_date) queryParams.append('start_date', params.start_date);
  if (params?.end_date) queryParams.append('end_date', params.end_date);

  const queryString = queryParams.toString();
  const url = queryString
    ? `/administrator/reports/pharmacy-sales?${queryString}`
    : '/administrator/reports/pharmacy-sales';

  const response = await api.get<PharmacySalesResponse>(url);
  return response.data;
};

// Get Product Sales Report
const getProductSalesReport = async (params?: ProductSalesParams) => {
  const queryParams = new URLSearchParams();

  if (params?.pharmacy_id) queryParams.append('pharmacy_id', params.pharmacy_id.toString());
  if (params?.start_date) queryParams.append('start_date', params.start_date);
  if (params?.end_date) queryParams.append('end_date', params.end_date);

  const queryString = queryParams.toString();
  const url = queryString
    ? `/administrator/reports/product-sales?${queryString}`
    : '/administrator/reports/product-sales';

  const response = await api.get<ProductSalesResponse>(url);
  return response.data;
};

// Get Expiring Redemptions Report
const getExpiringRedemptionsReport = async (params?: { days?: number; pharmacy_id?: number }) => {
  const queryParams = new URLSearchParams();
  if (params?.days) queryParams.append('days', params.days.toString());
  if (params?.pharmacy_id) queryParams.append('pharmacy_id', params.pharmacy_id.toString());
  const queryString = queryParams.toString();
  const url = queryString
    ? `/administrator/reports/redemptions/expiring?${queryString}`
    : '/administrator/reports/redemptions/expiring';
  const response = await api.get(url);
  return response.data;
};

// Get Fraud Report
const getFraudReport = async (params?: {
  start_date?: string;
  end_date?: string;
  pharmacy_id?: number;
  search?: string;
  per_page?: number;
  page?: number;
}) => {
  const queryParams = new URLSearchParams();
  if (params?.start_date) queryParams.append('start_date', params.start_date);
  if (params?.end_date) queryParams.append('end_date', params.end_date);
  if (params?.pharmacy_id) queryParams.append('pharmacy_id', params.pharmacy_id.toString());
  if (params?.search) queryParams.append('search', params.search);
  if (params?.per_page) queryParams.append('per_page', params.per_page.toString());
  if (params?.page) queryParams.append('page', params.page.toString());
  const queryString = queryParams.toString();
  const url = queryString ? `/administrator/reports/fraud?${queryString}` : '/administrator/reports/fraud';
  const response = await api.get(url);
  return response.data;
};

// Get Reversed-in-Restock Report
const getReversedInRestockReport = async (params?: { month?: string; pharmacy_id?: number }) => {
  const queryParams = new URLSearchParams();
  if (params?.month) queryParams.append('month', params.month);
  if (params?.pharmacy_id) queryParams.append('pharmacy_id', params.pharmacy_id.toString());
  const queryString = queryParams.toString();
  const url = queryString
    ? `/administrator/reports/redemptions/reversed-in-restock?${queryString}`
    : '/administrator/reports/redemptions/reversed-in-restock';
  const response = await api.get(url);
  return response.data;
};

export { getPurchaseReport, getPharmacySalesReport, getProductSalesReport, getExpiringRedemptionsReport, getFraudReport, getReversedInRestockReport };

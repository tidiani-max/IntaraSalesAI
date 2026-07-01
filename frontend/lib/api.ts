import axios from "axios";
import Cookies from "js-cookie";
import { DashboardStats, Coupon, TableBooking } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isLoginPage = window.location.pathname === "/login";
      if (!isLoginPage) {
        Cookies.remove("access_token");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: {
    name: string;
    phone_number: string;
    password: string;
    business_type: string;
  }) => api.post("/auth/register", data),

  login: (data: { phone_number: string; password: string }) =>
    api.post("/auth/login", data),

  sendOtp: (phone_number: string) =>
    api.post("/auth/send-otp", { phone_number }),

  verifyOtp: (phone_number: string, code: string) =>
    api.post("/auth/verify-otp", { phone_number, code }),

  me: () => api.get("/auth/me"),

  updateSettings: (data: object) => api.patch("/auth/settings", data),

  connectWhatsAppManual: (data: {
    phone_number_id: string;
    access_token: string;
  }) => api.post("/auth/whatsapp/manual-connect", data),

  disconnectWhatsApp: () => api.delete("/auth/whatsapp/disconnect"),
  connectWhatsAppQr:  () => api.post("/auth/whatsapp/qr-connect"),
  getWhatsAppQrStatus: () => api.get("/auth/whatsapp/qr-status"),
  getWhatsAppFreshQr:  () => api.get("/auth/whatsapp/qr-code"),
  deleteAccount: () => api.delete("/auth/account"),

  forgotPassword: (data: { phone_number: string }) =>
    api.post("/auth/forgot-password", data),

  verifyResetOtp: (data: { phone_number: string; code: string }) =>
    api.post("/auth/verify-reset-otp", data),

  resetPassword: (data: {
    phone_number: string;
    otp_code: string;
    new_password: string;
    new_password_confirm: string;
  }) => api.post("/auth/reset-password", data),

  checkResetOtpStatus: (data: { phone_number: string }) =>
    api.post("/auth/reset-password-check", data),
};

// ── Subscription ──────────────────────────────────────────────────────────────
export const subscriptionApi = {
  status: () => api.get("/subscription/status"),
  createTransaction: () => api.post("/subscription/create-transaction"),
};

// ── Onboarding ────────────────────────────────────────────────────────────────
export const onboardingApi = {
  start: (mode: "voice" | "text" = "voice") =>
    api.get(`/onboarding/start?mode=${mode}`),

  sendVoice: (formData: FormData) =>
    api.post("/onboarding/voice", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  sendText: (data: {
    step: string;
    session_id: string;
    text: string;
    shop_name?: string;
  }) => api.post("/onboarding/text", data),

  status: (sessionId: string) =>
    api.get(`/onboarding/status/${sessionId}`),
};

// ── Products ──────────────────────────────────────────────────────────────────
export const productsApi = {
  list:   ()                         => api.get("/products/"),
  get:    (id: string)               => api.get(`/products/${id}`),
  create: (data: object)             => api.post("/products/", data),
  update: (id: string, data: object) => api.patch(`/products/${id}`, data),
  delete: (id: string)               => api.delete(`/products/${id}`),

  addVariant: (productId: string, data: {
    name: string;
    color_hex?: string | null;
    image_url?: string | null;
    stock: number;
    sort_order?: number;
  }) => api.post(`/products/${productId}/variants`, data),

  updateVariant: (productId: string, variantId: string, data: {
    name?: string;
    color_hex?: string | null;
    image_url?: string | null;
    stock?: number;
    sort_order?: number;
    is_active?: boolean;
  }) => api.patch(`/products/${productId}/variants/${variantId}`, data),

  deleteVariant: (productId: string, variantId: string) =>
    api.delete(`/products/${productId}/variants/${variantId}`),
};

// ── Upload ────────────────────────────────────────────────────────────────────
export const uploadApi = {
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post<{ url: string }>("/products/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  uploadVideo: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post<{ url: string }>("/products/upload-video", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ── Orders ────────────────────────────────────────────────────────────────────
export const ordersApi = {
  list: () => api.get("/orders/"),
  get: (id: string) => api.get(`/orders/${id}`),
  updateStatus: (id: string, status: string) => api.patch(`/orders/${id}/status`, { status }),
  confirmOrder: (id: string) => api.post(`/orders/${id}/confirm`),
  markPaid: (id: string) => api.post(`/orders/${id}/mark-paid`),
  update: (id: string, data: object) => api.patch(`/orders/${id}`, data),
  updateTracking: (id: string, provider: string, trackingNumber: string) => 
    api.patch(`/orders/${id}/tracking?tracking_provider=${provider}&tracking_number=${trackingNumber}`),
};

// ── Appointments ──────────────────────────────────────────────────────────────
export const appointmentsApi = {
  list: (status?: string, type?: string) =>
    api.get("/appointments/", {
      params: {
        ...(status ? { status } : {}),
        ...(type   ? { type }   : {}),
      },
    }),

  get: (id: string) => api.get(`/appointments/${id}`),

  create: (data: {
    service_name: string;
    customer_name: string;
    customer_phone: string;
    scheduled_at?: string;
    duration_minutes?: number;
    payment_amount?: number;
    payment_method?: string;
    notes?: string;
    staff_notes?: string;
    appointment_type?: "whatsapp" | "walk_in";
  }) => api.post("/appointments/", data),

  confirm: (id: string) =>
    api.post(`/appointments/${id}/confirm`),

  confirmPayment: (id: string, notes?: string) =>
    api.post(`/appointments/${id}/confirm-payment`, { notes }),

  markDone: (id: string) =>
    api.post(`/appointments/${id}/done`),

  cancel: (id: string, reason?: string) =>
    api.post(`/appointments/${id}/cancel`, { reason }),

  update: (id: string, data: object) =>
    api.patch(`/appointments/${id}`, data),
};

export const tableBookingsApi = {
  list: (status?: string) =>
    api.get<TableBooking[]>("/table-bookings/", { params: status ? { status } : {} }),
 
  get: (id: string) => api.get<TableBooking>(`/table-bookings/${id}`),
 
  create: (data: {
    customer_name: string;
    customer_phone: string;
    party_size: number;
    reservation_date: string;   // "YYYY-MM-DD"
    reservation_time: string;   // "HH:mm"
    notes?: string;
    staff_notes?: string;
  }) => api.post<TableBooking>("/table-bookings/", data),
 
  confirm: (id: string) => api.post<TableBooking>(`/table-bookings/${id}/confirm`),
 
  markDone: (id: string) => api.post<TableBooking>(`/table-bookings/${id}/done`),
 
  cancel: (id: string, reason?: string) =>
    api.post<TableBooking>(`/table-bookings/${id}/cancel`, { reason }),
 
  update: (id: string, data: object) =>
    api.patch<TableBooking>(`/table-bookings/${id}`, data),
};

// ── Conversations ─────────────────────────────────────────────────────────────
export const conversationsApi = {
  list: () => api.get("/conversations/"),
  get:  (id: string) => api.get(`/conversations/${id}`),

  toggleTakeover: (id: string) =>
    api.post(`/conversations/${id}/takeover`),

  verifyDocument: (
    docId: string,
    data: { is_verified?: boolean; reject_reason?: string; notes?: string }
  ) => api.patch(`/documents/${docId}/verify`, data),

  approveDocument: (docId: string) =>
    api.patch(`/documents/${docId}/verify`, { is_verified: true }),

  rejectDocument: (docId: string, reason: string) =>
    api.patch(`/documents/${docId}/verify`, { reject_reason: reason }),
};

// ── Travel Packages (Haji / Umrah) ────────────────────────────────────────────
export const travelPackagesApi = {
  list: () => api.get("/travel-packages/"),
  get:  (id: string) => api.get(`/travel-packages/${id}`),
  create: (data: object) => api.post("/travel-packages/", data),
  update: (id: string, data: object) => api.patch(`/travel-packages/${id}`, data),
  delete: (id: string) => api.delete(`/travel-packages/${id}`),

  listRegistrants: (packageId?: string) =>
    api.get("/travel-packages/registrants", {
      params: packageId ? { package_id: packageId } : {},
    }),
};

// ── Promotions ────────────────────────────────────────────────────────────────
export const promotionsApi = {
  list:    ()             => api.get("/promotions/"),
  create:  (data: object) => api.post("/promotions/", data),
  sendNow: (id: string, personalize = false) =>
    api.post(`/promotions/${id}/send`, {}, { params: { personalize } }),
  delete:  (id: string)   => api.delete(`/promotions/${id}`),
};

// ── Customers ─────────────────────────────────────────────────────────────────
export const customersApi = {
  list: () => api.get("/customers/"),
  import: (formData: FormData) =>
    api.post<{ created: number; skipped: number; total: number }>(
      "/customers/import", formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    ),
};

// ── Coupons ───────────────────────────────────────────────────────────────────
export const couponsApi = {
  /** List all coupons for the current business */
  list: () => api.get<Coupon[]>("/coupons/"),

  /** Create a new coupon */
  create: (data: {
    code: string;
    coupon_type: "loyalty" | "referral";
    discount_type: "amount" | "percentage";
    discount_value: number;
    minimum_purchase?: number | null;
    expiry_date?: string | null;
    max_uses?: number | null;
    is_active?: boolean;
    referral_threshold?: number | null;
  }) => api.post<Coupon>("/coupons/", data),

  /** Update a coupon (partial) */
  update: (id: string, data: object) => api.patch<Coupon>(`/coupons/${id}`, data),

  /** Delete a coupon */
  delete: (id: string) => api.delete(`/coupons/${id}`),

  /**
   * Send a coupon to selected customers via WhatsApp.
   * @param id          Coupon UUID
   * @param customerIds Array of customer UUIDs
   */
  send: (id: string, customerIds: string[]) =>
    api.post(`/coupons/${id}/send`, customerIds),

  /** Top 20 customers sorted by order count DESC */
  loyalCustomers: () =>
    api.get<{ id: string; name: string | null; phone: string; order_count: number }[]>(
      "/coupons/loyal/customers"
    ),

  /**
   * Validate a coupon code (used by AI bot).
   * @param code        Coupon code string
   * @param orderTotal  Optional order total to check minimum_purchase
   */
  validate: (code: string, orderTotal?: number) =>
    api.post("/coupons/validate", { code, order_total: orderTotal }),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsApi = {
  get: () => api.get("/dashboard/analytics"),
};

export const complaintsApi = {
  list: (status?: string) =>
    api.get("/complaints/", { params: status ? { status } : {} }),
  update: (id: string, data: { status?: string; resolution_notes?: string }) =>
    api.patch(`/complaints/${id}`, data),
};
// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats: (period: string = "today") =>
    api.get<DashboardStats>(`/dashboard/stats?period=${period}`),
};
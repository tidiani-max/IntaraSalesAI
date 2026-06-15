import axios from "axios";
import Cookies from "js-cookie";
import { DashboardStats } from "@/types";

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

  // ── Forgot Password / Password Reset ────────────────────────────────────
  /**
   * Step 1: Send OTP to phone number via WhatsApp.
   * 
   * Returns: { message, phone, phone_masked }
   * 
   * Errors:
   *   - 404: "Ce numéro n'a pas de compte"
   *   - 429: "Trop de tentatives"
   *   - 503: "Impossible d'envoyer l'OTP"
   */
  forgotPassword: (data: { phone_number: string }) =>
    api.post("/auth/forgot-password", data),

  /**
   * Step 2: Verify OTP code sent to user's WhatsApp.
   * 
   * Returns: { message, phone, verified: true }
   * 
   * Errors:
   *   - 400: "Code OTP invalide ou expiré"
   *   - 404: "Compte non trouvé"
   *   - 429: "Trop de tentatives"
   */
  verifyResetOtp: (data: { phone_number: string; code: string }) =>
    api.post("/auth/verify-reset-otp", data),

  /**
   * Step 3: Set new password after OTP verification.
   * 
   * Returns: { success: true, message, phone_number }
   * 
   * Errors:
   *   - 400: "Les mots de passe ne correspondent pas" or other validation
   *   - 403: "OTP non vérifié"
   *   - 404: "Compte non trouvé"
   *   - 429: "Trop de tentatives"
   */
  resetPassword: (data: {
    phone_number: string;
    otp_code: string;
    new_password: string;
    new_password_confirm: string;
  }) => api.post("/auth/reset-password", data),

  /**
   * Helper: Check if OTP verification was completed for a phone.
   * Used to prevent jumping steps.
   */
  checkResetOtpStatus: (data: { phone_number: string }) =>
    api.post("/auth/reset-password-check", data),
};

// ── Subscription ──────────────────────────────────────────────────────────────
export const subscriptionApi = {
  /** Get current subscription status (days left, is_expired, etc.) */
  status: () => api.get("/subscription/status"),

  /**
   * Create a Midtrans Snap transaction.
   * Returns { snap_token, order_id, client_key }
   */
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
  list: (status?: string) =>
    api.get("/orders/", { params: status ? { status } : {} }),
  get: (id: string) => api.get(`/orders/${id}`),
  confirmOrder: (id: string) => api.post(`/orders/${id}/confirm`),
  markPaid: (id: string) => api.post(`/orders/${id}/mark-paid`),
  updateStatus: (id: string, status: string) =>
    api.patch(`/orders/${id}/status`, { status }),

  // ── DP confirmation (travel / high-ticket) ─────────────────────────────
  confirmDp: (id: string, data?: { payment_reference?: string }) =>
    api.post(`/orders/${id}/confirm-dp`, data ?? {}),
};

// ── Appointments ──────────────────────────────────────────────────────────────
export const appointmentsApi = {
  /**
   * List all appointments.
   * @param status   filter by AppointmentStatus ("pending" | "confirmed" | "done" | "cancelled")
   * @param type     filter by AppointmentType  ("whatsapp" | "walk_in")
   */
  list: (status?: string, type?: string) =>
    api.get("/appointments/", {
      params: {
        ...(status ? { status } : {}),
        ...(type   ? { type }   : {}),
      },
    }),

  get: (id: string) => api.get(`/appointments/${id}`),

  /**
   * Create a manual walk-in appointment from the dashboard.
   * payload should match AppointmentCreate schema.
   */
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

// ── Conversations ─────────────────────────────────────────────────────────────
export const conversationsApi = {
  list: () => api.get("/conversations/"),
  get:  (id: string) => api.get(`/conversations/${id}`),

  toggleTakeover: (id: string) =>
    api.post(`/conversations/${id}/takeover`),

  /** Verify a customer document (approve) */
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

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsApi = {
  get: () => api.get("/dashboard/analytics"),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats: (period: string = "today") =>
    api.get<DashboardStats>(`/dashboard/stats?period=${period}`),
};
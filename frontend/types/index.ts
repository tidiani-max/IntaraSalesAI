// frontend/types/index.ts
// Intarasale.ai — v4
// Changes from v3:
//   - Conversation now exposes complaints?: Complaint[] (was computed/saved
//     on the backend but never added to this interface, so TS had no idea
//     selected.complaints existed).
//   - AnalyticsData.totals now includes complaints / open_complaints, and
//     two new top-level fields: complaints_by_category, recent_complaints —
//     matching what /dashboard/analytics now actually returns.
//   - Complaint moved up next to the other entity interfaces (was tacked on
//     at the very bottom of the file, after DashboardStats, which is an odd
//     reading order but not a bug — kept its content, just relocated).
//
// Changes from v2:
//   - Added capability fields to Business: has_catalog, supports_order,
//     supports_booking, payment_in_chat_enabled, payment_in_chat_overridable
//     (backend capability-model refactor — field names to confirm)
//   - Added TableBookingStatus + TableBooking (FnB table reservations,
//     separate from order-based /dashboard/orders — never takes payment in chat)
//
// Changes from v1:
//   - Added AppointmentType: "whatsapp" | "walk_in"
//   - Added appointment_type, staff_notes fields to Appointment interface
//   - Added DocumentType enum
//   - Added dp_paid, dp_amount fields to Order (DP tracking)
//   - OrderStatus includes "dp_paid"
//   - Added SubscriptionStatus + SubscriptionInfo (subscription billing)
//   - Added CouponType, DiscountType, Coupon, CouponRedemption (coupon system)
//   - Updated Promotion with coupon_id, resulted_in_purchase, customers_acquired
//   - Updated Business with coupons_enabled

export type BusinessType =
  | "products_seller"
  | "service_information"
  | "fnb"
  | "transport"
  | "health"
  | "education"
  | "real_estate"
  | "events"
  | "travel_packages"
  | "custom";

export type BusinessStatus   = "not_connected" | "connected" | "suspended";
export type AppointmentType  = "whatsapp" | "walk_in";
export type AppointmentStatus = "pending" | "confirmed" | "done" | "cancelled";
export type PaymentStatus    = "pending" | "screenshot_received" | "paid" | "free" | "cod";
export type DocumentType     = "passport" | "ktp" | "bpjs" | "kartu_keluarga" | "dp_receipt" | "full_receipt" | "vaccination" | "other";
export type ComplaintCategory = "produk" | "pengiriman" | "pelayanan" | "pembayaran" | "lainnya";
export type ComplaintStatus   = "open" | "in_progress" | "resolved" | "dismissed";

export interface Complaint {
  id: string;
  category: ComplaintCategory;
  description: string;
  image_url?: string | null;
  status: ComplaintStatus;
  resolution_notes?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  created_at: string;
}

export interface ComplaintByCategory {
  category: string;
  count: number;
}

// ── Table booking (FnB) ────────────────────────────────────────────────────────
// Guessed contract — backend not ready yet. No payment fields by design:
// table booking never takes payment in chat per the capability matrix.
export type TableBookingStatus = "pending" | "confirmed" | "done" | "cancelled";

export interface TableBooking {
  id: string;
  business_id?: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  party_size: number;
  reservation_date: string;       // "YYYY-MM-DD"
  reservation_time: string;       // "HH:mm"
  status: TableBookingStatus;
  notes?: string | null;          // customer-facing note (e.g. "window seat please")
  staff_notes?: string | null;    // internal only, not sent to customer
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | "pending_payment"
  | "dp_paid"         // DP received, awaiting full payment
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type ConversationState =
  | "browsing"
  | "awaiting_payment"
  | "payment_verification"
  | "completed"
  | "human_takeover"
  | "consultation"
  | "package_selected"
  | "registrant_info"
  | "document_collection"
  | "dp_pending"
  | "dp_screenshot_received"
  | "human_verification";

export type MessageDirection = "inbound" | "outbound";
export type PromotionStatus  = "draft" | "scheduled" | "sending" | "sent" | "cancelled";

// ── Coupon ────────────────────────────────────────────────────────────────────
export type CouponType    = "loyalty" | "referral";
export type DiscountType  = "amount" | "percentage";

export interface Coupon {
  id: string;
  business_id: string;
  code: string;
  coupon_type: CouponType;
  discount_type: DiscountType;
  discount_value: number;
  minimum_purchase?: number | null;
  expiry_date?: string | null;
  max_uses?: number | null;
  times_used: number;
  is_active: boolean;
  referral_threshold?: number | null;
  created_at: string;
}

export interface CouponRedemption {
  id: string;
  coupon_id: string;
  customer_id: string;
  order_id?: string | null;
  redeemed_at: string;
}

// ── Subscription ──────────────────────────────────────────────────────────────
export type SubscriptionStatus = "trial" | "active" | "expired" | "suspended";

export interface SubscriptionInfo {
  subscription_status:     SubscriptionStatus;
  trial_ends_at:           string | null;
  subscription_expires_at: string | null;
  days_remaining:          number | null;
  is_expired:              boolean;
  price_idr:               number;
  whatsapp_connected:      boolean;
}

export interface Business {
  id: string;
  name: string;
  phone_number: string;
  email?: string;
  business_type: BusinessType;
  status: BusinessStatus;
  whatsapp_connected: boolean;
  whatsapp_phone_number_id?: string;
  whatsapp_business_phone?: string;
  description?: string;
  payment_instructions?: string;
  faq?: string;
  ai_tone?: string;
  accept_cod: boolean;
  // ── Subscription ─────────────────────────────────────────────────────────
  subscription_status:     SubscriptionStatus;
  trial_ends_at:           string | null;
  subscription_expires_at: string | null;
  created_at: string;

  // ── Appointment reminders ───────────────────────────────────────────────
  reminders_enabled?:    boolean;
  reminder_24h_enabled?: boolean;
  reminder_1h_enabled?:  boolean;

  // ── Coupon system ────────────────────────────────────────────────────────
  coupons_enabled?: boolean;

  // ── Capabilities (resolved by backend from business_type) ────────────────
  // These fields are computed by the backend's capability matrix and returned
  // on every Business response — no need to re-derive them on the frontend.
  has_catalog?:   boolean;
  has_order?:     boolean;
  has_booking?:   boolean;

  // Resolved payment-in-chat for each flow (null when flow doesn't apply).
  order_payment_in_chat?:   boolean | null;
  booking_payment_in_chat?: boolean | null;

  // Raw per-business override (null = using type default).
  payment_in_chat_override?: boolean | null;
  // Whether this business type allows the override toggle at all.
  payment_in_chat_overridable?: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  business: Business;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  color_hex?: string | null;
  image_url?: string | null;
  stock: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  business_id: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  unit: string;
  image_url?: string | null;
  is_active: boolean;
  created_at: string;
  variants: ProductVariant[];
  // Travel package fields (nullable for non-travel types)
  departure_date?: string | null;
  return_date?: string | null;
  departure_city?: string | null;
  destination?: string | null;
  duration_days?: number | null;
  hotel_makkah?: string | null;
  hotel_makkah_rating?: number | null;
  hotel_madinah?: string | null;
  hotel_madinah_rating?: number | null;
  airline?: string | null;
  quota_total?: number | null;
  quota_remaining?: number | null;
  dp_minimum?: number | null;
}

export interface OrderItem {
  id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  color?: string | null;
  size?: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_amount: number;

  // Down payment
  dp_amount?: number | null;
  dp_paid_at?: string | null;
  dp_screenshot_url?: string | null;
  remaining_balance?: number | null;
  full_payment_due_at?: string | null;

  // Full payment
  payment_screenshot_url?: string | null;
  payment_verified_at?: string | null;

  // Tracking
  tracking_provider?: string | null;
  tracking_number?: string | null;

  created_at: string;
  items: OrderItem[];
  customer_name?: string | null;
  customer_phone?: string | null;
  delivery_address?: string | null;
  customer_language?: string | null;

  promotion_id?: string | null;
  promotion_discount?: number | null;
  promotion?: {
    id: string;
    title: string;
    discount_amount: number | null;
    expires_at: string | null;
  } | null;
}

export interface Appointment {
  id: string;
  service_name: string;
  scheduled_at?: string | null;
  duration_minutes?: number | null;
  status: AppointmentStatus;

  // Source: whatsapp AI funnel OR manual walk-in booking from dashboard
  appointment_type?: AppointmentType;   // defaults to "whatsapp" if absent (backward compat)

  // Payment
  payment_amount?: number | null;
  payment_method?: string | null;
  payment_status: PaymentStatus;
  payment_screenshot_url?: string | null;
  payment_confirmed_at?: string | null;

  // Legacy
  price?: string | null;

  customer_name?: string | null;
  customer_phone?: string | null;
  notes?: string | null;
  staff_notes?: string | null;   // internal only — not sent to customer
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  direction: MessageDirection;
  message_type: string;
  content?: string;
  media_url?: string;
  is_payment_screenshot: boolean;
  created_at: string;
}

export interface CustomerDocument {
  id: string;
  document_type: DocumentType;
  file_url: string;
  is_verified: boolean;
  verified_by?: string | null;
  verified_at?: string | null;
  reject_reason?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  customer_id: string;
  customer_phone?: string | null;
  customer_name?: string | null;
  state: ConversationState;
  ai_enabled: boolean;
  last_message_at: string;
  collected_data?: string | null;
  messages?: Message[];
  documents?: CustomerDocument[];
  complaints?: Complaint[];
}

export interface TravelPackage {
  id: string;
  business_id: string;
  name: string;
  description?: string;
  price: number;
  departure_date?: string | null;
  return_date?: string | null;
  quota_total?: number | null;
  quota_remaining?: number | null;
  dp_minimum?: number | null;
  image_url?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface TravelRegistrant {
  id: string;
  package_id: string;
  package_name: string;
  conversation_id?: string | null;
  customer_name: string;
  customer_phone?: string | null;
  num_passengers: number;
  dp_amount?: number | null;
  dp_confirmed: boolean;
  status: string;
  created_at: string;
}

export interface TopProduct {
  product_name: string;
  total_sold: number;
  revenue: number;
}

export interface TopService {
  service_name: string;
  total_bookings: number;
}

export interface SellDashboardStats {
  type: "sell";
  orders_count: number;
  pending_orders: number;
  total_revenue: number;
  unpaid_revenue: number;
  messages_count: number;
  top_products: TopProduct[];
  period: string;
}

export interface ServiceDashboardStats {
  type: "service";
  total_appointments: number;
  pending_appointments: number;
  confirmed_appointments: number;
  done_appointments: number;
  today_appointments: number;
  top_services: TopService[];
  messages_count: number;
  period: string;
}

export interface CustomDashboardStats {
  type: "custom";
  messages_count: number;
  active_conversations: number;
  period: string;
}

export interface PromotionProduct {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
}

export interface Promotion {
  id: string;
  title: string;
  message: string;
  status: PromotionStatus;
  product_id: string | null;
  discount_amount: number | null;
  recipient_customer_ids: string | null;
  scheduled_at: string | null;
  expires_at: string | null;
  sent_at: string | null;
  recipient_count: number;
  delivered_count: number;
  created_at: string;
  product: PromotionProduct | null;
  // ── Coupon analytics ──────────────────────────────────────────────────
  coupon_id?: string | null;
  resulted_in_purchase?: number;
  customers_acquired?: number;
}

export interface Customer {
  id: string;
  whatsapp_phone: string;
  display_name: string | null;
  is_blocked: boolean;
  created_at: string;
  last_seen: string;
}

export interface TopCustomer {
  id: string;
  name: string | null;
  phone: string;
  order_count: number;
  total_spent: number;
}

export interface PromotionPerformance {
  id: string;
  title: string;
  status: PromotionStatus;
  sent_at: string | null;
  recipient_count: number;
  delivered_count: number;
  resulted_in_purchase: number;
  customers_acquired: number;
  conversion_rate: number | null;
}

export interface AnalyticsData {
  totals: {
    customers: number;
    messages: number;
    outbound_messages: number;
    orders: number;
    revenue: number;
    appointments: number;
    ai_rate: number;
    promotions_sent: number;
    promotions_total: number;
    complaints: number;
    open_complaints: number;
  };
  charts: {
    daily_messages:     { date: string; messages: number }[];
    daily_revenue:      { date: string; revenue: number }[];
    daily_appointments: { date: string; appointments: number }[];
  };
  top_customers:           TopCustomer[];
  promotion_performance:   PromotionPerformance[];
  complaints_by_category:  ComplaintByCategory[];
  recent_complaints:       Complaint[];
}

export type DashboardStats = SellDashboardStats | ServiceDashboardStats | CustomDashboardStats;
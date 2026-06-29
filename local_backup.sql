--
-- PostgreSQL database dump
--

\restrict UkOh7jYsVAxTYaV0HtZjcgXbPqbdKtZawU3eQII2SZwPYMPT3ii4VnOyPJGUVgg

-- Dumped from database version 15.18
-- Dumped by pg_dump version 15.18

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: appointmentstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.appointmentstatus AS ENUM (
    'pending',
    'confirmed',
    'done',
    'cancelled'
);


ALTER TYPE public.appointmentstatus OWNER TO evolution;

--
-- Name: appointmenttype; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.appointmenttype AS ENUM (
    'whatsapp',
    'walk_in'
);


ALTER TYPE public.appointmenttype OWNER TO evolution;

--
-- Name: auditeventtype; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.auditeventtype AS ENUM (
    'price_changed',
    'promotion_applied',
    'promotion_expired',
    'order_status_changed',
    'order_created',
    'payment_confirmed',
    'payment_screenshot_received',
    'escalation_triggered',
    'escalation_resolved',
    'human_takeover',
    'conversation_summarized',
    'field_updated'
);


ALTER TYPE public.auditeventtype OWNER TO evolution;

--
-- Name: businessstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.businessstatus AS ENUM (
    'not_connected',
    'connected',
    'suspended'
);


ALTER TYPE public.businessstatus OWNER TO evolution;

--
-- Name: businesstype; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.businesstype AS ENUM (
    'products_seller',
    'service_information',
    'fnb',
    'transport',
    'health',
    'education',
    'real_estate',
    'events',
    'custom',
    'travel_packages'
);


ALTER TYPE public.businesstype OWNER TO evolution;

--
-- Name: complaintstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.complaintstatus AS ENUM (
    'open',
    'resolved',
    'pending',
    'escalated'
);


ALTER TYPE public.complaintstatus OWNER TO evolution;

--
-- Name: conversationstate; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.conversationstate AS ENUM (
    'browsing',
    'awaiting_payment',
    'payment_verification',
    'completed',
    'human_takeover',
    'consultation',
    'package_selected',
    'registrant_info',
    'document_collection',
    'dp_pending',
    'dp_screenshot_received',
    'human_verification'
);


ALTER TYPE public.conversationstate OWNER TO evolution;

--
-- Name: documenttype; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.documenttype AS ENUM (
    'passport',
    'ktp',
    'bpjs',
    'kartu_keluarga',
    'dp_receipt',
    'full_receipt',
    'vaccination',
    'other'
);


ALTER TYPE public.documenttype OWNER TO evolution;

--
-- Name: messagedirection; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.messagedirection AS ENUM (
    'inbound',
    'outbound'
);


ALTER TYPE public.messagedirection OWNER TO evolution;

--
-- Name: messagetype; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.messagetype AS ENUM (
    'text',
    'image',
    'audio',
    'document',
    'interactive'
);


ALTER TYPE public.messagetype OWNER TO evolution;

--
-- Name: orderstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.orderstatus AS ENUM (
    'pending_payment',
    'paid',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'dp_paid'
);


ALTER TYPE public.orderstatus OWNER TO evolution;

--
-- Name: paymentstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.paymentstatus AS ENUM (
    'pending',
    'screenshot_received',
    'paid',
    'free',
    'cod'
);


ALTER TYPE public.paymentstatus OWNER TO evolution;

--
-- Name: promotionstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.promotionstatus AS ENUM (
    'draft',
    'scheduled',
    'sending',
    'sent',
    'cancelled'
);


ALTER TYPE public.promotionstatus OWNER TO evolution;

--
-- Name: subscriptionstatus; Type: TYPE; Schema: public; Owner: evolution
--

CREATE TYPE public.subscriptionstatus AS ENUM (
    'trial',
    'active',
    'expired',
    'suspended'
);


ALTER TYPE public.subscriptionstatus OWNER TO evolution;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


ALTER TABLE public.alembic_version OWNER TO evolution;

--
-- Name: appointments; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.appointments (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    conversation_id uuid,
    service_name character varying(255) NOT NULL,
    scheduled_at timestamp without time zone,
    duration_minutes integer,
    status public.appointmentstatus NOT NULL,
    price character varying(100),
    customer_name character varying(255),
    customer_phone character varying(50),
    notes text,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    appointment_type public.appointmenttype DEFAULT 'whatsapp'::public.appointmenttype NOT NULL,
    payment_amount numeric(12,2),
    payment_method character varying(50),
    payment_status public.paymentstatus DEFAULT 'pending'::public.paymentstatus NOT NULL,
    payment_screenshot_url text,
    payment_confirmed_at timestamp without time zone,
    staff_notes text,
    reminder_24h_sent boolean DEFAULT false NOT NULL,
    reminder_1h_sent boolean DEFAULT false NOT NULL
);


ALTER TABLE public.appointments OWNER TO evolution;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.audit_logs (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    event_type public.auditeventtype NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id character varying(36),
    old_value text,
    new_value text,
    description text NOT NULL,
    actor character varying(100) DEFAULT 'system'::character varying NOT NULL,
    conversation_id uuid,
    extra_data text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.audit_logs OWNER TO evolution;

--
-- Name: businesses; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.businesses (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    phone_number character varying(20) NOT NULL,
    email character varying(255),
    hashed_password character varying(255) NOT NULL,
    business_type public.businesstype NOT NULL,
    evolution_instance_id character varying(255),
    whatsapp_phone_number_id character varying(255),
    whatsapp_access_token text,
    whatsapp_connected boolean NOT NULL,
    whatsapp_business_phone character varying(20),
    status public.businessstatus NOT NULL,
    description text,
    faq text,
    payment_instructions text,
    ai_tone character varying(100),
    is_active boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    accept_cod boolean DEFAULT false NOT NULL,
    subscription_status public.subscriptionstatus DEFAULT 'trial'::public.subscriptionstatus NOT NULL,
    reminders_enabled boolean DEFAULT true NOT NULL,
    reminder_24h_enabled boolean DEFAULT true NOT NULL,
    reminder_1h_enabled boolean DEFAULT true NOT NULL,
    trial_ends_at timestamp with time zone,
    subscription_expires_at timestamp with time zone,
    midtrans_order_id character varying(255),
    owner_whatsapp_phone character varying(30),
    payment_in_chat_override boolean,
    coupons_enabled boolean DEFAULT false NOT NULL
);


ALTER TABLE public.businesses OWNER TO evolution;

--
-- Name: complaints; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.complaints (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    conversation_id uuid NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid,
    order_id uuid,
    category character varying(50),
    description text NOT NULL,
    image_url character varying(500),
    whatsapp_media_id character varying(255),
    status public.complaintstatus DEFAULT 'open'::public.complaintstatus NOT NULL,
    resolution_notes text,
    resolved_by uuid,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.complaints OWNER TO evolution;

--
-- Name: conversations; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.conversations (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    state public.conversationstate NOT NULL,
    pending_cart text,
    pending_total character varying(50),
    ai_enabled boolean NOT NULL,
    started_at timestamp without time zone NOT NULL,
    last_message_at timestamp without time zone NOT NULL,
    collected_data text,
    summary text,
    summary_message_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.conversations OWNER TO evolution;

--
-- Name: coupons; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.coupons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    code character varying(50) NOT NULL,
    coupon_type character varying(50),
    discount_type character varying(50),
    discount_value numeric(10,2),
    minimum_purchase numeric(10,2),
    expiry_date timestamp without time zone,
    max_uses integer,
    times_used integer DEFAULT 0,
    is_active boolean DEFAULT true,
    referral_threshold integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.coupons OWNER TO evolution;

--
-- Name: customer_documents; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.customer_documents (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    conversation_id uuid,
    order_id uuid,
    document_type public.documenttype NOT NULL,
    file_url text NOT NULL,
    whatsapp_media_id character varying(255),
    is_verified boolean DEFAULT false NOT NULL,
    verified_by character varying(255),
    verified_at timestamp without time zone,
    reject_reason text,
    notes text,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


ALTER TABLE public.customer_documents OWNER TO evolution;

--
-- Name: customers; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.customers (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    whatsapp_phone character varying(30) NOT NULL,
    display_name character varying(255),
    is_blocked boolean NOT NULL,
    created_at timestamp without time zone NOT NULL,
    last_seen timestamp without time zone NOT NULL
);


ALTER TABLE public.customers OWNER TO evolution;

--
-- Name: messages; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.messages (
    id uuid NOT NULL,
    conversation_id uuid NOT NULL,
    direction public.messagedirection NOT NULL,
    message_type public.messagetype NOT NULL,
    content text,
    media_url character varying(500),
    media_id character varying(255),
    whatsapp_message_id character varying(255),
    ocr_text text,
    is_payment_screenshot boolean NOT NULL,
    created_at timestamp without time zone NOT NULL
);


ALTER TABLE public.messages OWNER TO evolution;

--
-- Name: order_items; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.order_items (
    id uuid NOT NULL,
    order_id uuid NOT NULL,
    product_id uuid,
    product_name character varying(255) NOT NULL,
    unit_price numeric(12,2) NOT NULL,
    quantity integer NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    color character varying(100),
    size character varying(50)
);


ALTER TABLE public.order_items OWNER TO evolution;

--
-- Name: orders; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.orders (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    conversation_id uuid,
    promotion_id uuid,
    promotion_discount numeric(12,2),
    order_number character varying(50) NOT NULL,
    status public.orderstatus NOT NULL,
    total_amount numeric(12,2) NOT NULL,
    payment_screenshot_url character varying(500),
    payment_verified_at timestamp without time zone,
    payment_reference character varying(255),
    shipping_address text,
    notes text,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    customer_name character varying(255),
    customer_phone character varying(50),
    delivery_address text,
    customer_language character varying(20),
    dp_amount numeric(12,2),
    dp_paid_at timestamp without time zone,
    dp_screenshot_url text,
    remaining_balance numeric(12,2),
    full_payment_due_at timestamp without time zone,
    tracking_provider character varying(255),
    tracking_number character varying(255),
    tracking_company character varying(100)
);


ALTER TABLE public.orders OWNER TO evolution;

--
-- Name: password_resets; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.password_resets (
    id character varying(36) NOT NULL,
    business_id uuid NOT NULL,
    phone_number character varying(20) NOT NULL,
    otp_code character varying(6) NOT NULL,
    otp_verified boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    verified_at timestamp without time zone,
    verification_attempts integer DEFAULT 0 NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp without time zone
);


ALTER TABLE public.password_resets OWNER TO evolution;

--
-- Name: product_variants; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.product_variants (
    id uuid NOT NULL,
    product_id uuid NOT NULL,
    name character varying(100) NOT NULL,
    color_hex character varying(10),
    image_url character varying(500),
    stock integer NOT NULL,
    sort_order integer NOT NULL,
    is_active boolean NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


ALTER TABLE public.product_variants OWNER TO evolution;

--
-- Name: products; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.products (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    price numeric(12,2) NOT NULL,
    stock integer NOT NULL,
    unit character varying(50),
    image_url character varying(500),
    is_active boolean NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    departure_date date,
    return_date date,
    departure_city character varying(100),
    destination character varying(100),
    duration_days integer,
    hotel_makkah character varying(255),
    hotel_makkah_rating integer,
    hotel_madinah character varying(255),
    hotel_madinah_rating integer,
    airline character varying(100),
    quota_total integer,
    quota_remaining integer,
    dp_minimum numeric(12,2)
);


ALTER TABLE public.products OWNER TO evolution;

--
-- Name: promotions; Type: TABLE; Schema: public; Owner: evolution
--

CREATE TABLE public.promotions (
    id uuid NOT NULL,
    business_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    product_id uuid,
    discount_amount numeric(12,2),
    recipient_customer_ids text,
    status public.promotionstatus NOT NULL,
    scheduled_at timestamp without time zone,
    expires_at timestamp without time zone,
    sent_at timestamp without time zone,
    recipient_count integer NOT NULL,
    delivered_count integer NOT NULL,
    created_at timestamp without time zone NOT NULL,
    image_url text,
    video_url text,
    coupon_id uuid,
    resulted_in_purchase boolean DEFAULT false,
    customers_acquired integer DEFAULT 0
);


ALTER TABLE public.promotions OWNER TO evolution;

--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.alembic_version (version_num) FROM stdin;
057f4a3a75c8
\.


--
-- Data for Name: appointments; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.appointments (id, business_id, customer_id, conversation_id, service_name, scheduled_at, duration_minutes, status, price, customer_name, customer_phone, notes, created_at, updated_at, appointment_type, payment_amount, payment_method, payment_status, payment_screenshot_url, payment_confirmed_at, staff_notes, reminder_24h_sent, reminder_1h_sent) FROM stdin;
d503c403-1b47-40b0-874c-71cd6991a160	d64ee269-b58d-4a29-b57a-1437fe1b0db9	66adf7f4-abd5-4ebb-917e-4b6ff7d7f328	\N	Konsultasi Paket Umrah Reguler 9 Hari	2026-06-24 18:30:53.512018	\N	confirmed	\N	Budi Santoso	6285711000101	Info cicilan	2026-06-12 18:30:53.512018	2026-06-20 18:30:53.512018	walk_in	\N	\N	free	\N	\N	\N	f	f
7cd7713b-6f7f-4866-8abe-26df9d30bbd8	d64ee269-b58d-4a29-b57a-1437fe1b0db9	da02b5a2-8258-489d-8c95-36337229865a	\N	Konsultasi Paket Haji Plus	2026-06-26 18:30:53.512018	\N	pending	\N	Sari Dewi	6285711000102	Tanya dokumen	2026-06-14 18:30:53.512018	2026-06-21 18:30:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
7759c1ab-1013-4a90-987e-002a25a469fa	d64ee269-b58d-4a29-b57a-1437fe1b0db9	a9a3f270-e6c4-4d7d-ba1e-2affe810bb3e	\N	Konsultasi Umrah Desember + Cicilan	2026-06-23 18:30:53.512018	\N	pending	\N	Ahmad Fauzi	6285711000103	Opsi cicilan	2026-06-16 18:30:53.512018	2026-06-22 15:30:53.512018	walk_in	\N	\N	free	\N	\N	\N	f	f
bbb5252a-aac7-485a-81c9-cd7c687d5b68	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6343d802-a466-49fe-a877-0d0562bc94a2	\N	Konfirmasi Keberangkatan Umrah Jan 2025	2026-06-21 18:30:53.512018	\N	done	\N	Rina Wijaya	6285711000104	\N	2026-06-18 18:30:53.512018	2026-06-22 13:30:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
476dea9b-014c-4e33-b83d-723c17e4263c	d64ee269-b58d-4a29-b57a-1437fe1b0db9	3fefad6c-8c03-4ba9-bc49-f44774a3f6de	\N	Konsultasi Paket Umrah Keluarga	2026-06-27 18:30:53.512018	\N	pending	\N	Hendra Kurniawan	6285711000105	Paket min 4 orang	2026-06-20 18:30:53.512018	2026-06-22 18:00:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
95db4b71-d9ae-4e28-85d0-68f5e15ce7dc	55b84c14-872e-4960-bf92-984ad5fafdde	0ff50afc-6b16-4990-ba4e-c7cb2abd28c5	\N	Konsultasi Umum	2026-06-03 18:30:53.512018	\N	done	\N	Fitri Handayani	6285733000301	Keluhan pusing dan demam ringan	2026-06-02 18:30:53.512018	2026-06-03 18:30:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
59dc98fd-91a7-4118-a64c-2296754f12f7	55b84c14-872e-4960-bf92-984ad5fafdde	be65c18c-3c4b-4780-8a47-c511ba6b8e52	\N	Konsultasi Dokter Gigi	2026-06-14 18:30:53.512018	\N	done	\N	Bagus Setiawan	6285733000302	Scaling dan tambal gigi	2026-06-08 18:30:53.512018	2026-06-14 18:30:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
def4e82d-c86d-45e9-9dfe-258ace25093f	55b84c14-872e-4960-bf92-984ad5fafdde	73212749-d04b-42fe-ae04-1b60c8d0019c	\N	Poli Anak - Pemeriksaan Rutin	2026-06-25 18:30:53.512018	\N	pending	\N	Nurul Hidayah	6285733000303	Anak 3 tahun, tumbuh kembang	2026-06-12 18:30:53.512018	2026-06-22 12:30:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
4bb47d3b-3a7b-4ceb-ae0b-4746b3c7a3d5	55b84c14-872e-4960-bf92-984ad5fafdde	f2534a46-04d6-4c7a-8cf3-d7d8b7ab1642	\N	Pemeriksaan Lab - Darah Lengkap	2026-06-16 18:30:53.512018	\N	confirmed	\N	Arif Rahman	6285733000304	Puasa 8 jam sebelum datang	2026-06-15 18:30:53.512018	2026-06-16 18:30:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
f4191159-9775-446c-86c7-931bf687448e	55b84c14-872e-4960-bf92-984ad5fafdde	67127fe1-757e-4f79-b789-248b302f97a6	\N	Vaksin Influenza	2026-06-23 18:30:53.512018	\N	pending	\N	Sri Mulyani	6285733000305	\N	2026-06-20 18:30:53.512018	2026-06-22 17:45:53.512018	whatsapp	\N	\N	free	\N	\N	\N	f	f
0d4f817b-badf-4440-8a1e-5f209f47c750	d64ee269-b58d-4a29-b57a-1437fe1b0db9	3fe29530-f231-4208-afb3-cae6cd5fb0ad	\N	Konsultasi Paket Umrah Reguler 9 Hari	2026-06-24 18:35:45.046615	\N	confirmed	\N	Budi Santoso	6285711000101	Info cicilan	2026-06-12 18:35:45.046615	2026-06-20 18:35:45.046615	walk_in	\N	\N	free	\N	\N	\N	f	f
cb5a6b97-06cb-4f0e-87cf-93bfc86c49b6	d64ee269-b58d-4a29-b57a-1437fe1b0db9	f6520d97-8b8a-4a87-88cd-0a67a15d8d24	\N	Konsultasi Paket Haji Plus	2026-06-26 18:35:45.046615	\N	pending	\N	Sari Dewi	6285711000102	Tanya dokumen	2026-06-14 18:35:45.046615	2026-06-21 18:35:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
bdac447e-d62b-4b04-a973-533ed057ee21	d64ee269-b58d-4a29-b57a-1437fe1b0db9	870b3eb7-05ec-481f-920c-1848ed5be4c4	\N	Konsultasi Umrah Desember + Cicilan	2026-06-23 18:35:45.046615	\N	pending	\N	Ahmad Fauzi	6285711000103	Opsi cicilan	2026-06-16 18:35:45.046615	2026-06-22 15:35:45.046615	walk_in	\N	\N	free	\N	\N	\N	f	f
bb5dbecb-2a9b-4f03-ae8e-51d8ff5db659	d64ee269-b58d-4a29-b57a-1437fe1b0db9	fb09c037-a4d9-4ea8-928f-74243e8f5d8a	\N	Konfirmasi Keberangkatan Umrah Jan 2025	2026-06-21 18:35:45.046615	\N	done	\N	Rina Wijaya	6285711000104	\N	2026-06-18 18:35:45.046615	2026-06-22 13:35:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
c93572ea-1ffb-440f-b505-8b2f9d535c62	d64ee269-b58d-4a29-b57a-1437fe1b0db9	3bbb345a-9cae-4eb5-886c-52bc27e6702a	\N	Konsultasi Paket Umrah Keluarga	2026-06-27 18:35:45.046615	\N	pending	\N	Hendra Kurniawan	6285711000105	Paket min 4 orang	2026-06-20 18:35:45.046615	2026-06-22 18:05:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
e9630b40-21db-4f4d-a03e-a786e940290f	55b84c14-872e-4960-bf92-984ad5fafdde	01cf169d-066d-4e69-b33c-57fdbc039ba3	\N	Konsultasi Umum	2026-06-03 18:35:45.046615	\N	done	\N	Fitri Handayani	6285733000301	Keluhan pusing dan demam ringan	2026-06-02 18:35:45.046615	2026-06-03 18:35:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
7065808b-72c4-4c2a-a6f3-b73ec43dd17a	55b84c14-872e-4960-bf92-984ad5fafdde	b05810c2-a164-4e64-9e12-0a1b3bdcebad	\N	Konsultasi Dokter Gigi	2026-06-14 18:35:45.046615	\N	done	\N	Bagus Setiawan	6285733000302	Scaling dan tambal gigi	2026-06-08 18:35:45.046615	2026-06-14 18:35:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
8a78636e-363d-4f11-bd4f-7624e5169c90	55b84c14-872e-4960-bf92-984ad5fafdde	04fdc475-29d1-4672-bc29-4d8faacdfca6	\N	Poli Anak - Pemeriksaan Rutin	2026-06-25 18:35:45.046615	\N	pending	\N	Nurul Hidayah	6285733000303	Anak 3 tahun, tumbuh kembang	2026-06-12 18:35:45.046615	2026-06-22 12:35:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
849b0ceb-253d-4a81-8eec-f08f7bd3b0c2	55b84c14-872e-4960-bf92-984ad5fafdde	c366f5ba-5d00-4ed4-9c23-2dbfb30ebce5	\N	Pemeriksaan Lab - Darah Lengkap	2026-06-16 18:35:45.046615	\N	confirmed	\N	Arif Rahman	6285733000304	Puasa 8 jam sebelum datang	2026-06-15 18:35:45.046615	2026-06-16 18:35:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
d9f8df0a-049b-436a-8a0e-6e83e5ae3a82	55b84c14-872e-4960-bf92-984ad5fafdde	f498b52e-83e1-44d7-b4e8-02fe2d183939	\N	Vaksin Influenza	2026-06-23 18:35:45.046615	\N	pending	\N	Sri Mulyani	6285733000305	\N	2026-06-20 18:35:45.046615	2026-06-22 17:50:45.046615	whatsapp	\N	\N	free	\N	\N	\N	f	f
e3e0cbaf-d8e4-4d66-9318-c7a2bfb5d574	d64ee269-b58d-4a29-b57a-1437fe1b0db9	c7602a75-a679-44a0-9b64-4cae30415985	\N	Konsultasi Paket Umrah Reguler 9 Hari	2026-06-24 18:37:42.242289	\N	confirmed	\N	Budi Santoso	6285711000101	Info cicilan	2026-06-12 18:37:42.242289	2026-06-20 18:37:42.242289	walk_in	\N	\N	free	\N	\N	\N	f	f
bd699237-6ef3-437f-82c0-06ed4e0e7fb7	d64ee269-b58d-4a29-b57a-1437fe1b0db9	bfb65146-ca08-48d2-b875-2d1c72cee656	\N	Konsultasi Paket Haji Plus	2026-06-26 18:37:42.242289	\N	pending	\N	Sari Dewi	6285711000102	Tanya dokumen	2026-06-14 18:37:42.242289	2026-06-21 18:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
5538a8f5-9a6d-4df2-ae10-5b3135b7f256	d64ee269-b58d-4a29-b57a-1437fe1b0db9	2bb5ac31-b078-4cbc-8493-22edd4cd26b5	\N	Konsultasi Umrah Desember + Cicilan	2026-06-23 18:37:42.242289	\N	pending	\N	Ahmad Fauzi	6285711000103	Opsi cicilan	2026-06-16 18:37:42.242289	2026-06-22 15:37:42.242289	walk_in	\N	\N	free	\N	\N	\N	f	f
60655e69-b374-481f-baf8-c696621d2b4f	d64ee269-b58d-4a29-b57a-1437fe1b0db9	364ab276-04b0-49d1-842c-cd719b363428	\N	Konfirmasi Keberangkatan Umrah Jan 2025	2026-06-21 18:37:42.242289	\N	done	\N	Rina Wijaya	6285711000104	\N	2026-06-18 18:37:42.242289	2026-06-22 13:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
128af7c5-6d88-4e95-a345-d848bfa5262b	d64ee269-b58d-4a29-b57a-1437fe1b0db9	d0eba0ad-1fad-4266-8cde-15d95a154fe7	\N	Konsultasi Paket Umrah Keluarga	2026-06-27 18:37:42.242289	\N	pending	\N	Hendra Kurniawan	6285711000105	Paket min 4 orang	2026-06-20 18:37:42.242289	2026-06-22 18:07:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
97ce4968-3587-48c6-9da5-4d725b59c50f	5c359467-bd81-41f2-8a37-6121a2d9dbea	1186fc66-803c-465e-af48-6101d00680a2	\N	Konsultasi Cetak Banner Pernikahan	2026-06-06 18:37:42.242289	\N	done	\N	Dewi Rahayu	6285722000201	Sepakat harga & spesifikasi	2026-06-06 18:37:42.242289	2026-06-07 18:37:42.242289	walk_in	\N	\N	free	\N	\N	\N	f	f
83623135-927e-49eb-99ef-4d1d539f0e56	5c359467-bd81-41f2-8a37-6121a2d9dbea	29c3ee6d-8d1b-4447-a981-42b1d0cb5bad	\N	Konsultasi Sticker Cutting	2026-06-09 18:37:42.242289	\N	done	\N	Roni Prasetyo	6285722000202	\N	2026-06-09 18:37:42.242289	2026-06-10 18:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
f4848071-d794-46fc-b18c-42b769ce7a41	5c359467-bd81-41f2-8a37-6121a2d9dbea	d062e9ce-fc47-44a3-841f-d04654a8a264	\N	Konsultasi Kartu Nama + Desain	2026-06-24 18:37:42.242289	\N	pending	\N	Mega Lestari	6285722000203	Akan kirim file desain dulu	2026-06-13 18:37:42.242289	2026-06-22 14:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
f703f565-7d5f-4535-844c-5ffd41bcfd04	5c359467-bd81-41f2-8a37-6121a2d9dbea	39d48f9b-35b4-453b-8371-87fef9b55513	\N	Konsultasi Branding Perusahaan	2026-06-18 18:37:42.242289	\N	confirmed	\N	Yusuf Hakim	6285722000204	Logo, kartu nama, kop surat	2026-06-17 18:37:42.242289	2026-06-18 18:37:42.242289	walk_in	\N	\N	free	\N	\N	\N	f	f
5b77b886-08dc-44c3-9b78-18a79f92ec96	5c359467-bd81-41f2-8a37-6121a2d9dbea	146b1fa7-d561-4cdc-bfe4-a42f29739be3	\N	Konsultasi X-Banner Event	2026-06-23 18:37:42.242289	\N	pending	\N	Tiara Putri	6285722000205	2 pcs + jasa desain	2026-06-19 18:37:42.242289	2026-06-22 18:17:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
4c6ef0cb-d789-4991-8eb4-5629725a784d	55b84c14-872e-4960-bf92-984ad5fafdde	e42ded92-c4c9-4ddb-b5b5-74e3f4b054e9	\N	Konsultasi Umum	2026-06-03 18:37:42.242289	\N	done	\N	Fitri Handayani	6285733000301	Keluhan pusing dan demam ringan	2026-06-02 18:37:42.242289	2026-06-03 18:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
6b94341b-989a-4210-a045-36ff6f60cee0	55b84c14-872e-4960-bf92-984ad5fafdde	0eb3141a-c29f-4944-a783-f360c96b6dc0	\N	Konsultasi Dokter Gigi	2026-06-14 18:37:42.242289	\N	done	\N	Bagus Setiawan	6285733000302	Scaling dan tambal gigi	2026-06-08 18:37:42.242289	2026-06-14 18:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
65d54443-eed7-4d45-a838-ef79d03de158	55b84c14-872e-4960-bf92-984ad5fafdde	dc7812d0-5ffa-47d1-a094-a0ac3d9ec0bd	\N	Poli Anak - Pemeriksaan Rutin	2026-06-25 18:37:42.242289	\N	pending	\N	Nurul Hidayah	6285733000303	Anak 3 tahun, tumbuh kembang	2026-06-12 18:37:42.242289	2026-06-22 12:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
0c2048c1-74bd-4849-9581-89d58d8cab9b	55b84c14-872e-4960-bf92-984ad5fafdde	23a40623-75ff-4a30-ae62-8fb84a0aef05	\N	Pemeriksaan Lab - Darah Lengkap	2026-06-16 18:37:42.242289	\N	confirmed	\N	Arif Rahman	6285733000304	Puasa 8 jam sebelum datang	2026-06-15 18:37:42.242289	2026-06-16 18:37:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
749fffaa-8ecb-40d7-805d-10ef90a7441f	55b84c14-872e-4960-bf92-984ad5fafdde	974e978d-e05c-43de-8791-09873d51ca12	\N	Vaksin Influenza	2026-06-23 18:37:42.242289	\N	pending	\N	Sri Mulyani	6285733000305	\N	2026-06-20 18:37:42.242289	2026-06-22 17:52:42.242289	whatsapp	\N	\N	free	\N	\N	\N	f	f
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.audit_logs (id, business_id, event_type, entity_type, entity_id, old_value, new_value, description, actor, conversation_id, extra_data, created_at) FROM stdin;
\.


--
-- Data for Name: businesses; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.businesses (id, name, phone_number, email, hashed_password, business_type, evolution_instance_id, whatsapp_phone_number_id, whatsapp_access_token, whatsapp_connected, whatsapp_business_phone, status, description, faq, payment_instructions, ai_tone, is_active, created_at, updated_at, accept_cod, subscription_status, reminders_enabled, reminder_24h_enabled, reminder_1h_enabled, trial_ends_at, subscription_expires_at, midtrans_order_id, owner_whatsapp_phone, payment_in_chat_override, coupons_enabled) FROM stdin;
55b84c14-872e-4960-bf92-984ad5fafdde	Klinik	+6281234560003	\N	$2b$12$WHIRabjSIn/af3paZ4XLKuL5JaeI7Ldcz8bxoxs581udNLMbRt6s6	health	\N	\N	\N	f	\N	not_connected	\N	\N	\N	\N	t	2026-06-22 16:58:46.299085+00	2026-06-22 16:58:46.299085+00	f	trial	t	t	t	2026-06-29 16:58:46.299085+00	\N	\N	\N	\N	f
5c359467-bd81-41f2-8a37-6121a2d9dbea	Fadel Digital Printing	+6281234560002	\N	$2b$12$KPcxkIYZb/oDFC/na8irtO0oRt8hL3zemiSBbCoqjQnhd8u2uH.Va	service_information	test-instance-001	\N	\N	f	\N	not_connected	\N	\N	\N	\N	t	2026-06-22 15:48:14.584913+00	2026-06-23 11:48:17.222543+00	f	trial	t	t	t	\N	\N	\N	\N	\N	t
d64ee269-b58d-4a29-b57a-1437fe1b0db9	Raya Tour & Travel	+6281234560001	\N	$2b$12$Ar.sAIufvvtJvluHMP7gseJJXkbyQYBG2uR0hT2npHGeDIqkbI4mO	travel_packages	biz-raya001	\N	\N	f	\N	connected	\N	\N	\N	\N	t	2026-06-22 15:48:14.584913+00	2026-06-23 19:55:17.311041+00	f	trial	t	t	t	2026-06-30 19:50:50.505497+00	\N	\N	\N	\N	t
\.


--
-- Data for Name: complaints; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.complaints (id, conversation_id, business_id, customer_id, order_id, category, description, image_url, whatsapp_media_id, status, resolution_notes, resolved_by, resolved_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: conversations; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.conversations (id, business_id, customer_id, state, pending_cart, pending_total, ai_enabled, started_at, last_message_at, collected_data, summary, summary_message_count) FROM stdin;
70d11de0-c7e3-464c-84d6-73175e289891	d64ee269-b58d-4a29-b57a-1437fe1b0db9	66adf7f4-abd5-4ebb-917e-4b6ff7d7f328	completed	\N	\N	t	2026-06-12 18:30:53.512018	2026-06-20 18:30:53.512018	\N	\N	0
1f4ce9b2-5ad1-450e-bf91-3183d2fec326	d64ee269-b58d-4a29-b57a-1437fe1b0db9	da02b5a2-8258-489d-8c95-36337229865a	completed	\N	\N	t	2026-06-14 18:30:53.512018	2026-06-21 18:30:53.512018	\N	\N	0
192cd707-1dc4-44da-959a-db02f993bae0	d64ee269-b58d-4a29-b57a-1437fe1b0db9	a9a3f270-e6c4-4d7d-ba1e-2affe810bb3e	consultation	\N	\N	t	2026-06-16 18:30:53.512018	2026-06-22 15:30:53.512018	\N	\N	0
65a353f1-0ed0-440b-9dcb-66c730ce3bf3	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6343d802-a466-49fe-a877-0d0562bc94a2	completed	\N	\N	t	2026-06-18 18:30:53.512018	2026-06-22 13:30:53.512018	\N	\N	0
d8d15316-5c04-4fca-a949-b5955b4fe4d0	d64ee269-b58d-4a29-b57a-1437fe1b0db9	3fefad6c-8c03-4ba9-bc49-f44774a3f6de	consultation	\N	\N	t	2026-06-20 18:30:53.512018	2026-06-22 18:00:53.512018	\N	\N	0
e82c8f75-1b73-4609-9f16-d01c0cc9423c	55b84c14-872e-4960-bf92-984ad5fafdde	0ff50afc-6b16-4990-ba4e-c7cb2abd28c5	completed	\N	\N	t	2026-06-02 18:30:53.512018	2026-06-19 18:30:53.512018	\N	\N	0
b7dbbe4c-6ea1-4322-bf08-bacba612310c	55b84c14-872e-4960-bf92-984ad5fafdde	be65c18c-3c4b-4780-8a47-c511ba6b8e52	completed	\N	\N	t	2026-06-08 18:30:53.512018	2026-06-21 18:30:53.512018	\N	\N	0
487ebbf5-2727-432e-b1a9-72abd284afb9	55b84c14-872e-4960-bf92-984ad5fafdde	73212749-d04b-42fe-ae04-1b60c8d0019c	browsing	\N	\N	t	2026-06-12 18:30:53.512018	2026-06-22 12:30:53.512018	\N	\N	0
67a5f6e5-6965-4461-ab4c-1fb00b94a84e	55b84c14-872e-4960-bf92-984ad5fafdde	f2534a46-04d6-4c7a-8cf3-d7d8b7ab1642	completed	\N	\N	t	2026-06-15 18:30:53.512018	2026-06-22 16:30:53.512018	\N	\N	0
4fd3e99f-88a1-4683-b1e3-6adccb1831b2	55b84c14-872e-4960-bf92-984ad5fafdde	67127fe1-757e-4f79-b789-248b302f97a6	browsing	\N	\N	t	2026-06-20 18:30:53.512018	2026-06-22 17:45:53.512018	\N	\N	0
8d272991-879e-4be3-a409-ba9ce55403e2	d64ee269-b58d-4a29-b57a-1437fe1b0db9	3fe29530-f231-4208-afb3-cae6cd5fb0ad	completed	\N	\N	t	2026-06-12 18:35:45.046615	2026-06-20 18:35:45.046615	\N	\N	0
0a18472f-58d1-4b18-8a54-d7ce16684d20	d64ee269-b58d-4a29-b57a-1437fe1b0db9	f6520d97-8b8a-4a87-88cd-0a67a15d8d24	completed	\N	\N	t	2026-06-14 18:35:45.046615	2026-06-21 18:35:45.046615	\N	\N	0
e3f4468f-1d33-409e-aab2-e1b717b4c33d	d64ee269-b58d-4a29-b57a-1437fe1b0db9	870b3eb7-05ec-481f-920c-1848ed5be4c4	consultation	\N	\N	t	2026-06-16 18:35:45.046615	2026-06-22 15:35:45.046615	\N	\N	0
e8d2a237-73a4-43a7-8358-be9f7880d041	d64ee269-b58d-4a29-b57a-1437fe1b0db9	fb09c037-a4d9-4ea8-928f-74243e8f5d8a	completed	\N	\N	t	2026-06-18 18:35:45.046615	2026-06-22 13:35:45.046615	\N	\N	0
7882a695-53e9-4488-a7b5-94a757c2e984	d64ee269-b58d-4a29-b57a-1437fe1b0db9	3bbb345a-9cae-4eb5-886c-52bc27e6702a	consultation	\N	\N	t	2026-06-20 18:35:45.046615	2026-06-22 18:05:45.046615	\N	\N	0
be81dc51-4bc1-4a1a-8a0a-a2d5e204d550	55b84c14-872e-4960-bf92-984ad5fafdde	01cf169d-066d-4e69-b33c-57fdbc039ba3	completed	\N	\N	t	2026-06-02 18:35:45.046615	2026-06-19 18:35:45.046615	\N	\N	0
985d3b4c-cfdd-4ec5-add3-8004440a2f40	55b84c14-872e-4960-bf92-984ad5fafdde	b05810c2-a164-4e64-9e12-0a1b3bdcebad	completed	\N	\N	t	2026-06-08 18:35:45.046615	2026-06-21 18:35:45.046615	\N	\N	0
7296afa4-704b-4e54-bb32-81d4f06d78c4	55b84c14-872e-4960-bf92-984ad5fafdde	04fdc475-29d1-4672-bc29-4d8faacdfca6	browsing	\N	\N	t	2026-06-12 18:35:45.046615	2026-06-22 12:35:45.046615	\N	\N	0
69b94a8c-4193-4dbe-8bc1-b37b979cdd98	55b84c14-872e-4960-bf92-984ad5fafdde	c366f5ba-5d00-4ed4-9c23-2dbfb30ebce5	completed	\N	\N	t	2026-06-15 18:35:45.046615	2026-06-22 16:35:45.046615	\N	\N	0
df413435-171a-45c1-8e1c-f928051e2389	55b84c14-872e-4960-bf92-984ad5fafdde	f498b52e-83e1-44d7-b4e8-02fe2d183939	browsing	\N	\N	t	2026-06-20 18:35:45.046615	2026-06-22 17:50:45.046615	\N	\N	0
0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	d64ee269-b58d-4a29-b57a-1437fe1b0db9	c7602a75-a679-44a0-9b64-4cae30415985	completed	\N	\N	t	2026-06-12 18:37:42.242289	2026-06-20 18:37:42.242289	\N	\N	0
cb9eae72-7d78-4cf7-a200-f81f58bff7d4	d64ee269-b58d-4a29-b57a-1437fe1b0db9	bfb65146-ca08-48d2-b875-2d1c72cee656	completed	\N	\N	t	2026-06-14 18:37:42.242289	2026-06-21 18:37:42.242289	\N	\N	0
9bc60b57-3918-4812-aef4-e80e75fef509	d64ee269-b58d-4a29-b57a-1437fe1b0db9	2bb5ac31-b078-4cbc-8493-22edd4cd26b5	consultation	\N	\N	t	2026-06-16 18:37:42.242289	2026-06-22 15:37:42.242289	\N	\N	0
2167a896-572f-407c-bdb9-cf576669ecf6	d64ee269-b58d-4a29-b57a-1437fe1b0db9	364ab276-04b0-49d1-842c-cd719b363428	completed	\N	\N	t	2026-06-18 18:37:42.242289	2026-06-22 13:37:42.242289	\N	\N	0
f259ffdf-63ab-47ac-95c9-d2be73dc48e9	d64ee269-b58d-4a29-b57a-1437fe1b0db9	d0eba0ad-1fad-4266-8cde-15d95a154fe7	consultation	\N	\N	t	2026-06-20 18:37:42.242289	2026-06-22 18:07:42.242289	\N	\N	0
c7c6758d-f9bd-465e-a19b-6763a86b3a6e	5c359467-bd81-41f2-8a37-6121a2d9dbea	1186fc66-803c-465e-af48-6101d00680a2	completed	\N	\N	t	2026-06-07 18:37:42.242289	2026-06-21 18:37:42.242289	\N	\N	0
455dc3b6-8de7-41ae-b49d-a139f8f13cbd	5c359467-bd81-41f2-8a37-6121a2d9dbea	29c3ee6d-8d1b-4447-a981-42b1d0cb5bad	completed	\N	\N	t	2026-06-10 18:37:42.242289	2026-06-22 16:37:42.242289	\N	\N	0
de4c3862-d623-4f8a-a838-de71bf97aaea	5c359467-bd81-41f2-8a37-6121a2d9dbea	d062e9ce-fc47-44a3-841f-d04654a8a264	browsing	\N	\N	t	2026-06-13 18:37:42.242289	2026-06-22 14:37:42.242289	\N	\N	0
b3f5d749-0f2d-427f-ae67-bd99a7c69f24	5c359467-bd81-41f2-8a37-6121a2d9dbea	39d48f9b-35b4-453b-8371-87fef9b55513	completed	\N	\N	t	2026-06-17 18:37:42.242289	2026-06-22 17:37:42.242289	\N	\N	0
2c078b31-6295-40d2-ab27-6a512e197452	5c359467-bd81-41f2-8a37-6121a2d9dbea	146b1fa7-d561-4cdc-bfe4-a42f29739be3	awaiting_payment	\N	\N	t	2026-06-19 18:37:42.242289	2026-06-22 18:17:42.242289	\N	\N	0
ac22b4bf-0ef0-4a79-a7a3-1e16c3cbbd0a	55b84c14-872e-4960-bf92-984ad5fafdde	e42ded92-c4c9-4ddb-b5b5-74e3f4b054e9	completed	\N	\N	t	2026-06-02 18:37:42.242289	2026-06-19 18:37:42.242289	\N	\N	0
9245d067-9625-433d-ab43-2153d30801d1	55b84c14-872e-4960-bf92-984ad5fafdde	0eb3141a-c29f-4944-a783-f360c96b6dc0	completed	\N	\N	t	2026-06-08 18:37:42.242289	2026-06-21 18:37:42.242289	\N	\N	0
a09b6d56-f30f-49dc-88dd-fbf6b245f2be	55b84c14-872e-4960-bf92-984ad5fafdde	dc7812d0-5ffa-47d1-a094-a0ac3d9ec0bd	browsing	\N	\N	t	2026-06-12 18:37:42.242289	2026-06-22 12:37:42.242289	\N	\N	0
54a941a6-e75e-4f93-b83a-702c2c31ae9e	55b84c14-872e-4960-bf92-984ad5fafdde	23a40623-75ff-4a30-ae62-8fb84a0aef05	completed	\N	\N	t	2026-06-15 18:37:42.242289	2026-06-22 16:37:42.242289	\N	\N	0
eb67dd68-a985-426d-92a4-572182eb4d41	55b84c14-872e-4960-bf92-984ad5fafdde	974e978d-e05c-43de-8791-09873d51ca12	browsing	\N	\N	t	2026-06-20 18:37:42.242289	2026-06-22 17:52:42.242289	\N	\N	0
\.


--
-- Data for Name: coupons; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.coupons (id, business_id, code, coupon_type, discount_type, discount_value, minimum_purchase, expiry_date, max_uses, times_used, is_active, referral_threshold, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: customer_documents; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.customer_documents (id, business_id, customer_id, conversation_id, order_id, document_type, file_url, whatsapp_media_id, is_verified, verified_by, verified_at, reject_reason, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.customers (id, business_id, whatsapp_phone, display_name, is_blocked, created_at, last_seen) FROM stdin;
f3eeaf04-58e5-44c6-a234-5e705f974903	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000101@s.whatsapp.net	Budi Santoso	f	2026-06-22 17:43:22.004477	2026-06-22 17:43:22.004477
28f8f2c2-fc35-4d72-a2ca-272101d19342	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000101@s.whatsapp.net	Budi Santoso	f	2026-06-12 17:45:51.350537	2026-06-20 17:45:51.350537
83326fb9-2453-4030-8f47-6bdd66c11a40	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000102@s.whatsapp.net	Sari Dewi	f	2026-06-14 17:45:51.350537	2026-06-21 17:45:51.350537
48de1ad0-58c7-4b4d-8f82-740e1bf20227	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000103@s.whatsapp.net	Ahmad Fauzi	f	2026-06-16 17:45:51.350537	2026-06-22 14:45:51.350537
4a6f8d51-5b3d-4d97-a5b9-15548b930162	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000104@s.whatsapp.net	Rina Wijaya	f	2026-06-18 17:45:51.350537	2026-06-22 12:45:51.350537
2ae6e20f-57c5-4651-b4e6-582b72a0e8c5	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000105@s.whatsapp.net	Hendra Kurniawan	f	2026-06-20 17:45:51.350537	2026-06-22 17:15:51.350537
66adf7f4-abd5-4ebb-917e-4b6ff7d7f328	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000101@s.whatsapp.net	Budi Santoso	f	2026-06-12 18:30:53.512018	2026-06-20 18:30:53.512018
da02b5a2-8258-489d-8c95-36337229865a	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000102@s.whatsapp.net	Sari Dewi	f	2026-06-14 18:30:53.512018	2026-06-21 18:30:53.512018
a9a3f270-e6c4-4d7d-ba1e-2affe810bb3e	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000103@s.whatsapp.net	Ahmad Fauzi	f	2026-06-16 18:30:53.512018	2026-06-22 15:30:53.512018
6343d802-a466-49fe-a877-0d0562bc94a2	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000104@s.whatsapp.net	Rina Wijaya	f	2026-06-18 18:30:53.512018	2026-06-22 13:30:53.512018
3fefad6c-8c03-4ba9-bc49-f44774a3f6de	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000105@s.whatsapp.net	Hendra Kurniawan	f	2026-06-20 18:30:53.512018	2026-06-22 18:00:53.512018
0ff50afc-6b16-4990-ba4e-c7cb2abd28c5	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000301@s.whatsapp.net	Fitri Handayani	f	2026-06-02 18:30:53.512018	2026-06-19 18:30:53.512018
be65c18c-3c4b-4780-8a47-c511ba6b8e52	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000302@s.whatsapp.net	Bagus Setiawan	f	2026-06-08 18:30:53.512018	2026-06-21 18:30:53.512018
73212749-d04b-42fe-ae04-1b60c8d0019c	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000303@s.whatsapp.net	Nurul Hidayah	f	2026-06-12 18:30:53.512018	2026-06-22 12:30:53.512018
f2534a46-04d6-4c7a-8cf3-d7d8b7ab1642	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000304@s.whatsapp.net	Arif Rahman	f	2026-06-15 18:30:53.512018	2026-06-22 16:30:53.512018
67127fe1-757e-4f79-b789-248b302f97a6	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000305@s.whatsapp.net	Sri Mulyani	f	2026-06-20 18:30:53.512018	2026-06-22 17:45:53.512018
3fe29530-f231-4208-afb3-cae6cd5fb0ad	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000101@s.whatsapp.net	Budi Santoso	f	2026-06-12 18:35:45.046615	2026-06-20 18:35:45.046615
f6520d97-8b8a-4a87-88cd-0a67a15d8d24	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000102@s.whatsapp.net	Sari Dewi	f	2026-06-14 18:35:45.046615	2026-06-21 18:35:45.046615
870b3eb7-05ec-481f-920c-1848ed5be4c4	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000103@s.whatsapp.net	Ahmad Fauzi	f	2026-06-16 18:35:45.046615	2026-06-22 15:35:45.046615
fb09c037-a4d9-4ea8-928f-74243e8f5d8a	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000104@s.whatsapp.net	Rina Wijaya	f	2026-06-18 18:35:45.046615	2026-06-22 13:35:45.046615
3bbb345a-9cae-4eb5-886c-52bc27e6702a	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000105@s.whatsapp.net	Hendra Kurniawan	f	2026-06-20 18:35:45.046615	2026-06-22 18:05:45.046615
01cf169d-066d-4e69-b33c-57fdbc039ba3	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000301@s.whatsapp.net	Fitri Handayani	f	2026-06-02 18:35:45.046615	2026-06-19 18:35:45.046615
b05810c2-a164-4e64-9e12-0a1b3bdcebad	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000302@s.whatsapp.net	Bagus Setiawan	f	2026-06-08 18:35:45.046615	2026-06-21 18:35:45.046615
04fdc475-29d1-4672-bc29-4d8faacdfca6	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000303@s.whatsapp.net	Nurul Hidayah	f	2026-06-12 18:35:45.046615	2026-06-22 12:35:45.046615
c366f5ba-5d00-4ed4-9c23-2dbfb30ebce5	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000304@s.whatsapp.net	Arif Rahman	f	2026-06-15 18:35:45.046615	2026-06-22 16:35:45.046615
f498b52e-83e1-44d7-b4e8-02fe2d183939	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000305@s.whatsapp.net	Sri Mulyani	f	2026-06-20 18:35:45.046615	2026-06-22 17:50:45.046615
c7602a75-a679-44a0-9b64-4cae30415985	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000101@s.whatsapp.net	Budi Santoso	f	2026-06-12 18:37:42.242289	2026-06-20 18:37:42.242289
bfb65146-ca08-48d2-b875-2d1c72cee656	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000102@s.whatsapp.net	Sari Dewi	f	2026-06-14 18:37:42.242289	2026-06-21 18:37:42.242289
2bb5ac31-b078-4cbc-8493-22edd4cd26b5	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000103@s.whatsapp.net	Ahmad Fauzi	f	2026-06-16 18:37:42.242289	2026-06-22 15:37:42.242289
364ab276-04b0-49d1-842c-cd719b363428	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000104@s.whatsapp.net	Rina Wijaya	f	2026-06-18 18:37:42.242289	2026-06-22 13:37:42.242289
d0eba0ad-1fad-4266-8cde-15d95a154fe7	d64ee269-b58d-4a29-b57a-1437fe1b0db9	6285711000105@s.whatsapp.net	Hendra Kurniawan	f	2026-06-20 18:37:42.242289	2026-06-22 18:07:42.242289
1186fc66-803c-465e-af48-6101d00680a2	5c359467-bd81-41f2-8a37-6121a2d9dbea	6285722000201@s.whatsapp.net	Dewi Rahayu	f	2026-06-07 18:37:42.242289	2026-06-21 18:37:42.242289
29c3ee6d-8d1b-4447-a981-42b1d0cb5bad	5c359467-bd81-41f2-8a37-6121a2d9dbea	6285722000202@s.whatsapp.net	Roni Prasetyo	f	2026-06-10 18:37:42.242289	2026-06-22 16:37:42.242289
d062e9ce-fc47-44a3-841f-d04654a8a264	5c359467-bd81-41f2-8a37-6121a2d9dbea	6285722000203@s.whatsapp.net	Mega Lestari	f	2026-06-13 18:37:42.242289	2026-06-22 14:37:42.242289
39d48f9b-35b4-453b-8371-87fef9b55513	5c359467-bd81-41f2-8a37-6121a2d9dbea	6285722000204@s.whatsapp.net	Yusuf Hakim	f	2026-06-17 18:37:42.242289	2026-06-22 17:37:42.242289
146b1fa7-d561-4cdc-bfe4-a42f29739be3	5c359467-bd81-41f2-8a37-6121a2d9dbea	6285722000205@s.whatsapp.net	Tiara Putri	f	2026-06-19 18:37:42.242289	2026-06-22 18:17:42.242289
e42ded92-c4c9-4ddb-b5b5-74e3f4b054e9	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000301@s.whatsapp.net	Fitri Handayani	f	2026-06-02 18:37:42.242289	2026-06-19 18:37:42.242289
0eb3141a-c29f-4944-a783-f360c96b6dc0	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000302@s.whatsapp.net	Bagus Setiawan	f	2026-06-08 18:37:42.242289	2026-06-21 18:37:42.242289
dc7812d0-5ffa-47d1-a094-a0ac3d9ec0bd	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000303@s.whatsapp.net	Nurul Hidayah	f	2026-06-12 18:37:42.242289	2026-06-22 12:37:42.242289
23a40623-75ff-4a30-ae62-8fb84a0aef05	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000304@s.whatsapp.net	Arif Rahman	f	2026-06-15 18:37:42.242289	2026-06-22 16:37:42.242289
974e978d-e05c-43de-8791-09873d51ca12	55b84c14-872e-4960-bf92-984ad5fafdde	6285733000305@s.whatsapp.net	Sri Mulyani	f	2026-06-20 18:37:42.242289	2026-06-22 17:52:42.242289
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.messages (id, conversation_id, direction, message_type, content, media_url, media_id, whatsapp_message_id, ocr_text, is_payment_screenshot, created_at) FROM stdin;
f2a4c1ff-0637-4b4b-988d-81ac2322989a	70d11de0-c7e3-464c-84d6-73175e289891	inbound	text	Assalamualaikum, saya mau tanya paket umrah	\N	\N	\N	\N	f	2026-06-12 18:30:53.512018
c42b3489-bcc0-497d-b2f8-e1db6aa0051b	70d11de0-c7e3-464c-84d6-73175e289891	outbound	text	Waalaikumsalam! Selamat datang di Raya Tour & Travel 🕌 Kami punya beberapa paket. Mau reguler atau plus?	\N	\N	\N	\N	f	2026-06-12 18:31:53.512018
c14bc374-1523-4e95-ba19-10a820a15e3e	70d11de0-c7e3-464c-84d6-73175e289891	inbound	text	Yang reguler berapa harganya?	\N	\N	\N	\N	f	2026-06-12 18:33:53.512018
0cd23bfb-a9bd-4e25-a219-d6cccd146df6	70d11de0-c7e3-464c-84d6-73175e289891	outbound	text	Paket Reguler 9 Hari: Rp 28.500.000/orang. Termasuk visa, hotel bintang 4, dan makan.	\N	\N	\N	\N	f	2026-06-12 18:35:53.512018
594933dd-83c5-4fd5-ac34-7add6d0f22ca	70d11de0-c7e3-464c-84d6-73175e289891	inbound	text	Bisa konsultasi langsung ke kantor?	\N	\N	\N	\N	f	2026-06-12 18:38:53.512018
9b5c8e0b-c9ee-4151-9f62-f0b06e344e97	70d11de0-c7e3-464c-84d6-73175e289891	outbound	text	Tentu! Nama lengkap dan nomor WA untuk saya daftarkan?	\N	\N	\N	\N	f	2026-06-12 18:40:53.512018
0739f03b-9932-4722-ae7a-05ad085383fb	70d11de0-c7e3-464c-84d6-73175e289891	inbound	text	Budi Santoso, 085711000101	\N	\N	\N	\N	f	2026-06-12 18:42:53.512018
7616e8dc-54fc-48e6-a841-a2819a3cd35c	70d11de0-c7e3-464c-84d6-73175e289891	outbound	text	✅ Jadwal konsultasi Bapak Budi telah didaftarkan! Sampai jumpa di kantor kami 😊	\N	\N	\N	\N	f	2026-06-12 18:43:53.512018
b63e9e27-afb2-4530-ae60-fb6b2e852b83	1f4ce9b2-5ad1-450e-bf91-3183d2fec326	inbound	text	Halo, ada info paket haji plus?	\N	\N	\N	\N	f	2026-06-14 18:30:53.512018
fbbc97ef-cf94-4144-b7f7-0f10103168ce	1f4ce9b2-5ad1-450e-bf91-3183d2fec326	outbound	text	Halo Kak! Paket Haji Plus mulai Rp 85.000.000 sudah termasuk pengurusan dokumen lengkap. 🕌	\N	\N	\N	\N	f	2026-06-14 18:32:53.512018
8b004b40-7294-4ea9-b73a-ab3096a8b29f	1f4ce9b2-5ad1-450e-bf91-3183d2fec326	inbound	text	Dokumen apa saja yang perlu disiapkan?	\N	\N	\N	\N	f	2026-06-14 18:35:53.512018
78f16c3e-149f-4f73-a4d3-a1cfcdc3103c	1f4ce9b2-5ad1-450e-bf91-3183d2fec326	outbound	text	Paspor aktif min 18 bulan, KTP, KK, foto 4x6 background putih. Mau booking konsultasi?	\N	\N	\N	\N	f	2026-06-14 18:37:53.512018
73c037da-f4e5-40b3-adc3-d169ab0234d7	1f4ce9b2-5ad1-450e-bf91-3183d2fec326	inbound	text	Iya mau, nama saya Sari Dewi	\N	\N	\N	\N	f	2026-06-14 18:40:53.512018
182be0de-6d3f-4f4d-9dbc-5d76f692248b	1f4ce9b2-5ad1-450e-bf91-3183d2fec326	outbound	text	✅ Sudah terdaftar kak Sari! Tim kami akan konfirmasi jadwalnya segera.	\N	\N	\N	\N	f	2026-06-14 18:41:53.512018
e1342286-6ac0-410e-b15c-59316491a2a2	192cd707-1dc4-44da-959a-db02f993bae0	inbound	text	Assalamualaikum, umrah bulan Desember ada?	\N	\N	\N	\N	f	2026-06-16 18:30:53.512018
b7fb57a4-ff01-4710-9d6c-d88d632b17c7	192cd707-1dc4-44da-959a-db02f993bae0	outbound	text	Waalaikumsalam! Desember masih ada slot. Paket 12 hari Rp 32.000.000. Minat?	\N	\N	\N	\N	f	2026-06-16 18:32:53.512018
3a5ca1c3-a740-4ef4-8305-697f57cfd58f	192cd707-1dc4-44da-959a-db02f993bae0	inbound	text	Bisa cicil?	\N	\N	\N	\N	f	2026-06-16 18:40:53.512018
f3ed6cd5-e572-4a8a-9964-b08c9ba8dea9	192cd707-1dc4-44da-959a-db02f993bae0	outbound	text	Bisa! DP 30% dan sisanya dicicil sampai H-30 keberangkatan.	\N	\N	\N	\N	f	2026-06-16 18:42:53.512018
5031e6f9-b6b0-423e-9401-37f3fe2c87fe	192cd707-1dc4-44da-959a-db02f993bae0	inbound	text	Iya, nama Ahmad Fauzi	\N	\N	\N	\N	f	2026-06-22 15:30:53.512018
882c33bd-dbad-4546-b0c0-8dd4d4aab3e8	65a353f1-0ed0-440b-9dcb-66c730ce3bf3	inbound	text	Saya Rina, mau konfirmasi jadwal keberangkatan	\N	\N	\N	\N	f	2026-06-18 18:30:53.512018
5c521b01-7c82-48d2-94aa-6cff3ede5724	65a353f1-0ed0-440b-9dcb-66c730ce3bf3	outbound	text	Halo kak Rina! Keberangkatan Kak Rina: 10 Januari 2025. Mohon siapkan dokumen ya 📋	\N	\N	\N	\N	f	2026-06-18 18:35:53.512018
407da6f6-4f26-4de1-92b9-fa325496295c	65a353f1-0ed0-440b-9dcb-66c730ce3bf3	inbound	text	Oke makasih infonya	\N	\N	\N	\N	f	2026-06-18 18:40:53.512018
690d990a-ac96-4d07-bfa7-055597f65ec7	65a353f1-0ed0-440b-9dcb-66c730ce3bf3	outbound	text	Sama-sama kak! Semoga lancar perjalanannya 🤲	\N	\N	\N	\N	f	2026-06-18 18:41:53.512018
b76f53d6-5e26-474c-b12b-937d8919f6cd	d8d15316-5c04-4fca-a949-b5955b4fe4d0	inbound	text	Halo min, ada paket umrah keluarga?	\N	\N	\N	\N	f	2026-06-20 18:30:53.512018
70c917fb-2d92-439d-94aa-9f9961cfe4db	d8d15316-5c04-4fca-a949-b5955b4fe4d0	outbound	text	Halo kak Hendra! Ada paket keluarga min 4 orang, dapat diskon 10%. Mau info lengkap?	\N	\N	\N	\N	f	2026-06-20 18:33:53.512018
9e400813-7be6-4557-aad5-2dd431b15663	d8d15316-5c04-4fca-a949-b5955b4fe4d0	inbound	text	Iya kirim detail harganya	\N	\N	\N	\N	f	2026-06-22 18:00:53.512018
47045417-b368-483d-8188-3cb9d72d0fc9	e82c8f75-1b73-4609-9f16-d01c0cc9423c	inbound	text	Halo dokter, mau buat janji konsultasi umum	\N	\N	\N	\N	f	2026-06-02 18:30:53.512018
7a40aab6-158f-40fe-b6e4-983dd971c652	e82c8f75-1b73-4609-9f16-d01c0cc9423c	outbound	text	Halo kak Fitri! Jadwal konsultasi tersedia Senin-Sabtu 08.00-17.00. Kapan enaknya?	\N	\N	\N	\N	f	2026-06-02 18:32:53.512018
c5209b97-15ae-4fcd-8a82-25beee7611af	e82c8f75-1b73-4609-9f16-d01c0cc9423c	inbound	text	Besok pagi jam 9 bisa?	\N	\N	\N	\N	f	2026-06-02 18:35:53.512018
0ea17554-c21b-432d-9708-194094a83aff	e82c8f75-1b73-4609-9f16-d01c0cc9423c	outbound	text	✅ Janji kak Fitri: besok pukul 09:00 konsultasi umum. Harap hadir 10 menit lebih awal.	\N	\N	\N	\N	f	2026-06-02 18:37:53.512018
186f66e8-33ee-4d0c-ad89-485f49f3a4e2	e82c8f75-1b73-4609-9f16-d01c0cc9423c	inbound	text	Oke makasih dok	\N	\N	\N	\N	f	2026-06-02 18:38:53.512018
f8a6de47-ec0d-48fb-80fb-351304844dc4	b7dbbe4c-6ea1-4322-bf08-bacba612310c	inbound	text	Min, dokter gigi ada?	\N	\N	\N	\N	f	2026-06-08 18:30:53.512018
315f85f4-babd-47d5-bc2b-fc59338a3d6f	b7dbbe4c-6ea1-4322-bf08-bacba612310c	outbound	text	Ada kak! Dokter gigi praktek Selasa, Kamis, Sabtu. Mau booking?	\N	\N	\N	\N	f	2026-06-08 18:33:53.512018
eb4c43a2-225e-445b-afaf-b0b44658c933	b7dbbe4c-6ea1-4322-bf08-bacba612310c	inbound	text	Iya Sabtu ini jam 10, nama Bagus Setiawan	\N	\N	\N	\N	f	2026-06-08 18:40:53.512018
aa3bb11b-b6fb-4464-970d-9ff28e602a90	b7dbbe4c-6ea1-4322-bf08-bacba612310c	outbound	text	✅ Booking dokter gigi kak Bagus: Sabtu pukul 10:00. Sampai jumpa!	\N	\N	\N	\N	f	2026-06-08 18:42:53.512018
d1c9180a-0059-4adf-9bce-3b31d2bc72c7	487ebbf5-2727-432e-b1a9-72abd284afb9	inbound	text	Dok, poli anak jadwalnya kapan?	\N	\N	\N	\N	f	2026-06-12 18:30:53.512018
9c90efeb-dc6b-410a-b6b6-6e7bb2ec40d8	487ebbf5-2727-432e-b1a9-72abd284afb9	outbound	text	Dokter anak praktek setiap Senin & Rabu pukul 09:00-12:00.	\N	\N	\N	\N	f	2026-06-12 18:32:53.512018
101efe08-b45d-4dbc-8afd-257e916c299e	487ebbf5-2727-432e-b1a9-72abd284afb9	inbound	text	Rabu ini masih ada slot?	\N	\N	\N	\N	f	2026-06-12 18:40:53.512018
8ff1c2cb-6f5e-4db8-acba-8dea4eae3bfa	487ebbf5-2727-432e-b1a9-72abd284afb9	outbound	text	Masih ada 3 slot kak. Nama dan umur anak?	\N	\N	\N	\N	f	2026-06-12 18:42:53.512018
429a9a8d-3f84-4dbc-80c0-5fb5a77cf0ad	487ebbf5-2727-432e-b1a9-72abd284afb9	inbound	text	Nurul Hidayah, anaknya 3 tahun	\N	\N	\N	\N	f	2026-06-22 12:30:53.512018
19c127aa-a615-4934-a800-ff4787bb202b	67a5f6e5-6965-4461-ab4c-1fb00b94a84e	inbound	text	Halo, cek darah lengkap berapa?	\N	\N	\N	\N	f	2026-06-15 18:30:53.512018
4296676a-d81d-4070-b8cb-87e0d9c56cb5	67a5f6e5-6965-4461-ab4c-1fb00b94a84e	outbound	text	Cek darah lengkap Rp 150.000, hasil 1 jam. Mau booking?	\N	\N	\N	\N	f	2026-06-15 18:33:53.512018
6e6a3e55-6bbd-43e1-80f3-2373ff8c45bd	67a5f6e5-6965-4461-ab4c-1fb00b94a84e	inbound	text	Booking besok pagi, nama Arif Rahman	\N	\N	\N	\N	f	2026-06-15 18:38:53.512018
c780f402-fdd2-49ef-9499-fdcf282525c2	67a5f6e5-6965-4461-ab4c-1fb00b94a84e	outbound	text	✅ Booking lab kak Arif: besok pukul 08:00. Puasa 8 jam sebelumnya ya.	\N	\N	\N	\N	f	2026-06-15 18:40:53.512018
0cc10ddb-d184-4514-8bb5-9eda43047758	4fd3e99f-88a1-4683-b1e3-6adccb1831b2	inbound	text	Halo, ada vaksin influenza?	\N	\N	\N	\N	f	2026-06-20 18:30:53.512018
66fdd216-2d32-4952-babc-c65fc91ce97c	4fd3e99f-88a1-4683-b1e3-6adccb1831b2	outbound	text	Ada kak! Vaksin influenza Rp 250.000, tersedia setiap hari. Mau booking?	\N	\N	\N	\N	f	2026-06-20 18:32:53.512018
7747a897-92f6-495c-bdb4-1fdd1f14f99d	4fd3e99f-88a1-4683-b1e3-6adccb1831b2	inbound	text	Iya, nama Sri Mulyani, besok siang bisa?	\N	\N	\N	\N	f	2026-06-22 17:45:53.512018
18f365c1-7989-4fa4-abcd-9334251d9af2	8d272991-879e-4be3-a409-ba9ce55403e2	inbound	text	Assalamualaikum, saya mau tanya paket umrah	\N	\N	\N	\N	f	2026-06-12 18:35:45.046615
bc341319-8516-4fb5-9cee-f5f31ca255b8	8d272991-879e-4be3-a409-ba9ce55403e2	outbound	text	Waalaikumsalam! Selamat datang di Raya Tour & Travel 🕌 Kami punya beberapa paket. Mau reguler atau plus?	\N	\N	\N	\N	f	2026-06-12 18:36:45.046615
ddb29348-d0e9-4537-bda2-f164eda80fb1	8d272991-879e-4be3-a409-ba9ce55403e2	inbound	text	Yang reguler berapa harganya?	\N	\N	\N	\N	f	2026-06-12 18:38:45.046615
91dc21f5-447e-4b50-b920-0fc29ce57417	8d272991-879e-4be3-a409-ba9ce55403e2	outbound	text	Paket Reguler 9 Hari: Rp 28.500.000/orang. Termasuk visa, hotel bintang 4, dan makan.	\N	\N	\N	\N	f	2026-06-12 18:40:45.046615
5c86d5e1-b936-4ee3-a1a9-4c60dec1cbff	8d272991-879e-4be3-a409-ba9ce55403e2	inbound	text	Bisa konsultasi langsung ke kantor?	\N	\N	\N	\N	f	2026-06-12 18:43:45.046615
69fe87d2-3fee-4f4e-a47f-000926ae8ea5	8d272991-879e-4be3-a409-ba9ce55403e2	outbound	text	Tentu! Nama lengkap dan nomor WA untuk saya daftarkan?	\N	\N	\N	\N	f	2026-06-12 18:45:45.046615
f2dc7180-cbb4-438d-83c6-4effd5894dca	8d272991-879e-4be3-a409-ba9ce55403e2	inbound	text	Budi Santoso, 085711000101	\N	\N	\N	\N	f	2026-06-12 18:47:45.046615
f0ba1b23-e4c1-4459-ae2a-c401d4f6d29d	8d272991-879e-4be3-a409-ba9ce55403e2	outbound	text	✅ Jadwal konsultasi Bapak Budi telah didaftarkan! Sampai jumpa di kantor kami 😊	\N	\N	\N	\N	f	2026-06-12 18:48:45.046615
c4a225bd-ce04-4e2f-9259-fce0ec139bc4	0a18472f-58d1-4b18-8a54-d7ce16684d20	inbound	text	Halo, ada info paket haji plus?	\N	\N	\N	\N	f	2026-06-14 18:35:45.046615
f98a9c15-8cb2-460a-a7c0-3c2a9858e4fa	0a18472f-58d1-4b18-8a54-d7ce16684d20	outbound	text	Halo Kak! Paket Haji Plus mulai Rp 85.000.000 sudah termasuk pengurusan dokumen lengkap. 🕌	\N	\N	\N	\N	f	2026-06-14 18:37:45.046615
3d67a717-8428-44a0-b282-d465f684c962	0a18472f-58d1-4b18-8a54-d7ce16684d20	inbound	text	Dokumen apa saja yang perlu disiapkan?	\N	\N	\N	\N	f	2026-06-14 18:40:45.046615
85d50aed-a4c8-4ca0-a371-dc94db582130	0a18472f-58d1-4b18-8a54-d7ce16684d20	outbound	text	Paspor aktif min 18 bulan, KTP, KK, foto 4x6 background putih. Mau booking konsultasi?	\N	\N	\N	\N	f	2026-06-14 18:42:45.046615
9ca63448-2551-491e-9071-54a56b36007c	0a18472f-58d1-4b18-8a54-d7ce16684d20	inbound	text	Iya mau, nama saya Sari Dewi	\N	\N	\N	\N	f	2026-06-14 18:45:45.046615
c3003904-4abb-4a5c-8db7-939ad7d9c9fd	0a18472f-58d1-4b18-8a54-d7ce16684d20	outbound	text	✅ Sudah terdaftar kak Sari! Tim kami akan konfirmasi jadwalnya segera.	\N	\N	\N	\N	f	2026-06-14 18:46:45.046615
b0b99e64-82fd-4e48-b957-efd0ca88c77d	e3f4468f-1d33-409e-aab2-e1b717b4c33d	inbound	text	Assalamualaikum, umrah bulan Desember ada?	\N	\N	\N	\N	f	2026-06-16 18:35:45.046615
132be76c-5960-43d1-9426-67cb9434223f	e3f4468f-1d33-409e-aab2-e1b717b4c33d	outbound	text	Waalaikumsalam! Desember masih ada slot. Paket 12 hari Rp 32.000.000. Minat?	\N	\N	\N	\N	f	2026-06-16 18:37:45.046615
18730493-145e-48f3-bf05-1c7c6711674f	e3f4468f-1d33-409e-aab2-e1b717b4c33d	inbound	text	Bisa cicil?	\N	\N	\N	\N	f	2026-06-16 18:45:45.046615
ec081f04-08db-4eb9-ae6b-49bfa45128c7	e3f4468f-1d33-409e-aab2-e1b717b4c33d	outbound	text	Bisa! DP 30% dan sisanya dicicil sampai H-30 keberangkatan.	\N	\N	\N	\N	f	2026-06-16 18:47:45.046615
14b81722-15a3-44a1-90ff-f6b812fa42d7	e3f4468f-1d33-409e-aab2-e1b717b4c33d	inbound	text	Iya, nama Ahmad Fauzi	\N	\N	\N	\N	f	2026-06-22 15:35:45.046615
083f2050-f3e5-46b9-b197-ef4ab0dd0fdc	e8d2a237-73a4-43a7-8358-be9f7880d041	inbound	text	Saya Rina, mau konfirmasi jadwal keberangkatan	\N	\N	\N	\N	f	2026-06-18 18:35:45.046615
bba2e44c-33d8-4e4e-9136-95f3ee06ade6	e8d2a237-73a4-43a7-8358-be9f7880d041	outbound	text	Halo kak Rina! Keberangkatan Kak Rina: 10 Januari 2025. Mohon siapkan dokumen ya 📋	\N	\N	\N	\N	f	2026-06-18 18:40:45.046615
9cda183f-3a46-48c4-9fa9-be3d21cfc0a7	e8d2a237-73a4-43a7-8358-be9f7880d041	inbound	text	Oke makasih infonya	\N	\N	\N	\N	f	2026-06-18 18:45:45.046615
cac13f49-24ad-4899-8af5-f2143f7f64ca	e8d2a237-73a4-43a7-8358-be9f7880d041	outbound	text	Sama-sama kak! Semoga lancar perjalanannya 🤲	\N	\N	\N	\N	f	2026-06-18 18:46:45.046615
cf0cc044-c775-4188-ad03-8e6488a50f5b	7882a695-53e9-4488-a7b5-94a757c2e984	inbound	text	Halo min, ada paket umrah keluarga?	\N	\N	\N	\N	f	2026-06-20 18:35:45.046615
678d237d-0dc9-451a-95b6-7b5d1feb96f5	7882a695-53e9-4488-a7b5-94a757c2e984	outbound	text	Halo kak Hendra! Ada paket keluarga min 4 orang, dapat diskon 10%. Mau info lengkap?	\N	\N	\N	\N	f	2026-06-20 18:38:45.046615
c6c7e5cc-8181-4906-bc24-b9e82cdbd69d	7882a695-53e9-4488-a7b5-94a757c2e984	inbound	text	Iya kirim detail harganya	\N	\N	\N	\N	f	2026-06-22 18:05:45.046615
f3977578-17a6-4937-bc6b-16952900f6e3	be81dc51-4bc1-4a1a-8a0a-a2d5e204d550	inbound	text	Halo dokter, mau buat janji konsultasi umum	\N	\N	\N	\N	f	2026-06-02 18:35:45.046615
ad4afd6f-8130-4caa-aa57-90e65882b0f0	be81dc51-4bc1-4a1a-8a0a-a2d5e204d550	outbound	text	Halo kak Fitri! Jadwal konsultasi tersedia Senin-Sabtu 08.00-17.00. Kapan enaknya?	\N	\N	\N	\N	f	2026-06-02 18:37:45.046615
261c90f2-5b1c-424e-9c5a-554e0ebeb400	be81dc51-4bc1-4a1a-8a0a-a2d5e204d550	inbound	text	Besok pagi jam 9 bisa?	\N	\N	\N	\N	f	2026-06-02 18:40:45.046615
1511183f-4ff7-49e5-b544-3c64fc2d916e	be81dc51-4bc1-4a1a-8a0a-a2d5e204d550	outbound	text	✅ Janji kak Fitri: besok pukul 09:00 konsultasi umum. Harap hadir 10 menit lebih awal.	\N	\N	\N	\N	f	2026-06-02 18:42:45.046615
4df1f055-b48c-4952-8bf4-2c89edc9c10b	be81dc51-4bc1-4a1a-8a0a-a2d5e204d550	inbound	text	Oke makasih dok	\N	\N	\N	\N	f	2026-06-02 18:43:45.046615
a4889ab2-bcc1-4d38-befd-0b5905b7d6b2	985d3b4c-cfdd-4ec5-add3-8004440a2f40	inbound	text	Min, dokter gigi ada?	\N	\N	\N	\N	f	2026-06-08 18:35:45.046615
64451193-8d07-4bb1-b5cc-d5e3b0422f41	985d3b4c-cfdd-4ec5-add3-8004440a2f40	outbound	text	Ada kak! Dokter gigi praktek Selasa, Kamis, Sabtu. Mau booking?	\N	\N	\N	\N	f	2026-06-08 18:38:45.046615
f15c9d10-4d4a-467f-b51a-dd9a33bb9c42	985d3b4c-cfdd-4ec5-add3-8004440a2f40	inbound	text	Iya Sabtu ini jam 10, nama Bagus Setiawan	\N	\N	\N	\N	f	2026-06-08 18:45:45.046615
197d0bca-a44f-4599-8467-7fe02ba7df56	985d3b4c-cfdd-4ec5-add3-8004440a2f40	outbound	text	✅ Booking dokter gigi kak Bagus: Sabtu pukul 10:00. Sampai jumpa!	\N	\N	\N	\N	f	2026-06-08 18:47:45.046615
b42f8d15-72e6-4e17-9b3d-88bb3e44ef64	7296afa4-704b-4e54-bb32-81d4f06d78c4	inbound	text	Dok, poli anak jadwalnya kapan?	\N	\N	\N	\N	f	2026-06-12 18:35:45.046615
6aff1e01-ba60-4318-80ee-4a112206c007	7296afa4-704b-4e54-bb32-81d4f06d78c4	outbound	text	Dokter anak praktek setiap Senin & Rabu pukul 09:00-12:00.	\N	\N	\N	\N	f	2026-06-12 18:37:45.046615
4e018bdb-657c-4e52-a9a2-8be3796b42db	7296afa4-704b-4e54-bb32-81d4f06d78c4	inbound	text	Rabu ini masih ada slot?	\N	\N	\N	\N	f	2026-06-12 18:45:45.046615
cc9a4008-2d22-47ef-ae2d-d69c4fc1c1d3	7296afa4-704b-4e54-bb32-81d4f06d78c4	outbound	text	Masih ada 3 slot kak. Nama dan umur anak?	\N	\N	\N	\N	f	2026-06-12 18:47:45.046615
574861e4-6bf6-4a37-9af1-4bd2975bca8b	7296afa4-704b-4e54-bb32-81d4f06d78c4	inbound	text	Nurul Hidayah, anaknya 3 tahun	\N	\N	\N	\N	f	2026-06-22 12:35:45.046615
3dad6e7a-e027-4f24-ab1e-473a8d7be1d2	69b94a8c-4193-4dbe-8bc1-b37b979cdd98	inbound	text	Halo, cek darah lengkap berapa?	\N	\N	\N	\N	f	2026-06-15 18:35:45.046615
4ae9148a-1c27-4889-86db-199f074e4913	69b94a8c-4193-4dbe-8bc1-b37b979cdd98	outbound	text	Cek darah lengkap Rp 150.000, hasil 1 jam. Mau booking?	\N	\N	\N	\N	f	2026-06-15 18:38:45.046615
c7ccc523-6679-4a09-84ea-d3ac226f8c82	69b94a8c-4193-4dbe-8bc1-b37b979cdd98	inbound	text	Booking besok pagi, nama Arif Rahman	\N	\N	\N	\N	f	2026-06-15 18:43:45.046615
53ba2ea6-3370-402d-ad97-bb4fbe242d61	69b94a8c-4193-4dbe-8bc1-b37b979cdd98	outbound	text	✅ Booking lab kak Arif: besok pukul 08:00. Puasa 8 jam sebelumnya ya.	\N	\N	\N	\N	f	2026-06-15 18:45:45.046615
f1d911ca-700b-4133-87a5-c0d0670f1317	df413435-171a-45c1-8e1c-f928051e2389	inbound	text	Halo, ada vaksin influenza?	\N	\N	\N	\N	f	2026-06-20 18:35:45.046615
a4ef95c0-7d8a-49b9-b7fa-11a2338a942a	df413435-171a-45c1-8e1c-f928051e2389	outbound	text	Ada kak! Vaksin influenza Rp 250.000, tersedia setiap hari. Mau booking?	\N	\N	\N	\N	f	2026-06-20 18:37:45.046615
1a38144f-f4e9-4bb0-aa7d-f136c9c71396	df413435-171a-45c1-8e1c-f928051e2389	inbound	text	Iya, nama Sri Mulyani, besok siang bisa?	\N	\N	\N	\N	f	2026-06-22 17:50:45.046615
7bbd3811-833a-4bde-b6d0-4f5192416a0a	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	inbound	text	Assalamualaikum, saya mau tanya paket umrah	\N	\N	\N	\N	f	2026-06-12 18:37:42.242289
941a7348-c4a9-4b1c-9035-6efa5a555cc7	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	outbound	text	Waalaikumsalam! Selamat datang di Raya Tour & Travel 🕌 Kami punya beberapa paket. Mau reguler atau plus?	\N	\N	\N	\N	f	2026-06-12 18:38:42.242289
7a8a0ab7-949e-4219-9dea-a10baa58c376	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	inbound	text	Yang reguler berapa harganya?	\N	\N	\N	\N	f	2026-06-12 18:40:42.242289
d57fe1b8-229d-40c2-b793-4d2fa0385922	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	outbound	text	Paket Reguler 9 Hari: Rp 28.500.000/orang. Termasuk visa, hotel bintang 4, dan makan.	\N	\N	\N	\N	f	2026-06-12 18:42:42.242289
ab9b43ec-5f47-4bd1-b8d6-975c5d292d2a	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	inbound	text	Bisa konsultasi langsung ke kantor?	\N	\N	\N	\N	f	2026-06-12 18:45:42.242289
82d86734-09c2-4a4b-8a93-349632d13648	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	outbound	text	Tentu! Nama lengkap dan nomor WA untuk saya daftarkan?	\N	\N	\N	\N	f	2026-06-12 18:47:42.242289
4b2588c1-91d4-4789-9db4-aa2ef7f199e8	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	inbound	text	Budi Santoso, 085711000101	\N	\N	\N	\N	f	2026-06-12 18:49:42.242289
b39cb330-e951-469f-86d2-602931488f97	0e6a6c2c-c5ec-4835-80bd-5edf4e6df65b	outbound	text	✅ Jadwal konsultasi Bapak Budi telah didaftarkan! Sampai jumpa di kantor kami 😊	\N	\N	\N	\N	f	2026-06-12 18:50:42.242289
76924fe8-fcdc-4bf5-ae5c-310915fa9b03	cb9eae72-7d78-4cf7-a200-f81f58bff7d4	inbound	text	Halo, ada info paket haji plus?	\N	\N	\N	\N	f	2026-06-14 18:37:42.242289
38ed611c-4ab1-481c-a0b3-dc8e915c38f0	cb9eae72-7d78-4cf7-a200-f81f58bff7d4	outbound	text	Halo Kak! Paket Haji Plus mulai Rp 85.000.000 sudah termasuk pengurusan dokumen lengkap. 🕌	\N	\N	\N	\N	f	2026-06-14 18:39:42.242289
3300930f-316c-4ab5-aa52-0dc311a93343	cb9eae72-7d78-4cf7-a200-f81f58bff7d4	inbound	text	Dokumen apa saja yang perlu disiapkan?	\N	\N	\N	\N	f	2026-06-14 18:42:42.242289
addc5066-20ee-409e-b8a6-5220fcfd5b09	cb9eae72-7d78-4cf7-a200-f81f58bff7d4	outbound	text	Paspor aktif min 18 bulan, KTP, KK, foto 4x6 background putih. Mau booking konsultasi?	\N	\N	\N	\N	f	2026-06-14 18:44:42.242289
2d7204c8-eb6f-47d4-8f04-ab9f5009873b	cb9eae72-7d78-4cf7-a200-f81f58bff7d4	inbound	text	Iya mau, nama saya Sari Dewi	\N	\N	\N	\N	f	2026-06-14 18:47:42.242289
561de045-c8c3-43c3-affe-2022b461c4a6	cb9eae72-7d78-4cf7-a200-f81f58bff7d4	outbound	text	✅ Sudah terdaftar kak Sari! Tim kami akan konfirmasi jadwalnya segera.	\N	\N	\N	\N	f	2026-06-14 18:48:42.242289
76d1dbb8-364c-43d1-a643-85a7f16db1a9	9bc60b57-3918-4812-aef4-e80e75fef509	inbound	text	Assalamualaikum, umrah bulan Desember ada?	\N	\N	\N	\N	f	2026-06-16 18:37:42.242289
68178788-17ff-451b-ad9e-027f11df4a5d	9bc60b57-3918-4812-aef4-e80e75fef509	outbound	text	Waalaikumsalam! Desember masih ada slot. Paket 12 hari Rp 32.000.000. Minat?	\N	\N	\N	\N	f	2026-06-16 18:39:42.242289
6892d73c-1069-45d4-90bd-72fa1898b1f4	9bc60b57-3918-4812-aef4-e80e75fef509	inbound	text	Bisa cicil?	\N	\N	\N	\N	f	2026-06-16 18:47:42.242289
f5d9fb25-484b-4b30-b9e9-aa1c2aba857d	9bc60b57-3918-4812-aef4-e80e75fef509	outbound	text	Bisa! DP 30% dan sisanya dicicil sampai H-30 keberangkatan.	\N	\N	\N	\N	f	2026-06-16 18:49:42.242289
41c91e6b-a2d5-4dfc-985c-3a5d8df568e1	9bc60b57-3918-4812-aef4-e80e75fef509	inbound	text	Iya, nama Ahmad Fauzi	\N	\N	\N	\N	f	2026-06-22 15:37:42.242289
6c71a7f8-ec69-4ea0-8b34-2ec4fd583e02	2167a896-572f-407c-bdb9-cf576669ecf6	inbound	text	Saya Rina, mau konfirmasi jadwal keberangkatan	\N	\N	\N	\N	f	2026-06-18 18:37:42.242289
1e014da0-504f-4221-8ef3-fb24e1e61344	2167a896-572f-407c-bdb9-cf576669ecf6	outbound	text	Halo kak Rina! Keberangkatan Kak Rina: 10 Januari 2025. Mohon siapkan dokumen ya 📋	\N	\N	\N	\N	f	2026-06-18 18:42:42.242289
ba5edc00-c0e1-4f07-ab25-19e30181f77b	2167a896-572f-407c-bdb9-cf576669ecf6	inbound	text	Oke makasih infonya	\N	\N	\N	\N	f	2026-06-18 18:47:42.242289
a0c1da11-7ad3-4766-8a48-7f276f4a71f8	2167a896-572f-407c-bdb9-cf576669ecf6	outbound	text	Sama-sama kak! Semoga lancar perjalanannya 🤲	\N	\N	\N	\N	f	2026-06-18 18:48:42.242289
bfde944f-ab1a-4f11-99b6-0c983c3962f9	f259ffdf-63ab-47ac-95c9-d2be73dc48e9	inbound	text	Halo min, ada paket umrah keluarga?	\N	\N	\N	\N	f	2026-06-20 18:37:42.242289
8bf52108-cb22-49d4-b25a-b60b56beeadc	f259ffdf-63ab-47ac-95c9-d2be73dc48e9	outbound	text	Halo kak Hendra! Ada paket keluarga min 4 orang, dapat diskon 10%. Mau info lengkap?	\N	\N	\N	\N	f	2026-06-20 18:40:42.242289
6a5feda6-4a04-4a28-a4f8-b56fafc5c1ab	f259ffdf-63ab-47ac-95c9-d2be73dc48e9	inbound	text	Iya kirim detail harganya	\N	\N	\N	\N	f	2026-06-22 18:07:42.242289
1983b06c-3cd1-4f3a-9fd1-6a84c48ea7d3	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	inbound	text	Halo, mau cetak banner pernikahan ukuran 3x1 meter	\N	\N	\N	\N	f	2026-06-07 18:37:42.242289
38b3ee8c-88a0-45eb-84f3-ca453d394f27	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	outbound	text	Halo kak Dewi! Banner 3x1m outdoor premium Rp 150.000. Punya desain sendiri?	\N	\N	\N	\N	f	2026-06-07 18:39:42.242289
5cdb9ae5-fa13-4536-981d-46c698549b47	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	inbound	text	Iya punya desain sendiri, format CDR	\N	\N	\N	\N	f	2026-06-07 18:42:42.242289
e977fa5a-0b63-4952-b1f5-974d7721defe	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	outbound	text	Total Rp 150.000. Transfer ke BCA 1234567890 a/n Fadel Digital, lalu kirim bukti ya kak.	\N	\N	\N	\N	f	2026-06-07 18:44:42.242289
cda7bc68-68cc-4d08-be3f-26570de46af3	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	inbound	text	Sudah transfer, ini buktinya	\N	\N	\N	\N	t	2026-06-07 19:07:42.242289
ba2eac29-5501-4124-bc5d-cfffe3cca7eb	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	outbound	text	✅ Pembayaran dikonfirmasi! Pesanan sedang diproses, estimasi 2 hari kerja.	\N	\N	\N	\N	f	2026-06-07 19:12:42.242289
d542b9a8-bb1c-4de1-ae19-1bdd53f1ecf0	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	inbound	text	Min, sticker cutting A3 berapa?	\N	\N	\N	\N	f	2026-06-10 18:37:42.242289
e9fb6501-39d6-417e-8f9a-3e1ce6ea71ef	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	outbound	text	Sticker cutting A3: Rp 45.000/lembar. Mau berapa lembar?	\N	\N	\N	\N	f	2026-06-10 18:38:42.242289
f51114fa-ad6c-458d-b78f-e455055fcafd	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	inbound	text	Mau 3 lembar, vinyl standar	\N	\N	\N	\N	f	2026-06-10 18:42:42.242289
1bce56c4-28fe-49b7-a06d-4465268bac19	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	outbound	text	Total 3 lembar: Rp 135.000. Dikirim atau ambil sendiri?	\N	\N	\N	\N	f	2026-06-10 18:43:42.242289
6a1cc17d-7311-40e4-b116-03bebc0b9c83	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	inbound	text	Dikirim ke Jl. Merdeka No.12 Malang	\N	\N	\N	\N	f	2026-06-10 18:47:42.242289
7accbebb-7211-46ec-afbc-0c8dbb09f3d2	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	outbound	text	Transfer Rp 135.000 ke BCA 1234567890 a/n Fadel Digital ya kak.	\N	\N	\N	\N	f	2026-06-10 18:49:42.242289
dda610cd-e77c-495f-9d82-cb3b5570da4a	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	inbound	text	Oke sudah transfer, ini buktinya	\N	\N	\N	\N	t	2026-06-10 18:57:42.242289
a40501a0-9940-4f26-822b-501af2a0e8ae	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	outbound	text	✅ Pembayaran dikonfirmasi! Sudah dikirim via Gojek, nomor tracking GO-12345. Estimasi 2 jam.	\N	\N	\N	\N	f	2026-06-12 18:37:42.242289
3eddd3e5-b124-43b5-a6f9-5d7739a8c3ae	de4c3862-d623-4f8a-a838-de71bf97aaea	inbound	text	Halo, mau cetak kartu nama 250 lembar	\N	\N	\N	\N	f	2026-06-13 18:37:42.242289
b043f4fb-75f2-4e10-8015-ee13b283c83d	de4c3862-d623-4f8a-a838-de71bf97aaea	outbound	text	Kartu nama 250 lembar art carton 260gr: Rp 85.000 termasuk desain basic.	\N	\N	\N	\N	f	2026-06-13 18:40:42.242289
ae0dc09e-7e62-4ac3-b048-5720332b92a9	de4c3862-d623-4f8a-a838-de71bf97aaea	inbound	text	Kalau desain sendiri bisa?	\N	\N	\N	\N	f	2026-06-13 18:45:42.242289
1d1dbcc4-add9-4d59-ba8a-348a5073f626	de4c3862-d623-4f8a-a838-de71bf97aaea	outbound	text	Bisa! Kirim file CDR/AI/PDF. Harga tetap Rp 85.000.	\N	\N	\N	\N	f	2026-06-13 18:47:42.242289
5e35b909-2360-4a9a-a8db-70e1a0ae3e2b	de4c3862-d623-4f8a-a838-de71bf97aaea	inbound	text	Ok saya kirim file nanti ya	\N	\N	\N	\N	f	2026-06-22 14:37:42.242289
80f428ac-e2d8-4474-8267-7146b98844fd	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	inbound	text	Halo, mau konsultasi branding perusahaan baru	\N	\N	\N	\N	f	2026-06-17 18:37:42.242289
23873dd9-0be0-43da-93e2-be18202a1c5c	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	outbound	text	Wah mantap kak! Kita bisa konsultasi dulu untuk branding komprehensif. Mau jadwalkan?	\N	\N	\N	\N	f	2026-06-17 18:42:42.242289
8fa4934e-60c1-4315-bb4d-24d99779a1aa	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	inbound	text	Bisa, nama Yusuf Hakim. Besok pagi jam 10 available?	\N	\N	\N	\N	f	2026-06-17 18:52:42.242289
e642560c-b3c9-48df-bb46-b63d41a6fbad	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	outbound	text	✅ Jadwal konsultasi kak Yusuf: besok pukul 10:00. Sampai jumpa!	\N	\N	\N	\N	f	2026-06-17 18:54:42.242289
fce109d9-e823-440f-813c-ae7f8513c488	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	inbound	text	Setelah konsultasi langsung pesan x-banner 2 pcs ya	\N	\N	\N	\N	f	2026-06-18 18:37:42.242289
9bec67e9-c204-46e5-a0b4-c78e8cd44a49	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	outbound	text	X-Banner 2 pcs + jasa desain: Rp 200.000. Transfer ke BCA 1234567890 a/n Fadel Digital ya kak.	\N	\N	\N	\N	f	2026-06-18 18:39:42.242289
45735abd-a289-4203-8363-fb5a67837dc0	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	inbound	text	Sudah transfer kak, ini buktinya	\N	\N	\N	\N	t	2026-06-18 18:52:42.242289
aca5c63b-a2bf-4b69-ac64-43cc1a96ff0f	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	outbound	text	✅ Pembayaran dikonfirmasi! Pesanan sedang dikirim via JNE. Nomor tracking JNE789ABC	\N	\N	\N	\N	f	2026-06-19 18:37:42.242289
2afa7b6f-a70c-4b50-9223-f540f31af524	2c078b31-6295-40d2-ab27-6a512e197452	inbound	text	Kak harga x-banner berapa?	\N	\N	\N	\N	f	2026-06-19 18:37:42.242289
81960b2b-665c-4e83-b0d7-fb9e44f2804c	2c078b31-6295-40d2-ab27-6a512e197452	outbound	text	X-Banner 60x160cm: Rp 75.000 sudah include tiang. Mau pesan?	\N	\N	\N	\N	f	2026-06-19 18:39:42.242289
e600f495-d05d-4ddd-ad2a-ec5cc08de4b1	2c078b31-6295-40d2-ab27-6a512e197452	inbound	text	Mau 2 pcs, bisa desainkan juga?	\N	\N	\N	\N	f	2026-06-19 18:47:42.242289
cbd52464-7344-4cea-8787-382703b3be4b	2c078b31-6295-40d2-ab27-6a512e197452	outbound	text	2 pcs + jasa desain: Rp 200.000. Transfer ke BCA 1234567890 atau bisa COD. Kabarin ya kak!	\N	\N	\N	\N	f	2026-06-22 18:17:42.242289
c8181715-0404-4237-8379-049249965dd4	ac22b4bf-0ef0-4a79-a7a3-1e16c3cbbd0a	inbound	text	Halo dokter, mau buat janji konsultasi umum	\N	\N	\N	\N	f	2026-06-02 18:37:42.242289
593450b4-df93-4754-b822-45fcd902ba76	ac22b4bf-0ef0-4a79-a7a3-1e16c3cbbd0a	outbound	text	Halo kak Fitri! Jadwal konsultasi tersedia Senin-Sabtu 08.00-17.00. Kapan enaknya?	\N	\N	\N	\N	f	2026-06-02 18:39:42.242289
9746ebdc-8876-45f6-896a-221c3a5a23f1	ac22b4bf-0ef0-4a79-a7a3-1e16c3cbbd0a	inbound	text	Besok pagi jam 9 bisa?	\N	\N	\N	\N	f	2026-06-02 18:42:42.242289
ba787f94-151c-4f88-b970-07e66656c98f	ac22b4bf-0ef0-4a79-a7a3-1e16c3cbbd0a	outbound	text	✅ Janji kak Fitri: besok pukul 09:00 konsultasi umum. Harap hadir 10 menit lebih awal.	\N	\N	\N	\N	f	2026-06-02 18:44:42.242289
aca088f4-66ca-41d0-a957-f28ee1ccbe1b	ac22b4bf-0ef0-4a79-a7a3-1e16c3cbbd0a	inbound	text	Oke makasih dok	\N	\N	\N	\N	f	2026-06-02 18:45:42.242289
b531c191-38a7-4959-b7a7-3a366ff207ee	9245d067-9625-433d-ab43-2153d30801d1	inbound	text	Min, dokter gigi ada?	\N	\N	\N	\N	f	2026-06-08 18:37:42.242289
203785da-652a-4d40-8884-cf5d9dc33a0c	9245d067-9625-433d-ab43-2153d30801d1	outbound	text	Ada kak! Dokter gigi praktek Selasa, Kamis, Sabtu. Mau booking?	\N	\N	\N	\N	f	2026-06-08 18:40:42.242289
9ccdfe99-6a30-4467-82ca-5c0711a663db	9245d067-9625-433d-ab43-2153d30801d1	inbound	text	Iya Sabtu ini jam 10, nama Bagus Setiawan	\N	\N	\N	\N	f	2026-06-08 18:47:42.242289
7583fb50-4770-46fe-9eec-12acafce14c1	9245d067-9625-433d-ab43-2153d30801d1	outbound	text	✅ Booking dokter gigi kak Bagus: Sabtu pukul 10:00. Sampai jumpa!	\N	\N	\N	\N	f	2026-06-08 18:49:42.242289
21b82e78-5e54-4883-a7cf-3b0aa7cb35a6	a09b6d56-f30f-49dc-88dd-fbf6b245f2be	inbound	text	Dok, poli anak jadwalnya kapan?	\N	\N	\N	\N	f	2026-06-12 18:37:42.242289
c3e7e7d4-98b9-4166-b8a5-3e0f525f23fb	a09b6d56-f30f-49dc-88dd-fbf6b245f2be	outbound	text	Dokter anak praktek setiap Senin & Rabu pukul 09:00-12:00.	\N	\N	\N	\N	f	2026-06-12 18:39:42.242289
6d4a48c5-c4ec-4c53-b4b9-96c8b35b11de	a09b6d56-f30f-49dc-88dd-fbf6b245f2be	inbound	text	Rabu ini masih ada slot?	\N	\N	\N	\N	f	2026-06-12 18:47:42.242289
1313a67c-f287-4abd-aff4-127c46af4a9d	a09b6d56-f30f-49dc-88dd-fbf6b245f2be	outbound	text	Masih ada 3 slot kak. Nama dan umur anak?	\N	\N	\N	\N	f	2026-06-12 18:49:42.242289
f804e4d0-bf71-4d14-8c43-950cda5f9dc4	a09b6d56-f30f-49dc-88dd-fbf6b245f2be	inbound	text	Nurul Hidayah, anaknya 3 tahun	\N	\N	\N	\N	f	2026-06-22 12:37:42.242289
ed13f360-f405-4555-92e9-627d883bb54c	54a941a6-e75e-4f93-b83a-702c2c31ae9e	inbound	text	Halo, cek darah lengkap berapa?	\N	\N	\N	\N	f	2026-06-15 18:37:42.242289
f80973f6-1782-4271-bc14-1ae7bb4c195a	54a941a6-e75e-4f93-b83a-702c2c31ae9e	outbound	text	Cek darah lengkap Rp 150.000, hasil 1 jam. Mau booking?	\N	\N	\N	\N	f	2026-06-15 18:40:42.242289
a4d43580-7d44-4db2-b310-3303c586c7cd	54a941a6-e75e-4f93-b83a-702c2c31ae9e	inbound	text	Booking besok pagi, nama Arif Rahman	\N	\N	\N	\N	f	2026-06-15 18:45:42.242289
5081cba2-de3e-46fa-99b9-87a37a320a1c	54a941a6-e75e-4f93-b83a-702c2c31ae9e	outbound	text	✅ Booking lab kak Arif: besok pukul 08:00. Puasa 8 jam sebelumnya ya.	\N	\N	\N	\N	f	2026-06-15 18:47:42.242289
f6203a73-2a7a-41da-bdf1-1d6acfd4782d	eb67dd68-a985-426d-92a4-572182eb4d41	inbound	text	Halo, ada vaksin influenza?	\N	\N	\N	\N	f	2026-06-20 18:37:42.242289
9c13d065-b6aa-4de6-88d7-5fd96d85d04b	eb67dd68-a985-426d-92a4-572182eb4d41	outbound	text	Ada kak! Vaksin influenza Rp 250.000, tersedia setiap hari. Mau booking?	\N	\N	\N	\N	f	2026-06-20 18:39:42.242289
a7e194b6-6d3c-4055-8c89-0b75b2fac9e6	eb67dd68-a985-426d-92a4-572182eb4d41	inbound	text	Iya, nama Sri Mulyani, besok siang bisa?	\N	\N	\N	\N	f	2026-06-22 17:52:42.242289
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.order_items (id, order_id, product_id, product_name, unit_price, quantity, subtotal, color, size) FROM stdin;
7f3edf90-32c4-432f-9fae-2509149de962	2641fd99-9fd3-462a-b045-1daec18fd3d3	1fad93da-ae64-45d6-a3f0-49316c0823ce	Banner Flexi Outdoor 3x1m	50000.00	3	150000.00	\N	\N
9fe90838-5331-41be-af8c-a10da0726e11	46296ea5-6d5e-4a64-a60b-251e925454e9	0174a787-df03-4cae-a322-c43a755b5705	Sticker Cutting Vinyl A3	45000.00	3	135000.00	\N	\N
9049caa5-dda7-434c-a746-ee7513736da8	163cd619-9e9a-4aaf-8117-067b0f3ddbb9	\N	Kartu Nama Art Carton 260gr (250 lbr)	85000.00	1	85000.00	\N	\N
a5bad074-563a-4d1e-9616-772f8715fb71	c7ac04d3-357e-46c0-96c0-86a248d67881	5aaa8063-7a11-4212-ac39-827661f06dd5	X-Banner 60x160 + Tiang	75000.00	2	150000.00	\N	\N
862f831e-36fb-4322-ab31-52d98e10c78e	c7ac04d3-357e-46c0-96c0-86a248d67881	\N	Jasa Desain X-Banner	25000.00	2	50000.00	\N	\N
f103d648-79c5-470f-80e1-029f459c113f	f931843c-edf2-475b-840f-63a951df7484	5aaa8063-7a11-4212-ac39-827661f06dd5	X-Banner 60x160 + Tiang	75000.00	2	150000.00	\N	\N
06fe4ebb-f30a-4971-8a0c-d01e86c2efea	f931843c-edf2-475b-840f-63a951df7484	\N	Jasa Desain X-Banner	25000.00	2	50000.00	\N	\N
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.orders (id, business_id, customer_id, conversation_id, promotion_id, promotion_discount, order_number, status, total_amount, payment_screenshot_url, payment_verified_at, payment_reference, shipping_address, notes, created_at, updated_at, customer_name, customer_phone, delivery_address, customer_language, dp_amount, dp_paid_at, dp_screenshot_url, remaining_balance, full_payment_due_at, tracking_provider, tracking_number, tracking_company) FROM stdin;
163cd619-9e9a-4aaf-8117-067b0f3ddbb9	5c359467-bd81-41f2-8a37-6121a2d9dbea	d062e9ce-fc47-44a3-841f-d04654a8a264	de4c3862-d623-4f8a-a838-de71bf97aaea	\N	\N	FDP-0003	pending_payment	85000.00	\N	\N	\N	\N	\N	2026-06-13 18:37:42.242289	2026-06-13 18:37:42.242289	Mega Lestari	6285722000203	Jl. Diponegoro No.77 Malang	indonesian	\N	\N	\N	\N	\N	\N	\N	\N
2641fd99-9fd3-462a-b045-1daec18fd3d3	5c359467-bd81-41f2-8a37-6121a2d9dbea	1186fc66-803c-465e-af48-6101d00680a2	c7c6758d-f9bd-465e-a19b-6763a86b3a6e	\N	\N	FDP-0001	processing	150000.00	https://res.cloudinary.com/dyuxflv3l/image/upload/v1/placeholder/bukti_lunas.png	2026-06-08 18:37:42.242289	\N	\N	\N	2026-06-07 18:37:42.242289	2026-06-08 18:37:42.242289	Dewi Rahayu	6285722000201	Jl. Soekarno Hatta No.5 Malang	indonesian	\N	\N	\N	\N	\N	\N	\N	\N
c7ac04d3-357e-46c0-96c0-86a248d67881	5c359467-bd81-41f2-8a37-6121a2d9dbea	39d48f9b-35b4-453b-8371-87fef9b55513	b3f5d749-0f2d-427f-ae67-bd99a7c69f24	\N	\N	FDP-0004	shipped	200000.00	https://res.cloudinary.com/dyuxflv3l/image/upload/v1/placeholder/bukti_lunas.png	2026-06-18 18:37:42.242289	\N	\N	\N	2026-06-17 18:37:42.242289	2026-06-19 18:37:42.242289	Yusuf Hakim	6285722000204	Jl. Kawi No.30 Malang	indonesian	\N	\N	\N	\N	\N	jne	\N	\N
46296ea5-6d5e-4a64-a60b-251e925454e9	5c359467-bd81-41f2-8a37-6121a2d9dbea	29c3ee6d-8d1b-4447-a981-42b1d0cb5bad	455dc3b6-8de7-41ae-b49d-a139f8f13cbd	\N	\N	FDP-0002	delivered	135000.00	https://res.cloudinary.com/dyuxflv3l/image/upload/v1/placeholder/bukti_lunas.png	2026-06-11 18:37:42.242289	\N	\N	\N	2026-06-10 18:37:42.242289	2026-06-23 12:46:07.111874	Roni Prasetyo	6285722000202	Jl. Merdeka No.12 Malang	indonesian	\N	\N	\N	\N	\N	gojek	\N	\N
f931843c-edf2-475b-840f-63a951df7484	5c359467-bd81-41f2-8a37-6121a2d9dbea	146b1fa7-d561-4cdc-bfe4-a42f29739be3	2c078b31-6295-40d2-ab27-6a512e197452	\N	\N	FDP-0005	processing	200000.00	\N	\N	\N	\N	\N	2026-06-19 18:37:42.242289	2026-06-23 18:24:04.411892	Tiara Putri	6285722000205	\N	indonesian	\N	\N	\N	\N	\N	jne	: ABC123XYZ123	\N
\.


--
-- Data for Name: password_resets; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.password_resets (id, business_id, phone_number, otp_code, otp_verified, created_at, expires_at, verified_at, verification_attempts, is_completed, completed_at) FROM stdin;
\.


--
-- Data for Name: product_variants; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.product_variants (id, product_id, name, color_hex, image_url, stock, sort_order, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.products (id, business_id, name, description, price, stock, unit, image_url, is_active, created_at, updated_at, departure_date, return_date, departure_city, destination, duration_days, hotel_makkah, hotel_makkah_rating, hotel_madinah, hotel_madinah_rating, airline, quota_total, quota_remaining, dp_minimum) FROM stdin;
31a4e126-33dd-4f06-8df9-167ef60391f1	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Umrah Reguler 9 Hari	Hotel bintang 4, visa, makan 3x, pembimbing berpengalaman	28500000.00	30	\N	\N	t	2026-04-23 18:37:42.242289	2026-04-23 18:37:42.242289	\N	\N	Surabaya	Makkah & Madinah	9	\N	\N	\N	\N	\N	30	18	8550000.00
0d0e0bfc-a996-42dd-9c2a-feef0edacdbd	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Umrah Plus 12 Hari	Hotel bintang 5, ziarah lengkap, visa, makan 3x	32000000.00	20	\N	\N	t	2026-04-23 18:37:42.242289	2026-04-23 18:37:42.242289	\N	\N	Surabaya	Makkah & Madinah	12	\N	\N	\N	\N	\N	20	11	9600000.00
10936431-7954-4ec5-8047-aee52bd88359	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Haji Plus	Pengurusan dokumen lengkap, hotel VIP, bimbingan manasik	85000000.00	10	\N	\N	t	2026-04-23 18:37:42.242289	2026-04-23 18:37:42.242289	\N	\N	Surabaya	Makkah & Madinah	40	\N	\N	\N	\N	\N	10	4	25500000.00
1fad93da-ae64-45d6-a3f0-49316c0823ce	5c359467-bd81-41f2-8a37-6121a2d9dbea	Banner Flexi Outdoor	Cetak banner flexi outdoor full colour, tahan cuaca	50000.00	100	m²	\N	t	2026-05-23 18:37:42.242289	2026-05-23 18:37:42.242289	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
0174a787-df03-4cae-a322-c43a755b5705	5c359467-bd81-41f2-8a37-6121a2d9dbea	Sticker Cutting Vinyl	Sticker cutting vinyl A3, presisi tinggi	45000.00	200	lembar	\N	t	2026-05-23 18:37:42.242289	2026-05-23 18:37:42.242289	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
5aaa8063-7a11-4212-ac39-827661f06dd5	5c359467-bd81-41f2-8a37-6121a2d9dbea	X-Banner 60x160 + Tiang	X-Banner lengkap dengan tiang, siap display	75000.00	50	pcs	\N	t	2026-05-23 18:37:42.242289	2026-05-23 18:37:42.242289	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
3b768863-b3f6-4840-b365-335c451b83cb	55b84c14-872e-4960-bf92-984ad5fafdde	Konsultasi Dokter Umum	Pemeriksaan dan konsultasi dokter umum, termasuk diagnosis dan resep obat.	75000.00	999	sesi	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
5c60b5db-c8a2-4560-a12b-4b9fe7dc50b9	55b84c14-872e-4960-bf92-984ad5fafdde	Konsultasi Dokter Spesialis	Konsultasi dengan dokter spesialis (penyakit dalam, anak, kulit, dll).	200000.00	999	sesi	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
0025ccfc-67b7-4eb4-b25c-4c187eb37537	55b84c14-872e-4960-bf92-984ad5fafdde	Cek Darah Lengkap (CBC)	Pemeriksaan darah lengkap: hemoglobin, leukosit, trombosit, hematokrit.	120000.00	999	pemeriksaan	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
4ce98b90-d523-4490-b86a-5fe3ffda7bb5	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Umrah Reguler 9 Hari	Hotel bintang 4, visa, makan 3x, pembimbing berpengalaman	28500000.00	30	\N	\N	t	2026-04-23 18:30:53.512018	2026-04-23 18:30:53.512018	\N	\N	Surabaya	Makkah & Madinah	9	\N	\N	\N	\N	\N	30	18	8550000.00
9a612e1b-de8a-4827-a8f1-d37b712ada88	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Umrah Plus 12 Hari	Hotel bintang 5, ziarah lengkap, visa, makan 3x	32000000.00	20	\N	\N	t	2026-04-23 18:30:53.512018	2026-04-23 18:30:53.512018	\N	\N	Surabaya	Makkah & Madinah	12	\N	\N	\N	\N	\N	20	11	9600000.00
abc9a2b0-44e3-41ef-b680-bd7e918a3d15	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Haji Plus	Pengurusan dokumen lengkap, hotel VIP, bimbingan manasik	85000000.00	10	\N	\N	t	2026-04-23 18:30:53.512018	2026-04-23 18:30:53.512018	\N	\N	Surabaya	Makkah & Madinah	40	\N	\N	\N	\N	\N	10	4	25500000.00
07e6eb60-32b5-4b79-9585-6ae69cf9e14f	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Umrah Reguler 9 Hari	Hotel bintang 4, visa, makan 3x, pembimbing berpengalaman	28500000.00	30	\N	\N	t	2026-04-23 18:35:45.046615	2026-04-23 18:35:45.046615	\N	\N	Surabaya	Makkah & Madinah	9	\N	\N	\N	\N	\N	30	18	8550000.00
bbafc099-c5db-44e1-8b0b-7d0e7f7b5867	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Umrah Plus 12 Hari	Hotel bintang 5, ziarah lengkap, visa, makan 3x	32000000.00	20	\N	\N	t	2026-04-23 18:35:45.046615	2026-04-23 18:35:45.046615	\N	\N	Surabaya	Makkah & Madinah	12	\N	\N	\N	\N	\N	20	11	9600000.00
e13f1410-ff97-42fc-abd5-cf2ca45b250d	d64ee269-b58d-4a29-b57a-1437fe1b0db9	Paket Haji Plus	Pengurusan dokumen lengkap, hotel VIP, bimbingan manasik	85000000.00	10	\N	\N	t	2026-04-23 18:35:45.046615	2026-04-23 18:35:45.046615	\N	\N	Surabaya	Makkah & Madinah	40	\N	\N	\N	\N	\N	10	4	25500000.00
873ba7c0-6404-45ed-9692-f2e3cace4307	55b84c14-872e-4960-bf92-984ad5fafdde	Cek Gula Darah	Pemeriksaan kadar glukosa darah puasa dan 2 jam post-prandial.	50000.00	999	pemeriksaan	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
fc465950-c2de-4393-9843-06a9003aff4a	55b84c14-872e-4960-bf92-984ad5fafdde	Cek Kolesterol Lengkap	Profil lipid: total kolesterol, LDL, HDL, dan trigliserida.	85000.00	999	pemeriksaan	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
ba2080ff-e960-4493-abab-c4d585387b95	55b84c14-872e-4960-bf92-984ad5fafdde	Rapid Test Antigen	Rapid antigen test untuk deteksi infeksi virus, hasil keluar 15-30 menit.	90000.00	200	test	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
bd0351ee-f335-46a9-ab79-0c52b4b1604b	55b84c14-872e-4960-bf92-984ad5fafdde	Tes Asam Urat	Pemeriksaan kadar asam urat dalam darah.	55000.00	999	pemeriksaan	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
36d14199-f30b-454b-a451-725e1e4eb16d	55b84c14-872e-4960-bf92-984ad5fafdde	Vaksin Influenza	Vaksinasi flu tahunan. Direkomendasikan untuk semua usia, terutama lansia.	250000.00	50	dosis	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
21e3014e-8e0d-4d1e-88b9-975cec5243b7	55b84c14-872e-4960-bf92-984ad5fafdde	Vaksin Hepatitis B	Satu dosis vaksin hepatitis B (program 3 dosis). Termasuk konsultasi singkat.	180000.00	50	dosis	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
82639c53-6d37-4db4-8100-3e9822dca457	55b84c14-872e-4960-bf92-984ad5fafdde	Vaksin Tetanus (TT)	Vaksinasi tetanus untuk dewasa. Direkomendasikan setiap 10 tahun.	150000.00	50	dosis	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
e5066a97-34cf-494f-8152-70ad7ebf7fd7	55b84c14-872e-4960-bf92-984ad5fafdde	Pemasangan Infus	Pemasangan jalur infus termasuk cairan (NaCl/RL/Dextrose) sesuai kondisi pasien.	150000.00	999	tindakan	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
6ae7071b-efcb-4f87-9422-b760eccc8213	55b84c14-872e-4960-bf92-984ad5fafdde	Nebulisasi (Terapi Uap)	Terapi uap untuk gangguan pernapasan: asma, bronkitis, ISPA.	80000.00	999	sesi	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
b0a9bed4-aeab-455b-b74f-2fb4e3281f92	55b84c14-872e-4960-bf92-984ad5fafdde	EKG / Rekam Jantung	Elektrokardiogram 12 lead untuk deteksi gangguan irama dan fungsi jantung.	100000.00	999	pemeriksaan	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
a69c8a06-746b-426b-81d5-8a52c914e81b	55b84c14-872e-4960-bf92-984ad5fafdde	Paket MCU Dasar	Medical Check-Up dasar: konsultasi dokter + CBC + gula darah + kolesterol + tensi.	350000.00	30	paket	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
9d7a0a50-b515-4e99-ba42-77bec356cc4e	55b84c14-872e-4960-bf92-984ad5fafdde	Paket MCU Lengkap	MCU lengkap: semua paket dasar + fungsi hati (SGOT/SGPT) + fungsi ginjal + EKG.	650000.00	30	paket	\N	t	2026-06-23 10:00:44.223253	2026-06-23 10:00:44.223253	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: promotions; Type: TABLE DATA; Schema: public; Owner: evolution
--

COPY public.promotions (id, business_id, title, message, product_id, discount_amount, recipient_customer_ids, status, scheduled_at, expires_at, sent_at, recipient_count, delivered_count, created_at, image_url, video_url, coupon_id, resulted_in_purchase, customers_acquired) FROM stdin;
\.


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: businesses businesses_email_key; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_email_key UNIQUE (email);


--
-- Name: businesses businesses_evolution_instance_id_key; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_evolution_instance_id_key UNIQUE (evolution_instance_id);


--
-- Name: businesses businesses_phone_number_key; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_phone_number_key UNIQUE (phone_number);


--
-- Name: businesses businesses_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_pkey PRIMARY KEY (id);


--
-- Name: businesses businesses_whatsapp_phone_number_id_key; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_whatsapp_phone_number_id_key UNIQUE (whatsapp_phone_number_id);


--
-- Name: complaints complaints_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT complaints_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: coupons coupons_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_pkey PRIMARY KEY (id);


--
-- Name: customer_documents customer_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customer_documents
    ADD CONSTRAINT customer_documents_pkey PRIMARY KEY (id);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_order_number_key; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: password_resets password_resets_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_pkey PRIMARY KEY (id);


--
-- Name: product_variants product_variants_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.product_variants
    ADD CONSTRAINT product_variants_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: promotions promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.promotions
    ADD CONSTRAINT promotions_pkey PRIMARY KEY (id);


--
-- Name: idx_complaints_business_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX idx_complaints_business_id ON public.complaints USING btree (business_id);


--
-- Name: idx_complaints_conversation_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX idx_complaints_conversation_id ON public.complaints USING btree (conversation_id);


--
-- Name: idx_complaints_created_at; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX idx_complaints_created_at ON public.complaints USING btree (created_at);


--
-- Name: idx_complaints_status; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX idx_complaints_status ON public.complaints USING btree (status);


--
-- Name: ix_audit_logs_business_created; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_audit_logs_business_created ON public.audit_logs USING btree (business_id, created_at);


--
-- Name: ix_audit_logs_business_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_audit_logs_business_id ON public.audit_logs USING btree (business_id);


--
-- Name: ix_audit_logs_created_at; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_audit_logs_created_at ON public.audit_logs USING btree (created_at);


--
-- Name: ix_audit_logs_entity; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_audit_logs_entity ON public.audit_logs USING btree (entity_type, entity_id);


--
-- Name: ix_audit_logs_event_type; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_audit_logs_event_type ON public.audit_logs USING btree (event_type);


--
-- Name: ix_customer_documents_business_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_customer_documents_business_id ON public.customer_documents USING btree (business_id);


--
-- Name: ix_customer_documents_conversation_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_customer_documents_conversation_id ON public.customer_documents USING btree (conversation_id);


--
-- Name: ix_customer_documents_customer_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_customer_documents_customer_id ON public.customer_documents USING btree (customer_id);


--
-- Name: ix_customer_documents_order_id; Type: INDEX; Schema: public; Owner: evolution
--

CREATE INDEX ix_customer_documents_order_id ON public.customer_documents USING btree (order_id);


--
-- Name: appointments appointments_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: appointments appointments_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;


--
-- Name: appointments appointments_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- Name: audit_logs audit_logs_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: audit_logs audit_logs_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;


--
-- Name: conversations conversations_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: conversations conversations_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- Name: customer_documents customer_documents_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customer_documents
    ADD CONSTRAINT customer_documents_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: customer_documents customer_documents_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customer_documents
    ADD CONSTRAINT customer_documents_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;


--
-- Name: customer_documents customer_documents_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customer_documents
    ADD CONSTRAINT customer_documents_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- Name: customer_documents customer_documents_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customer_documents
    ADD CONSTRAINT customer_documents_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL;


--
-- Name: customers customers_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: complaints fk_complaints_business_id; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT fk_complaints_business_id FOREIGN KEY (business_id) REFERENCES public.businesses(id);


--
-- Name: complaints fk_complaints_conversation_id; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT fk_complaints_conversation_id FOREIGN KEY (conversation_id) REFERENCES public.conversations(id);


--
-- Name: complaints fk_complaints_customer_id; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT fk_complaints_customer_id FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE SET NULL;


--
-- Name: complaints fk_complaints_order_id; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.complaints
    ADD CONSTRAINT fk_complaints_order_id FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE SET NULL;


--
-- Name: messages messages_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;


--
-- Name: orders orders_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: orders orders_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;


--
-- Name: orders orders_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- Name: orders orders_promotion_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_promotion_id_fkey FOREIGN KEY (promotion_id) REFERENCES public.promotions(id) ON DELETE SET NULL;


--
-- Name: password_resets password_resets_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.password_resets
    ADD CONSTRAINT password_resets_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id);


--
-- Name: product_variants product_variants_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.product_variants
    ADD CONSTRAINT product_variants_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: products products_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: promotions promotions_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.promotions
    ADD CONSTRAINT promotions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: promotions promotions_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: evolution
--

ALTER TABLE ONLY public.promotions
    ADD CONSTRAINT promotions_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict UkOh7jYsVAxTYaV0HtZjcgXbPqbdKtZawU3eQII2SZwPYMPT3ii4VnOyPJGUVgg


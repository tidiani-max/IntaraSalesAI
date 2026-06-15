--
-- PostgreSQL database dump
--

\restrict xlm42pvZ0gGMOGwbeGGWCCekvlqQoAbavtANjev8OyFuwh86XzahFqrepZ44pqe

-- Dumped from database version 15.17
-- Dumped by pg_dump version 15.17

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
-- Data for Name: businesses; Type: TABLE DATA; Schema: public; Owner: -
--

SET SESSION AUTHORIZATION DEFAULT;

ALTER TABLE public.businesses DISABLE TRIGGER ALL;

COPY public.businesses (id, name, phone_number, email, hashed_password, business_type, evolution_instance_id, whatsapp_phone_number_id, whatsapp_access_token, whatsapp_connected, whatsapp_business_phone, status, description, faq, payment_instructions, ai_tone, is_active, created_at, updated_at, accept_cod, subscription_status, trial_ends_at, subscription_expires_at, midtrans_order_id, reminders_enabled, reminder_24h_enabled, reminder_1h_enabled) FROM stdin;
a1b2c3d4-0000-0000-0000-000000000001	DDS-Mali	+6281234560001	info@dds-mali.id	$2b$12$67rzutfehiYXpFdMBVE0f.pHa/lkQVcSAGMSuWvDOYEHwJC7Ns8aa	education	biz-a1b2c3d4	biz-a1b2c3d4	\N	t	+22374355602	connected	Sekolah dasar, kelas 1 hingga 6.\nSMA pendidikan umum dan kejuruan.\nUniversitas, program sarjana dan diploma.\nPelatihan profesional: IT, akuntansi, bahasa.\nLes privat di rumah, semua mata pelajaran.\nKursus bahasa: Inggris, Mandarin, Arab, Jepang.	Kami buka pukul 09.00 hingga 20.00.\nKami berlokasi di Pasar Besar.\nAnda bisa menghubungi kami untuk info lebih lanjut.\nTahun ajaran baru dimulai bulan Juli.	OVO: 088289943397\nTUNAI: Diterima.\nTRANSFER BANK BCA: 4410135677\nPEMBAYARAN BULANAN: SPP dibayar setiap bulan.	bambara_mixed	t	2026-05-28 11:19:03.553762	2026-06-07 14:00:48.414923	t	trial	2026-06-04 11:19:03.553762	\N	\N	t	t	t
aaaaaaaa-0000-0000-0000-000000000001	Intarasale Travel & Umrah	+628118889999	admin@intarasale-travel.id	$2b$12$JVuB1mYrJO7CmikviNlfA.r.FARx/dxpKRY9fb8Y7zP9daUCgzt.G	travel_packages	biz-aaaaaaaa	biz-aaaaaaaa	\N	t	\N	connected	Agen perjalanan Haji dan Umrah terpercaya di Indonesia sejak 2010.	Kami terdaftar resmi di Kementerian Agama RI.\nKami menggunakan Garuda Indonesia / Saudi Airlines.\nMenginap di hotel bintang 5 dekat Masjidil Haram dan Nabawi.\nPendaftaran terbatas, segera konfirmasi tempat Anda.\nVaksin meningitis wajib sebelum keberangkatan.\nKeberangkatan tersedia setiap bulan. Hubungi kami untuk jadwal terkini.\nKami buka pukul 09.00 hingga 20.00.\nKami berlokasi di kantor kami.\nAnda bisa menghubungi kami untuk info lebih lanjut.\n\n[DOKUMEN_CHECKLIST]\n• Paspor (berlaku min. 6 bulan dari keberangkatan, min. 3 halaman kosong)\n• KTP asli (fotokopi juga diperlukan)\n• Kartu BPJS Kesehatan aktif\n• Kartu Keluarga (fotokopi)\n• Sertifikat vaksin meningitis dari klinik resmi\n• Buku nikah / akta lahir untuk jamaah non-mahram wanita\n• Foto 3x4 latar putih (6 lembar), 4x6 latar merah (6 lembar)\n\n[DP_INSTRUCTIONS]\nDP Rp5.000.000 untuk konfirmasi tempat. Kirim bukti transfer ke WhatsApp ini.\nPelunasan paling lambat 1 bulan sebelum keberangkatan.\nUang muka tidak dapat dikembalikan jika pembatalan dari jamaah.\nPindah jadwal diperbolehkan maksimal 1 kali tanpa biaya tambahan.	Transfer ke BCA: 1234567890 a/n PT Intarasale Travel Indonesia. Kirim bukti via WhatsApp.	friendly	t	2026-06-10 04:16:29.044353	2026-06-10 15:22:43.291907	f	trial	2026-06-17 04:16:29.044353	\N	\N	t	t	t
\.


ALTER TABLE public.businesses ENABLE TRIGGER ALL;

--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.customers DISABLE TRIGGER ALL;

COPY public.customers (id, business_id, whatsapp_phone, display_name, is_blocked, created_at, last_seen) FROM stdin;
cccccccc-1001-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6281234567001@s.whatsapp.net	Ahmad Fauzi	f	2026-06-08 04:59:58.609989	2026-06-11 03:59:58.609989
cccccccc-1002-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6285678901234@s.whatsapp.net	Siti Rahayu	f	2026-06-06 04:59:59.609385	2026-06-11 01:59:59.609385
cccccccc-1003-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6287654321098@s.whatsapp.net	Rudi Hermawan	f	2026-06-04 05:00:00.209182	2026-06-10 23:00:00.209182
f1c6882b-d205-4db7-a846-a0f9c2fffaa9	aaaaaaaa-0000-0000-0000-000000000001	628123456789@s.whatsapp.net	Budi Santoso	f	2026-06-11 12:22:55.464938	2026-06-11 12:22:55.464938
cccccccc-0001-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6281234567001	Budi Santoso	f	2026-05-11 04:16:29.044353	2026-06-08 04:16:29.044353
cccccccc-0002-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6281234567002	Siti Rahayu	f	2026-05-21 04:16:29.044353	2026-06-09 04:16:29.044353
cccccccc-0003-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6281234567003	Ahmad Fauzi	f	2026-05-31 04:16:29.044353	2026-06-10 01:16:29.044353
cccccccc-0004-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6281234567004	Dewi Lestari	f	2026-06-05 04:16:29.044353	2026-06-10 03:16:29.044353
cccccccc-0005-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	6281234567005	Rudi Hermawan	f	2026-06-08 04:16:29.044353	2026-06-10 04:16:29.044353
2626fa05-c00e-4be5-b96d-40387fb97895	aaaaaaaa-0000-0000-0000-000000000001	6288289943397@s.whatsapp.net	\N	f	2026-06-11 12:24:46.96116	2026-06-14 17:26:59.286151
\.


ALTER TABLE public.customers ENABLE TRIGGER ALL;

--
-- Data for Name: conversations; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.conversations DISABLE TRIGGER ALL;

COPY public.conversations (id, business_id, customer_id, state, pending_cart, pending_total, ai_enabled, started_at, last_message_at, collected_data) FROM stdin;
dddddddd-0005-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0005-0000-0000-000000000001	browsing	\N	\N	t	2026-06-08 04:16:29.044353	2026-06-10 04:16:29.044353	\N
5fdb3b24-28d5-4103-80f2-5ebe65336fd2	aaaaaaaa-0000-0000-0000-000000000001	2626fa05-c00e-4be5-b96d-40387fb97895	dp_screenshot_received	\N	\N	t	2026-06-13 12:34:12.859422	2026-06-14 17:26:59.287103	{"package_name": "Paket Umrah Reguler Sep 2025", "package_id": "bbbbbbbb-0001-0000-0000-000000000001", "dp_confirmed": false, "registrant_phone": "6288289943397", "num_passengers": 1, "dp_amount": 5600000.0, "visit_datetime": "16 Januari jam 3 sore"}
eeeeeeee-1001-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1001-0000-0000-000000000001	dp_screenshot_received	\N	\N	t	2026-06-08 04:59:58.709105	2026-06-11 03:59:58.709105	{"package_name":"Paket Umrah Reguler Sep 2025","package_id":"bbbbbbbb-0001-0000-0000-000000000001","registrant_name":"Ahmad Fauzi","registrant_phone":"6281234567001","num_passengers":2,"docs_received":["passport","ktp"],"docs_required":["passport","ktp","bpjs"],"dp_amount":5600000,"dp_confirmed":false}
eeeeeeee-1002-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1002-0000-0000-000000000001	document_collection	\N	\N	t	2026-06-06 04:59:59.61399	2026-06-11 01:59:59.61399	{"package_name":"Paket Umrah Plus Turki","package_id":"bbbbbbbb-0002-0000-0000-000000000001","registrant_name":"Siti Rahayu","registrant_phone":"6285678901234","num_passengers":1,"docs_received":["passport"],"docs_required":["passport","ktp","bpjs"],"dp_amount":8400000,"dp_confirmed":false}
eeeeeeee-1003-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1003-0000-0000-000000000001	human_verification	\N	\N	f	2026-06-04 05:00:00.214639	2026-06-10 23:00:00.214639	{"package_name":"Paket Umrah Reguler Sep 2025","package_id":"bbbbbbbb-0001-0000-0000-000000000001","registrant_name":"Rudi Hermawan","registrant_phone":"6287654321098","num_passengers":3,"docs_received":["passport","ktp","bpjs"],"docs_required":["passport","ktp","bpjs"],"dp_amount":16800000,"dp_confirmed":true}
dddddddd-0001-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0001-0000-0000-000000000001	dp_screenshot_received	\N	\N	t	2026-05-11 04:16:29.044353	2026-06-08 04:16:29.044353	{"package_name":"Paket Umrah Reguler Sep 2025","package_id":"bbbbbbbb-0001-0000-0000-000000000001","registrant_name":"Budi Santoso","num_passengers":2,"docs_received":["passport","ktp"],"docs_required":["passport","ktp","bpjs"],"dp_amount":5600000,"dp_confirmed":false}
dddddddd-0002-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0002-0000-0000-000000000001	document_collection	\N	\N	t	2026-05-21 04:16:29.044353	2026-06-09 04:16:29.044353	{"package_name":"Paket Umrah Premium Okt 2025","package_id":"bbbbbbbb-0002-0000-0000-000000000001","registrant_name":"Siti Rahayu","num_passengers":1,"docs_received":["passport"],"docs_required":["passport","ktp","bpjs","kartu_keluarga"],"dp_amount":10400000,"dp_confirmed":false}
dddddddd-0003-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0003-0000-0000-000000000001	consultation	\N	\N	t	2026-05-31 04:16:29.044353	2026-06-10 01:16:29.044353	{"interested_in":"Paket Haji Plus 2026","num_passengers":2}
dddddddd-0004-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0004-0000-0000-000000000001	registrant_info	\N	\N	t	2026-06-05 04:16:29.044353	2026-06-10 03:16:29.044353	{"package_name":"Paket Umrah Ramadan 1447H","package_id":"bbbbbbbb-0003-0000-0000-000000000001","registrant_name":"Dewi Lestari","num_passengers":1}
\.


ALTER TABLE public.conversations ENABLE TRIGGER ALL;

--
-- Data for Name: appointments; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.appointments DISABLE TRIGGER ALL;

COPY public.appointments (id, business_id, customer_id, conversation_id, service_name, scheduled_at, duration_minutes, status, price, customer_name, customer_phone, notes, created_at, updated_at, payment_amount, payment_method, payment_status, payment_screenshot_url, payment_confirmed_at, appointment_type, staff_notes, reminder_24h_sent, reminder_1h_sent) FROM stdin;
aaaaaaaa-1001-0001-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1001-0000-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	Paket Umrah Reguler Sep 2025	\N	\N	pending	Rp 5.600.000	Ahmad Fauzi	6281234567001	Via WhatsApp. 2 jamaah: Bapak dan Ibu. Tanggal diminta: September 2025. Pembayaran: transfer.	2026-06-10 04:59:59.411998	2026-06-11 03:59:59.411998	5600000.00	transfer	screenshot_received	https://placehold.co/400x300?text=DP+Receipt+Ahmad+Fauzi	\N	whatsapp	\N	f	f
aaaaaaaa-1001-0002-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1001-0000-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	Konsultasi Paket Umrah Reguler Sep 2025	2026-06-13 13:59:59.511446	60	confirmed	\N	Ahmad Fauzi	6281234567001	Pelanggan ingin datang untuk melengkapi dokumen BPJS dan tanda tangan kontrak.	2026-06-09 04:59:59.511446	2026-06-11 03:59:59.511446	0.00	cash	free	\N	\N	walk_in	Siapkan berkas kontrak 2 jamaah. Sudah DP Rp 5.600.000.	f	f
aaaaaaaa-1002-0001-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1002-0000-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	Paket Umrah Plus Turki	\N	\N	pending	Rp 8.400.000	Siti Rahayu	6285678901234	Via WhatsApp. 1 jamaah. Dokumen belum lengkap (menunggu KTP dan BPJS).	2026-06-07 05:00:00.112282	2026-06-11 02:00:00.112282	8400000.00	transfer	pending	\N	\N	whatsapp	\N	f	f
aaaaaaaa-1002-0002-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1002-0000-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	Konsultasi & Pelengkapan Dokumen Umrah Plus Turki	2026-06-15 15:00:00.112282	90	pending	\N	Siti Rahayu	6285678901234	Pelanggan akan datang membawa KTP dan BPJS untuk diselesaikan.	2026-06-11 02:00:00.112282	2026-06-11 02:00:00.112282	0.00	cash	free	\N	\N	walk_in	Ingatkan bawa paspor asli juga untuk dicek.	f	f
aaaaaaaa-1003-0001-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1003-0000-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	Paket Umrah Reguler Sep 2025	\N	\N	confirmed	Rp 16.800.000	Rudi Hermawan	6287654321098	Via WhatsApp. 3 jamaah: Bapak, Ibu, dan 1 anak. Pendaftaran.	2026-06-05 05:00:00.910728	2026-06-09 05:00:00.910728	16800000.00	transfer	paid	https://placehold.co/400x300?text=DP+Receipt+Rudi+Hermawan	2026-06-09 05:00:00.910728	whatsapp	Dokumen lengkap semua. DP sudah dikonfirmasi.	f	f
aaaaaaaa-1003-0002-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-1003-0000-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	Penandatanganan Kontrak Umrah — 3 Jamaah	2026-06-12 14:00:00.910728	120	confirmed	\N	Rudi Hermawan	6287654321098	Kedatangan untuk tanda tangan kontrak dan setor sisa dokumen kartu keluarga.	2026-06-09 05:00:00.910728	2026-06-10 23:00:00.910728	0.00	cash	free	\N	\N	walk_in	Siapkan 3 kontrak. Cek ulang dokumen vaksin meningitis.	f	f
8091d63f-0800-49d1-b329-a8848f169b62	aaaaaaaa-0000-0000-0000-000000000001	2626fa05-c00e-4be5-b96d-40387fb97895	\N	Paket Umrah Reguler Sep 2025	\N	\N	pending	Rp 5,600,000	Cheick Tidiani Diawara	6288289943397	Via WhatsApp. Pembayaran: transfer.	2026-06-11 12:35:43.889736	2026-06-11 12:35:43.900982	5600000.00	transfer	pending	\N	\N	whatsapp	\N	f	f
e42f584c-da3d-4175-9a70-69be7acc877d	aaaaaaaa-0000-0000-0000-000000000001	2626fa05-c00e-4be5-b96d-40387fb97895	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	Paket Umrah Reguler Sep 2025	\N	\N	pending	\N		6288289943397	Via WhatsApp. Bukti DP diterima sebelum tag konfirmasi.	2026-06-13 12:38:17.850824	2026-06-13 12:38:17.852504	\N	transfer	screenshot_received	https://mmg.whatsapp.net/v/t62.7118-24/560059319_899985673130083_8875432972317039384_n.enc?ccb=11-4&oh=01_Q5Aa4wFCrgQR5P0UI0KUBD9Kxwje7brBPOgmU8nlbW0-IZU0AA&oe=6A54A551&_nc_sid=5e03e0&mms3=true	\N	whatsapp	\N	f	f
\.


ALTER TABLE public.appointments ENABLE TRIGGER ALL;

--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.products DISABLE TRIGGER ALL;

COPY public.products (id, business_id, name, description, price, stock, unit, image_url, is_active, created_at, updated_at, departure_date, return_date, departure_city, destination, duration_days, hotel_makkah, hotel_makkah_rating, hotel_madinah, hotel_madinah_rating, airline, quota_total, quota_remaining, dp_minimum) FROM stdin;
b1000000-0000-0000-0000-000000000001	a1b2c3d4-0000-0000-0000-000000000001	Python untuk Pemula	Belajar Python dari nol.	299000.00	100	kursus	https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800	t	2026-05-28 11:24:12.955897	2026-05-28 11:24:12.955897	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
b1000000-0000-0000-0000-000000000002	a1b2c3d4-0000-0000-0000-000000000001	Desain Grafis dengan Canva & Figma	Kuasai tools desain populer.	349000.00	80	kursus	https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800	t	2026-05-28 11:24:12.955897	2026-05-28 11:24:12.955897	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
b1000000-0000-0000-0000-000000000003	a1b2c3d4-0000-0000-0000-000000000001	Digital Marketing & Media Sosial	Strategi lengkap media sosial.	399000.00	60	kursus	https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800	t	2026-05-28 11:24:12.955897	2026-05-28 11:24:12.955897	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
b1000000-0000-0000-0000-000000000004	a1b2c3d4-0000-0000-0000-000000000001	Web Development Full-Stack	HTML, CSS, JS, React, Node.js.	599000.00	50	kursus	https://images.unsplash.com/photo-1593720219276-0b1eacd0aef4?w=800	t	2026-05-28 11:24:12.955897	2026-05-28 11:24:12.955897	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
b1000000-0000-0000-0000-000000000005	a1b2c3d4-0000-0000-0000-000000000001	Excel & Analisis Data	Pivot table dan Power BI.	249000.00	120	kursus	https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800	t	2026-05-28 11:24:12.955897	2026-05-28 11:24:12.955897	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
bbbbbbbb-0001-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	Paket Umrah Reguler Sep 2025	Paket 12 hari hotel bintang 4, visa, transportasi, makan 3x sehari.	28000000.00	0	pax	http://localhost:8000/uploads/9a6bbd1f-b576-458a-8490-158ff87e99ef.jpg	t	2026-06-10 04:16:29.044353	2026-06-10 14:33:11.683998	2025-09-10	2025-09-22	Jakarta	Makkah & Madinah	12	Hotel Zam Zam Tower	4	Hotel Anwar Madinah	4	Garuda Indonesia	45	18	5600000.00
bbbbbbbb-0003-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	Paket Umrah Ramadan 1447H	Paket spesial 10 malam terakhir Ramadan. Kuota sangat terbatas.	65000000.00	0	pax	http://localhost:8000/uploads/645171ec-6e36-415e-a117-0437e41b31cd.jpg	t	2026-06-10 04:16:29.044353	2026-06-10 14:38:43.233293	2026-03-20	2026-03-30	Surabaya	Makkah & Madinah	10	Swissotel Al Maqam Makkah	5	Oberoi Madinah	5	Batik Air	20	4	13000000.00
bbbbbbbb-0002-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	Paket Umrah Premium Okt 2025	Paket 15 hari hotel bintang 5 walking distance ke Masjidil Haram.	52000000.00	0	pax	http://localhost:8000/uploads/ef73686d-4f0a-4ef1-9937-a347ee7db0d0.jpg	t	2026-06-10 04:16:29.044353	2026-06-10 14:39:07.091771	2025-10-05	2025-10-20	Jakarta	Makkah & Madinah	15	Hilton Makkah Convention Hotel	5	Pullman ZamZam Madinah	5	Saudi Airlines	30	11	10400000.00
bbbbbbbb-0004-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	Paket Haji Plus 2026	Haji Plus resmi Kemenag, antrian ~5 tahun, akomodasi premium, pendampingan penuh.	175000000.00	0	pax	https://res.cloudinary.com/dyuxflv3l/image/upload/v1781186128/intara/products/test/s2bh1pivhuzfcvz7vxyd.jpg	t	2026-06-10 04:16:29.044353	2026-06-11 13:55:28.817866	2026-05-15	2026-07-10	Jakarta	Makkah, Madinah & Arafah	56	Le Meridien Towers Makkah	5	Dar Al Tawfiq Hotel Madinah	5	Garuda Indonesia	50	22	35000000.00
\.


ALTER TABLE public.products ENABLE TRIGGER ALL;

--
-- Data for Name: promotions; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.promotions DISABLE TRIGGER ALL;

COPY public.promotions (id, business_id, title, message, product_id, discount_amount, recipient_customer_ids, status, scheduled_at, expires_at, sent_at, recipient_count, delivered_count, created_at, image_url, video_url) FROM stdin;
62fb9071-5a0b-4499-9754-5db917733686	aaaaaaaa-0000-0000-0000-000000000001	promo akhir pekan 	menikati diskon kita 	bbbbbbbb-0004-0000-0000-000000000001	\N	["2626fa05-c00e-4be5-b96d-40387fb97895"]	sent	2026-06-11 20:14:00	2026-06-27 20:14:00	2026-06-11 13:57:34.043506	1	1	2026-06-11 13:15:03.203082	\N	https://res.cloudinary.com/dyuxflv3l/video/upload/v1781186126/intara/videos/test/ki99jz2xubwx6j40nix8.mp4
56c8dd9b-ff9e-4854-8e21-a11ac5fb1a77	a1b2c3d4-0000-0000-0000-000000000001	jsksosososo	sjcjsksoosoosocnc	b1000000-0000-0000-0000-000000000004	\N	["9ffac387-04f2-482b-beb3-09f742f587ba"]	sent	2026-05-28 20:26:00	2026-05-30 20:26:00	2026-05-28 13:26:51.052213	1	1	2026-05-28 13:26:43.784504	\N	https://youtube.com/shorts/o3-eG7Wy2X8?si=yrks1W8k_LnZJfIn
ec586ff9-dd2b-4247-b840-e4f804a06ba2	a1b2c3d4-0000-0000-0000-000000000001	UUASUuuyguyyuSguygyu	afEFEFGAEDAfrew	b1000000-0000-0000-0000-000000000002	40000.00	["9ffac387-04f2-482b-beb3-09f742f587ba"]	sent	2026-05-30 21:29:00	2026-05-30 21:33:00	2026-05-30 14:30:36.042138	1	1	2026-05-30 14:30:25.341889	\N	https://youtube.com/shorts/iBU3OAp07H8?si=bSyntJPSVjgT120q
f0e60b23-ce4c-4ef3-9d53-f1f9198b6a6e	a1b2c3d4-0000-0000-0000-000000000001	didjjhsjsiasia	xjsisissoosocsnncnc	b1000000-0000-0000-0000-000000000001	100000.00	["febe2c1f-b8b7-4e14-9906-b8deccedb964"]	sent	2026-06-02 15:05:00	2026-06-05 15:05:00	2026-06-02 08:05:32.361922	1	0	2026-06-02 08:05:29.608189	\N	\N
9890a6b3-9c30-4053-80f3-379d146dd877	a1b2c3d4-0000-0000-0000-000000000001	hhrdxhrxhdr	hdrrfrhhfrftht	b1000000-0000-0000-0000-000000000001	50000.00	["9ffac387-04f2-482b-beb3-09f742f587ba"]	sent	2026-06-27 18:53:00	2026-06-30 18:53:00	2026-06-04 11:53:35.168568	1	1	2026-06-04 11:53:29.721892	\N	\N
2e74fb6b-bb09-4001-953e-657a5719a907	a1b2c3d4-0000-0000-0000-000000000001	bddfdrzrdthtzhjngn	ngdtnnfnfzfg gvn gn fg	b1000000-0000-0000-0000-000000000002	\N	["9ffac387-04f2-482b-beb3-09f742f587ba"]	sent	2026-06-26 18:54:00	2026-06-04 22:54:00	2026-06-04 11:54:59.604934	1	1	2026-06-04 11:54:50.29468	\N	https://youtu.be/gEF67-G9MO0?si=eayaSFvr9Z_EOokH
aa20c3bb-945a-49d7-bb4a-5830fa1da11a	a1b2c3d4-0000-0000-0000-000000000001	promo akhir pekan discon 50 %	nikmati promo ini sebelum ditutup	b1000000-0000-0000-0000-000000000002	\N	["febe2c1f-b8b7-4e14-9906-b8deccedb964"]	sent	2026-06-26 13:14:00	2026-06-26 13:14:00	2026-06-05 06:15:43.224995	1	1	2026-06-05 06:14:47.076846	\N	\N
\.


ALTER TABLE public.promotions ENABLE TRIGGER ALL;

--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.orders DISABLE TRIGGER ALL;

COPY public.orders (id, business_id, customer_id, conversation_id, promotion_id, promotion_discount, order_number, status, total_amount, payment_screenshot_url, payment_verified_at, payment_reference, shipping_address, notes, created_at, updated_at, customer_name, customer_phone, delivery_address, customer_language, dp_amount, dp_paid_at, dp_screenshot_url, remaining_balance, full_payment_due_at) FROM stdin;
eeeeeeee-0001-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0001-0000-0000-000000000001	dddddddd-0001-0000-0000-000000000001	\N	\N	ORD-2025-0001	dp_paid	56000000.00	\N	\N	\N	\N	2 pax - Umrah Reguler Sep 2025	2026-06-07 04:16:29.044353	2026-06-08 04:16:29.044353	Budi Santoso	6281234567001	\N	indonesian	5600000.00	2026-06-08 04:16:29.044353	https://storage.intarasale.id/receipts/budi_dp.jpg	50400000.00	2026-08-09 04:16:29.044353
eeeeeeee-0002-0000-0000-000000000001	aaaaaaaa-0000-0000-0000-000000000001	cccccccc-0002-0000-0000-000000000001	dddddddd-0002-0000-0000-000000000001	\N	\N	ORD-2025-0002	pending_payment	52000000.00	\N	\N	\N	\N	1 pax - Umrah Premium Okt 2025	2026-05-26 04:16:29.044353	2026-06-09 04:16:29.044353	Siti Rahayu	6281234567002	\N	indonesian	10400000.00	\N	\N	41600000.00	2026-07-25 04:16:29.044353
\.


ALTER TABLE public.orders ENABLE TRIGGER ALL;

--
-- Data for Name: customer_documents; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.customer_documents DISABLE TRIGGER ALL;

COPY public.customer_documents (id, business_id, customer_id, conversation_id, order_id, document_type, file_url, whatsapp_media_id, is_verified, verified_by, verified_at, reject_reason, notes, created_at, updated_at) FROM stdin;
a61992a1-982f-491c-841a-2f7c3cbf5352	aaaaaaaa-0000-0000-0000-000000000001	2626fa05-c00e-4be5-b96d-40387fb97895	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	\N	dp_receipt	https://mmg.whatsapp.net/v/t62.7118-24/560059319_899985673130083_8875432972317039384_n.enc?ccb=11-4&oh=01_Q5Aa4wFCrgQR5P0UI0KUBD9Kxwje7brBPOgmU8nlbW0-IZU0AA&oe=6A54A551&_nc_sid=5e03e0&mms3=true		t	Intarasale Travel & Umrah	2026-06-14 17:28:22.473516	\N	\N	2026-06-13 12:38:17.829762	2026-06-14 17:28:22.473525
\.


ALTER TABLE public.customer_documents ENABLE TRIGGER ALL;

--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.messages DISABLE TRIGGER ALL;

COPY public.messages (id, conversation_id, direction, message_type, content, media_url, media_id, whatsapp_message_id, ocr_text, is_payment_screenshot, created_at) FROM stdin;
f17770ea-3ffc-4fb3-96a3-f55108dabf8e	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	ok siap	\N	\N	3B3C52551FBC298ABA09	\N	f	2026-06-13 12:38:28.364772
e3fcd9f4-10bc-4ddc-9308-f77ecc899d1e	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Alhamdulillah! Pendaftaran sudah kami terima ✅ Tim kami hubungi dalam 1x24 jam ya, Insya Allah. 🕋\n\n[COMMANDE: produit=Paket Umrah Reguler Sep 2025| qte=1| couleur=| taille=| nom=| adresse=pendaftaran| tel=| paiement=transfer| tanggal=| total=5600000]	\N	\N	\N	\N	f	2026-06-13 12:38:33.030335
ffffffff-1001-0001-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	text	Assalamualaikum, saya mau tanya paket umrah	\N	\N	wamid-1001-001	\N	f	2026-06-08 04:59:59.209749
ffffffff-1001-0002-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Waalaikumsalam Bapak! Alhamdulillah, selamat datang di Intarasale Travel & Umrah. Berikut paket umrah kami:\n\n1. Paket Umrah Reguler Sep 2025 — Rp 28.000.000/orang\n   Durasi: 9 hari | Hotel Makkah: Pullman ZamZam ⭐⭐⭐⭐⭐\n   Hotel Madinah: Anwar Al Madinah ⭐⭐⭐⭐⭐ | Maskapai: Garuda Indonesia\n   Kuota: 30 seat tersisa | DP minimum: Rp 5.600.000\n\n2. Paket Umrah Plus Turki — Rp 42.000.000/orang\n   Durasi: 14 hari | Berangkat: 15 Oktober 2025\n\nPaket mana yang menarik perhatian Bapak? 😊	\N	\N	wamid-1001-002	\N	f	2026-06-08 05:00:59.209749
ffffffff-1001-0003-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	text	Yang pertama pak, paket reguler. Berapa DP nya?	\N	\N	wamid-1001-003	\N	f	2026-06-08 05:02:59.209749
ffffffff-1001-0004-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Alhamdulillah, pilihan yang tepat Bapak! Paket Umrah Reguler Sep 2025 sangat diminati, kuota tinggal 30 seat.\n\nDP minimum Rp 5.600.000 untuk mengamankan kursi Bapak.\n\nApakah Bapak ingin daftar langsung via WhatsApp, atau mau kunjungi kantor kami dulu?	\N	\N	wamid-1001-004	\N	f	2026-06-08 05:04:59.209749
ffffffff-1001-0005-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	text	Daftar langsung saja pak	\N	\N	wamid-1001-005	\N	f	2026-06-09 04:59:59.209749
ffffffff-1001-0006-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Baik Bapak! Saya bantu proses pendaftaran. Boleh saya tahu nama lengkap sesuai paspor?	\N	\N	wamid-1001-006	\N	f	2026-06-09 05:00:59.209749
ffffffff-1001-0007-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	text	Ahmad Fauzi	\N	\N	wamid-1001-007	\N	f	2026-06-09 05:02:59.209749
ffffffff-1001-0008-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Terima kasih Bapak Ahmad Fauzi. Berapa orang yang akan berangkat?	\N	\N	wamid-1001-008	\N	f	2026-06-09 05:03:59.209749
ffffffff-1001-0009-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	text	2 orang, saya dan istri	\N	\N	wamid-1001-009	\N	f	2026-06-09 05:05:59.209749
ffffffff-1001-0010-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Barakallah Bapak! 2 jamaah. Silakan kirim foto paspor (halaman data diri) dan KTP Bapak & Ibu via WhatsApp ini.	\N	\N	wamid-1001-010	\N	f	2026-06-09 05:06:59.209749
ffffffff-1001-0011-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	image	[Foto Paspor]	https://placehold.co/400x300?text=Passport+Ahmad+Fauzi	\N	wamid-1001-011	\N	f	2026-06-09 05:14:59.209749
ffffffff-1001-0012-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Alhamdulillah, paspor diterima! ✅ Terima kasih Bapak Ahmad. Silakan kirim juga foto KTP.	\N	\N	wamid-1001-012	\N	f	2026-06-09 05:15:59.209749
ffffffff-1001-0013-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	image	[Foto KTP]	https://placehold.co/400x300?text=KTP+Ahmad+Fauzi	\N	wamid-1001-013	\N	f	2026-06-09 05:19:59.209749
ffffffff-1001-0014-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	KTP diterima! ✅ Dokumen lengkap. Untuk konfirmasi kursi, silakan transfer DP sebesar Rp 5.600.000 ke:\n\nBank BCA: 1234567890\nA/N: Intarasale Travel & Umrah\n\nSetelah transfer, kirim bukti pembayaran ke sini ya Bapak.	\N	\N	wamid-1001-014	\N	f	2026-06-09 05:20:59.209749
ffffffff-1001-0015-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	inbound	image	[Bukti Transfer DP]	https://placehold.co/400x300?text=Bukti+DP+Ahmad+Fauzi	\N	wamid-1001-015	Transfer BCA Rp 5.600.000 tgl hari ini	t	2026-06-10 04:59:59.209749
ffffffff-1001-0016-0000-000000000001	eeeeeeee-1001-0000-0000-000000000001	outbound	text	Alhamdulillah! Bukti transfer DP telah kami terima ✅ Tim kami akan memverifikasi dalam 1x24 jam, Insya Allah. Jazakallah khair Bapak Ahmad! 🕋	\N	\N	wamid-1001-016	\N	f	2026-06-10 05:01:59.209749
ffffffff-1002-0001-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	inbound	text	Halo, ada paket umrah plus wisata ga?	\N	\N	wamid-1002-001	\N	f	2026-06-06 04:59:59.916635
ffffffff-1002-0002-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	outbound	text	Halo Ibu! Ada dong, kami punya Paket Umrah Plus Turki yang sangat spesial!\n\nPaket Umrah Plus Turki — Rp 42.000.000/orang\nDurasi: 14 hari | Berangkat: 15 Oktober 2025\nHotel Makkah: Hilton ⭐⭐⭐⭐⭐ | Maskapai: Turkish Airlines\nTermasuk city tour Istanbul 2 hari + Cappadocia!\nDP minimum: Rp 8.400.000\n\nTertarik Ibu? 😊	\N	\N	wamid-1002-002	\N	f	2026-06-06 05:01:59.916635
ffffffff-1002-0003-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	inbound	text	Mau dong, daftar untuk 1 orang	\N	\N	wamid-1002-003	\N	f	2026-06-07 04:59:59.916635
ffffffff-1002-0004-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	outbound	text	Alhamdulillah! Nama lengkap Ibu sesuai paspor?	\N	\N	wamid-1002-004	\N	f	2026-06-07 05:00:59.916635
ffffffff-1002-0005-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	inbound	text	Siti Rahayu	\N	\N	wamid-1002-005	\N	f	2026-06-07 05:04:59.916635
ffffffff-1002-0006-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	outbound	text	Baik Ibu Siti! Silakan kirim foto paspor dan KTP ya.	\N	\N	wamid-1002-006	\N	f	2026-06-07 05:05:59.916635
ffffffff-1002-0007-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	inbound	image	[Foto Paspor]	https://placehold.co/400x300?text=Passport+Siti+Rahayu	\N	wamid-1002-007	\N	f	2026-06-08 04:59:59.916635
ffffffff-1002-0008-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	outbound	text	Paspor diterima Ibu Siti! ✅ Silakan kirim KTP dan BPJS juga ya.	\N	\N	wamid-1002-008	\N	f	2026-06-08 05:01:59.916635
ffffffff-1002-0009-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	inbound	text	Oke nanti saya kirim KTP dan BPJS, sekarang belum ada di tangan	\N	\N	wamid-1002-009	\N	f	2026-06-11 01:59:59.916635
ffffffff-1002-0010-0000-000000000001	eeeeeeee-1002-0000-0000-000000000001	outbound	text	Tidak masalah Ibu, bisa dikirim nanti. Dokumen wajib sebelum keberangkatan: paspor, KTP, dan BPJS Kesehatan aktif. Insya Allah ada waktu. 😊	\N	\N	wamid-1002-010	\N	f	2026-06-11 02:00:59.916635
ffffffff-1003-0001-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	inbound	text	Salam, mau daftar umrah untuk keluarga 3 orang	\N	\N	wamid-1003-001	\N	f	2026-06-04 05:00:00.610046
ffffffff-1003-0002-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	outbound	text	Waalaikumsalam! Masya Allah, semoga segera terwujud perjalanan ibadah bersama keluarga 🕋\n\nKami rekomendasikan Paket Umrah Reguler Sep 2025:\nRp 28.000.000/orang | 9 hari | Garuda Indonesia\nHotel Makkah: Pullman ZamZam ⭐⭐⭐⭐⭐\n\nUntuk 3 orang total: Rp 84.000.000\nDP untuk 3 orang: Rp 16.800.000\n\nApakah Bapak ingin daftar sekarang?	\N	\N	wamid-1003-002	\N	f	2026-06-04 05:02:00.610046
ffffffff-1003-0003-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	inbound	text	Ya mau daftar. Nama saya Rudi Hermawan	\N	\N	wamid-1003-003	\N	f	2026-06-05 05:00:00.610046
ffffffff-1003-0004-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	outbound	text	Barakallah Bapak Rudi! Silakan kirim foto paspor, KTP, dan BPJS untuk ke-3 anggota keluarga ya.	\N	\N	wamid-1003-004	\N	f	2026-06-05 05:01:00.610046
ffffffff-1003-0005-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	inbound	image	[Foto Paspor]	https://placehold.co/400x300?text=Passport+Rudi+Hermawan	\N	wamid-1003-005	\N	f	2026-06-06 05:00:00.610046
ffffffff-1003-0006-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	outbound	text	Paspor diterima ✅	\N	\N	wamid-1003-006	\N	f	2026-06-06 05:01:00.610046
ffffffff-1003-0007-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	inbound	image	[Foto KTP]	https://placehold.co/400x300?text=KTP+Rudi+Hermawan	\N	wamid-1003-007	\N	f	2026-06-06 05:10:00.610046
ffffffff-1003-0008-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	outbound	text	KTP diterima ✅	\N	\N	wamid-1003-008	\N	f	2026-06-06 05:11:00.610046
ffffffff-1003-0009-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	inbound	image	[Foto BPJS]	https://placehold.co/400x300?text=BPJS+Rudi+Hermawan	\N	wamid-1003-009	\N	f	2026-06-07 05:00:00.610046
ffffffff-1003-0010-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	outbound	text	BPJS diterima ✅ Semua dokumen lengkap! Silakan transfer DP Rp 16.800.000 ke BCA 1234567890 a/n Intarasale Travel & Umrah.	\N	\N	wamid-1003-010	\N	f	2026-06-07 05:01:00.610046
ffffffff-1003-0011-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	inbound	image	[Bukti Transfer DP]	https://placehold.co/400x300?text=Bukti+DP+Rudi+Hermawan	\N	wamid-1003-011	Transfer BCA Rp 16.800.000	t	2026-06-08 05:00:00.610046
ffffffff-1003-0012-0000-000000000001	eeeeeeee-1003-0000-0000-000000000001	outbound	text	Alhamdulillah! Bukti DP Rp 16.800.000 diterima ✅ Pendaftaran Bapak Rudi dan keluarga sudah kami proses. Tim akan menghubungi dalam 1x24 jam. Jazakallah khair! 🕋	\N	\N	wamid-1003-012	\N	f	2026-06-08 05:03:00.610046
6bc65e15-211a-4742-b41d-4b8fe32b8cf7	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	gimana kalau saya mau langung betemu saja	\N	\N	3B73FD42C4E6FE2C326A	\N	f	2026-06-13 12:42:14.275031
982bbadd-5a5a-4569-b47f-ae8ef8d22e96	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Baik, Pak/Bu! Kapan rencananya mau ke kantor? Boleh sebutkan tanggal dan jamnya?	\N	\N	\N	\N	f	2026-06-13 12:42:18.084572
13710dcf-7db1-41bc-87a9-97f56c53e739	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	hey	\N	\N	3B945C5A468906040EF9	\N	f	2026-06-14 17:26:25.435505
7054222e-6574-4e86-bd0b-1d7b5f8c6d1b	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Halo, ada yang bisa saya bantu, Pak/Bu? 😊	\N	\N	\N	\N	f	2026-06-14 17:26:29.513787
90884375-0d20-406b-a372-64d8c23c4c0c	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	yang 1	\N	\N	3B03427F8D3B7EF1C09E	\N	f	2026-06-14 17:26:59.287042
f2fb1eb0-17fc-4e99-a86e-9f841672f5ce	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Alhamdulillah, pilihan yang tepat! 🕋\n\nPaket Umrah Reguler Sep 2025 - Rp 28.000.000/orang, 12 hari, berangkat 10 September 2025 dari Jakarta, hotel bintang 4 di Makkah dan Madinah.\n\nMau daftar langsung via WhatsApp, atau ke kantor dulu, Pak/Bu?\n\n[PRODUIT: Paket Umrah Reguler Sep 2025]	\N	\N	\N	\N	f	2026-06-14 17:27:05.792745
4aea68cf-065c-48e1-a8cb-87ce4927f9bc	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	tanggall 16 janu jam  3 sore	\N	\N	3B8EE002BA966EEB61BC	\N	f	2026-06-13 12:42:50.357796
dabdf102-b037-4c54-9974-739b29c16fe4	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Oke sudah kami catat, Pak/Bu! Sampai jumpa di kantor kami ya. 🕋\n\n[COMMANDE: produit=Paket Umrah Reguler Sep 2025| qte=1| couleur=| taille=| nom=| adresse=kunjungan| tel=6288289943397| paiement=free| tanggal=16 Januari jam 3 sore| total=0]	\N	\N	\N	\N	f	2026-06-13 12:42:54.230065
e0091cf9-2af1-48de-96a7-a8304b6b7b71	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	mau daftar umrah	\N	\N	3BB406226FA3CE4AB7EF	\N	f	2026-06-14 17:26:43.886096
0118c477-d038-4ba7-9396-ebfcdcd20670	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Alhamdulillah! Berikut paket umrah kami yang tersedia:\n\n1. Paket Umrah Reguler Sep 2025 - Rp 28.000.000/orang, 12 hari, Hotel ⭐⭐⭐⭐, Garuda Indonesia, 18 kursi tersisa\n\n2. Paket Umrah Ramadan 1447H - Rp 65.000.000/orang, 10 hari, Hotel ⭐⭐⭐⭐⭐, Batik Air, 4 kursi tersisa\n\n3. Paket Umrah Premium Okt 2025 - Rp 52.000.000/orang, 15 hari, Hotel ⭐⭐⭐⭐⭐, Saudi Airlines, 11 kursi tersisa\n\n4. Paket Haji Plus 2026 - Rp 175.000.000/orang, 56 hari, Hotel ⭐⭐⭐⭐⭐, Garuda Indonesia, 22 kursi tersisa\n\nPaket mana yang menarik, Pak/Bu? 😊	\N	\N	\N	\N	f	2026-06-14 17:26:50.979768
ebebf397-36a4-4789-a812-996cc207a9fe	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	hey	\N	\N	3B94508EBFBE6F68FB37	\N	f	2026-06-13 12:34:12.866544
3d6c04c9-0297-43a8-82c8-cdd0a2125b83	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Hai! 👋 Selamat datang di Intarasale Travel & Umrah! \n\nAda yang bisa saya bantu? Mau tanya tentang paket umrah atau haji? 😊	\N	\N	\N	\N	f	2026-06-13 12:34:18.248819
aa78bf3d-2fb3-4407-a03e-5f5fc918f56b	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	humrah	\N	\N	3BAF33B5C5439B249004	\N	f	2026-06-13 12:34:33.336378
44f8b8d1-14c3-4f55-8e5d-479c86e722e4	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Alhamdulillah! Berikut paket umrah kami yang tersedia:\n\n1. Umrah Reguler Sep 2025\nRp 28,000,000 | 12 hari | Berangkat 10 Sep dari Jakarta | Hotel ⭐⭐⭐⭐\n\n2. Umrah Ramadan 1447H\nRp 65,000,000 | 10 hari | Berangkat 20 Mar 2026 dari Surabaya | Hotel ⭐⭐⭐⭐⭐ | Kuota TERBATAS (4 seat)\n\n3. Umrah Premium Okt 2025\nRp 52,000,000 | 15 hari | Berangkat 5 Okt dari Jakarta | Hotel ⭐⭐⭐⭐⭐ | Dekat Masjidil Haram\n\nPaket mana yang menarik, Pak/Bu? 😊	\N	\N	\N	\N	f	2026-06-13 12:34:39.938332
71baa4b3-94a2-4e60-9eb3-041ba9248cf0	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	nomor 1	\N	\N	3B52AF0361D9523E3B08	\N	f	2026-06-13 12:34:50.744926
4295b170-168d-4654-b409-4816836304b9	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Alhamdulillah, pilihan yang tepat! 🕋\n\nPaket Umrah Reguler Sep 2025 — Rp 28,000,000/orang, 12 hari, berangkat 10 September dari Jakarta. Hotel bintang 4, maskapai Garuda Indonesia, kuota 18 seat tersisa.\n\nMau daftar langsung via WhatsApp, atau ke kantor dulu, Pak/Bu?\n\n[PRODUIT: Paket Umrah Reguler Sep 2025]	\N	\N	\N	\N	f	2026-06-13 12:34:59.918144
3610606e-78ed-450a-9269-0b7e362188f2	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	langsung via whatsaap	\N	\N	3BB27F0489DAA5496813	\N	f	2026-06-13 12:35:21.866388
7d31182a-850f-4c09-91c8-0bc271fa5b66	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Siap! 😊\n\nNama lengkapnya sesuai paspor siapa ya, Pak/Bu?	\N	\N	\N	\N	f	2026-06-13 12:35:26.553001
a142c9dc-10e9-413d-8d78-7326c29fbc01	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	cheick tidiani diawara	\N	\N	3B1167ADF0261E4F0CF9	\N	f	2026-06-13 12:35:41.104108
69dbf759-30e8-4b01-8b44-45e83106f534	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Baik, Cheick Tidiani Diawara. 👍\n\nNomornya pakai yang ini saja atau ada nomor lain, Pak/Bu?	\N	\N	\N	\N	f	2026-06-13 12:35:46.090004
b888bc7b-3eb3-45b0-827e-bc1effd14655	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	ini saja	\N	\N	3BC30201673E99221A2F	\N	f	2026-06-13 12:35:57.717283
146f3a32-5c5f-4fce-87f1-ea643d317aba	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Oke, terima kasih. 😊\n\nBerangkat berapa orang, Pak/Bu?	\N	\N	\N	\N	f	2026-06-13 12:36:02.579497
3db8c222-5ad8-4807-9156-e6615d2b880c	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	1	\N	\N	3BEB548324854BC578B9	\N	f	2026-06-13 12:36:08.989716
9e0f5112-600d-4ad9-8acb-38788165faa9	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Baik, 1 orang. 👍\n\nBisa kirim foto paspor dulu ya, Pak/Bu? (halaman data diri)	\N	\N	\N	\N	f	2026-06-13 12:36:13.945669
a662bf51-96ed-4610-add5-05741c42b14b	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	ini	\N	\N	3B854C5CCA7E88F4FD31	\N	f	2026-06-13 12:37:04.980468
f2184e97-3ba0-40b2-b6b6-8ffaf244e526	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Makasih, paspornya sudah diterima ✅\n\nSekarang foto KTP-nya ya, Pak/Bu.	\N	\N	\N	\N	f	2026-06-13 12:37:09.681496
baed2144-b986-48ad-8008-df740d06fbc2	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	text	ini	\N	\N	3B2BC56733CECAC1D521	\N	f	2026-06-13 12:37:44.485954
6d9bfe80-d7df-4c41-aa31-21ca7ea5dd65	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Oke, dokumen lengkap! 👍\n\nUntuk konfirmasi kursi, perlu DP dulu ya. Transfer ke BCA: 1234567890 a/n PT Intarasale Travel Indonesia. Kirim bukti via WhatsApp.	\N	\N	\N	\N	f	2026-06-13 12:37:49.06929
18a03fd0-29c2-4793-b789-4fa3b879be16	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	inbound	image	[image]	https://mmg.whatsapp.net/v/t62.7118-24/560059319_899985673130083_8875432972317039384_n.enc?ccb=11-4&oh=01_Q5Aa4wFCrgQR5P0UI0KUBD9Kxwje7brBPOgmU8nlbW0-IZU0AA&oe=6A54A551&_nc_sid=5e03e0&mms3=true	\N	3BAE3837046A024B3815	\N	f	2026-06-13 12:38:16.91376
e3c08096-c68f-43d8-a152-9dc9ee26ea54	5fdb3b24-28d5-4103-80f2-5ebe65336fd2	outbound	text	Bukti Anda sudah kami terima ✅ Tim kami akan segera memverifikasi, Insya Allah.	\N	\N	\N	\N	f	2026-06-13 12:38:21.840192
\.


ALTER TABLE public.messages ENABLE TRIGGER ALL;

--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.order_items DISABLE TRIGGER ALL;

COPY public.order_items (id, order_id, product_id, product_name, unit_price, quantity, subtotal, color, size) FROM stdin;
ffffffff-0001-0000-0000-000000000001	eeeeeeee-0001-0000-0000-000000000001	bbbbbbbb-0001-0000-0000-000000000001	Paket Umrah Reguler Sep 2025	28000000.00	2	56000000.00	\N	\N
ffffffff-0002-0000-0000-000000000001	eeeeeeee-0002-0000-0000-000000000001	bbbbbbbb-0002-0000-0000-000000000001	Paket Umrah Premium Okt 2025	52000000.00	1	52000000.00	\N	\N
\.


ALTER TABLE public.order_items ENABLE TRIGGER ALL;

--
-- Data for Name: password_resets; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.password_resets DISABLE TRIGGER ALL;

COPY public.password_resets (id, business_id, phone_number, otp_code, otp_verified, created_at, expires_at, verified_at, verification_attempts, is_completed, completed_at) FROM stdin;
\.


ALTER TABLE public.password_resets ENABLE TRIGGER ALL;

--
-- Data for Name: product_variants; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.product_variants DISABLE TRIGGER ALL;

COPY public.product_variants (id, product_id, name, color_hex, image_url, stock, sort_order, is_active, created_at, updated_at) FROM stdin;
\.


ALTER TABLE public.product_variants ENABLE TRIGGER ALL;

--
-- PostgreSQL database dump complete
--

\unrestrict xlm42pvZ0gGMOGwbeGGWCCekvlqQoAbavtANjev8OyFuwh86XzahFqrepZ44pqe


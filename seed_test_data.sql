BEGIN;
DO $$
DECLARE
  biz_raya UUID := 'd64ee269-b58d-4a29-b57a-1437fe1b0db9';
  c1r UUID := gen_random_uuid();
  c2r UUID := gen_random_uuid();
  c3r UUID := gen_random_uuid();
  c4r UUID := gen_random_uuid();
  c5r UUID := gen_random_uuid();
BEGIN
  INSERT INTO customers (id, business_id, whatsapp_phone, display_name, created_at, last_seen, is_blocked) VALUES
    (c1r, biz_raya, '6285711000101@s.whatsapp.net', 'Budi Santoso', NOW()-'10 days'::interval, NOW()-'2 days'::interval, false),
    (c2r, biz_raya, '6285711000102@s.whatsapp.net', 'Sari Dewi',        NOW()-'8 days'::interval,  NOW()-'1 day'::interval, false),
    (c3r, biz_raya, '6285711000103@s.whatsapp.net', 'Ahmad Fauzi',      NOW()-'6 days'::interval,  NOW()-'3 hours'::interval, false),
    (c4r, biz_raya, '6285711000104@s.whatsapp.net', 'Rina Wijaya',      NOW()-'4 days'::interval,  NOW()-'5 hours'::interval, false),
    (c5r, biz_raya, '6285711000105@s.whatsapp.net', 'Hendra Kurniawan', NOW()-'2 days'::interval,  NOW()-'30 minutes'::interval, false);
END $$;
COMMIT;

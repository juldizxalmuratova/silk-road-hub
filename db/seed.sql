-- =====================================================================
-- Silk Road Hub - demo seed data
-- Catalogue adapted, with permission, from the Silkora hackathon project:
-- 10 agencies, 30 tours, 21 events, 30 host stays, 9 shops, 9 products.
-- Every demo account uses the password: SilkRoad#2026   (demo only - never use in production)
-- Run ONCE on an empty database, after schema.sql. All-or-nothing (BEGIN/COMMIT).
-- =====================================================================

BEGIN;

-- ---------- users ----------
INSERT INTO users (full_name, email, password_hash, role) VALUES
  ('Platform Admin', 'admin@silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'admin'),
  ('Ali Traveller', 'traveller@silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Madina Central Asia', 'madina.central.asia@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Nora Tour', 'nora.tour@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Turchi.uz', 'turchi.uz@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Zaamin Tour', 'zaamin.tour@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Jahongir Travel', 'jahongir.travel@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Advantour', 'advantour@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('TourEast Travel', 'toureast.travel@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('TravelBliss', 'travelbliss@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Ganisher Travel', 'ganisher.travel@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('StanAdventure', 'stanadventure@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Khiva Heritage Tours', 'khiva.heritage.tours@agency.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'agency'),
  ('Chorsu Bazaar Ceramics Row', 'chorsu.bazaar.ceramics.row@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Clay and Gold Atelier', 'clay.and.gold.atelier@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Trading Domes Silk Shop', 'trading.domes.silk.shop@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Old City Block-Print Studio', 'old.city.block.print.studio@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Bukhara Suzani House', 'bukhara.suzani.house@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Shahrisabz Weavers Cooperative', 'shahrisabz.weavers.cooperative@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Feruza Tailors', 'feruza.tailors@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Silver Lane Antiques', 'silver.lane.antiques@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Fergana Beekeepers', 'fergana.beekeepers@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Margilan Silk Corner', 'margilan.silk.corner@shop.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'seller'),
  ('Azizbek Karimov', 'azizbek.karimov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Madina Rakhimova', 'madina.rakhimova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Sardor Matyakubov', 'sardor.matyakubov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Dilnoza Tursunova', 'dilnoza.tursunova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Jasur Allambergenov', 'jasur.allambergenov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Aigerim Nurgaliyeva', 'aigerim.nurgaliyeva@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Dias Beketov', 'dias.beketov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Arman Sadykov', 'arman.sadykov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Amina Zhaksybek', 'amina.zhaksybek@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Aibek Omuraliev', 'aibek.omuraliev@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Meerim Asanova', 'meerim.asanova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Nurlan Turgunbaev', 'nurlan.turgunbaev@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Aizada Ismailova', 'aizada.ismailova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Farzona Rahmonova', 'farzona.rahmonova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Behruz Safarov', 'behruz.safarov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Shabnam Nazarova', 'shabnam.nazarova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Merjen Atayeva', 'merjen.atayeva@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Merdan Orazov', 'merdan.orazov@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Ayna Berdimuhamedova', 'ayna.berdimuhamedova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Leyla Mammadova', 'leyla.mammadova@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Rashad Aliyev', 'rashad.aliyev@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Nino Beridze', 'nino.beridze@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Giorgi Kapanadze', 'giorgi.kapanadze@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Mariam Gelashvili', 'mariam.gelashvili@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Arpi Petrosyan', 'arpi.petrosyan@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Tigran Harutyunyan', 'tigran.harutyunyan@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Elif Demir', 'elif.demir@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Mehmet Yilmaz', 'mehmet.yilmaz@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Zeynep Kaya', 'zeynep.kaya@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller'),
  ('Dilraba Yusup', 'dilraba.yusup@host.silkroadhub.test', '$2b$12$9aEEvCHs8xegd0MIA3tpN.2MX5Md3c6ZNeFJrp.zo4UCmRfOzXlaq', 'traveller');

-- ---------- agencies (one pending, for the admin approval demo) ----------
INSERT INTO agencies (owner_id, name, phone, telegram, status)
SELECT id, 'Madina Central Asia', '+998 71 200 00 01', '@madina_tour', 'approved' FROM users WHERE email = 'madina.central.asia@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Nora Tour', '+998 71 200 00 02', '@noratour', 'approved' FROM users WHERE email = 'nora.tour@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Turchi.uz', '+998 71 200 00 03', '@turchi_uz', 'approved' FROM users WHERE email = 'turchi.uz@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Zaamin Tour', '+998 71 200 00 04', '@zaamintour', 'approved' FROM users WHERE email = 'zaamin.tour@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Jahongir Travel', '+998 66 200 00 08', '@jahongir', 'approved' FROM users WHERE email = 'jahongir.travel@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Advantour', '+998 71 200 00 11', '@advantour', 'approved' FROM users WHERE email = 'advantour@agency.silkroadhub.test'
UNION ALL
SELECT id, 'TourEast Travel', '+998 66 200 00 05', '@toureast', 'approved' FROM users WHERE email = 'toureast.travel@agency.silkroadhub.test'
UNION ALL
SELECT id, 'TravelBliss', '+998 66 200 00 06', '@travelbliss', 'approved' FROM users WHERE email = 'travelbliss@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Ganisher Travel', '+998 61 200 00 07', '@ganisher', 'approved' FROM users WHERE email = 'ganisher.travel@agency.silkroadhub.test'
UNION ALL
SELECT id, 'StanAdventure', '+998 71 200 00 09', '@stanadv', 'approved' FROM users WHERE email = 'stanadventure@agency.silkroadhub.test'
UNION ALL
SELECT id, 'Khiva Heritage Tours', '+998 62 200 00 12', '@khiva_heritage', 'pending' FROM users WHERE email = 'khiva.heritage.tours@agency.silkroadhub.test';

-- ---------- sellers (one pending) ----------
INSERT INTO sellers (owner_id, shop_name, city, status)
SELECT id, 'Chorsu Bazaar Ceramics Row', 'Tashkent', 'approved' FROM users WHERE email = 'chorsu.bazaar.ceramics.row@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Clay and Gold Atelier', 'Samarkand', 'approved' FROM users WHERE email = 'clay.and.gold.atelier@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Trading Domes Silk Shop', 'Bukhara', 'approved' FROM users WHERE email = 'trading.domes.silk.shop@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Old City Block-Print Studio', 'Bukhara', 'approved' FROM users WHERE email = 'old.city.block.print.studio@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Bukhara Suzani House', 'Bukhara', 'approved' FROM users WHERE email = 'bukhara.suzani.house@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Shahrisabz Weavers Cooperative', 'Shahrisabz', 'approved' FROM users WHERE email = 'shahrisabz.weavers.cooperative@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Feruza Tailors', 'Tashkent', 'approved' FROM users WHERE email = 'feruza.tailors@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Silver Lane Antiques', 'Samarkand', 'approved' FROM users WHERE email = 'silver.lane.antiques@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Fergana Beekeepers', 'Fergana', 'approved' FROM users WHERE email = 'fergana.beekeepers@shop.silkroadhub.test'
UNION ALL
SELECT id, 'Margilan Silk Corner', 'Margilan', 'pending' FROM users WHERE email = 'margilan.silk.corner@shop.silkroadhub.test';

-- ---------- tours + seasons ----------
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Istanbul & Cappadocia', 'Türkiye', 7, 720, 'moderate', 'both', '/img/tour-01.jpg', true FROM agencies WHERE name = 'Madina Central Asia';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Dubai City & Desert Safari', 'UAE', 5, 890, 'warm', 'both', '/img/tour-02.jpg', true FROM agencies WHERE name = 'Nora Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Maldives Island Escape', 'Maldives', 7, 1650, 'warm', 'family', '/img/tour-03.jpg', true FROM agencies WHERE name = 'Turchi.uz';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Cairo & Red Sea', 'Egypt', 8, 680, 'warm', 'both', '/img/tour-04.jpg', true FROM agencies WHERE name = 'Zaamin Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Tbilisi & the Caucasus', 'Georgia', 6, 540, 'moderate', 'both', '/img/tour-05.jpg', true FROM agencies WHERE name = 'Nora Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Bali Island Retreat', 'Indonesia', 9, 1200, 'warm', 'family', '/img/tour-06.jpg', true FROM agencies WHERE name = 'Madina Central Asia';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Tokyo & Kyoto', 'Japan', 10, 2400, 'moderate', 'adults', '/img/tour-07.jpg', true FROM agencies WHERE name = 'Turchi.uz';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Tajikistan: Seven Lakes', 'Tajikistan', 5, 420, 'cold', 'both', '/img/tour-08.jpg', true FROM agencies WHERE name = 'Jahongir Travel';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Vietnam: Hanoi & Ha Long Bay', 'Vietnam', 8, 980, 'warm', 'both', '/img/tour-09.jpg', true FROM agencies WHERE name = 'Madina Central Asia';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Bangkok & Phuket', 'Thailand', 8, 1050, 'warm', 'family', '/img/tour-10.jpg', true FROM agencies WHERE name = 'Madina Central Asia';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Sri Lanka: Tea & Beaches', 'Sri Lanka', 8, 1150, 'warm', 'both', '/img/tour-11.jpg', true FROM agencies WHERE name = 'Madina Central Asia';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Beijing & Shanghai', 'China', 7, 1100, 'moderate', 'both', '/img/tour-12.jpg', true FROM agencies WHERE name = 'Turchi.uz';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Seoul & Jeju Island', 'South Korea', 7, 1900, 'moderate', 'adults', '/img/tour-13.jpg', true FROM agencies WHERE name = 'Turchi.uz';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Baku: Land of Fire', 'Azerbaijan', 5, 590, 'moderate', 'both', '/img/tour-14.jpg', true FROM agencies WHERE name = 'Nora Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Bahamas Islands', 'Bahamas', 8, 2600, 'warm', 'family', '/img/tour-15.jpg', true FROM agencies WHERE name = 'Turchi.uz';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Paris & Rome', 'Europe', 9, 2200, 'moderate', 'both', '/img/tour-16.jpg', true FROM agencies WHERE name = 'Zaamin Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Issyk-Kul Lake', 'Kyrgyzstan', 5, 380, 'cold', 'family', '/img/tour-17.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Almaty & Charyn Canyon', 'Kazakhstan', 5, 450, 'moderate', 'both', '/img/tour-18.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Darvaza Gas Crater', 'Turkmenistan', 4, 520, 'warm', 'adults', '/img/tour-19.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Aydarkul Yurt Camp', 'Uzbekistan', 2, 110, 'warm', 'family', '/img/tour-20.jpg', true FROM agencies WHERE name = 'Jahongir Travel';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Dubai & Abu Dhabi', 'UAE', 6, 950, 'warm', 'family', '/img/tour-21.jpg', true FROM agencies WHERE name = 'Zaamin Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Bali: Ubud Culture', 'Indonesia', 7, 1080, 'warm', 'adults', '/img/tour-22.jpg', true FROM agencies WHERE name = 'Nora Tour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Samarkand Classic', 'Uzbekistan', 3, 210, 'moderate', 'both', '/img/old-reg.jpg', true FROM agencies WHERE name = 'TourEast Travel';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Bukhara & Khiva', 'Uzbekistan', 4, 260, 'moderate', 'both', '/img/old-buk.jpg', true FROM agencies WHERE name = 'TravelBliss';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Aral Sea & Moynaq', 'Uzbekistan', 3, 190, 'warm', 'adults', '/img/old-nukus.jpg', true FROM agencies WHERE name = 'Ganisher Travel';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Chimgan & Charvak Trek', 'Uzbekistan', 2, 95, 'cold', 'both', '/img/old-chim.jpg', true FROM agencies WHERE name = 'StanAdventure';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Fergana Valley Crafts', 'Uzbekistan', 4, 230, 'moderate', 'both', '/img/old-plates.jpg', true FROM agencies WHERE name = 'TourEast Travel';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Karakalpakstan Fortresses', 'Uzbekistan', 4, 240, 'moderate', 'adults', '/img/old-nukus.jpg', true FROM agencies WHERE name = 'Ganisher Travel';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Great Silk Road: 4 Cities', 'Uzbekistan', 8, 640, 'moderate', 'both', '/img/old-khiva.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy, image_url, is_published) SELECT id, 'Zaamin & Turkestan Mountains', 'Uzbekistan', 3, 140, 'cold', 'both', '/img/old-hike.jpg', true FROM agencies WHERE name = 'StanAdventure';

INSERT INTO tour_seasons (tour_id, season)
SELECT id, 'spring' FROM tours WHERE title = 'Istanbul & Cappadocia'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Istanbul & Cappadocia'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Dubai City & Desert Safari'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Dubai City & Desert Safari'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Maldives Island Escape'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Maldives Island Escape'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Cairo & Red Sea'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Cairo & Red Sea'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Tbilisi & the Caucasus'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Tbilisi & the Caucasus'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Tbilisi & the Caucasus'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Bali Island Retreat'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Bali Island Retreat'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Tokyo & Kyoto'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Tokyo & Kyoto'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Tajikistan: Seven Lakes'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Vietnam: Hanoi & Ha Long Bay'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Vietnam: Hanoi & Ha Long Bay'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Bangkok & Phuket'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Sri Lanka: Tea & Beaches'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Sri Lanka: Tea & Beaches'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Beijing & Shanghai'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Beijing & Shanghai'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Seoul & Jeju Island'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Seoul & Jeju Island'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Baku: Land of Fire'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Baku: Land of Fire'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Bahamas Islands'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Paris & Rome'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Paris & Rome'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Issyk-Kul Lake'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Almaty & Charyn Canyon'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Almaty & Charyn Canyon'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Darvaza Gas Crater'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Darvaza Gas Crater'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Aydarkul Yurt Camp'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Aydarkul Yurt Camp'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Dubai & Abu Dhabi'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Dubai & Abu Dhabi'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Bali: Ubud Culture'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Bali: Ubud Culture'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Samarkand Classic'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Samarkand Classic'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Bukhara & Khiva'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Bukhara & Khiva'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Aral Sea & Moynaq'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Aral Sea & Moynaq'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Chimgan & Charvak Trek'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Chimgan & Charvak Trek'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Fergana Valley Crafts'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Fergana Valley Crafts'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Karakalpakstan Fortresses'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Karakalpakstan Fortresses'
UNION ALL
SELECT id, 'spring' FROM tours WHERE title = 'Great Silk Road: 4 Cities'
UNION ALL
SELECT id, 'autumn' FROM tours WHERE title = 'Great Silk Road: 4 Cities'
UNION ALL
SELECT id, 'summer' FROM tours WHERE title = 'Zaamin & Turkestan Mountains'
UNION ALL
SELECT id, 'winter' FROM tours WHERE title = 'Zaamin & Turkestan Mountains';

-- ---------- events (assigned to Uzbekistan-based agencies, future dates) ----------
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'From Dough to Non: Traditional Bread-Making', 'Food', 'Samarkand', '2027-03-03 10:00+05', 3, 28, 12, 'Knead, shape and bake your own non in a wood-fired tandoor with a local baker.', '/img/old-non.jpg', true FROM agencies WHERE name = 'TourEast Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Plov Masterclass with a Local Oshpaz', 'Food', 'Tashkent', '2027-03-04 10:00+05', 4, 35, 16, 'Cook the national dish from scratch in a kazan and share the table with your hosts.', '/img/old-plov.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Dress Like an Uzbek: National Costume Experience', 'Culture', 'Bukhara', '2027-03-05 10:00+05', 2, 30, 20, 'Try on chapans, doppi and ikat dresses, learn what they mean and take your photos.', '/img/market-chapan.jpg', true FROM agencies WHERE name = 'TravelBliss';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Stories in Every Stitch: Suzani Workshop', 'Craft', 'Bukhara', '2027-03-06 10:00+05', 3, 40, 24, 'Learn the motifs of suzani and embroider your own small piece with a master.', '/img/market-suzani.jpg', true FROM agencies WHERE name = 'TravelBliss';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Become a Potter for a Day', 'Craft', 'Rishtan', '2027-03-07 10:00+05', 3, 32, 12, 'Shape and paint a ceramic piece on the wheel in a family workshop.', '/img/old-vase.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'One Evening, A Thousand Melodies: Traditional Music Experience', 'Culture', 'Samarkand', '2027-03-08 10:00+05', 2, 25, 16, 'Hear the dutar, rubab and doira played live and try the instruments yourself.', '/img/event-music.jpg', true FROM agencies WHERE name = 'TourEast Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'The Art of Uzbek Tea Ceremony', 'Food', 'Tashkent', '2027-03-09 10:00+05', 1.5, 15, 20, 'Discover tea etiquette, blends and the hospitality rituals of the choyxona.', '/img/old-plates.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'A Day in a Mahalla', 'Culture', 'Tashkent', '2027-03-10 10:00+05', 5, 20, 24, 'Spend a day in a traditional neighbourhood: homes, shops and the local gathering place.', '/img/event-mahalla.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Vineyard Life: Grape Harvest Experience', 'Adventure', 'Parkent', '2027-03-11 10:00+05', 5, 45, 12, 'Pick grapes, press juice and taste what the harvest becomes.', '/img/event-vineyard.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'The Flavours of the Silk Road: Traditional Bazaar Food Tour', 'Food', 'Tashkent', '2027-03-12 10:00+05', 3, 30, 16, 'Walk the market lanes tasting spices, dried fruit, breads and sweets.', '/img/event-bazaar.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Flowers Festival', 'Festival', 'Namangan', '2027-03-13 10:00+05', 4, 12, 20, 'Stroll through blooming gardens with music and craft stalls.', '/img/event-flowers.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Horseback Journey Through Uzbek Countryside', 'Adventure', 'Zaamin', '2027-03-14 10:00+05', 4, 55, 24, 'Ride through villages and orchards with a local guide.', '/img/old-hike.jpg', true FROM agencies WHERE name = 'StanAdventure';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'The Silk Road Behind the Silk: Traditional Silk-Making', 'Craft', 'Margilan', '2027-03-15 10:00+05', 3, 33, 12, 'See cocoons become thread and fabric, from reeling to ikat weaving.', '/img/old-ikat.jpg', true FROM agencies WHERE name = 'Advantour';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Somsa Under the Stars', 'Food', 'Samarkand', '2027-03-16 10:00+05', 3, 27, 16, 'Fold and bake somsa in a tandoor, then eat them outdoors under the night sky.', '/img/event-somsa.jpg', true FROM agencies WHERE name = 'TourEast Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Dance Like a Local: Lazgi Experience', 'Culture', 'Khiva', '2027-03-17 10:00+05', 2, 22, 20, 'Learn the steps and arm movements of Khorezm lazgi from professional dancers.', '/img/event-lazgi.jpg', true FROM agencies WHERE name = 'Ganisher Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'A Night in a Traditional Yurt', 'Adventure', 'Aydarkul', '2027-03-18 10:00+05', 14, 60, 24, 'Sleep in a felt yurt with dinner and breakfast in the steppe.', '/img/event-yurt.jpg', true FROM agencies WHERE name = 'Jahongir Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Nowruz: The Celebration of New Beginnings', 'Festival', 'Samarkand', '2027-03-19 10:00+05', 4, 18, 12, 'Celebrate the spring new year with sumalak, music and traditional games.', '/img/old-sum.jpg', true FROM agencies WHERE name = 'TourEast Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Carving History into Wood: Traditional Woodcarving Workshop', 'Craft', 'Khiva', '2027-03-20 10:00+05', 3, 38, 16, 'Chisel an ornament with a woodcarver in a historic workshop.', '/img/old-wood.jpg', true FROM agencies WHERE name = 'Ganisher Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'A Taste of Village Life: Traditional Dairy-Making Experience', 'Food', 'Nurata', '2027-03-21 10:00+05', 3, 26, 20, 'Meet the animals and make butter, qatiq and cheese the village way.', '/img/event-dairy.jpg', true FROM agencies WHERE name = 'Jahongir Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Across the Desert: Camel Caravan Experience', 'Adventure', 'Aydarkul', '2027-03-22 10:00+05', 5, 65, 24, 'Cross the dunes with a camel caravan and watch the sun go down.', '/img/event-camel.jpg', true FROM agencies WHERE name = 'Jahongir Travel';
INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published) SELECT id, 'Zipline and Extreme Sports Day', 'Adventure', 'Chimgan', '2027-03-23 10:00+05', 6, 35, 12, 'Fly over the Chimgan valley on ziplines and try a day of extreme sports with certified instructors.', '/img/old-zip.jpg', true FROM agencies WHERE name = 'StanAdventure';

-- ---------- host stays (each host is an ordinary traveller account) ----------
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Private room, shared bathroom in Samarkand', 'Uzbekistan', 'Samarkand', 'private_room', 0, 2, 'Registan walking tour, tea. Available Mar–May, Sep–Nov. Free.', '/img/host-01.jpg' FROM users WHERE email = 'azizbek.karimov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional courtyard room in Bukhara', 'Uzbekistan', 'Bukhara', 'traditional_house', 12, 4, 'Homemade breakfast, Old City tour. Available All year. $12/night.', '/img/host-02.jpg' FROM users WHERE email = 'madina.rakhimova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional mud-brick guest room in Khiva', 'Uzbekistan', 'Khiva', 'traditional_house', 0, 4, 'Ichan-Qal’a tour, sunrise walk. Available Apr–Jun, Sep–Oct. Free.', '/img/host-03.jpg' FROM users WHERE email = 'sardor.matyakubov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Tashkent', 'Uzbekistan', 'Tashkent', 'apartment', 0, 3, 'Metro tour, local food experience. Available Weekends. Free.', '/img/host-04.jpg' FROM users WHERE email = 'dilnoza.tursunova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Private room, AC in Nukus', 'Uzbekistan', 'Nukus', 'private_room', 20, 2, 'Savitsky Museum, Karakalpak culture. Available Apr–Oct. $20/night.', '/img/host-05.jpg' FROM users WHERE email = 'jasur.allambergenov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Almaty', 'Kazakhstan', 'Almaty', 'apartment', 0, 3, 'City walk, local cafés. Available All year. Free.', '/img/host-06.jpg' FROM users WHERE email = 'aigerim.nurgaliyeva@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Family guest room in Turkistan', 'Kazakhstan', 'Turkistan', 'family_guest_room', 18, 4, 'Yasawi Mausoleum tour, Kazakh tea. Available Mar–May, Sep–Nov. $18/night.', '/img/host-07.jpg' FROM users WHERE email = 'dias.beketov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Wooden mountain cabin in Almaty outskirts', 'Kazakhstan', 'Almaty outskirts', 'cabin', 35, 3, 'Hiking, outdoor breakfast. Available May–Oct. $35/night.', '/img/host-08.jpg' FROM users WHERE email = 'arman.sadykov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Family home, private room in Shymkent', 'Kazakhstan', 'Shymkent', 'family_guest_room', 0, 4, 'Kazakh cooking class, bazaar visit. Available All year. Free; cooking $8.', '/img/host-09.jpg' FROM users WHERE email = 'amina.zhaksybek@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Bishkek', 'Kyrgyzstan', 'Bishkek', 'apartment', 0, 3, 'City walking tour. Available All year. Free.', '/img/host-10.jpg' FROM users WHERE email = 'aibek.omuraliev@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional yurt in Song-Kul', 'Kyrgyzstan', 'Song-Kul', 'yurt', 30, 4, 'Horse riding, nomadic lifestyle. Available Jun–Sep. $30/night.', '/img/host-11.jpg' FROM users WHERE email = 'meerim.asanova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Wooden guesthouse room in Karakol', 'Kyrgyzstan', 'Karakol', 'cabin', 15, 3, 'Hiking, local dinner. Available May–Oct. $15/night.', '/img/host-12.jpg' FROM users WHERE email = 'nurlan.turgunbaev@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Lakeside family home in Issyk-Kul', 'Kyrgyzstan', 'Issyk-Kul', 'family_guest_room', 0, 4, 'Beach access, homemade jam. Available Jun–Sep. Free.', '/img/host-13.jpg' FROM users WHERE email = 'aizada.ismailova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Dushanbe', 'Tajikistan', 'Dushanbe', 'apartment', 0, 3, 'City walk, traditional tea. Available All year. Free.', '/img/host-14.jpg' FROM users WHERE email = 'farzona.rahmonova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional family guesthouse in Panjakent', 'Tajikistan', 'Panjakent', 'traditional_house', 22, 4, 'Fann Mountains trip, local food. Available Apr–Oct. $22/night.', '/img/host-15.jpg' FROM users WHERE email = 'behruz.safarov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Village home, warm room in Murghab', 'Tajikistan', 'Murghab', 'family_guest_room', 25, 4, 'Pamiri culture, traditional tea. Available Jun–Sep. $25/night.', '/img/host-16.jpg' FROM users WHERE email = 'shabnam.nazarova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Modern apartment, private room in Ashgabat', 'Turkmenistan', 'Ashgabat', 'apartment', 0, 3, 'Architecture tour. Available All year, by arrangement. Free.', '/img/host-17.jpg' FROM users WHERE email = 'merjen.atayeva@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Family guest room in Mary', 'Turkmenistan', 'Mary', 'family_guest_room', 25, 4, 'Ancient Merv tour, local lunch. Available Mar–May, Sep–Nov. $25/night.', '/img/host-18.jpg' FROM users WHERE email = 'merdan.orazov@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional house, guest room in Dashoguz', 'Turkmenistan', 'Dashoguz', 'traditional_house', 20, 4, 'Kunya-Urgench tour, Turkmen tea. Available Apr–Jun, Sep–Oct. $20/night.', '/img/host-19.jpg' FROM users WHERE email = 'ayna.berdimuhamedova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private bedroom in Baku', 'Azerbaijan', 'Baku', 'apartment', 0, 3, 'Old City walk, Azerbaijani tea. Available All year. Free.', '/img/host-20.jpg' FROM users WHERE email = 'leyla.mammadova@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional courtyard room in Sheki', 'Azerbaijan', 'Sheki', 'traditional_house', 28, 4, 'Sheki halva tasting, silk workshop. Available Apr–Oct. $28/night.', '/img/host-21.jpg' FROM users WHERE email = 'rashad.aliyev@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Tbilisi', 'Georgia', 'Tbilisi', 'apartment', 0, 3, 'Old Tbilisi walking tour. Available All year. Free.', '/img/host-22.jpg' FROM users WHERE email = 'nino.beridze@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Family vineyard guest room in Kakheti', 'Georgia', 'Kakheti', 'family_guest_room', 40, 4, 'Grape harvest, Georgian dinner. Available Sep–Oct. $40/night.', '/img/host-23.jpg' FROM users WHERE email = 'giorgi.kapanadze@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Mountain guest room in Kazbegi', 'Georgia', 'Kazbegi', 'cabin', 30, 3, 'Hiking, local breakfast. Available May–Oct. $30/night.', '/img/host-24.jpg' FROM users WHERE email = 'mariam.gelashvili@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Yerevan', 'Armenia', 'Yerevan', 'apartment', 0, 3, 'Soviet architecture tour. Available All year. Free.', '/img/host-25.jpg' FROM users WHERE email = 'arpi.petrosyan@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Stone house, garden room in Dilijan', 'Armenia', 'Dilijan', 'traditional_house', 24, 4, 'Forest walk, Armenian breakfast. Available Apr–Nov. $24/night.', '/img/host-26.jpg' FROM users WHERE email = 'tigran.harutyunyan@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Apartment, private room in Istanbul', 'Türkiye', 'Istanbul', 'apartment', 0, 3, 'Ferry routes, local food walk. Available All year. Free.', '/img/host-27.jpg' FROM users WHERE email = 'elif.demir@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Traditional stone house in Cappadocia', 'Türkiye', 'Cappadocia', 'traditional_house', 45, 4, 'Sunrise viewpoint, pottery workshop. Available Mar–Jun, Sep–Nov. $45/night.', '/img/host-28.jpg' FROM users WHERE email = 'mehmet.yilmaz@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Family guest room in Şanlıurfa', 'Türkiye', 'Şanlıurfa', 'family_guest_room', 30, 4, 'Sıra gecesi, traditional dinner. Available All year. $30/night.', '/img/host-29.jpg' FROM users WHERE email = 'zeynep.kaya@host.silkroadhub.test';
INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night, max_guests, description, image_url) SELECT id, 'Uyghur courtyard guest room in Kashgar, Xinjiang', 'China', 'Kashgar, Xinjiang', 'traditional_house', 30, 4, 'Uyghur cooking, bazaar tour, tea. Available Apr–Oct. $30/night.', '/img/host-30.jpg' FROM users WHERE email = 'dilraba.yusup@host.silkroadhub.test';

-- ---------- market products (Silkora "Carpets" and "Clothing" grouped under Textiles) ----------
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Ceramic plate set (6)', 'Ceramics', 65, 12, 'Mixed national patterns, hand-painted', '/img/market-plates.jpg', true FROM sellers WHERE shop_name = 'Chorsu Bazaar Ceramics Row';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Cobalt and gold hand-painted vase', 'Ceramics', 55, 8, 'Floral motif, studio-made', '/img/market-vase.jpg', true FROM sellers WHERE shop_name = 'Clay and Gold Atelier';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Ikat scarf', 'Textiles', 38, 20, 'Silk-cotton blend', '/img/market-scarf.jpg', true FROM sellers WHERE shop_name = 'Trading Domes Silk Shop';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Block-printed tablecloth', 'Textiles', 45, 5, 'Carved wood-block, natural dyes', '/img/market-cloth.jpg', true FROM sellers WHERE shop_name = 'Old City Block-Print Studio';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Suzani wall hanging', 'Textiles', 85, 15, 'Embroidered, red floral', '/img/market-suzani.jpg', true FROM sellers WHERE shop_name = 'Bukhara Suzani House';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Wool kilim rug', 'Textiles', 140, 12, 'Natural-dye wool', '/img/market-kilim.jpg', true FROM sellers WHERE shop_name = 'Shahrisabz Weavers Cooperative';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Ikat chapan robe', 'Textiles', 120, 8, 'Traditional coat, lined', '/img/market-chapan.jpg', true FROM sellers WHERE shop_name = 'Feruza Tailors';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Jewelry antiques', 'Jewelry', 95, 20, 'Silver pieces with traditional ornament', '/img/market-jewelry.jpg', true FROM sellers WHERE shop_name = 'Silver Lane Antiques';
INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published) SELECT id, 'Traditional Asal', 'Food', 12, 5, 'Local honey, harvested by small beekeepers', '/img/market-asal.jpg', true FROM sellers WHERE shop_name = 'Fergana Beekeepers';

-- ---------- a little activity for the demo traveller (dashboards and reviews) ----------
INSERT INTO bookings (traveller_id, tour_id, travel_date, guests, total_usd, status)
SELECT u.id, t.id, '2026-10-12', 2, t.price_usd * 2, 'completed'
FROM users u, tours t WHERE u.email = 'traveller@silkroadhub.test' AND t.title = 'Samarkand Classic';

INSERT INTO payments (booking_id, amount_usd, card_last4, status, transaction_ref)
SELECT b.id, b.total_usd, '4242', 'succeeded', 'SRH-DEMO-0001'
FROM bookings b JOIN tours t ON t.id = b.tour_id WHERE t.title = 'Samarkand Classic';

INSERT INTO reviews (booking_id, rating, comment)
SELECT b.id, 5, 'Registan at sunset was unforgettable and our guide was excellent.'
FROM bookings b JOIN tours t ON t.id = b.tour_id WHERE t.title = 'Samarkand Classic';

INSERT INTO bookings (traveller_id, tour_id, travel_date, guests, total_usd, status)
SELECT u.id, t.id, '2027-04-10', 1, t.price_usd, 'pending'
FROM users u, tours t WHERE u.email = 'traveller@silkroadhub.test' AND t.title = 'Bukhara & Khiva';

INSERT INTO stay_requests (homestay_id, traveller_id, arrival_date, nights, guests, message)
SELECT h.id, u.id, '2027-04-02', 3, 1, 'Hello! I would love to stay before my Bukhara tour.'
FROM homestays h JOIN users hu ON hu.id = h.host_id, users u
WHERE hu.email = 'azizbek.karimov@host.silkroadhub.test' AND u.email = 'traveller@silkroadhub.test';

COMMIT;

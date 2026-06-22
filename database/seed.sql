-- Seed data: Nigerian hospital records for the Hospital Locator System
-- Run after schema.sql

USE hospital_locator;

-- ── Specialties ────────────────────────────────────────────────────────────
INSERT IGNORE INTO specialties (specialty_name) VALUES
  ('Accident & Emergency'),
  ('Cardiology'),
  ('General Medicine'),
  ('General Surgery'),
  ('Obstetrics & Gynaecology'),
  ('Paediatrics'),
  ('Orthopaedics'),
  ('ENT (Ear, Nose & Throat)'),
  ('Ophthalmology'),
  ('Intensive Care Unit (ICU)'),
  ('Neurology'),
  ('Oncology'),
  ('Psychiatry'),
  ('Radiology'),
  ('Dermatology'),
  ('Urology'),
  ('Haematology'),
  ('Nephrology');

-- ── Hospitals ──────────────────────────────────────────────────────────────
-- Lagos
INSERT INTO hospitals (name, address, latitude, longitude, phone, email, hospital_type, operating_hours, is_24hrs) VALUES
('Lagos University Teaching Hospital (LUTH)',
 'Idi-Araba, Surulere, Lagos State',
 6.5167, 3.3550,
 '08012345678', 'info@luth.gov.ng',
 'teaching', '24 Hours', 1),

('Lagos Island General Hospital',
 'Broad Street, Lagos Island, Lagos State',
 6.4545, 3.3982,
 '08023456789', 'info@ligh.lagos.gov.ng',
 'general', '24 Hours', 1),

('St. Nicholas Hospital',
 '57 Campbell Street, Lagos Island, Lagos State',
 6.4551, 3.3974,
 '08034567890', 'enquiries@stnicholas.com.ng',
 'private', 'Mon–Sat 08:00–22:00', 0),

('Reddington Hospital',
 'Mobolaji Bank Anthony Way, Ikeja GRA, Lagos State',
 6.5952, 3.3529,
 '08045678901', 'info@reddingtonhospital.com',
 'private', '24 Hours', 1),

-- Abuja (FCT)
('National Hospital Abuja',
 'Plot 132 Central Business District, Abuja, FCT',
 9.0579, 7.4977,
 '09012345678', 'info@nationalhospitalabuja.gov.ng',
 'teaching', '24 Hours', 1),

('Garki Hospital',
 'Garki Area 1, Abuja, FCT',
 9.0487, 7.4834,
 '09023456789', 'admin@garkihospital.gov.ng',
 'general', '24 Hours', 1),

('Asokoro District Hospital',
 'Asokoro, Abuja, FCT',
 9.0601, 7.5303,
 '09034567890', NULL,
 'general', '24 Hours', 1),

('Nizamiye Hospital',
 'Opposite Nicon Junction, Jabi, Abuja, FCT',
 9.0757, 7.4468,
 '09045678901', 'info@nizamiyehospital.com',
 'private', '24 Hours', 1),

-- Enugu State
('University of Nigeria Teaching Hospital (UNTH)',
 'Ituku-Ozalla, Enugu–Onitsha Road, Enugu State',
 6.2797, 7.4980,
 '08112345678', 'info@unth.edu.ng',
 'teaching', '24 Hours', 1),

('Enugu State University Teaching Hospital (ESUTH) – Parklane',
 'Parklane, Independence Layout, Enugu State',
 6.4564, 7.5253,
 '08123456789', 'info@esuth.gov.ng',
 'teaching', '24 Hours', 1),

('Holy Ghost Hospital',
 '9 Gas Avenue, Enugu State',
 6.4521, 7.5198,
 '08134567890', 'hgh@catholic.org.ng',
 'private', '24 Hours', 1),

('Coal Camp General Hospital',
 'Coal Camp, Enugu State',
 6.4489, 7.5124,
 '08145678901', NULL,
 'general', 'Mon–Sun 08:00–22:00', 0),

-- Port Harcourt (Rivers State)
('University of Port Harcourt Teaching Hospital (UPTH)',
 'East-West Road, Choba, Port Harcourt, Rivers State',
 4.8320, 7.0103,
 '08212345678', 'info@upth.edu.ng',
 'teaching', '24 Hours', 1),

('Braithwaite Memorial Specialist Hospital',
 '1 Tom Jones Street, Port Harcourt, Rivers State',
 4.7741, 7.0134,
 '08223456789', 'info@bmsh.gov.ng',
 'specialist', '24 Hours', 1),

('Bond Specialist Hospital',
 '76 Aba Road, Port Harcourt, Rivers State',
 4.7900, 7.0050,
 '08234567890', 'bondph@gmail.com',
 'specialist', 'Mon–Sun 07:00–22:00', 0),

-- Kano State
('Aminu Kano Teaching Hospital (AKTH)',
 'Zaria Road, Kano State',
 12.0022, 8.5200,
 '08312345678', 'info@akth.gov.ng',
 'teaching', '24 Hours', 1),

('Murtala Mohammed Specialist Hospital',
 'Hospital Road, Kano State',
 12.0016, 8.5152,
 '08323456789', NULL,
 'specialist', '24 Hours', 1),

-- Ibadan (Oyo State)
('University College Hospital (UCH)',
 'Queen Elizabeth Road, Ibadan, Oyo State',
 7.3775, 3.8958,
 '08412345678', 'info@uch-ibadan.edu.ng',
 'teaching', '24 Hours', 1),

('Ring Road State Hospital',
 'Ring Road, Ibadan, Oyo State',
 7.3768, 3.9085,
 '08423456789', NULL,
 'general', '24 Hours', 1),

-- Onitsha (Anambra State)
('Chukwuemeka Odumegwu Ojukwu University Teaching Hospital',
 'PMB 4007, Awka, Anambra State',
 6.2063, 7.0652,
 '08512345678', 'info@coouth.edu.ng',
 'teaching', '24 Hours', 1);

-- ── Hospital–Specialty links ────────────────────────────────────────────────
-- LUTH (ID will be 1 if inserted cleanly)
SET @luth = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Lagos University%' LIMIT 1);
SET @ligh = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Lagos Island General%' LIMIT 1);
SET @stn  = (SELECT hospital_id FROM hospitals WHERE name LIKE 'St. Nicholas%' LIMIT 1);
SET @redd = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Reddington%' LIMIT 1);
SET @nha  = (SELECT hospital_id FROM hospitals WHERE name LIKE 'National Hospital Abuja%' LIMIT 1);
SET @gark = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Garki%' LIMIT 1);
SET @asok = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Asokoro%' LIMIT 1);
SET @niza = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Nizamiye%' LIMIT 1);
SET @unth = (SELECT hospital_id FROM hospitals WHERE name LIKE 'University of Nigeria Teaching%' LIMIT 1);
SET @esut = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Enugu State University%' LIMIT 1);
SET @hgh  = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Holy Ghost%' LIMIT 1);
SET @ccgh = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Coal Camp%' LIMIT 1);
SET @upth = (SELECT hospital_id FROM hospitals WHERE name LIKE 'University of Port Harcourt%' LIMIT 1);
SET @bmsh = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Braithwaite%' LIMIT 1);
SET @bond = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Bond Specialist%' LIMIT 1);
SET @akth = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Aminu Kano%' LIMIT 1);
SET @mmsh = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Murtala%' LIMIT 1);
SET @uch  = (SELECT hospital_id FROM hospitals WHERE name LIKE 'University College Hospital%' LIMIT 1);
SET @rrsh = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Ring Road%' LIMIT 1);
SET @coou = (SELECT hospital_id FROM hospitals WHERE name LIKE 'Chukwuemeka%' LIMIT 1);

-- Specialty IDs
SET @ae   = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Accident & Emergency');
SET @card = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Cardiology');
SET @gmed = (SELECT specialty_id FROM specialties WHERE specialty_name = 'General Medicine');
SET @gsur = (SELECT specialty_id FROM specialties WHERE specialty_name = 'General Surgery');
SET @obgy = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Obstetrics & Gynaecology');
SET @paed = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Paediatrics');
SET @orth = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Orthopaedics');
SET @ent  = (SELECT specialty_id FROM specialties WHERE specialty_name = 'ENT (Ear, Nose & Throat)');
SET @opht = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Ophthalmology');
SET @icu  = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Intensive Care Unit (ICU)');
SET @neur = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Neurology');
SET @onco = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Oncology');
SET @psyc = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Psychiatry');
SET @radi = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Radiology');
SET @derm = (SELECT specialty_id FROM specialties WHERE specialty_name = 'Dermatology');

-- LUTH — full tertiary hospital
INSERT IGNORE INTO hospital_specialties VALUES
  (@luth,@ae),(@luth,@card),(@luth,@gmed),(@luth,@gsur),(@luth,@obgy),
  (@luth,@paed),(@luth,@orth),(@luth,@ent),(@luth,@opht),(@luth,@icu),
  (@luth,@neur),(@luth,@onco),(@luth,@psyc),(@luth,@radi),(@luth,@derm);

-- Lagos Island General
INSERT IGNORE INTO hospital_specialties VALUES
  (@ligh,@ae),(@ligh,@gmed),(@ligh,@gsur),(@ligh,@obgy),(@ligh,@paed),(@ligh,@icu);

-- St. Nicholas
INSERT IGNORE INTO hospital_specialties VALUES
  (@stn,@ae),(@stn,@card),(@stn,@gmed),(@stn,@gsur),(@stn,@obgy),(@stn,@paed),(@stn,@orth),(@stn,@icu);

-- Reddington
INSERT IGNORE INTO hospital_specialties VALUES
  (@redd,@ae),(@redd,@card),(@redd,@gmed),(@redd,@gsur),(@redd,@obgy),(@redd,@paed),(@redd,@icu),(@redd,@radi);

-- National Hospital Abuja
INSERT IGNORE INTO hospital_specialties VALUES
  (@nha,@ae),(@nha,@card),(@nha,@gmed),(@nha,@gsur),(@nha,@obgy),(@nha,@paed),
  (@nha,@orth),(@nha,@ent),(@nha,@opht),(@nha,@icu),(@nha,@neur),(@nha,@onco),(@nha,@radi);

-- Garki Hospital
INSERT IGNORE INTO hospital_specialties VALUES
  (@gark,@ae),(@gark,@gmed),(@gark,@gsur),(@gark,@obgy),(@gark,@paed);

-- Asokoro
INSERT IGNORE INTO hospital_specialties VALUES
  (@asok,@ae),(@asok,@gmed),(@asok,@obgy);

-- Nizamiye
INSERT IGNORE INTO hospital_specialties VALUES
  (@niza,@ae),(@niza,@card),(@niza,@gmed),(@niza,@gsur),(@niza,@obgy),(@niza,@paed),(@niza,@icu),(@niza,@radi);

-- UNTH
INSERT IGNORE INTO hospital_specialties VALUES
  (@unth,@ae),(@unth,@card),(@unth,@gmed),(@unth,@gsur),(@unth,@obgy),(@unth,@paed),
  (@unth,@orth),(@unth,@ent),(@unth,@opht),(@unth,@icu),(@unth,@neur),(@unth,@onco),
  (@unth,@psyc),(@unth,@radi),(@unth,@derm);

-- ESUTH Parklane
INSERT IGNORE INTO hospital_specialties VALUES
  (@esut,@ae),(@esut,@gmed),(@esut,@gsur),(@esut,@obgy),(@esut,@paed),(@esut,@orth),(@esut,@icu);

-- Holy Ghost
INSERT IGNORE INTO hospital_specialties VALUES
  (@hgh,@ae),(@hgh,@gmed),(@hgh,@gsur),(@hgh,@obgy),(@hgh,@paed);

-- Coal Camp
INSERT IGNORE INTO hospital_specialties VALUES
  (@ccgh,@ae),(@ccgh,@gmed),(@ccgh,@obgy);

-- UPTH
INSERT IGNORE INTO hospital_specialties VALUES
  (@upth,@ae),(@upth,@card),(@upth,@gmed),(@upth,@gsur),(@upth,@obgy),(@upth,@paed),
  (@upth,@orth),(@upth,@ent),(@upth,@opht),(@upth,@icu),(@upth,@neur),(@upth,@onco),(@upth,@radi);

-- BMSH
INSERT IGNORE INTO hospital_specialties VALUES
  (@bmsh,@ae),(@bmsh,@gmed),(@bmsh,@gsur),(@bmsh,@obgy),(@bmsh,@paed),(@bmsh,@orth),(@bmsh,@icu);

-- Bond
INSERT IGNORE INTO hospital_specialties VALUES
  (@bond,@ae),(@bond,@gsur),(@bond,@orth);

-- AKTH
INSERT IGNORE INTO hospital_specialties VALUES
  (@akth,@ae),(@akth,@card),(@akth,@gmed),(@akth,@gsur),(@akth,@obgy),(@akth,@paed),
  (@akth,@orth),(@akth,@icu),(@akth,@neur),(@akth,@radi);

-- MMSH
INSERT IGNORE INTO hospital_specialties VALUES
  (@mmsh,@ae),(@mmsh,@gmed),(@mmsh,@gsur),(@mmsh,@obgy),(@mmsh,@paed),(@mmsh,@orth);

-- UCH
INSERT IGNORE INTO hospital_specialties VALUES
  (@uch,@ae),(@uch,@card),(@uch,@gmed),(@uch,@gsur),(@uch,@obgy),(@uch,@paed),
  (@uch,@orth),(@uch,@ent),(@uch,@opht),(@uch,@icu),(@uch,@neur),(@uch,@onco),
  (@uch,@psyc),(@uch,@radi),(@uch,@derm);

-- Ring Road
INSERT IGNORE INTO hospital_specialties VALUES
  (@rrsh,@ae),(@rrsh,@gmed),(@rrsh,@obgy),(@rrsh,@paed);

-- COOUTH
INSERT IGNORE INTO hospital_specialties VALUES
  (@coou,@ae),(@coou,@gmed),(@coou,@gsur),(@coou,@obgy),(@coou,@paed),
  (@coou,@orth),(@coou,@icu),(@coou,@neur),(@coou,@radi);

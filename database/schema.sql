-- Online Hospital Locator and Emergency Routing System
-- Database Schema (MySQL 5.7+)

CREATE DATABASE IF NOT EXISTS hospital_locator
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hospital_locator;

-- ── hospitals ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hospitals (
  hospital_id     INT             NOT NULL AUTO_INCREMENT,
  name            VARCHAR(200)    NOT NULL,
  address         TEXT            NOT NULL,
  latitude        DECIMAL(10,7)   NOT NULL COMMENT 'WGS84 decimal degrees',
  longitude       DECIMAL(10,7)   NOT NULL COMMENT 'WGS84 decimal degrees',
  phone           VARCHAR(20)     NOT NULL,
  email           VARCHAR(150)    NULL,
  hospital_type   ENUM('general','specialist','teaching','clinic','private') NOT NULL,
  operating_hours VARCHAR(100)    NULL,
  is_24hrs        TINYINT(1)      NOT NULL DEFAULT 0,
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (hospital_id),
  INDEX idx_location (latitude, longitude),
  INDEX idx_type     (hospital_type),
  INDEX idx_active   (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── specialties ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS specialties (
  specialty_id    INT          NOT NULL AUTO_INCREMENT,
  specialty_name  VARCHAR(100) NOT NULL,

  PRIMARY KEY (specialty_id),
  UNIQUE KEY uq_specialty_name (specialty_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── hospital_specialties (junction) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hospital_specialties (
  hospital_id   INT NOT NULL,
  specialty_id  INT NOT NULL,

  PRIMARY KEY (hospital_id, specialty_id),
  CONSTRAINT fk_hs_hospital  FOREIGN KEY (hospital_id)  REFERENCES hospitals  (hospital_id) ON DELETE CASCADE,
  CONSTRAINT fk_hs_specialty FOREIGN KEY (specialty_id) REFERENCES specialties (specialty_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── admins ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
  admin_id      INT          NOT NULL AUTO_INCREMENT,
  username      VARCHAR(80)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL COMMENT 'bcrypt hash, plaintext never stored',
  email         VARCHAR(150) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (admin_id),
  UNIQUE KEY uq_admin_username (username),
  UNIQUE KEY uq_admin_email    (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
